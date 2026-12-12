'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const {selectPlatform} = require('./manifest');

const CHANNELS = new Set(['stable', 'beta', 'nightly']);
const VERSION = /^v?(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9.-]+))?(?:\+[a-zA-Z0-9.-]+)?$/;
const KEY = /^(stable|beta|nightly)-(.+)-(windows|macos|linux)-(x64|arm64)$/;
const sha256 = data => crypto.createHash('sha256').update(data).digest('hex');
const keyOf = p => [p.channel, p.version, p.platform, p.arch].join('-');
const defaultRoot = () => path.join(os.homedir(), '.remedy-launcher', 'managed');
const stateFile = root => path.join(root, 'state.json');

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

function validatePayload(p, host) {
  if (!p || p.schema !== 1 || p.product !== 'Remedy Launcher' || !CHANNELS.has(p.channel) ||
      typeof p.version !== 'string' || p.version.length > 100 || !VERSION.test(p.version)) {
    throw Error('Invalid product, channel or version');
  }
  if (p.platform !== host.os || p.arch !== host.arch) throw Error('Manifest does not match platform');
  const a = p.artifact;
  if (!a || typeof a.file !== 'string' || !/^[a-zA-Z0-9_][a-zA-Z0-9._-]{0,179}$/.test(a.file) ||
      /^(receipt\.json$|(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$))|\.$/i.test(a.file) ||
      typeof a.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(a.sha256) ||
      !Number.isSafeInteger(a.size) || a.size < 1) throw Error('Invalid artifact metadata');
}

function verifyManifest(doc, keys, host = selectPlatform()) {
  if (!doc?.payload || typeof doc.signature !== 'string' || typeof doc.keyId !== 'string') {
    throw Error('Missing signed manifest fields');
  }
  validatePayload(doc.payload, host);
  if (!keys || !Object.hasOwn(keys, doc.keyId) || typeof keys[doc.keyId] !== 'string') {
    throw Error('Untrusted signing key');
  }
  const signature = Buffer.from(doc.signature, 'base64');
  if (signature.length !== 64 || signature.toString('base64') !== doc.signature) {
    throw Error('Invalid signature encoding');
  }
  const key = crypto.createPublicKey(keys[doc.keyId]);
  if (key.asymmetricKeyType !== 'ed25519') throw Error('Only Ed25519 signing keys are accepted');
  if (!crypto.verify(null, Buffer.from(canonical(doc.payload)), key, signature)) {
    throw Error('Invalid manifest signature');
  }
  return doc.payload;
}

function safeRoot(root) {
  const dest = path.resolve(root);
  if (dest === path.parse(dest).root) throw Error('Root directory is unsafe');
  for (let dir = dest; dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const stat = fs.lstatSync(dir, {throwIfNoEntry: false});
    if (stat && !stat.isDirectory()) throw Error('Symlink or invalid install root rejected');
    // System paths such as macOS /tmp can be aliases. Check the user-managed
    // root and its direct parent, and trust the OS-provided home/temp prefix.
    if (dir === path.dirname(dest)) break;
  }
  return dest;
}

function regular(file) {
  if (!fs.lstatSync(file).isFile()) throw Error('Artifact or receipt must be a regular file');
}

function readState(root = defaultRoot()) {
  const file = stateFile(safeRoot(root));
  if (!fs.lstatSync(file, {throwIfNoEntry: false})) return {active: null, previous: null, history: []};
  regular(file);
  const state = JSON.parse(fs.readFileSync(file, 'utf8'));
  const valid = x => typeof x === 'string' && x.length <= 140 && VERSION.test(KEY.exec(x)?.[2] || '');
  if (!Array.isArray(state?.history) || !state.history.every(valid) ||
      ![state.active, state.previous].every(x => x === null || state.history.includes(x))) {
    throw Error('Invalid managed installation state');
  }
  return state;
}

function atomicJSON(file, value) {
  const tmp = file + '.' + crypto.randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify(value, null, 2), {flag: 'wx', mode: 0o600});
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, {force: true});
  }
}

function consentRequired(consent) {
  if (consent !== true) throw Error('Explicit --yes consent required');
}

function mutate(root, operation) {
  root = safeRoot(root);
  fs.mkdirSync(root, {recursive: true, mode: 0o700});
  const lock = path.join(root, '.install.lock');
  fs.mkdirSync(lock, {mode: 0o700});
  try {
    const versions = path.join(root, 'versions');
    fs.mkdirSync(versions, {recursive: true, mode: 0o700});
    if (!fs.lstatSync(versions).isDirectory()) throw Error('Symlink version store rejected');
    return operation(readState(root), versions);
  } finally {
    fs.rmdirSync(lock);
  }
}

