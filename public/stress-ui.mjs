import {stressPortfolio,amountFreeSummary,compareAmounts} from './stress.mjs';
import {diagnoseHistory} from './coverage.mjs';
import {sizeForLoss} from './sizing.mjs';
import {pickToken} from './token-picker.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=x=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(x);
const compact=x=>'$'+new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(x);
const price=x=>typeof x==='number'&&Number.isFinite(x)?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:x<.01?10:2}).format(x):'Unavailable';
const pct=x=>(x>0?'+':'')+x.toFixed(2)+'%';
const date=x=>new Date(x).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const signedMoney=x=>(x<0?'−':'+')+usd(Math.abs(x));
const SOL='So11111111111111111111111111111111111111112',BONK='DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',JUP='JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',DREAMS='GMzuntWYJLpNuCizrSR7ZXggiMdDzTNiEmSNHHunpump';
let rows=[],seq=0,busy=false,result=null,scopeNote='';
const makeRow=(address='',amount='100',identity=null)=>({id:++seq,address,amount,identity,asset:null,error:null});
const error=message=>{$('#stress-error').textContent=message||'';$('#stress-error').hidden=!message;};
function renderRows(){
 $('#stress-rows').innerHTML=rows.map((row,i)=>{
  const t=row.asset||row.identity,d=row.asset?diagnoseHistory(row.asset):null;
  return `<article class="bag-row ${row.asset?'resolved-row':''}" data-row="${row.id}"><span class="bag-index">0${i+1}</span><div class="bag-token"><label for="bag-address-${row.id}">${t?.name?e(t.name)+' · '+e(t.symbol||'SOLANA'):'Find a Solana token'}</label><div class="token-input-wrap"><input id="bag-address-${row.id}" data-address="${row.id}" value="${e(row.address)}" placeholder="Name, CoinGecko link or Contract Address" autocomplete="off" spellcheck="false" ${busy?'disabled':''}><button type="button" class="find-token" data-find="${row.id}" ${busy?'disabled':''} aria-label="Find token for row ${i+1}">Find ↗</button></div><div class="token-market-line">${row.asset?`<span><small>PRICE</small> ${price(t.price)}</span><span><small>MARKET CAP</small> ${t.marketCap?compact(t.marketCap):'Not verified'}</span><button type="button" class="text-button" data-details="${row.id}">Token details ↗</button>`:`<span class="bag-token-state ${row.error?'error-text':''}">${e(row.error||(t?.address?'Solana Contract Address confirmed. Run to load history.':'Search a name, or paste the exact Contract Address.'))}</span>`}</div>${d?`<span class="history-chip ${d.canReplay?'ready':'attention'}">${d.canReplay?'●':'◌'} ${e(d.title)} · ${d.consecutiveMoves} daily moves</span>`:''}<div class="token-picker" id="picker-${row.id}" hidden aria-live="polite"></div></div><div class="bag-dollar"><label for="bag-amount-${row.id}">Amount to test · USD</label><span>$</span><input id="bag-amount-${row.id}" data-amount="${row.id}" type="number" min="0.01" max="1000000000" step="any" value="${e(row.amount)}" aria-label="Dollar amount for token ${i+1}" ${busy?'disabled':''}></div><button class="remove-bag" type="button" data-remove-bag="${row.id}" aria-label="Remove token ${i+1}" ${busy?'disabled':''}>×</button></article>`;
 }).join('');
 $$('[data-address]').forEach(input=>input.oninput=()=>{
  const row=rows.find(r=>r.id===Number(input.dataset.address));row.address=input.value.trim();row.asset=null;row.identity=null;row.error=null;
  const token=input.closest('.bag-token');token.querySelector('.token-market-line').innerHTML='<span class="bag-token-state">Token changed. Find it or run again to confirm its identity.</span>';token.querySelector('.history-chip')?.remove();token.querySelector('.token-picker').hidden=true;
  $('#stress-example-note').hidden=true;scopeNote='';invalidate();
 });
 $$('[data-amount]').forEach(input=>input.oninput=()=>{rows.find(r=>r.id===Number(input.dataset.amount)).amount=input.value;$('#stress-example-note').hidden=true;invalidate();$('#mix-total').textContent=usd(rows.reduce((sum,r)=>sum+(Number(r.amount)>0?Number(r.amount):0),0));});
 $$('[data-find]').forEach(button=>button.onclick=()=>findRow(Number(button.dataset.find)));
 $$('[data-details]').forEach(button=>button.onclick=()=>window.dispatchEvent(new CustomEvent('crashlab:check-token',{detail:rows.find(r=>r.id===Number(button.dataset.details)).asset.address})));
 $$('[data-remove-bag]').forEach(button=>button.onclick=()=>removeRow(Number(button.dataset.removeBag)));
 $('#add-bag-row').disabled=rows.length>=5||busy;$('#stress-run').disabled=busy||!rows.length;$('#example-bag').disabled=$('#dreams-bag').disabled=$('#clear-bag').disabled=busy;
 $('#stress-run').textContent=busy?'Reading real price history…':'Show my downside ↗';
 $('#mix-total').textContent=usd(rows.reduce((sum,r)=>sum+(Number(r.amount)>0?Number(r.amount):0),0));
}
function invalidate(){result=null;$('#stress-results').hidden=true;$('#stress-results').innerHTML='';error(null);}
function removeRow(id){
 const removed=rows.find(r=>r.id===id);scopeNote=`Removed ${removed.asset?.symbol||removed.identity?.name||'one token'}. Any new result covers only the remaining ${rows.length-1} token(s).`;
 rows=rows.filter(r=>r.id!==id);invalidate();renderRows();
}
async function findRow(id){
 const row=rows.find(r=>r.id===id);if(!row||busy)return;
 const query=row.address;
 await pickToken(query,$('#picker-'+id),async token=>{
  if(busy||!rows.includes(row)||row.address!==query)return;
  if(rows.some(r=>r.id!==id&&r.address===token.address))throw Error('This token is already in your mix. Combine its amount into that row.');
  row.address=token.address;row.identity=token;row.asset=null;row.error=null;invalidate();renderRows();
 });
}
function safeURL(url){try{const u=new URL(url);return u.protocol==='https:'?e(u.href):'#';}catch{return '#';}}
function downloadReport(report){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.href=url;a.download='crashlab-private-rehearsal-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function coverageMarkup(r){
 const body=`<p class="scenario-label">A CoinGecko listing and usable price history are separate checks. No token is silently excluded.</p>${r.coverage.diagnostics.map(d=>`<div class="coverage-row"><span class="coverage-dot ${d.canReplay?'ready':'attention'}">${d.canReplay?'✓':'!'}</span><div><strong>${e(d.symbol)} · ${e(d.title)}</strong><p>${e(d.detail)}</p><small>${d.firstAt?date(d.firstAt)+' – '+date(d.lastAt)+' UTC · ':''}${d.completeDays} completed days · ${d.consecutiveMoves} daily moves</small>${!d.canReplay?`<p class="coverage-next">${e(d.nextStep)}</p>`:''}</div>${!d.canReplay&&rows.length>1?`<button class="secondary" data-exclude="${e(d.address)}">Remove & retest</button>`:''}</div>`).join('')}`;
 return r.coverage.complete?`<details class="evidence-details data-coverage"><summary>✓ History coverage · ${r.coverage.sharedDailyMoves} shared daily moves <span>＋</span></summary><div class="evidence-body">${body}</div></details>`:`<section class="surface data-coverage"><div class="section-heading"><h3>Here is what is blocking the replay</h3><button class="secondary" id="retry-history">Retry public history ↻</button></div>${body}</section>`;
}
function chartMarkup(r){
 const max=Math.max(1,...r.samples.map(s=>Math.abs(s.dollarChange))),plot=916,step=plot/r.samples.length;
 return `<section class="surface replay-chart"><div class="section-heading"><div><span class="eyebrow dark">REAL COINGECKO / LABELLED POOL HISTORY</span><h3>Every day is a separate rehearsal.</h3></div><span class="chart-legend">↑ Gain &nbsp; ↓ Loss &nbsp; <b>● Worst day</b></span></div><p>What the same ${usd(r.total)} mix would gain or lose if each observed daily move repeated. Each bar starts with your original mix.</p><svg viewBox="0 0 960 190" role="img" aria-label="Independent daily gain and loss scenarios. Worst observed ${signedMoney(r.worst.dollarChange)} on ${date(r.worst.day)}."><line x1="22" y1="87" x2="938" y2="87" stroke="#d7cbdc"/>${r.samples.map((s,i)=>{const h=Math.max(1,Math.abs(s.dollarChange)/max*64);return `<rect x="${(22+i*step+step*.14).toFixed(2)}" y="${s.dollarChange<0?87:(87-h).toFixed(2)}" width="${(step*.72).toFixed(2)}" height="${h.toFixed(2)}" rx="3" fill="${s.day===r.worst.day?'#c86d4b':s.dollarChange<0?'#ab88bd':'#62876e'}"><title>${date(s.day)} UTC: ${signedMoney(s.dollarChange)} (${pct(s.changePct)})</title></rect>`;}).join('')}<text x="22" y="180" fill="#76627f" font-size="12">${e(date(r.samples[0].day))}</text><text x="938" y="180" text-anchor="end" fill="#76627f" font-size="12">${e(date(r.samples.at(-1).day))} UTC</text></svg><p class="scenario-label">Independent one-day scenarios, not a balance chart or cumulative backtest. Current partial UTC day excluded.</p></section>`;
}
function comparisonMarkup(r){
 return `<section class="surface comparison-card" id="comparison-card"><div class="section-heading"><div><span class="eyebrow dark">CHANGE THE EXPOSURE. SEE THE DIFFERENCE.</span><h3>Rehearse a smaller mix</h3></div><button class="text-button" id="reset-comparison">Reset comparison ↺</button></div><p class="comparison-intro">Reduce any hypothetical amount below. We retest every shared day. The difference stays as hypothetical cash at a 0% daily return.</p><div class="comparison-layout"><div class="compare-inputs">${r.contributions.map((c,i)=>`<label class="compare-token" for="compare-${i}"><span class="token-avatar">${e(c.symbol.slice(0,3))}</span><span><strong>${e(c.symbol)}</strong><small>Original ${usd(c.amount)}</small></span><span class="compare-money">$ <input id="compare-${i}" data-compare="${i}" type="number" min="0" max="${c.amount}" step="any" value="${c.amount}" aria-label="Comparison amount for ${e(c.symbol)}"></span></label>`).join('')}<p class="scenario-label">This only changes the rehearsal. It does not place or propose an order.</p></div><div id="comparison-output" class="comparison-output" aria-live="polite"></div></div><p id="comparison-error" class="error" role="alert" hidden></p><p class="scenario-label">Cash here is an arithmetic assumption, not USDC, a stablecoin guarantee or a product recommendation. Future losses, costs, lost liquidity and token failure can exceed the sample.</p></section>`;
}
function updateComparison(r){
 const target=$('#comparison-output'),err=$('#comparison-error');
 try{
  const amounts=$$('[data-compare]').map(input=>input.value===''?NaN:Number(input.value)),c=compareAmounts(r,amounts),originalLoss=Math.max(0,-r.worst.dollarChange),reduction=originalLoss-c.loss;
  err.hidden=true;target.hidden=false;r.comparison=c;
  target.innerHTML=`<span class="eyebrow dark">LOWEST OUTCOME IN THE SAME SAMPLE</span><div class="comparison-pair"><div><small>Original mix · observed loss</small><strong>${usd(originalLoss)}</strong></div><span>→</span><div><small>Edited mix · observed loss</small><strong>${usd(c.loss)}</strong></div></div><p class="comparison-difference">${reduction>0?usd(reduction)+' less loss in this sample':reduction<0?usd(-reduction)+' more loss in this sample':'Same observed loss as the original mix'}</p><dl><div><dt>Tokens in edited test</dt><dd>${usd(c.crypto)}</dd></div><div><dt>Hypothetical cash</dt><dd>${usd(c.cash)}</dd></div><div><dt>Lowest ending value</dt><dd>${usd(c.endingValue)}</dd></div><div><dt>Edited mix’s lowest day</dt><dd>${date(c.day)} UTC</dd></div></dl><p class="scenario-label">The lowest day can change when you change the mix. A smaller observed loss is not a future loss limit.</p>`;
 }catch(error){r.comparison=null;err.textContent=error.message;err.hidden=false;target.hidden=true;}
}
function renderResult(r){
 result=r;const complete=r.coverage.complete,worstLoss=complete?Math.max(0,-r.worst.dollarChange):null,blocked=r.coverage.diagnostics.find(d=>!d.canReplay),budget=complete?Math.max(0,Number((worstLoss/2).toFixed(2))):0;
 $('#stress-results').hidden=false;
 $('#stress-results').innerHTML=`${scopeNote?`<p class="scope-note">${e(scopeNote)}</p>`:''}<div class="stress-result-heading"><span class="eyebrow dark">YOUR PRIVATE REHEARSAL / ${r.assets} TOKEN${r.assets===1?'':'S'}</span><h2>${complete?'A bad day, in dollars you understand.':blocked?e(blocked.title)+'.':'These histories need more shared dates.'}</h2><p>${complete?'Start with the observed loss. Then test a smaller mix before you decide what to do.':blocked?e(blocked.nextStep):'Each token has history, but fewer than seven shared adjacent daily moves align within 90 minutes. Try a different mix; we will not stitch unrelated dates together.'}</p></div>
 ${coverageMarkup(r)}
 <div class="stress-result-grid"><article class="loss-card"><span>${complete?'IF THE WORST OBSERVED SHARED DAY REPEATED':'HISTORICAL REPLAY IS PAUSED'}</span><strong>${complete?(r.worst.dollarChange<0?'−'+usd(worstLoss):'No observed loss'):'Not replayed'}</strong><p>${complete?'Your '+usd(r.total)+' hypothetical mix would end that day at <b>'+usd(r.worst.endingValue)+'</b>.':'Your full '+usd(r.total)+' mix is still included in the separate hypothetical drop below. Missing history is never treated as a flat price.'}</p><small>${complete?date(r.worst.day)+' UTC · '+pct(r.worst.changePct)+' · '+r.coverage.sharedDailyMoves+' shared daily moves':'See the per-token explanation above.'}</small><div class="loss-boundary">WORST OBSERVED IN THIS SAMPLE ≠ WORST POSSIBLE LOSS<br>One historical daily scenario. No forecast or loss guarantee.</div></article>
 <article class="surface action-card"><span class="eyebrow dark">MAKE THE RESULT USEFUL</span><h3>${complete?'What loss would feel too large?':'You can still test an imagined drop.'}</h3><p>${complete?'Enter a dollar amount to rehearse. We show a proportionally smaller mix, then recompute every observed day below. Amounts are rounded down to cents.':'A hypothetical drop can show the arithmetic while historical data is unavailable. It cannot replace missing evidence.'}</p>${complete?`<form id="budget-form"><label for="loss-budget">Maximum loss to rehearse · USD</label><div class="budget-input"><span>$</span><input id="loss-budget" type="number" min="0" max="${r.total}" step="any" value="${budget}" required><button class="primary" type="submit" ${worstLoss===0?'disabled':''}>Show smaller mix ↗</button></div></form><p id="budget-error" class="error" hidden role="alert"></p><p class="scenario-label">${worstLoss===0?'No loss was observed in this sample, so it cannot size a downside budget.':'This fits the observed sample only. Future losses can be larger.'} No order is placed.</p>`:'<a class="secondary" href="#hypothetical-drop">Try a hypothetical drop ↓</a>'}</article></div>
 ${complete?comparisonMarkup(r)+chartMarkup(r):''}
 <div class="surface contributions"><div class="section-heading"><h3>${complete?'Where did the loss come from?':'Your whole mix stays visible.'}</h3><span>${complete?'ORIGINAL MIX · SAME OBSERVED DAY':'ALLOCATION ONLY · NO HISTORICAL RESULT'}</span></div>${r.contributions.map(c=>`<div class="contribution-row"><div><strong>${e(c.symbol)}</strong><small>${usd(c.amount)} · ${c.weightPct.toFixed(1)}% of your mix</small></div><progress class="contribution-track" max="100" value="${c.weightPct.toFixed(2)}" aria-label="${e(c.symbol)} allocation percentage"></progress><div class="contribution-value ${c.dollarChange>0?'positive':''}"><strong>${c.dollarChange===null?'Not replayed':signedMoney(c.dollarChange)}</strong><small>${c.changePct===null?c.availableDays+' completed daily closes':pct(c.changePct)+' that day'}</small></div></div>`).join('')}${r.largestLoss?.dollarChange<0?`<p class="stress-insight"><strong>${e(r.largestLoss.symbol)} contributed the largest dollar loss on this day.</strong> Use the comparison above to see what changes with a smaller position.</p>`:''}</div>
 <div class="secondary-results"><section class="surface movement-card"><h3>Different tokens. Similar direction?</h3>${r.correlations.length?r.correlations.map(c=>`<div class="movement-row"><strong>${e(c.left)} + ${e(c.right)}</strong><span>${c.value===null?'Too little variation to compare':c.value>=.7?'Often moved together':c.value<=-.3?'Often moved in opposite directions':'Did not consistently move together'}</span><small>${c.value===null?'Unknown':'Daily-return correlation '+c.value.toFixed(2)+' · '+c.observations+' observations'}</small></div>`).join(''):'<p class="muted">At least two tokens and eight shared moves are needed to compare their movement.</p>'}<p class="scenario-label">A short historical relationship can change suddenly. It does not prove diversification or future protection.</p></section>
 <article class="surface scenario-card" id="hypothetical-drop"><span class="eyebrow dark">AN IMAGINED SCENARIO / FULL ORIGINAL MIX</span><h3>What if all tokens fell together?</h3><div class="shock-control"><output id="shock-value">${r.scenario.shockPct}%</output><input id="shock-slider" type="range" min="-100" max="0" step="5" value="${r.scenario.shockPct}" aria-label="Hypothetical drop percentage"></div><p class="shock-dollars" id="shock-dollars">${usd(r.total)} → <strong>${usd(r.scenario.endingValue)}</strong></p><p class="scenario-label">A drop you choose, with no assigned probability. Separate from real history. Includes every token and excludes costs.</p></article></div>
 <details class="evidence-details"><summary>Sources, exact dates & exports <span>＋</span></summary><div class="evidence-body"><p class="stress-method">${e(r.methodology)}</p><p class="stress-method">Shared replay window: ${r.coverage.from?date(r.coverage.from)+' to '+date(r.coverage.to)+' UTC':'No aligned observations'}. Pool closes and aggregated listed prices can differ. Pool prices are not execution quotes.</p>${rows.map(row=>`<div class="stress-source"><strong>${e(row.asset.symbol)}</strong><span>${e(row.asset.historySource)}<br>Contract Address: ${e(row.asset.address)}<br>${e(row.asset.notice)}${row.asset.sources.map(source=>`<br><a href="${safeURL(source.url)}" target="_blank" rel="noreferrer">${e(source.provider)} · ${e(source.status)} ↗</a> · fetched ${e(new Date(source.fetchedAt).toLocaleString())}${source.cached?' · cached response':''}${source.error?' · '+e(source.error):''}`).join('')}</span></div>`).join('')}<div class="stress-export-actions"><button class="secondary" id="download-stress">Download full private rehearsal ↗</button><button class="secondary" id="copy-stress-brief">Copy summary without dollar amounts ↗</button></div><p id="brief-status" role="status" class="scenario-label"></p><p class="scenario-label">The download includes the amounts you entered and your edited comparison. It is generated in your browser. The summary still reveals token names and scenario percentages; it is not anonymous.</p></div></details><div class="coverage-note"><strong>Use this before risking money:</strong> question concentration and the loss you could tolerate. This tool cannot tell you a token is safe. It excludes execution costs, liquidation, hacks, vanished liquidity and token failure. The mix is session-only unless you export it.</div>`;
 $('#shock-slider').oninput=event=>{const drop=Number(event.target.value);$('#shock-value').textContent=drop+'%';$('#shock-dollars').innerHTML=usd(r.total)+' → <strong>'+usd(r.total*(1+drop/100))+'</strong>';r.scenario={shockPct:drop,dollarChange:r.total*drop/100,endingValue:r.total*(1+drop/100)};};
 $$('[data-exclude]').forEach(button=>button.onclick=()=>{const row=rows.find(row=>row.asset.address===button.dataset.exclude);removeRow(row.id);run();});
 if($('#retry-history'))$('#retry-history').onclick=()=>{rows.forEach(row=>{if(!diagnoseHistory(row.asset).canReplay)row.asset=null;});run();};
 if(complete){
  $$('[data-compare]').forEach(input=>input.oninput=()=>updateComparison(r));updateComparison(r);
  $('#reset-comparison').onclick=()=>{$$('[data-compare]').forEach((input,i)=>input.value=r.contributions[i].amount);updateComparison(r);};
  $('#budget-form').onsubmit=event=>{
   event.preventDefault();const err=$('#budget-error');
   try{const budget=$('#loss-budget').value===''?NaN:Number($('#loss-budget').value),sized=sizeForLoss(r.contributions,worstLoss,budget);$$('[data-compare]').forEach((input,i)=>input.value=(Math.floor(sized.amounts[i]*100)/100).toFixed(2));updateComparison(r);err.hidden=true;$('#comparison-card').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});}
   catch(error){err.textContent=error.message;err.hidden=false;}
  };
 }
 $('#copy-stress-brief').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(amountFreeSummary(r),null,2));$('#brief-status').textContent='Copied the original-mix summary without dollar amounts, allocations, notes or wallet addresses. Token names and scenario percentages remain visible. Review before sharing.';}catch{$('#brief-status').textContent='Clipboard access was blocked. No summary was shared.';}};
 $('#download-stress').onclick=()=>downloadReport({createdAt:new Date().toISOString(),privacy:'Generated locally. Contains user-entered hypothetical amounts.',scope:scopeNote||'All entered tokens included.',result:r,positions:rows.map(row=>({amount:Number(row.amount),asset:row.asset}))});
}
async function run(){
 if(busy)return;error(null);
 if(!rows.length){error('Add a token first.');return;}
 for(const row of rows){
  if(!row.address||!Number.isFinite(Number(row.amount))||Number(row.amount)<=0||Number(row.amount)>1e9){error('Choose a token and a positive USD amount in each row.');return;}
  if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(row.address)&&!/^https:\/\/(www\.)?coingecko\.com\//.test(row.address)){error('Choose the exact listing below, then run your test. Names alone are ambiguous.');await findRow(row.id);return;}
 }
 if(new Set(rows.map(r=>r.address)).size!==rows.length){error('Combine duplicate tokens into one row.');return;}
 busy=true;renderRows();$('#stress-results').hidden=true;let failed=false;
 try{
  for(const row of rows){
   if(row.asset&&Date.now()-Date.parse(row.asset.fetchedAt)<300000)continue;
   try{
    const response=await fetch('/api/stress-asset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({address:row.address})}),asset=await response.json();
    if(!response.ok)throw Error(asset.error||'This token lookup failed.');
    row.asset=asset;row.address=asset.address;row.identity={name:asset.name,symbol:asset.symbol,address:asset.address};row.error=null;
   }catch(err){row.asset=null;row.error=err.message;failed=true;}
   renderRows();
  }
  if(failed){error('Some token lookups failed. Read the message in each affected row, then retry or remove that row. No tokens have been silently left out.');return;}
  const r=stressPortfolio(rows.map(row=>({amount:Number(row.amount),asset:row.asset})));renderResult(r);$('#stress-results').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 }catch(err){error(err.message);}finally{busy=false;renderRows();}
}
export function initStress(){
 rows=[makeRow()];renderRows();
 $('#stress-form').onsubmit=event=>{event.preventDefault();run();};
 $('#add-bag-row').onclick=()=>{if(rows.length>=5||busy)return;rows.push(makeRow());invalidate();renderRows();};
 function example(addresses){if(busy)return;rows=addresses.map(a=>makeRow(a));scopeNote='';invalidate();renderRows();$('#stress-example-note').hidden=false;}
 $('#example-bag').onclick=()=>example([SOL,BONK,JUP]);$('#dreams-bag').onclick=()=>example([DREAMS,SOL]);
 $('#clear-bag').onclick=()=>{if(busy)return;rows=[makeRow()];scopeNote='';invalidate();renderRows();$('#stress-example-note').hidden=true;};
 window.addEventListener('crashlab:add-token',event=>{
  if(busy)return;const {address,name,symbol}=event.detail;
  if(rows.some(row=>row.address===address)){error('This token is already in your mix.');location.hash='stress';return;}
  const empty=rows.find(row=>!row.address);if(empty){empty.address=address;empty.identity={address,name,symbol};}else if(rows.length<5)rows.push(makeRow(address,'100',{address,name,symbol}));else{error('Your mix has five tokens. Remove one before adding another.');location.hash='stress';return;}
  scopeNote='';invalidate();renderRows();$('#stress-example-note').hidden=true;location.hash='stress';$('#stress-form').scrollIntoView({block:'center'});
 });
 fetch('/api/status').then(r=>r.json()).then(s=>{$('#data-mode').textContent=s.coinGecko.keyConfigured?'CoinGecko key configured · history checked per token':'CoinGecko public API · rate limits apply';$('.prototype').textContent=(s.deployment?.hosted?'PUBLIC DEMO':'LOCAL BUILD')+' / '+s.version;}).catch(()=>{$('#data-mode').textContent='Data connection unavailable';});
}
