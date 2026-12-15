import {writeFile} from 'node:fs/promises';
import {stressPortfolio,compareAmounts} from '../public/stress.mjs';
import {sizeForLoss} from '../public/sizing.mjs';
const target=new URL(process.argv[2]||'http://127.0.0.1:4318');
if(target.protocol!=='https:'&&!(target.protocol==='http:'&&['127.0.0.1','localhost'].includes(target.hostname)))throw Error('Use an HTTPS deployment or localhost.');
const base=target.origin,addresses=['GMzuntWYJLpNuCizrSR7ZXggiMdDzTNiEmSNHHunpump','So11111111111111111111111111111111111111112'];
const assets=[];
for(const address of addresses){
 const response=await fetch(base+'/api/stress-asset',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({address})});
 const asset=await response.json();if(!response.ok)throw Error(asset.error);assets.push(asset);
}
const report=stressPortfolio(assets.map(asset=>({asset,amount:100})));
const sized=report.coverage.complete?sizeForLoss(report.contributions,Math.max(0,-report.worst.dollarChange),20):null;
const comparison=sized?compareAmounts(report,sized.amounts.map(v=>Math.floor(v*100)/100)):null;
const example={purpose:'Explicit $100-per-token public-data example; not actual holdings or a recommendation.',origin:base,createdAt:new Date().toISOString(),assets,report,comparison};
const output=new URL('../examples/daydreams-live-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json',import.meta.url);
await writeFile(output,JSON.stringify(example,null,2),{flag:'wx'});
console.log(JSON.stringify({file:output.pathname,coverage:report.coverage.complete,sharedMoves:report.coverage.sharedDailyMoves,loss:report.worst?.dollarChange,comparisonLoss:comparison?.loss,sources:assets.map(a=>({symbol:a.symbol,points:a.history.length,sources:a.sources.map(s=>({provider:s.provider,status:s.status,httpStatus:s.httpStatus}))}))},null,2));
if(!report.coverage.complete)process.exitCode=1;
