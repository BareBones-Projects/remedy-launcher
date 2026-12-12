#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const {parseArgs} = require('node:util');
const {install, rollback, uninstall, readState, defaultRoot} = require('./signed-install');

const [action = 'help', ...args] = process.argv.slice(2);
const usage = 'remedy-manage status | install | update | rollback | uninstall [--manifest FILE --keys FILE --artifact FILE --channel stable|beta|nightly] [--root DIR] [--yes]';

function run() {
  const {values} = parseArgs({args, options: {
    root: {type: 'string'}, yes: {type: 'boolean', default: false},
    manifest: {type: 'string'}, keys: {type: 'string'}, artifact: {type: 'string'},
    channel: {type: 'string', default: 'stable'}
  }});
  const root = values.root || defaultRoot();
  const consent = values.yes;
  switch (action) {
    case 'status': return readState(root);
    case 'rollback': return rollback({root, consent});
    case 'uninstall': return uninstall({root, consent});
    case 'install':
    case 'update': {
      if (!consent) throw Error('Explicit --yes consent required');
      if (!values.manifest || !values.keys || !values.artifact) throw Error(usage);
      const manifest = JSON.parse(fs.readFileSync(values.manifest, 'utf8'));
      const keys = JSON.parse(fs.readFileSync(values.keys, 'utf8'));
      return install({manifest, keys, artifactPath: values.artifact, root,
        channel: values.channel, consent, update: action === 'update'});
    }
    default: throw Error(usage);
  }
}

try {
  console.log(action === 'help' ? usage : JSON.stringify(run(), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
