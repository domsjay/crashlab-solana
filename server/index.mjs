import http from 'node:http';import {readFile} from 'node:fs/promises';import {fileURLToPath,pathToFileURL} from 'node:url';import {resolve,join} from 'node:path';import {randomBytes,timingSafeEqual} from 'node:crypto';
import {scanToken,discover,stressAsset,searchTokens,resolveToken} from './providers.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
export async function createApp({scan=scanToken,discovery=discover,assetProvider=stressAsset,search=searchTokens,resolveTokenProvider=resolveToken,hosted=false,allowedHosts=[]}={}){
 const agents=new Map();let scans=0;const recent=new Map();
 const hosts=new Set([...allowedHosts,process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL,process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean));
 if(process.env.CRASHLAB_PUBLIC_ORIGIN){const u=new URL(process.env.CRASHLAB_PUBLIC_ORIGIN);if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash)throw Error('CRASHLAB_PUBLIC_ORIGIN must be an HTTPS origin.');hosts.add(u.host);}
 const handler=async(req,res)=>{
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self';script-src 'self';style-src 'self';img-src 'self' data:;connect-src 'self';base-uri 'none';frame-ancestors 'none';form-action 'self'"};
  const json=(status,body)=>{res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));};
  const fail=(status,message)=>{const e=Error(message);e.status=status;throw e;};
  try{
   const host=req.headers.host||'';
   if(hosted?!hosts.has(host):!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))return json(403,{error:'This host is not configured for CrashLab.'});
   const origin=(hosted?'https://':'http://')+host,url=new URL(req.url,origin),path=url.pathname;
   const sameOrigin=req.headers.origin===origin&&req.headers['sec-fetch-site']!=='cross-site';
   const body=async allowed=>{if(!req.headers['content-type']?.startsWith('application/json'))fail(415,'JSON is required.');let s='';for await(const chunk of req){s+=chunk;if(Buffer.byteLength(s)>4096)fail(413,'Request too large.');}let b;try{b=JSON.parse(s);}catch{fail(400,'Invalid JSON.');}if(!b||Array.isArray(b)||typeof b!=='object'||Object.keys(b).some(k=>!allowed.includes(k)))fail(400,'Only public market fields are accepted. Amounts, notes and private conditions must stay in your browser.');return b;};
   const originRequired=()=>{if(!sameOrigin)fail(403,'Open this CrashLab site to use this action.');};
   const limited=()=>{const now=Date.now(),client=hosted?String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim(): 'local';for(const [key,times]of recent)if(!times.length||times.at(-1)<now-60000)recent.delete(key);const times=recent.get(client)||[];while(times[0]<now-60000)times.shift();if(times.length>=25||scans>=3||(!recent.has(client)&&recent.size>=1000))fail(429,'Too many checks at once. Wait a minute and try again.');times.push(now);recent.set(client,times);};
   for(const [id,a]of agents)if(Date.now()-a.created>3600000)agents.delete(id);
   if(req.method==='GET'&&path==='/api/status')return json(200,{version:'0.4.1',track:'Trading & Financial Markets',deployment:{hosted,agentsMode:hosted?'public-market-only':'local-owner-approval'},privacy:{serverStoresPlans:false,thirdPartyAnalytics:false,marketAddressesSentToProviders:true},coinGecko:{keyConfigured:Boolean(process.env.COINGECKO_API_KEY||process.env.COINGECKO_DEMO_API_KEY),onchainProvider:process.env.COINGECKO_API_KEY||process.env.COINGECKO_DEMO_API_KEY?'CoinGecko':'GeckoTerminal (public onchain feed)'},agents:[...agents.values()].filter(a=>a.approved).length});
   if(hosted&&path.startsWith('/api/agents')){
    if(req.method==='GET'&&path==='/api/agents')return json(200,[]);
    return json(410,{error:'This public demo has stateless public market reads, not shared agent pairing. Read /agent.md.'});
   }
   if(req.method==='POST'&&(path==='/api/token-search'||path==='/api/token-resolve')){
    originRequired();const {query}=await body(['query']);if(typeof query!=='string'||query.length>240)fail(400,'Enter a public token name, CoinGecko link or Contract Address.');limited();scans++;
    try{if(path==='/api/token-search')return json(200,await search(query));const {listing,...token}=await resolveTokenProvider(query);return json(200,token);}finally{scans--;}
   }
   if(req.method==='GET'&&path==='/api/discover'){limited();scans++;try{return json(200,await discovery());}finally{scans--;}}
   if(req.method==='POST'&&path==='/api/stress-asset'){
    originRequired();const {address}=await body(['address']);limited();scans++;
    try{return json(200,await assetProvider(address));}finally{scans--;}
   }
   if(req.method==='POST'&&(path==='/api/check'||path==='/api/agent/check')){
    let agent;
    if(path==='/api/check')originRequired();else if(!hosted){const bearer=req.headers.authorization?.replace(/^Bearer /,'');agent=[...agents.values()].find(a=>a.approved&&equal(a.token,bearer));if(!agent)fail(401,'An approved, unexpired agent credential is required.');}
    const b=await body(['address','poolAddress']);limited();scans++;let result;
    try{result=await scan(b.address,{poolAddress:b.poolAddress});}finally{scans--;}
    if(agent){agent.lastCheckAt=new Date().toISOString();agent.checks++;agent.lastAddress=result.address;}
    return json(200,result);
   }
   if(req.method==='GET'&&path==='/api/agents')return json(200,[...agents.values()].map(({id,name,approved,created,lastCheckAt,checks,lastAddress})=>({id,name,approved,createdAt:new Date(created).toISOString(),lastCheckAt,checks,lastAddress})));
   if(req.method==='POST'&&path==='/api/agents/request'){
    if(req.headers.origin&&!sameOrigin)fail(403,'Cross-site registration refused.');
    const {name}=await body(['name']);if(typeof name!=='string'||name.trim().length<2||name.length>60)fail(400,'Agent name must be 2–60 characters.');if(agents.size>=12)fail(429,'Too many pending agents. Remove one or wait for expiry.');
    const id=randomBytes(12).toString('hex'),secret=randomBytes(32).toString('hex');agents.set(id,{id,name:name.trim(),pairingSecret:secret,created:Date.now(),approved:false,token:null,checks:0,lastCheckAt:null});
    return json(202,{id,pairingSecret:secret,status:'needs-owner-approval',expiresInSeconds:3600,next:'Ask the owner to approve your exact name in Connect agent. Poll GET /api/agents/pair/'+id+' using X-Pairing-Secret header. Keep all credentials secret.'});
   }
   const pair=path.match(/^\/api\/agents\/pair\/([a-f0-9]{24})$/);
   if(req.method==='GET'&&pair){const a=agents.get(pair[1]);if(!a||!equal(req.headers['x-pairing-secret'],a.pairingSecret))fail(401,'Pairing request not found or secret invalid.');return json(200,a.approved?{status:'approved',token:a.token,scope:'public-market-check:read',expiresAt:new Date(a.created+3600000).toISOString()}:{status:'needs-owner-approval'});}
   const approval=path.match(/^\/api\/agents\/([a-f0-9]{24})\/(approve|revoke)$/);
   if(req.method==='POST'&&approval){originRequired();const a=agents.get(approval[1]);if(!a)fail(404,'Agent request expired or not found.');await body([]);if(approval[2]==='approve'){a.approved=true;a.token=a.token||randomBytes(32).toString('hex');return json(200,{status:'approved'});}agents.delete(a.id);return json(200,{status:'revoked'});}
   const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/styles.css':['styles.css','text/css'],'/analysis.mjs':['analysis.mjs','text/javascript'],'/report.mjs':['report.mjs','text/javascript'],'/stress.mjs':['stress.mjs','text/javascript'],'/stress-ui.mjs':['stress-ui.mjs','text/javascript'],'/coverage.mjs':['coverage.mjs','text/javascript'],'/sizing.mjs':['sizing.mjs','text/javascript'],'/token-picker.mjs':['token-picker.mjs','text/javascript'],'/privacy.mjs':['privacy.mjs','text/javascript'],'/agent.md':['agent.md','text/plain']};
   files['/workbench.css']=['workbench.css','text/css'];files['/icon.svg']=['icon.svg','image/svg+xml'];
   if(req.method==='GET'&&files[path]){const [file,type]=files[path];const data=await readFile(join(root,'public',file));res.writeHead(200,{...headers,'Content-Type':type+'; charset=utf-8'});return res.end(data);}
   return json(404,{error:'Page not found.'});
  }catch(error){return json(error.status||502,{error:error.message,sources:error.sources});}
 };const server=http.createServer(handler);return {server,agents,handler};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const {server}=await createApp();server.listen(Number(process.env.PORT||4318),'127.0.0.1',()=>console.log('CrashLab private trade desk: http://127.0.0.1:'+(process.env.PORT||4318)));}
