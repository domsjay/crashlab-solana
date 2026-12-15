import test from 'node:test';import assert from 'node:assert/strict';import {reportMarkup} from '../public/report.mjs';import {assess} from '../public/analysis.mjs';
const snapshot={address:'public-address',fetchedAt:new Date().toISOString(),token:{name:'<script>evil()</script>',symbol:'TEST',price:1,marketCap:null,fdv:40000,priceSource:'CoinGecko'},pool:null,sources:[{provider:'CoinGecko',status:'unavailable',url:'javascript:alert(1)',fetchedAt:new Date().toISOString()}]};
test('report escapes hostile token names, rejects unsafe source links and exposes missing data',()=>{
 const facts=assess(snapshot);const html=reportMarkup(snapshot,facts,null,facts.filter(f=>f.status==='unknown').length);
 assert.equal(html.includes('<script>'),false);assert.equal(html.includes('href="javascript:'),false);assert.ok(html.includes('&lt;script&gt;'));assert.ok(html.includes('Market cap is not verified'));assert.ok(html.includes('Not enough shared history'));
});
test('a failed chart request explains the rate limit instead of suggesting a short token history',()=>{
 const s={...structuredClone(snapshot),history:[],sources:[{provider:'CoinGecko',status:'unavailable',httpStatus:429,url:'https://api.coingecko.com/api/v3/coins/daydreams/market_chart',fetchedAt:new Date().toISOString()}]};
 const html=reportMarkup(s,assess(s),null,1);assert.match(html,/History request was rate limited/);assert.doesNotMatch(html,/History is limited\./);
});
test('stale provider price shows visible warning and no certification',()=>{
 const s=structuredClone(snapshot);s.token.updatedAt=new Date(Date.now()-7200000).toISOString();const html=reportMarkup(s,assess(s),null,4);assert.match(html,/older snapshot/);assert.match(html,/not a current trading price/);
});
