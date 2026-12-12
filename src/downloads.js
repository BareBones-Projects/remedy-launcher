'use strict';

const {createHash, randomUUID} = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {Readable, Transform} = require('node:stream');
const {pipeline} = require('node:stream/promises');
const {verifyManifest, install, defaultRoot} = require('./signed-install');

const MAX_BYTES = 2 ** 31;
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const mirror = 'https://release-assets.githubusercontent.com';

function bundled(id, file, relative) {
  const bytes = fs.readFileSync(path.join(__dirname, '..', relative));
  return {
    id, file, kind: 'reference', size: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    open: async offset => Readable.from([bytes.subarray(offset)])
  };
}

// Only the fixed release location and GitHub's asset host are valid.
// Never pass credentials, caller-provided URLs or API session headers upstream.
async function remoteStream(url, offset, size, signal, request) {
  for (let redirects = 0; redirects <= 3; redirects++) {
    const headers = {'Accept-Encoding': 'identity'};
    if (offset) headers.Range = 'bytes=' + offset + '-';
    const response = await request(url, {
      signal, redirect: 'manual', credentials: 'omit', headers
    });
    if (REDIRECTS.has(response.status)) {
      await response.body?.cancel();
      const location = response.headers.get('location');
      if (!location) break;
      const next = new URL(location, url);
      if (next.origin !== mirror || next.username || next.password || next.hash) break;
      url = next.href;
      continue;
    }
    const length = response.headers.get('content-length');
    const encoding = response.headers.get('content-encoding');
    const range = 'bytes ' + offset + '-' + (size - 1) + '/' + size;
    if (!response.body || response.status !== (offset ? 206 : 200) ||
        (offset && response.headers.get('content-range') !== range) ||
        (length !== null && Number(length) !== size - offset) ||
        (encoding && encoding !== 'identity')) {
      await response.body?.cancel();
      throw Error('Unexpected response');
    }
    return Readable.fromWeb(response.body);
  }
  throw Error('Unapproved release redirect');
}

function signedSource({manifest, keys, channel = 'stable', artifactPath, request = fetch}) {
  const payload = verifyManifest(manifest, keys);
  if (payload.channel !== channel) throw Error('Update channel mismatch');
  const {file, size, sha256} = payload.artifact;
  if (size > MAX_BYTES) throw Error('Managed download exceeds 2 GiB');
  const url = 'https://github.com/BareBones-Projects/remedy-launcher/releases/download/' +
    encodeURIComponent(payload.version) + '/' + encodeURIComponent(file);
  if (artifactPath && (path.basename(artifactPath) !== file ||
      !fs.lstatSync(artifactPath).isFile() || fs.statSync(artifactPath).size !== size)) {
    throw Error('Local release file does not match the manifest');
  }
  return {
    id: 'release', kind: 'managed', file, size, sha256, channel,
    version: payload.version, platform: payload.platform, arch: payload.arch,
    open: async (offset, signal) => artifactPath
      ? fs.createReadStream(artifactPath, {start: offset, signal})
      : remoteStream(url, offset, size, signal, request)
  };
}

async function verifyFile(file, source, signal) {
  const sum = createHash('sha256');
  let size = 0;
  for await (const chunk of fs.createReadStream(file, {signal})) {
    size += chunk.length;
    sum.update(chunk);
  }
  if (size !== source.size || sum.digest('hex') !== source.sha256) {
    throw Error('File integrity check failed');
  }
}

// A single worker owns the staging area. Give each source one slot so that
// repeated clicks cannot enqueue unbounded work or overwrite the same file.
class Downloads {
  constructor(options = {}) {
    const sources = [
      bundled('catalog', 'remedy-catalog.json', 'config/ecosystem.json'),
      bundled('guide', 'remedy-installation.md', 'INSTALLATION.md'),
      bundled('api', 'remedy-openapi.yaml', 'api/openapi.yaml')
    ];
    if (options.manifest) sources.unshift(signedSource(options));
    this.options = options;
    this.root = options.root || defaultRoot();
    this.jobs = new Map(sources.map(source => [source.id, {
      source, status: 'available', received: 0, error: null
    }]));
    this.queue = [];
  }

