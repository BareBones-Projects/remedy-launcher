'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const {setTimeout: delay} = require('node:timers/promises');
const {selectPlatform} = require('../src/manifest');
const {Downloads} = require('../src/downloads');
const {createPreviewServer} = require('../scripts/preview-server.cjs');
const {canonical, sha256, readState, install, rollback} = require('../src/signed-install');

function fixture(t) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'remedy-integration-'));
  t.after(() => fs.rmSync(tmp, {recursive:true, force:true}));
  const root = path.join(tmp, 'managed');
  const {publicKey,privateKey} = crypto.generateKeyPairSync('ed25519');
  const keys = {test: publicKey.export({type:'spki',format:'pem'})};
  const {os:platform, arch} = selectPlatform();
  const bytes = Buffer.alloc(131072, 118);
  const file = 'remedy.bin';
  const artifactPath = path.join(tmp,file);
  fs.writeFileSync(artifactPath, bytes);
  const config = (version = 'v1.0.0', channel = 'stable') => {
    const payload = {schema:1,product:'Remedy Launcher',version,platform,arch,channel,
      artifact:{file,sha256:sha256(bytes),size:bytes.length}};
    const signature = crypto.sign(null,Buffer.from(canonical(payload)),privateKey).toString('base64');
    return {keys,root,manifest:{payload,keyId:'test',signature}};
  };
  return {tmp,root,bytes,config,artifactPath};
}

async function until(result) {
  for (let n=0; n<400; n++) {
    if (await result()) return;
    await delay(10);
  }
  assert.fail('Timed out waiting for transfer');
}

async function serve(t, options) {
  const server = createPreviewServer(options);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  const origin = 'http://127.0.0.1:'+server.address().port;
  const get = (route,opts)=>fetch(origin+'/api/v1'+route,opts);
  const {token} = await (await get('/session')).json();
  const post = (route,headers={},body)=>get(route,{
    method:'POST',headers:{origin,'x-remedy-session':token,...headers},body
  });
  return {get,post};
}

test('official flat logo matches the supplied white master',()=>{
  assert.equal(sha256(fs.readFileSync(path.join(__dirname,'../public/assets/remedy-mark.svg'))),
    'ae675c578eb843e60b3c79dda5ab8fc3a485e44f06140a57723eff2301bc9798');
});

test('GET API is local, reports the catalog and offers only reference files by default',async t=>{
  const {get,post} = await serve(t, {root:fixture(t).root});
  const health = await (await get('/health')).json();
  assert.equal(health.version,require('../package.json').version);
  assert.equal((await (await get('/repositories')).json()).items.length,13);
  assert.deepEqual((await (await get('/auth/providers')).json()).configured,[]);
  assert.equal((await get('/session',{headers:{origin:'https://outside.example'}})).status,403);
  assert.equal((await get('/unknown')).status,404);
  assert.equal((await post('/support/tickets')).status,501);
  assert.equal((await post('/downloads/other/start')).status,404);
  assert.equal((await post('/downloads/catalog/start',{},'arbitrary input')).status,400);
  const {items} = await (await get('/downloads')).json();
  assert.deepEqual(items.map(i=>i.id),['catalog','guide','api']);
  assert.equal((await get('/downloads/catalog/file')).status,409);
  assert.equal((await post('/downloads/catalog/start')).status,202);
  await until(async ()=>(await (await get('/downloads')).json()).items[0].status==='ready');
  const file = await get('/downloads/catalog/file');
  assert.match(file.headers.get('content-disposition'),/remedy-catalog\.json/);
  assert.equal(sha256(Buffer.from(await file.arrayBuffer())),items[0].sha256);
  assert.equal((await post('/downloads/catalog/install',{'x-remedy-consent':'install'})).status,409);
});