// Hash in fixed-size blocks, including after a copy, to avoid trusting a
// changing input file and avoid loading installer-sized blobs into memory.
function checkFile(file, artifact) {
  regular(file);
  const fd = fs.openSync(file, 'r');
  try {
    if (fs.fstatSync(fd).size !== artifact.size) throw Error('Artifact integrity check failed');
    const block = Buffer.allocUnsafe(64 * 1024);
    const hash = crypto.createHash('sha256');
    let n;
    while ((n = fs.readSync(fd, block, 0, block.length, null))) hash.update(block.subarray(0, n));
    if (hash.digest('hex') !== artifact.sha256) throw Error('Artifact integrity check failed');
  } finally {
    fs.closeSync(fd);
  }
}

function newer(a, b) {
  const left = VERSION.exec(a), right = VERSION.exec(b);
  for (const i of [1, 2, 3]) {
    if (BigInt(left[i]) !== BigInt(right[i])) return BigInt(left[i]) > BigInt(right[i]);
  }
  if (!left[4] || !right[4]) return !left[4] && !!right[4];
  const x = left[4].split('.'), y = right[4].split('.');
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    const xn = /^\d+$/.test(x[i]), yn = /^\d+$/.test(y[i]);
    if (xn && yn) return BigInt(x[i]) > BigInt(y[i]);
    return xn !== yn ? yn : x[i] > y[i];
  }
  return x.length > y.length;
}

function install({manifest, keys, artifactPath, root = defaultRoot(), consent = false, channel, host, update}) {
  consentRequired(consent);
  const p = verifyManifest(manifest, keys, host);
  if (channel && p.channel !== channel) throw Error('Update channel mismatch');
  const src = path.resolve(artifactPath);
  if (path.basename(src) !== p.artifact.file) throw Error('Artifact name mismatch');
  regular(src);
  if (fs.statSync(src).size !== p.artifact.size) throw Error('Artifact integrity check failed');
  root = safeRoot(root);
  return mutate(root, (old, versions) => {
    if (update && !old.active) throw Error('No active installation to update');
    if (old.active) {
      const [, channel, version, platform, arch] = KEY.exec(old.active);
      if (channel !== p.channel || platform !== p.platform || arch !== p.arch) throw Error('Active channel or platform mismatch');
      if (!newer(p.version, version)) throw Error('Use rollback for an earlier version');
    }
    const key = keyOf(p);
    const destination = path.join(versions, key);
    if (fs.lstatSync(destination, {throwIfNoEntry: false})) throw Error('Version already installed');
    const stage = fs.mkdtempSync(path.join(versions, '.stage-'));
    try {
      const dest = path.join(stage, p.artifact.file);
      fs.copyFileSync(src, dest, fs.constants.COPYFILE_EXCL);
      fs.chmodSync(dest, 0o600);
      checkFile(dest, p.artifact);
      atomicJSON(path.join(stage, 'receipt.json'), {payload: p, sha256: p.artifact.sha256, installedAt: new Date().toISOString()});
      fs.renameSync(stage, destination);
      try {
        atomicJSON(stateFile(root), {active: key, previous: old.active, history: [...old.history, key]});
      } catch (error) {
        fs.rmSync(destination, {recursive: true, force: true});
        throw error;
      }
    } finally {
      fs.rmSync(stage, {recursive: true, force: true});
    }
    return {active: key, previous: old.active, root};
  });
}

function rollback({root = defaultRoot(), consent = false}) {
  consentRequired(consent);
  return mutate(root, (old, versions) => {
    if (!old.previous) throw Error('No prior installation to restore');
    const dest = path.join(versions, old.previous);
    if (!fs.lstatSync(dest).isDirectory()) throw Error('Symlink version rejected');
    const file = path.join(dest, 'receipt.json');
    regular(file);
    const {payload, sha256} = JSON.parse(fs.readFileSync(file, 'utf8'));
    const [, , , os, arch] = KEY.exec(old.previous);
    validatePayload(payload, {os, arch});
    if (keyOf(payload) !== old.previous || payload.artifact.sha256 !== sha256) throw Error('Invalid rollback receipt');
    checkFile(path.join(dest, payload.artifact.file), payload.artifact);
    const state = {...old, active: old.previous, previous: old.active};
    atomicJSON(stateFile(root), state);
    return state;
  });
}

function uninstall({root = defaultRoot(), consent = false}) {
  consentRequired(consent);
  return mutate(root, (old, versions) => {
    if (!old.active) return {uninstalled: false};
    const target = path.join(versions, old.active);
    if (!fs.lstatSync(target).isDirectory()) throw Error('Refusing to delete symlink');
    const receipt = path.join(target, 'receipt.json');
    regular(receipt);
    const {payload} = JSON.parse(fs.readFileSync(receipt, 'utf8'));
    if (keyOf(payload) !== old.active) throw Error('Invalid active receipt');
    const history = old.history.filter(k => k !== old.active);
    const removed = path.join(versions, '.removed-' + crypto.randomUUID());
    fs.renameSync(target, removed);
    try {
      atomicJSON(stateFile(root), {active: null, previous: null, history});
    } catch (error) {
      fs.renameSync(removed, target);
      throw error;
    }
    fs.rmSync(removed, {recursive: true, force: true});
    return {uninstalled: true, removed: old.active};
  });
}

module.exports = {canonical, verifyManifest, install, rollback, uninstall, readState, defaultRoot, sha256};
