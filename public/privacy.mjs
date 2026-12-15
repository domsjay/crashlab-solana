const base64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unbase64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function keyFor(passphrase,salt){
 if(typeof passphrase!=='string'||passphrase.length<10)throw Error('Use a passphrase of at least 10 characters.');
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(passphrase),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function encryptNotebook(data,passphrase){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await keyFor(passphrase,salt);
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(data)));
 return {version:1,kdf:'PBKDF2-SHA256',iterations:310000,salt:base64(salt),iv:base64(iv),ciphertext:base64(ciphertext)};
}
export async function decryptNotebook(envelope,passphrase){
 if(envelope.version!==1||envelope.kdf!=='PBKDF2-SHA256'||envelope.iterations!==310000)throw Error('Unsupported notebook format');
 const key=await keyFor(passphrase,unbase64(envelope.salt));
 try{const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:unbase64(envelope.iv)},key,unbase64(envelope.ciphertext));const parsed=JSON.parse(new TextDecoder().decode(data));if(!Array.isArray(parsed))throw Error();return parsed;}catch{throw Error('Could not unlock. Check your passphrase or notebook file.');}
}
