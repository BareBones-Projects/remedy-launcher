'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Shared theme includes navigation, search, catalog, and legal link',()=>{
 const html=read('public/index.html');
 for(const view of ['home','library','updates','repositories','extensions','tools','themes','settings'])assert.ok(html.includes('data-view="'+view+'"'),'view missing: '+view);
 for(const id of ['globalSearch','catalogGroups','viewTitle','notice','openFiles','folder','filelist','ticket','settingsPanel','notifications'])assert.ok(html.includes('id="'+id+'"'),'missing '+id);
 assert.match(html,/aria-live="polite"/);
 assert.match(html,/https:\/\/github.com\/BareBones-Projects\/legal-page/);
 assert.match(html,/type="module" src="\.\/app.js"/);
});
test('theme is responsive with shared monochrome tokens and reduced-motion support',()=>{
 const css=read('public/style.css');
 const shared=read('public/themes/shared-ui.css');assert.match(shared,/--primary:#DFFF00/);assert.match(shared,/--bg:#101010/);
 for(const token of ['.download-dock','.catalog-card','@media(max-width:540px)','prefers-reduced-motion'])assert.ok(css.includes(token),'missing '+token);
 assert.ok(fs.statSync(path.join(root,'public/assets/remedy-mark.svg')).size>200);
 assert.ok(fs.statSync(path.join(root,'public/assets/hero-landscape.svg')).size>200);
});
test('preview never claims installed versions or native updater support',()=>{
 const html=read('public/index.html'),app=read('public/app.js');
 assert.doesNotMatch(html,/Installed v\d/);
 assert.doesNotMatch(app,/Installed v\d/);
 assert.match(html,/id="downloadPanel"/);
 assert.match(html,/It never runs the file/);
 assert.match(app,/noopener noreferrer/);
});
test('shared palette, original modal, notification panel and managed inventory are connected',()=>{
 const html=read('public/index.html'),app=read('public/app.js'),transfers=read('public/transfers.mjs');
 for(const id of ['productDialog','themeToggle','downloadPopover','notificationRows','installedRows'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(app,/dialog.showModal\(\)/);assert.match(app,/localStorage.setItem/);
 assert.match(transfers,/call\('\/downloads'\)/);assert.match(transfers,/call\('\/installation'\)/);
 assert.match(transfers,/state.previous/);assert.match(transfers,/remedy-download-start/);
 assert.match(html,/not all applications on your system/);
 assert.match(read('public/themes/shared-ui.css'),/--primary:#DFFF00/);
});
