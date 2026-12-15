import test from 'node:test';
import assert from 'node:assert/strict';
const diagnostics=await import('../public/coverage.mjs').catch(()=>({}));
const diagnose=(...args)=>{assert.equal(typeof diagnostics.diagnoseHistory,'function','History diagnostics must be implemented');return diagnostics.diagnoseHistory(...args);};
const DAY=86400000,now=Date.UTC(2026,11,15,12);
const history=Array.from({length:9},(_,i)=>[Date.UTC(2026,11,5+i,23),100+i]);
test('a failed unrelated source cannot hide usable CoinGecko chart history',()=>{
 const r=diagnose({history,sources:[{url:'/coins/solana/contract/x',status:'unavailable',httpStatus:429},{url:'/coins/daydreams/market_chart',status:'ok'}]},{now});
 assert.equal(r.canReplay,true);assert.equal(r.consecutiveMoves,8);assert.equal(r.completeDays,9);
});
test('chart rate limits and authorization failures are not called short token history',()=>{
 for(const [status,code] of [[429,'rate_limited'],[401,'access_required'],[403,'access_required'],[502,'provider_unavailable']]){
  const r=diagnose({history:[],sources:[{url:'/coins/daydreams/market_chart',status:'unavailable',httpStatus:status}]},{now});assert.equal(r.code,code);assert.equal(r.canReplay,false);assert.ok(r.nextStep);
 }
});
test('missing dates, partial current day and invalid prices do not create returns',()=>{
 const r=diagnose({history:[...history.slice(0,3),[now,20],[now+DAY,30],[Date.UTC(2026,11,10),0],[Date.UTC(2026,11,14),120]]},{now});
 assert.equal(r.completeDays,4);assert.equal(r.consecutiveMoves,2);assert.equal(r.code,'short_history');
});
test('a stale but long chart cannot be presented as a current replay',()=>{
 const r=diagnose({history:history.map(([at,p])=>[at-30*DAY,p]),sources:[]},{now});assert.equal(r.code,'stale_history');assert.equal(r.canReplay,false);
});
