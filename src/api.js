'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const {Downloads} = require('./downloads');
const {readState} = require('./signed-install');
const {selectPlatform} = require('./manifest');
const {nativeTarget} = require('./native-target');
const {version} = require('../package.json');
const catalog = require('../config/ecosystem.json');

function target() {
  const {os, arch} = selectPlatform();
  let format = null;
  try {
    const info = process.platform === 'linux' ? fs.readFileSync('/etc/os-release', 'utf8') : '';
    const field = name => (info.match(new RegExp('^' + name + '=(.*)$', 'm'))?.[1] || '').replace(/["']/g, '');
    format = nativeTarget(process.platform, arch, field('ID'), field('ID_LIKE')).extension;
  } catch { /* A portable CLI can run without a native packaging target. */ }
  return {os, arch, format};
}

const owner = require('../config/repositories.json').organization;
const repositories = catalog.items.map(({slug, name, group, url}) => ({
  id: slug, name, owner, status: 'preview', description: group, url
}));

function createApi(options) {
  const manager = new Downloads(options);
  const token = crypto.randomBytes(32).toString('hex');
  const platform = target();
  let reset = Date.now() + 60000;
  let writes = 0;

  function api(req, res) {
    const endpoint = req.url.split('?')[0].slice('/api/v1'.length);
    const json = (code, value) => {
      res.writeHead(code, {'Content-Type': 'application/json; charset=utf-8'});
      res.end(req.method === 'HEAD' ? undefined : JSON.stringify(value));
    };
    const error = (code, message) => json(code, {error: message});
    const host = '127.0.0.1:' + req.socket.localPort;
    const origin = 'http://' + host;
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== origin) ||
        (req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site']))) {
      return error(403, 'Use the local launcher origin');
    }
    const match = /^\/downloads\/(release|catalog|guide|api)\/(start|pause|resume|cancel|retry|install|file)$/.exec(endpoint);
    if (req.method === 'GET' || req.method === 'HEAD') {
      switch (endpoint) {
        case '/health':
          return json(200, {ok: true, service: 'remedy-launcher-api', version, platform});
        case '/repositories':
          return json(200, {items: repositories});
        case '/auth/providers':
          return json(200, {providers: [], configured: []});
        case '/session':
          return json(200, {token});
        case '/downloads':
          return json(200, {items: manager.list()});
        case '/installation': {
          try {
            const {active, previous} = readState(manager.root);
            return json(200, {active, previous});
          } catch {
            return error(409, 'Managed state is unreadable');
          }
        }
      }
      if (match?.[2] === 'file') {
        let job;
        try { job = manager.ready(match[1]); }
        catch { return error(409, 'File is not ready'); }
        const {file, size} = job.source;
        res.writeHead(200, {
          'Content-Type': 'application/octet-stream', 'Content-Length': size,
          'Content-Disposition': 'attachment; filename="' + file + '"'
        });
        if (req.method === 'HEAD') return res.end();
        const stream = fs.createReadStream(job.path);
        res.on('close', () => stream.destroy());
        stream.on('error', () => res.destroy()).pipe(res);
        return;
      }
      if (!match) return error(404, 'Unknown route');
    }
    if (req.method !== 'POST' || match?.[2] === 'file') return error(405, 'Method not allowed');
    if (req.headers.origin !== origin || req.headers['x-remedy-session'] !== token) {
      return error(403, 'Reload the local launcher');
    }
    if (Date.now() >= reset) { reset = Date.now() + 60000; writes = 0; }
    if (++writes > 60) return error(429, 'Try again in one minute');
    if (endpoint === '/support/tickets') return error(501, 'No ticket service configured. Use the local draft.');
    if (!match) return error(404, 'Unknown route');
    if (req.headers['transfer-encoding'] || Number(req.headers['content-length'] || 0) !== 0) {
      return error(400, 'Empty request body required');
    }
    const [, id, action] = match;
    if (action === 'install' && req.headers['x-remedy-consent'] !== 'install') {
      return error(403, 'Confirm managed installation first');
    }
    try {
      if (action === 'install') return json(200, manager.stage(id, true));
      manager.command(id, action);
      return json(202, {items: manager.list()});
    } catch {
      return error(409, action === 'install'
        ? 'Cannot stage this file. Check integrity, channel and installed versions.'
        : 'This action is unavailable in the current state.');
    }
  }

  return {api, manager};
}

module.exports = {createApi, target};
