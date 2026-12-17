'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

function showcase() {
  const mark = fs.readFileSync(path.join(root, 'public/assets/remedy-mark.svg')).toString('base64');
  const source = fs.readFileSync(path.join(root, 'showcase/index.html'), 'utf8');
  const catalog = JSON.stringify(require('../config/ecosystem.json')).replaceAll('<', '\\u003c');
  const shared = fs.readFileSync(path.join(root, 'public/themes/shared-ui.css'), 'utf8');
  const night = fs.readFileSync(path.join(root, 'public/themes/night-light.js'), 'utf8');
  return source.replace('__SHARED_CSS__', () => shared).replace('__NIGHT_LIGHT__', () => night).replaceAll('__MARK__', 'data:image/svg+xml;base64,' + mark)
    .replaceAll('__VERSION__', require('../package.json').version)
    .replace('__CATALOG__', () => catalog);
}

if (require.main === module) {
  const dir = path.join(root, 'dist/remedy-launcher');
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'index.html'), showcase());
  console.log('Built dist/remedy-launcher/index.html');
}
module.exports = {showcase};