test('signature, origin, session and explicit install confirmation gate the full API path',async t=>{
  const f = fixture(t);
  const {get,post} = await serve(t,{...f.config(),artifactPath:f.artifactPath});
  const action = '/downloads/release/start';
  assert.equal((await get(action,{method:'POST'})).status,403);
  assert.equal((await post(action,{origin:'https://bad.example'})).status,403);
  assert.equal((await post(action,{'x-remedy-session':'wrong'})).status,403);
  assert.equal((await post(action)).status,202);
  assert.equal((await post(action)).status,409);
  await until(async ()=>(await (await get('/downloads')).json()).items[0].status==='ready');
  assert.equal((await post('/downloads/release/install')).status,403);
  assert.equal(readState(f.root).active,null);
  const stage = await post('/downloads/release/install',{'x-remedy-consent':'install'});
  assert.equal(stage.status,200);
  assert.equal((await stage.json()).active,readState(f.root).active);
  assert.equal((await (await get('/installation')).json()).active,readState(f.root).active);
  assert.deepEqual(fs.readFileSync(path.join(f.root,'versions',readState(f.root).active,'remedy.bin')),f.bytes);
});

test('queue pauses, resumes with an exact HTTP range, cancels and cleans its cache',async t=>{
  const f = fixture(t);
  const requests = [];
  const request = async (url, options) => {
    requests.push([url, options.headers.Range]);
    if (!options.headers.Range) {
      const stream = new ReadableStream({start(ctrl) {ctrl.enqueue(f.bytes.subarray(0,65536));}});
      return new Response(stream);
    }
    return new Response(f.bytes.subarray(65536),{status:206,headers:{'Content-Range':'bytes 65536-131071/131072'}});
  };
  const jobs = new Downloads({...f.config(),request});
  t.after(()=>jobs.close());
  jobs.command('release','start');
  jobs.command('guide','start');
  jobs.command('api','start');
  jobs.command('api','cancel');
  assert.equal(jobs.list().find(i=>i.id==='guide').status,'queued');
  await until(()=>jobs.list()[0].received===65536 && fs.statSync(path.join(jobs.jobs.get('release').dir,'.partial'),{throwIfNoEntry:false})?.size===65536);
  jobs.command('release','pause');
  await until(()=>jobs.list()[0].status==='paused');
  jobs.command('release','resume');
  await until(()=>jobs.list()[0].status==='ready');
  assert.equal(requests[1][1],'bytes=65536-');
  assert.equal(requests[0][0],'https://github.com/BareBones-Projects/remedy-launcher/releases/download/v1.0.0/remedy.bin');
  assert.equal(jobs.list().find(i=>i.id==='guide').status,'ready');
  assert.equal(jobs.list().find(i=>i.id==='api').status,'cancelled');
  fs.appendFileSync(jobs.ready('release').path,'x');
  assert.throws(()=>jobs.stage('release', true),/integrity/);
  await jobs.close();
  assert.equal(fs.existsSync(jobs.temp),false);
});

test('unapproved redirects, truncated, oversized and tampered files fail, followed by a clean retry',async t=>{
  const f = fixture(t);
  const responses = [
    new Response(null,{status:302,headers:{location:'https://not-github.invalid/x'}}),
    new Response(f.bytes.subarray(1)),new Response(Buffer.alloc(f.bytes.length+1)),
    new Response(Buffer.alloc(f.bytes.length)),new Response(f.bytes)
  ];
  const jobs = new Downloads({...f.config(),request:async()=>responses.shift()});
  t.after(()=>jobs.close());
  for (let i=0;i<5;i++) {
    jobs.command('release',i?'retry':'start');
    await jobs.worker;
    if (i===4) assert.equal(jobs.list()[0].status,'ready');
    else {
      assert.equal(jobs.list()[0].status,'failed');
      assert.equal(jobs.list()[0].received,0);
      assert.throws(()=>jobs.ready('release'));
      assert.deepEqual(fs.readdirSync(jobs.temp),[]);
    }
  }
});

