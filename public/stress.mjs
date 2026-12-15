import {diagnoseHistory} from './coverage.mjs';
const DAY=86400000;
export function dailyCloses(history){
 const sorted=(history||[]).filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&typeof p[1]==='number'&&Number.isFinite(p[1])&&p[1]>0).sort((a,b)=>a[0]-b[0]);
 const days=new Map();const today=Math.floor(Date.now()/DAY);
 for(const [timestamp,price]of sorted){const day=Math.floor(timestamp/DAY);if(day<today)days.set(day,{timestamp,price});}
 return days;
}
export function correlation(a,b){
 if(a.length!==b.length||a.length<8)return null;
 const avg=v=>v.reduce((sum,n)=>sum+n,0)/v.length;const ma=avg(a),mb=avg(b);let covariance=0,va=0,vb=0;
 for(let i=0;i<a.length;i++){covariance+=(a[i]-ma)*(b[i]-mb);va+=(a[i]-ma)**2;vb+=(b[i]-mb)**2;}
 return va>0&&vb>0?Math.max(-1,Math.min(1,covariance/Math.sqrt(va*vb))):null;
}
export function stressPortfolio(positions,{shockPct=-30}={}){
 if(!Array.isArray(positions)||!positions.length||positions.length>5)throw Error('Add one to five tokens to your hypothetical mix.');
 if(typeof shockPct!=='number'||!Number.isFinite(shockPct)||shockPct>0||shockPct< -100)throw Error('Choose a drop between 0% and 100%.');
 if(new Set(positions.map(p=>p.asset.address)).size!==positions.length)throw Error('Use one row per Contract Address. Combine duplicate amounts.');
 for(const p of positions)if(typeof p.amount!=='number'||!Number.isFinite(p.amount)||p.amount<=0||p.amount>1e9)throw Error('Enter a positive dollar amount for every token (maximum $1 billion per row).');
 const total=positions.reduce((sum,p)=>sum+p.amount,0);
 const prepared=positions.map(p=>({...p,closes:dailyCloses(p.asset.history)}));
 const common=[...prepared[0].closes.keys()].filter(day=>prepared.every(p=>p.closes.has(day))).sort((a,b)=>a-b);
 const samples=[];
 for(let i=1;i<common.length;i++){
  const day=common[i],before=common[i-1];if(day-before!==1)continue;
  const observed=prepared.map(p=>p.closes.get(day).timestamp),previous=prepared.map(p=>p.closes.get(before).timestamp);
  // Compare closes sampled within 90 minutes; missing dates are never interpolated.
  if(Math.max(...observed)-Math.min(...observed)>5400000||Math.max(...previous)-Math.min(...previous)>5400000)continue;
  const changes=prepared.map(p=>p.closes.get(day).price/p.closes.get(before).price-1);
  const dollarChange=changes.reduce((sum,change,j)=>sum+change*prepared[j].amount,0);
  samples.push({day:day*DAY,from:before*DAY,changes,dollarChange,changePct:dollarChange/total*100});
 }
 const diagnostics=positions.map(p=>({address:p.asset.address,symbol:p.asset.symbol,...diagnoseHistory(p.asset)}));
 const enough=samples.length>=7&&diagnostics.every(d=>d.canReplay);
 const worst=enough?samples.reduce((a,b)=>a.dollarChange<b.dollarChange?a:b):null;
 const best=enough?samples.reduce((a,b)=>a.dollarChange>b.dollarChange?a:b):null;
 const correlations=[];
 if(enough)for(let i=0;i<prepared.length;i++)for(let j=i+1;j<prepared.length;j++){
  const r=correlation(samples.map(s=>s.changes[i]),samples.map(s=>s.changes[j]));
  correlations.push({left:prepared[i].asset.symbol,right:prepared[j].asset.symbol,value:r,observations:samples.length});
 }
 const contributions=prepared.map((p,i)=>({address:p.asset.address,symbol:p.asset.symbol,amount:p.amount,weightPct:p.amount/total*100,changePct:worst?worst.changes[i]*100:null,dollarChange:worst?worst.changes[i]*p.amount:null,availableDays:p.closes.size,historySource:p.asset.historySource}));
 const largestLoss=worst?[...contributions].sort((a,b)=>a.dollarChange-b.dollarChange)[0]:null;
 return {version:'0.4.0',total,assets:positions.length,coverage:{complete:enough,sharedDailyMoves:samples.length,from:samples[0]?.from??null,to:samples.at(-1)?.day??null,diagnostics,excluded:diagnostics.filter(d=>!d.canReplay).map(d=>d.symbol)},worst:worst?{...worst,endingValue:total+worst.dollarChange}:null,best:best?{day:best.day,dollarChange:best.dollarChange,changePct:best.changePct}:null,contributions,largestLoss,correlations,scenario:{shockPct,dollarChange:total*shockPct/100,endingValue:total*(1+shockPct/100)},samples:enough?samples:[],methodology:'Historical one-day scenarios apply each token’s observed daily return on the same UTC date to today’s entered dollar mix. The weights reset for each scenario. This is not a continuous backtest, executable P&L, maximum possible loss, forecast or probability. At least seven shared daily moves required; today’s partial day and missing dates are excluded. Fees, slippage, liquidity changes, taxes and token failure are excluded. Listed assets have up to 30 days of CoinGecko history; unlisted assets may have shorter pool history.'};
}
export function compareAmounts(report,amounts){
 if(!report.coverage.complete||!report.samples.length)throw Error('Load a complete historical replay first.');
 if(!Array.isArray(amounts)||amounts.length!==report.contributions.length||amounts.some((v,i)=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>report.contributions[i].amount))throw Error('Use an amount from zero up to the original amount for each token.');
 const crypto=amounts.reduce((sum,n)=>sum+n,0),cash=report.total-crypto;
 const samples=report.samples.map(s=>({...s,dollarChange:s.changes.reduce((sum,c,i)=>sum+c*amounts[i],0)}));
 const worst=samples.reduce((a,b)=>a.dollarChange<b.dollarChange?a:b);
 return {amounts,cash,crypto,total:report.total,loss:Math.max(0,-worst.dollarChange),dollarChange:worst.dollarChange,day:worst.day,endingValue:report.total+worst.dollarChange,samples};
}
export function amountFreeSummary(report){
 return {
  title:'CrashLab historical scenario summary — dollar amounts omitted',
  assets:report.contributions.map(c=>c.symbol),
  sharedDailyMoves:report.coverage.sharedDailyMoves,
  period:{from:report.coverage.from,to:report.coverage.to},
  worstObserved:report.worst?{day:report.worst.day,changePct:report.worst.changePct}:null,
  relationships:report.correlations.map(c=>({left:c.left,right:c.right,dailyReturnCorrelation:c.value,observations:c.observations})),
  privacy:'No entered dollar amounts, allocations, wallet addresses or notes included. Token choices and the historical scenario percentage remain visible and may still reveal information. This is not anonymous sharing.',
  limitation:report.methodology
 };
}
