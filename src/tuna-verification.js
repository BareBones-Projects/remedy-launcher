'use strict';
const crypto=require('node:crypto');
const {canonical}=require('./signed-install');
function verifyRemedyBrowser(doc,keys,host,bytes){
 const p=doc?.payload,a=p?.artifact;
 if(!p||p.schema!==1||!['Remedy Browser','Tuna Browser'].includes(p.product)||p.channel!=='stable'||!/^\d+\.\d+\.\d+$/.test(p.version)||p.platform!==host.os||p.arch!==host.arch)throw Error('Invalid Remedy Browser manifest');
 if(!a||!/^[-a-zA-Z0-9._]+$/.test(a.file)||!['.deb','.rpm','.pkg.tar.zst','.dmg'].includes(host.extension)||!a.file.endsWith(host.extension)||!Number.isSafeInteger(a.size)||a.size<1||! /^[a-f0-9]{64}$/.test(a.sha256))throw Error('Invalid artifact');
 if(typeof doc.keyId!=='string'||!Object.hasOwn(keys||{},doc.keyId))throw Error('Untrusted key');
 const key=crypto.createPublicKey(keys[doc.keyId]);
 if(key.asymmetricKeyType!=='ed25519'||typeof doc.signature!=='string'||!crypto.verify(null,Buffer.from(canonical(p)),key,Buffer.from(doc.signature,'base64')))throw Error('Invalid signature');
 if(!Buffer.isBuffer(bytes)||bytes.length!==a.size||crypto.createHash('sha256').update(bytes).digest('hex')!==a.sha256)throw Error('Artifact integrity failure');
 return Object.freeze({...a});
}
module.exports={verifyRemedyBrowser,verifyTuna:verifyRemedyBrowser};
