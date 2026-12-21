#!/usr/bin/env node
'use strict';
const {spawn}=require('node:child_process');
const {createPreviewServer}=require('./preview-server.cjs');
if(process.platform!=='linux')throw Error('Linux desktop entry only');
const server=createPreviewServer();
server.on('error',e=>{console.error(e.message);process.exitCode=1;});
server.listen(0,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port+'/';
 console.log(url);
 const child=spawn('xdg-open',[url],{stdio:'ignore'});
 child.on('error',()=>console.error('Open the printed URL manually.'));
});
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{server.close();server.closeAllConnections();});
