#!/usr/bin/env node
'use strict';
const {BROWSER_REPO,LAUNCHER_REPO,selectPlatform,releasesEndpoint,fetchBrowserBridge,fetchLatestRelease}=require('./manifest');
const cmd=process.argv[2]||'help';
if(cmd==='serve'){
 try{require('../scripts/preview-server.cjs').serve(process.argv.slice(3));}
 catch(error){console.error(error.message);process.exitCode=1;}
}else if(cmd==='help'){
 console.log('Remedy Launcher alpha CLI\nCommands: help, status, releases-url, latest-release, browser-bridge, serve [--port 8765] [--manifest FILE --keys FILE --channel stable|beta|nightly]\nUse remedy-manage for signed, user-scoped files.');
}else if(cmd==='status'){
 console.log(JSON.stringify({launcher:LAUNCHER_REPO,browser:BROWSER_REPO,platform:selectPlatform(),installerEnabled:false,managedStaging:true,version:require('../package.json').version},null,2));
}else if(cmd==='releases-url'){
 console.log(releasesEndpoint(LAUNCHER_REPO));
}else if(cmd==='latest-release'){
 fetchLatestRelease().then(release=>console.log(JSON.stringify(release,null,2))).catch(error=>{console.error(error.message);process.exitCode=1;});
}else if(cmd==='browser-bridge'){
 fetchBrowserBridge().then(manifest=>console.log(JSON.stringify(manifest,null,2))).catch(error=>{console.error(error.message);process.exitCode=1;});
}else{
 console.error('Unknown command');process.exitCode=2;
}
