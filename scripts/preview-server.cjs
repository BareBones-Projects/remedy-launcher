#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {parseArgs} = require('node:util');
const {createApi} = require('../src/api');
const root = path.resolve(__dirname, '../public');
const types = {'.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.svg':'image/svg+xml'};

function resolveAsset(raw) {
  const decoded = decodeURIComponent(raw.split('?')[0]);
  if (!decoded.startsWith('/') || decoded.includes('\\') || decoded.includes('\0') ||
      decoded.split('/').includes('..')) throw Error('Invalid path');
  const abs = path.resolve(root, (decoded === '/' ? '/index.html' : decoded).slice(1));
  if (!abs.startsWith(root + path.sep) || !Object.hasOwn(types, path.extname(abs))) {
    throw Error('Asset outside public directory');
  }
  return abs;
}

function createPreviewServer(options = {}) {
  const {api, manager} = createApi(options);
  const server = http.createServer((req, res) => {
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    if (req.url.startsWith('/api/v1/')) return api(req, res);
    if (!['GET','HEAD'].includes(req.method)) {
      return res.writeHead(405, {Allow: 'GET, HEAD'}).end('Method not allowed');
    }
    let file;
    try {
      file = resolveAsset(req.url);
      if (!fs.lstatSync(file).isFile() || !fs.realpathSync(file).startsWith(fs.realpathSync(root) + path.sep)) {
        throw Error('Invalid asset');
      }
    } catch {
      return res.writeHead(404).end('Not found');
    }
    res.writeHead(200, {'Content-Type': types[path.extname(file)]});
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
  });
  server.once('close', () => manager.close().catch(() => console.error('Could not clean up the transfer cache.')));
  return server;
}

function serve(args = process.argv.slice(2)) {
  const {values} = parseArgs({args, options: Object.fromEntries(
    ['manifest','keys','channel','artifact','port'].map(key => [key, {type: 'string'}])
  )});
  const port = Number(values.port ?? process.env.PORT ?? 8765);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Invalid port');
  const options = {};
  if (values.manifest || values.keys || values.artifact || values.channel) {
    if (!values.manifest || !values.keys) throw Error('Both --manifest and --keys are required');
    options.manifest = JSON.parse(fs.readFileSync(values.manifest, 'utf8'));
    options.keys = JSON.parse(fs.readFileSync(values.keys, 'utf8'));
    options.channel = values.channel || 'stable';
    options.artifactPath = values.artifact;
  }
  const server = createPreviewServer(options);
  server.listen(port, '127.0.0.1', () => console.log('Remedy Launcher http://127.0.0.1:' + server.address().port + '/'));
  for (const event of ['SIGINT','SIGTERM']) process.once(event, () => {
    server.close();
    server.closeAllConnections();
  });
}

if (require.main === module) {
  try { serve(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = {createPreviewServer, resolveAsset, serve};
