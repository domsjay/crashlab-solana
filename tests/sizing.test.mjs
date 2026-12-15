import test from 'node:test';import assert from 'node:assert/strict';
const m=await import('../public/sizing.mjs').catch(()=>({}));
test('loss budget scales every position equally and retains the rest as hypothetical cash',()=>{
 assert.equal(typeof m.sizeForLoss,'function','Loss-budget sizing must exist');
 const r=m.sizeForLoss([{amount:200},{amount:100}],60,30);
 assert.equal(r.scale,.5);assert.deepEqual(r.amounts,[100,50]);assert.equal(r.cash,150);assert.equal(r.sampleLoss,30);
});
test('sizing never increases the mix or divides by a zero observed loss',()=>{
 assert.equal(typeof m.sizeForLoss,'function');assert.equal(m.sizeForLoss([{amount:100}],0,20).scale,1);
 assert.equal(m.sizeForLoss([{amount:100}],10,50).cash,0);assert.equal(m.sizeForLoss([{amount:100}],20,0).cash,100);
 for(const args of [[[{amount:100}],NaN,20],[[{amount:-1}],20,10],[[{amount:100}],20,-1]])assert.throws(()=>m.sizeForLoss(...args));
});