  list() {
    return [...this.jobs.values()].map(({source, status, received, error}) => {
      const {open, ...details} = source;
      return {...details, status, received, error};
    });
  }

  ready(id) {
    const job = this.jobs.get(id);
    if (job?.status !== 'ready') throw Error('File is not ready');
    return job;
  }

  stage(id, consent) {
    const job = this.ready(id);
    if (job.source.kind !== 'managed') throw Error('Reference files cannot be installed');
    const {manifest, keys, channel = 'stable'} = this.options;
    const result = install({manifest, keys, artifactPath: job.path, root: this.root, channel, consent});
    return {active: result.active, previous: result.previous};
  }

  command(id, action) {
    const job = this.jobs.get(id);
    if (this.closed || !job) throw Error('Unknown download');
    const {status} = job;
    if ((action === 'start' && status === 'available') ||
        (action === 'retry' && ['failed', 'cancelled'].includes(status)) ||
        (action === 'resume' && status === 'paused')) {
      job.status = 'queued';
      job.error = null;
      this.queue.push(job);
      this.pump();
    } else if (action === 'pause' && ['queued', 'downloading'].includes(status)) {
      this.stop(job, 'paused');
    } else if (action === 'cancel' &&
               ['queued', 'downloading', 'verifying', 'paused'].includes(status)) {
      this.stop(job, 'cancelled');
    } else {
      throw Error('Invalid transfer state');
    }
  }

  stop(job, target) {
    this.queue = this.queue.filter(item => item !== job);
    if (job.controller) {
      job.target = target;
      job.status = 'stopping';
      job.controller.abort();
    } else {
      job.status = target;
      if (target === 'cancelled') this.discard(job);
    }
  }

  discard(job) {
    if (job.dir) fs.rmSync(job.dir, {recursive: true, force: true});
    job.dir = job.path = undefined;
    job.received = 0;
  }

  pump() {
    if (this.closed || this.worker || !this.queue.length) return;
    const job = this.queue.shift();
    this.worker = this.run(job).finally(() => {
      this.worker = null;
      this.pump();
    });
  }

  async run(job) {
    job.status = 'downloading';
    job.controller = new AbortController();
    const {source, controller} = job;
    const {signal} = controller;
    let timer;
    const resetTimeout = () => {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(), 60000);
    };
    try {
      if (!job.dir) {
        this.temp ||= fs.mkdtempSync(path.join(os.tmpdir(), 'remedy-'));
        job.dir = path.join(this.temp, randomUUID());
        fs.mkdirSync(job.dir, {mode: 0o700});
        job.path = path.join(job.dir, source.file);
      }
      const partial = path.join(job.dir, '.partial');
      const offset = job.received;
      if (offset < source.size) {
        resetTimeout();
        const input = await source.open(offset, signal);
        const meter = new Transform({
          transform(chunk, _, callback) {
            if (job.received + chunk.length > source.size) return callback(Error('Oversize'));
            resetTimeout();
            job.received += chunk.length;
            callback(null, chunk);
          }
        });
        await pipeline(input, meter, fs.createWriteStream(partial, {
          flags: offset ? 'a' : 'w', mode: 0o600
        }), {signal});
      }
      clearTimeout(timer);
      signal.throwIfAborted();
      job.status = 'verifying';
      await verifyFile(partial, source, signal);
      signal.throwIfAborted();
      fs.renameSync(partial, job.path);
      job.status = 'ready';
    } catch {
      job.status = job.target || 'failed';
      if (job.status === 'paused') {
        const partial = path.join(job.dir, '.partial');
        job.received = fs.existsSync(partial) ? fs.statSync(partial).size : 0;
      } else {
        if (job.status === 'failed') {
          job.error = 'Transfer or verification failed. Check the release and retry from the start.';
        }
        this.discard(job);
      }
    } finally {
      clearTimeout(timer);
      job.controller = job.target = null;
    }
  }

  async close() {
    this.closed = true;
    this.queue = [];
    for (const job of this.jobs.values()) job.controller?.abort();
    await this.worker;
    if (this.temp) fs.rmSync(this.temp, {recursive: true, force: true});
  }
}

module.exports = {Downloads};
