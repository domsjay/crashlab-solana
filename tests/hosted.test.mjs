import test from 'node:test';import assert from 'node:assert/strict';
import http from 'node:http';
import {createApp} from '../server/index.mjs';
function send(base,path,{method='GET',headers={},body}={}){return new Promise((resolve,reject)=>{const req=http.request(base+path,{method,headers},res=>{let text='';res.on('data',chunk=>text+=chunk);res.on('end',()=>resolve({status:res.statusCode,json:async()=>JSON.parse(text)}));});req.on('error',reject);req.end(body);});}
test('hosted market reads require an allowed HTTPS origin and still reject private amounts',async()=>{
 const {server}=await createApp({hosted:true,allowedHosts:['crashlab.example'],assetProvider:async address=>({address,history:[]})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const post=(body,origin='https://crashlab.example',host='crashlab.example')=>send(base,'/api/stress-asset',{method:'POST',headers:{Host:host,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 try{
  assert.equal((await post({address:'public'})).status,200);
  assert.equal((await post({address:'public'},'https://evil.example')).status,403);
  assert.equal((await post({address:'public'},'http://crashlab.example')).status,403);
  assert.equal((await post({address:'public'},'https://evil.example','evil.example')).status,403);
  assert.equal((await post({address:'public',amount:100})).status,400);
 }finally{await new Promise(r=>server.close(r));}
});
test('the public agent endpoint reads public markets without exposing local pairing state',async()=>{
 const {server,agents}=await createApp({hosted:true,allowedHosts:['crashlab.example'],scan:async address=>({address,token:{price:1}})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const headers={Host:'crashlab.example','Content-Type':'application/json'};
 const post=(path,body)=>send(base,path,{method:'POST',headers,body:JSON.stringify(body)});
 try{
  const status=await (await send(base,'/api/status',{headers})).json();assert.equal(status.deployment?.agentsMode,'public-market-only');
  assert.equal((await post('/api/agent/check',{address:'public'})).status,200);
  assert.equal((await post('/api/agent/check',{address:'public',note:'private'})).status,400);
  assert.equal((await post('/api/agents/request',{name:'No shared pairing'})).status,410);assert.equal(agents.size,0);
  assert.deepEqual(await (await send(base,'/api/agents',{headers})).json(),[]);
 }finally{await new Promise(r=>server.close(r));}
});
