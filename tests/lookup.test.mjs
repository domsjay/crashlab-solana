import test from 'node:test';import assert from 'node:assert/strict';
import * as p from '../server/providers.mjs';
const D='GMzuntWYJLpNuCizrSR7ZXggiMdDzTNiEmSNHHunpump';
test('CoinGecko links resolve to exact Solana Contract Addresses and reject wrong-chain listings',async()=>{
 assert.equal(typeof p.resolveToken,'function','CoinGecko token resolution must exist');
 const request=async(provider,path)=>({provider,url:path,status:'ok',data:{id:'daydreams',name:'Daydreams',symbol:'dreams',platforms:{solana:D},market_data:{current_price:{usd:.0025}}}});
 assert.equal((await p.resolveToken('https://www.coingecko.com/en/coins/daydreams',{request})).address,D);
 await assert.rejects(()=>p.resolveToken('https://evil.example/en/coins/daydreams',{request}));
 await assert.rejects(()=>p.resolveToken('https://www.coingecko.com/en/coins/ethereum',{request:async()=>({status:'ok',data:{id:'ethereum',platforms:{}}})}),/Solana/);
});
test('Daydreams stress lookup requests one chart without redundant benchmark or seven-day chart',async()=>{
 const paths=[];
 const request=async(provider,path)=>{paths.push(path);return {provider,url:'https://api.coingecko.com/api/v3'+path,status:'ok',data:path.includes('market_chart')?{prices:[[1797000000000,.0025]]}:{id:'daydreams',name:'Daydreams',symbol:'dreams',platforms:{solana:D},market_data:{current_price:{usd:.0025},market_cap:{usd:2000000}}}};};
 const asset=await p.stressAsset(D,{request});
 assert.equal(asset.name,'Daydreams');assert.equal(asset.price,.0025);assert.equal(asset.marketCap,2000000);assert.equal(asset.history.length,1);
 assert.equal(paths.filter(x=>x.includes('market_chart')).length,1);assert.ok(paths.some(x=>x.includes('/coins/daydreams/market_chart?vs_currency=usd&days=30')));assert.equal(paths.some(x=>x.includes('days=7')||x.includes('/pools')),false);
});
test('CoinGecko search gives explicit candidates rather than silently resolving an ambiguous ticker',async()=>{
 assert.equal(typeof p.searchTokens,'function','Search must return selectable candidates');
 const r=await p.searchTokens('DREAMS',{request:async()=>({status:'ok',data:{coins:[{id:'daydreams',name:'Daydreams',symbol:'DREAMS',market_cap_rank:500},{id:'other-dreams',name:'Other',symbol:'DREAMS'}]}})});
 assert.equal(r.candidates.length,2);assert.equal(r.candidates[0].coingeckoId,'daydreams');assert.equal(r.candidates[0].address,undefined);
});
test('the token-detail screen uses the same 30-day charts as the portfolio screen',async()=>{
 const paths=[];
 const request=async(provider,path)=>{paths.push(path);return {provider,url:'https://example.test'+path,status:'ok',data:path.includes('/contract/')?{id:'daydreams',name:'Daydreams',symbol:'dreams',platforms:{solana:D},market_data:{current_price:{usd:.0025}}}:path.includes('market_chart')?{prices:[[1797000000000,.0025],[1797003600000,.0026]]}:provider==='DexScreener'?[]:{data:[]}};};
 const r=await p.scanToken(D,{request});assert.equal(r.history.length,2);assert.equal(r.historyLabel,'CoinGecko · up to 30 days');assert.equal(paths.some(path=>path.includes('days=7')),false);assert.equal(paths.filter(path=>path.includes('market_chart')).length,2);
});
test('a known token can replay available history when its current market request is limited',async()=>{
 const r=await p.stressAsset(p.SOL,{request:async(provider,path)=>({provider,url:path,status:path.includes('/markets?')?'unavailable':'ok',httpStatus:path.includes('/markets?')?429:200,data:path.includes('market_chart')?{prices:[[1797000000000,50]]}:undefined})});assert.equal(r.history.length,1);assert.equal(r.price,null);assert.equal(r.symbol,'SOL');
});
