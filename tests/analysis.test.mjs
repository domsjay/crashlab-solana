import test from 'node:test';
import assert from 'node:assert/strict';
import {assess,compareSnapshots,relativePerformance} from '../public/analysis.mjs';
const snapshot={address:'contract',fetchedAt:new Date().toISOString(),token:{symbol:'TEST',price:1,marketCap:null,fdv:1000000},pool:{address:'pool1',liquidityUsd:100000,price:1,provider:'GeckoTerminal'},crossCheck:{price:1.04},sources:[{provider:'CoinGecko',status:'ok'}]};
test('missing market cap is not replaced with fully diluted value',()=>{const r=assess(snapshot);assert.ok(r.some(x=>x.id==='marketcap'&&x.status==='unknown'));});
test('price discrepancy uses a reference price and never calls it arbitrage',()=>{const r=assess(snapshot).find(x=>x.id==='price');assert.equal(r.value,4);assert.match(r.detail,/different times|different markets/);});
test('private plan flags conditions crossed without returning buy or sell advice',()=>{
 const next=structuredClone(snapshot);next.token.price=.7;next.crossCheck.price=.71;next.pool.liquidityUsd=60000;
 const c=compareSnapshots(snapshot,next,{priceDropPct:20,liquidityDropPct:25,spreadPct:5});
 assert.equal(c.status,'review');assert.equal(c.priceChangePct,-30);assert.equal(c.liquidityChangePct,-40);assert.equal(c.rules.filter(r=>r.status==='crossed').length,2);
});
test('pool change cannot masquerade as liquidity withdrawn',()=>{
 const next=structuredClone(snapshot);next.pool={...next.pool,address:'pool2',liquidityUsd:100};
 const c=compareSnapshots(snapshot,next,{priceDropPct:20,liquidityDropPct:25,spreadPct:5});
 assert.equal(c.liquidityChangePct,null);assert.equal(c.rules.find(r=>r.id==='liquidity').status,'unknown');assert.notEqual(c.status,'within');
});
test('different token is refused and missing liquidity is unknown rather than zero',()=>{
 assert.throws(()=>compareSnapshots(snapshot,{...snapshot,address:'other'},{}));
 const next=structuredClone(snapshot);next.pool.liquidityUsd=null;
 assert.equal(compareSnapshots(snapshot,next,{priceDropPct:20,liquidityDropPct:25,spreadPct:5}).liquidityChangePct,null);
});
test('stale or future-dated rechecks cannot return within-conditions',()=>{
 for(const fetchedAt of [new Date(Date.now()-7200000).toISOString(),new Date(Date.now()+7200000).toISOString(),'invalid']){
 const r=compareSnapshots(snapshot,{...snapshot,fetchedAt},{priceDropPct:20,liquidityDropPct:25,spreadPct:5});assert.equal(r.status,'incomplete');assert.equal(r.dataCurrent,false);}
});
test('same pool from a different data feed requires review of missing comparability',()=>{
 const next=structuredClone(snapshot);next.pool.provider='DexScreener';next.pool.liquidityUsd=100;
 assert.equal(compareSnapshots(snapshot,next,{priceDropPct:20,liquidityDropPct:25,spreadPct:5}).liquidityChangePct,null);
});
test('switching price feeds does not masquerade as a market move',()=>{const before=structuredClone(snapshot),after=structuredClone(snapshot);before.token.priceSource='CoinGecko';after.token.priceSource='DexScreener';after.token.price=.5;const c=compareSnapshots(before,after,{priceDropPct:20,liquidityDropPct:25,spreadPct:200});assert.equal(c.priceChangePct,null);assert.equal(c.rules.find(r=>r.id==='price').status,'unknown');});
test('relative SOL comparison aligns shared observations and rejects insufficient history',()=>{
 const h=[[100000,1],[3700000,1.1],[7300000,1.2]],sol=[[100000,10],[3700000,11],[7300000,11]];
 const r=relativePerformance(h,sol);assert.equal(Math.round(r.tokenPct),20);assert.equal(Math.round(r.solPct),10);assert.ok(Math.abs(r.vsSolPct-9.090909)<.001);assert.equal(relativePerformance([],sol),null);
});
