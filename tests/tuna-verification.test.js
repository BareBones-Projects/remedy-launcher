const test=require('node:test');const assert=require('node:assert/strict');const crypto=require('node:crypto');const {canonical}=require('../src/signed-install');const {verifyRemedyBrowser}=require('../src/tuna-verification');
test('accepts signed matching bytes and rejects tampering and wrong format',()=>{const {publicKey,privateKey}=crypto.generateKeyPairSync('ed25519');const bytes=Buffer.from('fixture');const payload={schema:1,product:'Remedy Browser',platform:'linux',arch:'x64',channel:'stable',version:'0.10.0',artifact:{file:'tuna.deb',size:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}};const doc={payload,keyId:'test',signature:crypto.sign(null,Buffer.from(canonical(payload)),privateKey).toString('base64')};const keys={test:publicKey.export({type:'spki',format:'pem'})};const host={os:'linux',arch:'x64',extension:'.deb'};assert.equal(verifyRemedyBrowser(doc,keys,host,bytes).file,'tuna.deb');assert.throws(()=>verifyRemedyBrowser(doc,keys,host,Buffer.from('tampered')));assert.throws(()=>verifyRemedyBrowser(doc,keys,{...host,extension:'.rpm'},bytes));assert.throws(()=>verifyRemedyBrowser(doc,{},host,bytes));});
test('legacy and Remedy signed product names are accepted without changing signature bytes',()=>{
 const {publicKey,privateKey}=crypto.generateKeyPairSync('ed25519'),bytes=Buffer.from('fixture');
 const keys={test:publicKey.export({type:'spki',format:'pem'})},host={os:'linux',arch:'x64',extension:'.deb'};
 for(const product of ['Tuna Browser','Remedy Browser','Other Browser']){
  const payload={schema:1,product,platform:'linux',arch:'x64',channel:'stable',version:'0.11.0',artifact:{file:'browser.deb',size:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}};
  const doc={payload,keyId:'test',signature:crypto.sign(null,Buffer.from(canonical(payload)),privateKey).toString('base64')};
  if(product==='Other Browser')assert.throws(()=>verifyRemedyBrowser(doc,keys,host,bytes));else assert.equal(verifyRemedyBrowser(doc,keys,host,bytes).file,'browser.deb');
 }
});
