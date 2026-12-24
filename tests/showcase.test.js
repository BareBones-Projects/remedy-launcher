'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const {showcase} = require('../scripts/showcase.cjs');
const {version} = require('../package.json');
const catalog = require('../config/ecosystem.json');

test('standalone showcase embeds the exact mark, version and working internal links', () => {
  const html = showcase();
  assert.ok(html.includes(version));
  assert.ok(html.includes(fs.readFileSync(require.resolve('../public/themes/shared-ui.css'),'utf8')));
  assert.doesNotMatch(html, /__(MARK|CATALOG|VERSION|SHARED_CSS|NIGHT_LIGHT)__|<script src|fetch\s*\(/);
  const mark = html.match(/data:image\/svg\+xml;base64,([^"]+)/)[1];
  assert.deepEqual(Buffer.from(mark, 'base64'), fs.readFileSync(require.resolve('../public/assets/remedy-mark.svg')));
  for (const [, id] of html.matchAll(/(?:href="#|aria-controls=")([^"]+)"/g)) {
    assert.ok(html.includes('id="' + id + '"'), 'Broken target ' + id);
  }
});

test('showcase searches and exports real catalog data without a server', async () => {
  const html = showcase();
  const downloads = [];
  class Item {
    children = [];
    value = '';
    hidden = false;
    append(...items) { this.children.push(...items); }
    replaceChildren() { this.children = []; }
    setAttribute(name,value) { this[name] = value; }
    getAttribute(name) { return this[name]; }
    click() { downloads.push(this); }
  }
  const ids = new Map([...html.matchAll(/ id="([^"]+)"/g)].map(([,id]) => [id,new Item()]));
  const buttons = [...html.matchAll(/aria-controls="([^"]+)"/g)].map(([,id]) => {
    const button = new Item();
    button.nextElementSibling = new Item();
    button.setAttribute('aria-controls', id);
    return button;
  });
  const document = {
    getElementById: id => ids.get(id), createElement: () => new Item(),
    querySelectorAll: () => buttons, querySelector: () => ({getContext() {}})
  };
  vm.runInNewContext(html.match(/<script>([\s\S]+)<\/script>/)[1], {
    document, Blob, URL: {createObjectURL: blob => blob},
    ResizeObserver: class {observe() {}}, setTimeout() {}
  });
  assert.deepEqual(ids.get('matches').children.map(x=>x.href),catalog.items.map(x=>x.url));
  ids.get('search').value = ' rEmEdY bRoWsEr ';
  ids.get('search').oninput();
  assert.equal(ids.get('matches').children.length,1);
  buttons[1].onclick();
  assert.equal(ids.get('browse').hidden,true);
  assert.equal(ids.get('download').hidden,false);
  ids.get('export').onclick();
  assert.deepEqual(JSON.parse(await downloads[0].href.text()),catalog);
  buttons[2].onclick();
  assert.equal(ids.get('stage').hidden,false);
  buttons[0].onclick();
  assert.equal(ids.get('browse').hidden,false);
});
