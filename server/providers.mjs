import {createHash} from 'node:crypto';
import {relativePerformance} from '../public/analysis.mjs';
export const BONK='DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
export const JUP='JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';
export const SOL='So11111111111111111111111111111111111111112';
export function addressOf(input){
 const value=String(input||'').trim();
 if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value))throw Error('Paste a Solana token Contract Address (32–44 characters). Names and wallet addresses cannot be resolved as tokens.');
 // Base58 length must decode to one public key. This checks format, not token existence.
 let n=0n;for(const ch of value)n=n*58n+BigInt('123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.indexOf(ch));
 let bytes=0;while(n){bytes++;n>>=8n;}bytes+=(value.match(/^1*/)?.[0].length||0);if(bytes!==32)throw Error('This Contract Address does not decode to a Solana public key.');return value;
}
const positive=value=>{if(value===null||value===undefined||value==='')return null;const n=Number(value);return Number.isFinite(n)&&n>0?n:null;};
const finite=value=>{if(value===null||value===undefined||value==='')return null;const n=Number(value);return Number.isFinite(n)?n:null;};
const cache=new Map(),pending=new Map();
const cgKey=()=>process.env.COINGECKO_API_KEY||process.env.COINGECKO_DEMO_API_KEY;
function config(provider,path){
 const key=cgKey(),pro=process.env.COINGECKO_KEY_TYPE==='pro';
 if(provider==='CoinGecko')return {url:'https://'+(key&&pro?'pro-api':'api')+'.coingecko.com/api/v3'+path,headers:key?{[pro?'x-cg-pro-api-key':'x-cg-demo-api-key']:key}:{}};
 if(provider==='GeckoTerminal')return {url:'https://api.geckoterminal.com/api/v2'+path,headers:{}};
 return {url:'https://api.dexscreener.com'+path,headers:{}};
}
export async function source(provider,path,ttl=60000){
 const {url,headers}=config(provider,path);const key=provider+':'+url;const c=cache.get(key);
 if(c&&Date.now()-c.at<(c.value.status==='ok'?ttl:Math.min(ttl,60000)))return {...c.value,cached:true,cacheAgeSeconds:Math.round((Date.now()-c.at)/1000)};
 if(pending.has(key))return pending.get(key);
 const promise=(async()=>{
  try{
   const r=await fetch(url,{headers:{Accept:'application/json',...headers},signal:AbortSignal.timeout(18000)});
   const fetchedAt=new Date().toISOString();
   if(!r.ok){const value={provider,url,status:'unavailable',httpStatus:r.status,fetchedAt,...(r.status===429?{retryAt:new Date(Date.now()+Math.max(60,Math.min(600,Number(r.headers.get('retry-after'))||60))*1000).toISOString()}:{}),error:r.status===404?'Not listed by this source.':r.status===429?'Provider rate limit reached. Try again after a minute or configure your own CoinGecko Demo key.':'Provider returned HTTP '+r.status};cache.set(key,{at:Date.now(),value});return value;}
   const data=await r.json();const value={provider,url,status:'ok',httpStatus:r.status,fetchedAt,data,cached:false};
   if(cache.size>240)cache.delete(cache.keys().next().value);cache.set(key,{at:Date.now(),value});return value;
  }catch{return {provider,url,status:'unavailable',fetchedAt:new Date().toISOString(),error:'Provider could not be reached within the time limit.'};}
 })();pending.set(key,promise);try{return await promise;}finally{pending.delete(key);}
}
const provenance=s=>{const {data,...rest}=s;return rest;};
async function onchain(path,ttl){return source(cgKey()?'CoinGecko':'GeckoTerminal',cgKey()?'/onchain'+path:path,ttl);}
export function normalizeDexPairs(data,address){
 return (Array.isArray(data)?data:[]).filter(p=>p.chainId==='solana'&&p.baseToken?.address===address).map(p=>({address:p.pairAddress,dex:p.dexId,name:p.baseToken.symbol+' / '+p.quoteToken?.symbol,price:positive(p.priceUsd),liquidityUsd:positive(p.liquidity?.usd),volume24h:finite(p.volume?.h24),change24h:finite(p.priceChange?.h24),marketCap:positive(p.marketCap),fdv:positive(p.fdv),createdAt:p.pairCreatedAt?new Date(p.pairCreatedAt).toISOString():null,provider:'DexScreener',token:{name:p.baseToken.name,symbol:p.baseToken.symbol},buys24h:finite(p.txns?.h24?.buys),sells24h:finite(p.txns?.h24?.sells)}));
}
export function normalizeGeckoPools(data,address){
 return (data?.data||[]).flatMap(p=>{
  const a=p.attributes||{},base=p.relationships?.base_token?.data?.id,quote=p.relationships?.quote_token?.data?.id;
  if(base!=='solana_'+address&&quote!=='solana_'+address)return [];
  const isBase=base==='solana_'+address;
  return [{address:a.address,dex:p.relationships?.dex?.data?.id,name:a.name,price:positive(isBase?a.base_token_price_usd:a.quote_token_price_usd),liquidityUsd:positive(a.reserve_in_usd),volume24h:finite(a.volume_usd?.h24),change24h:isBase?finite(a.price_change_percentage?.h24):null,marketCap:isBase?positive(a.market_cap_usd):null,fdv:isBase?positive(a.fdv_usd):null,createdAt:a.pool_created_at,provider:cgKey()?'CoinGecko':'GeckoTerminal',isBase,buys24h:finite(a.transactions?.h24?.buys),sells24h:finite(a.transactions?.h24?.sells)}];
 });
}
const stripData=arr=>arr.map(provenance);
function coinLink(input){
 const value=String(input||'').trim();if(!/^https?:/i.test(value))return null;
 let u;try{u=new URL(value);}catch{throw Error('Use a valid CoinGecko coin page link.');}
 const match=u.pathname.match(/^\/[a-z]{2}(?:-[a-z]{2})?\/coins\/([a-z0-9-]+)\/?$/);
 if(u.protocol!=='https:'||!['coingecko.com','www.coingecko.com'].includes(u.hostname)||u.port||u.username||u.password||!match)throw Error('Use an https://www.coingecko.com/en/coins/… page link or a Solana Contract Address.');
 return match[1];
}
function providerError(s,message){const error=Error(s?.httpStatus===429?'CoinGecko paused this request. Wait a minute before trying again.':message);error.status=s?.httpStatus===429?429:502;error.sources=s?[provenance(s)]:[];return error;}
export async function resolveToken(input,{request=source}={}){
 const id=coinLink(input);
 if(!id)return {address:addressOf(input),sources:[]};
 const listing=await request('CoinGecko','/coins/'+encodeURIComponent(id)+'?localization=false&tickers=false&community_data=false&developer_data=false',300000);
 if(listing.status!=='ok')throw providerError(listing,'CoinGecko could not resolve this page. Check the link or retry shortly.');
 const address=listing.data?.platforms?.solana;if(!address)throw Error('This CoinGecko listing has no Solana Contract Address. Choose a token deployed on Solana.');
 return {address:addressOf(address),name:listing.data.name,symbol:listing.data.symbol?.toUpperCase(),coingeckoId:listing.data.id,listing:listing.data,sources:[provenance(listing)]};
}
export async function searchTokens(input,{request=source}={}){
 const query=String(input||'').trim();if(query.length<2||query.length>240)throw Error('Enter at least two characters, a CoinGecko link or a Contract Address.');
 if(/^https?:/i.test(query)||/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(query)){
  const resolved=await resolveToken(query,{request});const {listing,...candidate}=resolved;
  return {candidates:[candidate],sources:resolved.sources};
 }
 const s=await request('CoinGecko','/search?query='+encodeURIComponent(query),300000);
 if(s.status!=='ok')throw providerError(s,'CoinGecko search is unavailable. Try a Contract Address directly.');
 return {candidates:(s.data?.coins||[]).filter(c=>/^[a-z0-9-]+$/.test(c.id)).slice(0,8).map(c=>({name:c.name,symbol:c.symbol,coingeckoId:c.id,rank:c.market_cap_rank||null})),sources:[provenance(s)],notice:'Search spans CoinGecko. Selecting a result verifies whether its listing has a Solana Contract Address. A name match is not a safety check.'};
}
export async function stressAsset(input,{request=source}={}){
 const resolved=await resolveToken(input,{request}),address=resolved.address;
 const known={[SOL]:'solana',[BONK]:'bonk',[JUP]:'jupiter-exchange-solana'};
 if(known[address]){
  const [detail,history]=await Promise.all([request('CoinGecko','/coins/markets?vs_currency=usd&ids=solana,bonk,jupiter-exchange-solana&sparkline=false',60000),request('CoinGecko','/coins/'+known[address]+'/market_chart?vs_currency=usd&days=30',300000)]);
  const t=detail.data?.find(t=>t.id===known[address]),fallback=address===SOL?{name:'Solana',symbol:'SOL'}:address===BONK?{name:'Bonk',symbol:'BONK'}:{name:'Jupiter',symbol:'JUP'};
  return {address,symbol:t?.symbol?.toUpperCase()||fallback.symbol,name:t?.name||fallback.name,price:positive(t?.current_price),marketCap:positive(t?.market_cap),priceSource:'CoinGecko',marketCapSource:'CoinGecko',updatedAt:t?.last_updated||null,history:history.status==='ok'?history.data.prices||[]:[],historySource:history.status==='ok'?'CoinGecko · up to 30 days':'CoinGecko history unavailable',fetchedAt:new Date().toISOString(),sources:stripData([detail,history]),notice:'Known SOL/BONK/JUP Contract Address mapped by the pinned registry. Native SOL uses wrapped SOL for identity. Not a security audit.'};
 }
 const listing=resolved.listing?{provider:'CoinGecko',status:'ok',data:resolved.listing,...resolved.sources[0]}:await request('CoinGecko','/coins/solana/contract/'+address,300000);
 const matched=listing.status==='ok'&&listing.data?.platforms?.solana===address,d=matched?listing.data:null;
 if(d&&/^[a-z0-9-]+$/.test(d.id)){
  const chart=await request('CoinGecko','/coins/'+encodeURIComponent(d.id)+'/market_chart?vs_currency=usd&days=30',300000);
  return {address,name:d.name,symbol:String(d.symbol).toUpperCase(),coingeckoId:d.id,identityMatched:true,price:positive(d.market_data?.current_price?.usd),marketCap:positive(d.market_data?.market_cap?.usd),priceSource:'CoinGecko',marketCapSource:'CoinGecko',updatedAt:d.market_data?.last_updated||d.last_updated,history:chart.status==='ok'?chart.data?.prices||[]:[],historySource:'CoinGecko · up to 30 days',fetchedAt:new Date().toISOString(),sources:stripData([listing,chart]),notice:'CoinGecko listing confirms this Solana Contract Address. Market history is not a security audit.'};
 }
 // Pool history is explicitly separate from listed CoinGecko history; no duplicate 7-day or SOL benchmark fetch.
 const feed=cgKey()?'CoinGecko':'GeckoTerminal',prefix=cgKey()?'/onchain':'';
 const [token,poolResult,dexResult]=await Promise.all([request(feed,prefix+'/networks/solana/tokens/'+address,60000),request(feed,prefix+'/networks/solana/tokens/'+address+'/pools',60000),request('DexScreener','/token-pairs/v1/solana/'+address,60000)]);
 const attr=token.data?.data?.attributes?.address===address?token.data.data.attributes:null;
 const pools=normalizeGeckoPools(poolResult.data,address).filter(p=>p.isBase).sort((a,b)=>(b.liquidityUsd||0)-(a.liquidityUsd||0)),dex=normalizeDexPairs(dexResult.data,address).sort((a,b)=>(b.liquidityUsd||0)-(a.liquidityUsd||0))[0],pool=pools[0];
 const sources=stripData([listing,token,poolResult,dexResult]);let history=[];
 if(pool){const chart=await request(feed,prefix+'/networks/solana/pools/'+pool.address+'/ohlcv/day?aggregate=1&limit=31&currency=usd&token=base',300000);sources.push(provenance(chart));history=(chart.data?.data?.attributes?.ohlcv_list||[]).map(row=>[row[0]*1000+86400000-1,row[4]]).reverse();}
 if(!attr&&!dex)throw providerError(listing,'No token market was returned. Check the Contract Address or retry the unavailable sources.');
 return {address,name:attr?.name||dex.token.name,symbol:String(attr?.symbol||dex.token.symbol).toUpperCase(),identityMatched:false,price:positive(attr?.price_usd)||dex?.price||null,marketCap:positive(attr?.market_cap_usd)||dex?.marketCap||null,marketCapSource:positive(attr?.market_cap_usd)?feed:dex?.marketCap?'DexScreener (reported)':null,priceSource:positive(attr?.price_usd)?feed:'DexScreener',updatedAt:null,history,historySource:pool?feed+' · selected pool daily closes':'No pool history returned',poolAddress:pool?.address||null,fetchedAt:new Date().toISOString(),sources,notice:listing.httpStatus===404?'Not found in CoinGecko listings. Using the labelled pool feed; coverage can be short.':'CoinGecko listing lookup was unavailable or did not match. Using the labelled pool feed; listing status is unknown.'};
}
export async function scanToken(input,{poolAddress,request=source}={}){
 const address=addressOf(input);if(poolAddress)addressOf(poolAddress);
 const chain=(path,ttl)=>request(cgKey()?'CoinGecko':'GeckoTerminal',(cgKey()?'/onchain':'')+path,ttl);
 const [listing,tokenResult,poolsResult,dexResult]=await Promise.all([
  request('CoinGecko','/coins/solana/contract/'+address,300000),
  chain('/networks/solana/tokens/'+address,60000),
  chain('/networks/solana/tokens/'+address+'/pools',60000),
  request('DexScreener','/token-pairs/v1/solana/'+address,60000)
 ]);
 const identity=listing.status==='ok'&&listing.data?.platforms?.solana===address;
 const d=identity?listing.data:null;const a=tokenResult.status==='ok'&&tokenResult.data?.data?.attributes?.address===address?tokenResult.data.data.attributes:null;
 const geckoPools=normalizeGeckoPools(poolsResult.data,address),dexPools=normalizeDexPairs(dexResult.data,address);
 const pools=new Map();for(const p of [...dexPools,...geckoPools])if(p.address)pools.set(p.address,p);
 const sorted=[...pools.values()].sort((a,b)=>(b.liquidityUsd||0)-(a.liquidityUsd||0));
 const pool=poolAddress?sorted.find(p=>p.address===poolAddress)||{address:poolAddress,price:null,liquidityUsd:null,provider:null,unavailable:true}:sorted[0]||null;
 const name=d?.name||a?.name||dexPools[0]?.token?.name;
 const symbol=d?.symbol||a?.symbol||dexPools[0]?.token?.symbol;
 const price=positive(d?.market_data?.current_price?.usd)||positive(a?.price_usd)||pool?.price||dexPools[0]?.price;
 if(!name||!price){const error=Error('No usable token market data was returned for this Contract Address. It may be unindexed, not a token, or the providers may be unavailable.');error.status=404;error.sources=stripData([listing,tokenResult,poolsResult,dexResult]);throw error;}
 const cgId=d?.id||a?.coingecko_coin_id;let history=[],historyLabel=null,historySources=[],benchmark=[];
 const work=[request('CoinGecko','/coins/solana/market_chart?vs_currency=usd&days=30',300000)];
 if(cgId&&/^[a-z0-9-]+$/.test(cgId))work.push(request('CoinGecko','/coins/'+encodeURIComponent(cgId)+'/market_chart?vs_currency=usd&days=30',300000));
 else if(pool&&!pool.unavailable&&geckoPools.some(p=>p.address===pool.address&&p.isBase))work.push(chain('/networks/solana/pools/'+pool.address+'/ohlcv/day?aggregate=1&limit=31&currency=usd&token=base',300000));
 const charts=await Promise.all(work);benchmark=charts[0].data?.prices||[];
 if(charts[1]?.status==='ok'){
  if(charts[1].data.prices){history=charts[1].data.prices;historyLabel='CoinGecko · up to 30 days';}
  else{history=(charts[1].data.data?.attributes?.ohlcv_list||[]).map(row=>[row[0]*1000+86400000-1,row[4]]).reverse();historyLabel=(cgKey()?'CoinGecko':'GeckoTerminal')+' · selected pool daily closes';}
 }historySources=stripData(charts);
 const dex=dexPools.find(p=>p.address===pool?.address)||dexPools.sort((a,b)=>(b.liquidityUsd||0)-(a.liquidityUsd||0))[0];
 const primaryPriceSource=positive(d?.market_data?.current_price?.usd)?'CoinGecko':positive(a?.price_usd)?(cgKey()?'CoinGecko':'GeckoTerminal'):pool?.provider||'DexScreener';
 const token={name,symbol:symbol.toUpperCase(),price,marketCap:positive(d?.market_data?.market_cap?.usd)||positive(a?.market_cap_usd)||null,fdv:positive(d?.market_data?.fully_diluted_valuation?.usd)||positive(a?.fdv_usd)||pool?.fdv||null,marketCapSource:positive(d?.market_data?.market_cap?.usd)?'CoinGecko':positive(a?.market_cap_usd)?(cgKey()?'CoinGecko':'GeckoTerminal'):null,priceSource:primaryPriceSource,updatedAt:d?.market_data?.last_updated||d?.last_updated||null,change24h:finite(d?.market_data?.price_change_percentage_24h)??pool?.change24h??null};
 const sources=stripData([listing,tokenResult,poolsResult,dexResult]).concat(historySources);
 const result={version:'0.2.0',address,fetchedAt:new Date().toISOString(),token,identity:{matched:identity,coingeckoId:cgId||null},pool,pools:sorted,crossCheck:dex&&primaryPriceSource!=='DexScreener'?{price:dex.price,poolAddress:dex.address,provider:'DexScreener',samePool:dex.address===pool?.address}:null,history,historyLabel,benchmark:relativePerformance(history,benchmark),sources,limits:['Market-data check only. No contract audit, holder analysis, sell simulation or trade execution.','Provider fetch time does not establish when the underlying pool last updated.','Pool liquidity is not locked liquidity or a quoted exit amount.','Your amount, conditions and notes are evaluated only in your browser.']};
 result.id=createHash('sha256').update(JSON.stringify(result)).digest('hex').slice(0,20);return result;
}
export async function discover(){
 const profiles=await source('DexScreener','/token-profiles/latest/v1',120000);
 const addresses=[...new Set((profiles.data||[]).filter(x=>x.chainId==='solana').map(x=>x.tokenAddress).filter(a=>/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)))].slice(0,6);
 const [pairs,market]=await Promise.all([addresses.length?source('DexScreener','/tokens/v1/solana/'+addresses.join(','),60000):Promise.resolve({data:[],provider:'DexScreener',status:'unavailable'}),source('CoinGecko','/coins/markets?vs_currency=usd&ids=solana,bonk,jupiter-exchange-solana&sparkline=false',60000)]);
 const refs=(Array.isArray(market.data)?market.data:[]).map(t=>({name:t.name,symbol:t.symbol.toUpperCase(),address:t.id==='bonk'?BONK:t.id==='jupiter-exchange-solana'?JUP:null,price:t.current_price,marketCap:t.market_cap,change24h:t.price_change_percentage_24h,updatedAt:t.last_updated,provider:'CoinGecko',reference:t.id==='solana'}));
 const fresh=addresses.flatMap(address=>{const p=normalizeDexPairs(pairs.data,address).sort((a,b)=>(b.liquidityUsd||0)-(a.liquidityUsd||0))[0];return p?[{address,name:p.token.name,symbol:p.token.symbol.toUpperCase(),price:p.price,marketCap:p.marketCap,fdv:p.fdv,liquidityUsd:p.liquidityUsd,change24h:p.change24h,provider:'DexScreener'}]:[];});
 return {fetchedAt:new Date().toISOString(),references:refs,fresh,sources:stripData([profiles,pairs,market]),notice:'Latest DexScreener profiles may be paid/promotional. This is discovery, not a ranking, recommendation or safety check.'};
}
