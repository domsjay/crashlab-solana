import test from 'node:test';import assert from 'node:assert/strict';
import {dailyCloses,correlation,stressPortfolio,amountFreeSummary} from '../public/stress.mjs';
import * as stress from '../public/stress.mjs';
const DAY=86400000,first=Math.floor(Date.now()/DAY)-9;
const history=prices=>prices.map((p,i)=>[(first+i)*DAY+23*3600000,p]);
const position=(symbol,prices,amount=100)=>({amount,asset:{address:symbol,symbol,history:history(prices),historySource:'test'}});
test('reducing a position recomputes the worst shared day and keeps released dollars as hypothetical cash',()=>{
 assert.equal(typeof stress.compareAmounts,'function','Local position comparison must exist');
 const report=stressPortfolio([position('A',[100,50,50,50,50,50,50,50,50],200),position('B',[100,100,20,20,20,20,20,20,20],100)]);
 const r=stress.compareAmounts(report,[0,100]);assert.equal(r.cash,200);assert.equal(r.loss,80);assert.equal(r.endingValue,220);assert.equal(r.day,(first+2)*DAY);
 assert.throws(()=>stress.compareAmounts(report,[201,100]));
});
test('daily closes choose last observed price, discard partial current day and never fill missing days',()=>{const t=Date.now();const closes=dailyCloses([[t,50],[(first+1)*DAY,2],[first*DAY,1],[first*DAY+3600000,1.5]]);assert.equal(closes.size,2);assert.equal(closes.get(first).price,1.5);});
test('stale prices block a current replay even when many historical dates overlap',()=>{const p=position('OLD',[100,80,80,80,80,80,80,80,80]);p.asset.history=p.asset.history.map(([at,v])=>[at-30*DAY,v]);const r=stressPortfolio([p]);assert.equal(r.worst,null);assert.equal(r.coverage.diagnostics[0].code,'stale_history');});
test('same-day portfolio loss is weighted and contributions sum exactly',()=>{
 const a=position('A',[100,100,100,100,50,50,50,50,50],200),b=position('B',[100,100,100,100,120,120,120,120,120],100);
 const r=stressPortfolio([a,b]);assert.equal(r.coverage.sharedDailyMoves,8);assert.equal(r.worst.dollarChange,-80);assert.equal(r.worst.endingValue,220);assert.equal(r.contributions.reduce((sum,c)=>sum+c.dollarChange,0),-80);assert.equal(r.largestLoss.symbol,'A');
});
test('not enough shared history stays unavailable; synthetic scenario remains labelled separately',()=>{const r=stressPortfolio([position('NEW',[1,2,1])],{shockPct:-50});assert.equal(r.worst,null);assert.equal(r.coverage.complete,false);assert.equal(r.scenario.endingValue,50);assert.equal(r.samples.length,0);});
test('individual worst days are not incorrectly combined into a fictional shared day',()=>{
 const r=stressPortfolio([position('A',[100,50,50,50,50,50,50,50,50]),position('B',[100,100,50,50,50,50,50,50,50])]);assert.equal(r.worst.dollarChange,-50);
});
test('correlation refuses tiny or constant samples',()=>{assert.equal(correlation([1,2],[1,2]),null);assert.equal(correlation(Array(8).fill(1),Array(8).fill(2)),null);assert.ok(Math.abs(correlation([1,2,3,4,5,6,7,8],[2,4,6,8,10,12,14,16])-1)<1e-10);});
test('duplicate assets, invalid amounts and impossible shocks are rejected',()=>{const a=position('A',[1,2]);for(const amount of [0,-1,'100',Infinity,NaN])assert.throws(()=>stressPortfolio([{...a,amount}]));assert.throws(()=>stressPortfolio([a,a]));assert.throws(()=>stressPortfolio([a],{shockPct:-101}));});
test('amount-free summary uses an allowlist and excludes amounts, weights and arbitrary private fields',()=>{const report=stressPortfolio([position('A',[10,9,10,9,8,7,9,10,11],137.41)]);report.note='private secret';const s=amountFreeSummary(report),raw=JSON.stringify(s);assert.equal(raw.includes('137.41'),false);assert.equal(raw.includes('private secret'),false);assert.equal('contributions' in s,false);assert.equal('total' in s,false);assert.deepEqual(s.assets,['A']);assert.ok(s.privacy.includes('not anonymous'));});
