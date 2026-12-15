import test from 'node:test';import assert from 'node:assert/strict';
import {encryptNotebook,decryptNotebook} from '../public/privacy.mjs';
test('encrypted notebook roundtrips without plaintext and refuses wrong passwords/tampering',async()=>{
 const privateData=[{amount:500,note:'my secret plan'}];const e=await encryptNotebook(privateData,'a-long-test-passphrase');const serialized=JSON.stringify(e);assert.equal(serialized.includes('my secret plan'),false);assert.equal('amount' in e,false);assert.deepEqual(await decryptNotebook(e,'a-long-test-passphrase'),privateData);await assert.rejects(decryptNotebook(e,'wrong-password'));const c=structuredClone(e);c.ciphertext=(c.ciphertext[0]==='A'?'B':'A')+c.ciphertext.slice(1);await assert.rejects(decryptNotebook(c,'a-long-test-passphrase'));
});
