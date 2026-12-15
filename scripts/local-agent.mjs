// Working local read-only client example. It is not a language model.
// Usage: node scripts/local-agent.mjs <Solana-token-Contract-Address>
const base='http://127.0.0.1:'+(process.env.PORT||4318),address=process.argv[2];
if(!address){console.error('Supply a Solana token Contract Address.');process.exit(1);}
const response=await fetch(base+'/api/agents/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'CrashLab local example client'})});
const pairing=await response.json();if(!response.ok)throw Error(pairing.error);
// Pairing and bearer credentials live only in process memory. Never print them.
console.log('Open '+base+'/#agents and approve "CrashLab local example client" to grant public-market reads. This is a deterministic HTTP client, not an AI model.');
let token;
for(let i=0;i<60;i++){
 await new Promise(r=>setTimeout(r,5000));
 const r=await fetch(base+'/api/agents/pair/'+pairing.id,{headers:{'X-Pairing-Secret':pairing.pairingSecret}});if(!r.ok)throw Error('Pairing rejected or expired.');
 const status=await r.json();if(status.status==='approved'){token=status.token;break;}
}
if(!token)throw Error('Owner approval not received within five minutes.');
const r=await fetch(base+'/api/agent/check',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({address})});
const s=await r.json();if(!r.ok)throw Error(s.error);
console.log(JSON.stringify({contractAddress:s.address,token:s.token,pool:s.pool,benchmark:s.benchmark,limitations:s.limits},null,2));
console.log('Finished. Revoke this example client from Connect agent when done.');
