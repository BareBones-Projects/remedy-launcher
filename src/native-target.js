'use strict';
function nativeTarget(platform,arch,id='',like=''){
 if(!['x64','arm64'].includes(arch))throw Error('Unsupported architecture');
 if(platform==='darwin')return {os:'macos',arch,extension:'.dmg'};
 if(platform!=='linux'||arch!=='x64')throw Error('Native target not released for host');
 const ids=[id,...like.split(/\s+/)];
 const extension=ids.some(x=>['arch','omarchy'].includes(x))?'.pkg.tar.zst':ids.some(x=>['fedora'].includes(x))?'.rpm':ids.some(x=>['debian','ubuntu','kali','linuxmint'].includes(x))?'.deb':null;
 if(!extension)throw Error('Unsupported distribution');
 return {os:'linux',arch,extension};
}
module.exports={nativeTarget};
