import test from 'node:test';import assert from 'node:assert/strict';import {createApp} from '../server/index.mjs';
test('market-only requests, private-field rejection, explicit agent approval and revocation',async()=>{
 let calls=0;const {server}=await createApp({scan:async address=>{calls++;return {address,token:{price:1}};},discovery:async()=>({fresh:[]}),assetProvider:async address=>({address,history:[]})});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const post=(path,b,headers={})=>fetch(base+path,{method:'POST',headers:{Origin:base,'Content-Type':'application/json',...headers},body:JSON.stringify(b)});
 try{
  assert.equal((await post('/api/check',{address:'x',amount:500,note:'secret'})).status,400);assert.equal(calls,0);
  assert.equal((await post('/api/stress-asset',{address:'x',amount:500})).status,400);
  assert.equal((await post('/api/stress-asset',{address:'x'})).status,200);
  assert.equal((await post('/api/check',{address:'x'},{Origin:'https://evil.example'})).status,403);
  const pending=await (await post('/api/agents/request',{name:'My local agent'})).json();assert.ok(pending.pairingSecret);
  const poll=()=>fetch(base+'/api/agents/pair/'+pending.id,{headers:{'X-Pairing-Secret':pending.pairingSecret}}).then(r=>r.json());
  assert.equal((await poll()).status,'needs-owner-approval');
  assert.equal((await post('/api/agents/'+pending.id+'/approve',{}, {Origin:'https://evil.example'})).status,403);
  await post('/api/agents/'+pending.id+'/approve',{});const approved=await poll();assert.equal(approved.scope,'public-market-check:read');
  assert.equal((await post('/api/agent/check',{address:'x'},{Authorization:'Bearer '+approved.token})).status,200);assert.equal(calls,1);
  const list=await (await fetch(base+'/api/agents')).json();assert.equal(list[0].checks,1);assert.equal('token' in list[0],false);assert.equal('pairingSecret' in list[0],false);
  await post('/api/agents/'+pending.id+'/revoke',{});assert.equal((await post('/api/agent/check',{address:'x'},{Authorization:'Bearer '+approved.token})).status,401);
  assert.equal((await fetch(base+'/.env')).status,404);
 }finally{await new Promise(r=>server.close(r));}
});
test('token search and resolution accept public queries, reject private fields and cross-site requests',async()=>{
 const {server}=await createApp({search:async query=>({candidates:[{name:query,coingeckoId:'daydreams'}]}),resolveTokenProvider:async()=>({address:'solana-address',name:'Daydreams',listing:{privateImplementationDetail:true},sources:[]})});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const post=(path,b,origin=base)=>fetch(base+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(b)});
 try{
  const found=await (await post('/api/token-search',{query:'Daydreams'})).json();assert.equal(found.candidates?.[0]?.coingeckoId,'daydreams');
  const resolved=await (await post('/api/token-resolve',{query:'public token'})).json();assert.equal(resolved.address,'solana-address');assert.equal('listing' in resolved,false);
  assert.equal((await post('/api/token-search',{query:'x',amount:100})).status,400);
  assert.equal((await post('/api/token-search',{query:'x'},'https://evil.example')).status,403);
 }finally{await new Promise(r=>server.close(r));}
});