test('running cancellation removes partial files and unblocks the next job',async t=>{
  const f = fixture(t);
  const jobs = new Downloads({...f.config(),request:async()=>new Response(new ReadableStream({start(ctrl){ctrl.enqueue(f.bytes.subarray(0,10));}}))});
  t.after(()=>jobs.close());
  jobs.command('release','start');
  jobs.command('catalog','start');
  await until(()=>jobs.list()[0].received===10);
  jobs.command('release','cancel');
  await until(()=>jobs.list()[1].status==='ready');
  assert.equal(jobs.list()[0].status,'cancelled');
  assert.equal(jobs.list()[0].received,0);
});

test('reject forged manifest and unselected channel before any download',t=>{
  const f=fixture(t);
  const config=f.config();
  config.manifest.payload.version='9.0.0';
  assert.throws(()=>new Downloads(config),/signature/);
  assert.throws(()=>new Downloads(f.config('2.0.0','nightly')),/channel/);
});

test('reject downgrades, channel changes, concurrent writes and unsafe rollback receipts',t=>{
  const f=fixture(t);
  const stage=(v,c)=>install({...f.config(v,c),artifactPath:f.artifactPath,consent:true});
  const one=stage('1.2.0');
  assert.throws(()=>stage('1.1.9'),/rollback/);
  assert.throws(()=>stage('2.0.0','nightly'),/channel/);
  fs.mkdirSync(path.join(f.root,'.install.lock'));
  assert.throws(()=>stage('1.10.0'),/EEXIST/);
  fs.rmdirSync(path.join(f.root,'.install.lock'));
  const two=stage('1.10.0');
  const receipt=path.join(f.root,'versions',one.active,'receipt.json');
  const r=JSON.parse(fs.readFileSync(receipt,'utf8'));
  r.payload.artifact.file='../other';
  fs.writeFileSync(receipt,JSON.stringify(r));
  assert.throws(()=>rollback({root:f.root,consent:true}),/metadata/);
  assert.equal(readState(f.root).active,two.active);
});

test('API rate limit applies to writes only',async t=>{
  const {post,get}=await serve(t,{root:fixture(t).root});
  for(let i=0;i<60;i++) assert.equal((await post('/downloads/catalog/resume')).status,409);
  assert.equal((await post('/downloads/catalog/start')).status,429);
  assert.equal((await get('/downloads')).status,200);
});

test('CLI handles consent and an isolated local install, status and removal',t=>{
  const {spawnSync}=require('node:child_process');
  const f=fixture(t);
  const cfg=f.config();
  const manifest=path.join(f.tmp,'manifest.json'),keys=path.join(f.tmp,'public.json');
  fs.writeFileSync(manifest,JSON.stringify(cfg.manifest));
  fs.writeFileSync(keys,JSON.stringify(cfg.keys));
  const run=(...args)=>spawnSync(process.execPath,[require.resolve('../src/manage-cli.js'),...args,'--root',f.root],{encoding:'utf8'});
  const flags=['--manifest',manifest,'--keys',keys,'--artifact',f.artifactPath];
  assert.match(run('install',...flags).stderr,/consent/);
  assert.equal(fs.existsSync(f.root),false);
  assert.equal(run('install',...flags,'--yes').status,0);
  assert.equal(JSON.parse(run('status').stdout).active,readState(f.root).active);
  assert.equal(JSON.parse(run('uninstall','--yes').stdout).uninstalled,true);
  assert.equal(readState(f.root).active,null);
});

test('symlinked managed store never receives release files',{skip:process.platform==='win32'},t=>{
  const f=fixture(t);
  const target=path.join(f.tmp,'outside');
  fs.mkdirSync(target);
  fs.mkdirSync(f.root);
  fs.symlinkSync(target,path.join(f.root,'versions'));
  assert.throws(()=>install({...f.config(),artifactPath:f.artifactPath,consent:true}),/Symlink/);
  assert.deepEqual(fs.readdirSync(target),[]);
});
