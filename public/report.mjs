import {diagnoseHistory} from './coverage.mjs';
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>typeof x==='number'&&Number.isFinite(x)?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:x<.01?9:2}).format(x):'Not available';
const compact=x=>typeof x==='number'&&x>0?'$'+new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(x):'Not verified';
const signed=x=>typeof x==='number'&&Number.isFinite(x)?(x>0?'+':'')+x.toFixed(2)+'%':'Unknown';
const date=x=>x?new Date(x).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'Not supplied';
const safeURL=x=>{try{const u=new URL(x);return u.protocol==='https:'?e(u.href):'#';}catch{return '#';}};
function chart(s){
 const points=(s.history||[]).filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[1]>0&&p[0]<=Date.now()).sort((a,b)=>a[0]-b[0]);
 const d=diagnoseHistory(s);
 if(points.length<2)return `<div class="empty chart-empty"><span class="empty-icon">∿</span><h2>${e(d.title)}</h2><p>${e(d.detail)} ${e(d.nextStep)}</p></div>`;
 const low=Math.min(...points.map(p=>p[1])),high=Math.max(...points.map(p=>p[1])),range=high-low||high*.01;
 const first=points[0][0],last=points.at(-1)[0];
 const path=points.map((p,i)=>(i?'L':'M')+((p[0]-first)/(last-first||1)*600).toFixed(2)+','+(145-(p[1]-low)/range*125).toFixed(2)).join(' ');
 return `<svg class="chart-svg" viewBox="0 0 600 170" preserveAspectRatio="none" role="img" aria-label="Historical price for ${e(s.token.symbol)}"><path d="M0 25H600 M0 90H600 M0 155H600" stroke="#e9dfee" stroke-width="1" stroke-dasharray="3 6"/><path d="${path} L600,160 L0,160Z" fill="#c6a2df" fill-opacity=".12"/><path d="${path}" fill="none" stroke="#aa7bc1" stroke-width="2.3" vector-effect="non-scaling-stroke"/></svg><div class="chart-axis"><span>${e(date(first))} · ${money(points[0][1])}</span><span>${e(date(last))} · ${money(points.at(-1)[1])}</span></div>${!d.canReplay?`<p class="history-issue"><strong>${e(d.title)}.</strong> ${e(d.detail)} ${e(d.nextStep)}</p>`:''}`;
}
export function reportMarkup(s,facts,b,coverage){
 const t=s.token;
 const primarySource=s.sources.find(p=>p.provider===t.priceSource&&p.status==='ok');
 const providerAge=t.updatedAt?Date.now()-Date.parse(t.updatedAt):null;
 const stale=providerAge!==null&&(!Number.isFinite(providerAge)||providerAge>600000||providerAge< -60000);
 return `<article class="report">
 <div class="report-top"><span class="token-avatar">${e(t.symbol.slice(0,3))}</span><div><h2>${e(t.name)}<small>${e(t.symbol)}</small></h2><p>REAL MARKET CHECK · ${e(date(s.fetchedAt))} · ${coverage} COVERAGE GAP${coverage===1?'':'S'} EXPLAINED BELOW</p></div><button class="secondary" id="report-refresh">Refresh this check ↻</button></div>
 <div class="contract-address"><span>Contract Address: ${e(s.address)}</span><button id="copy-address">Copy</button></div>
 ${stale?'<div class="error">The primary provider price timestamp is more than ten minutes old or invalid. Treat this as an older snapshot, not a current trading price.</div>':''}
 <div class="report-numbers">
 <div class="number-tile"><label>TOKEN PRICE</label><strong>${money(t.price)}</strong><span class="${t.change24h<0?'negative':'positive'}">${signed(t.change24h)} / 24H</span><small>${e(t.priceSource)}${t.updatedAt?' · updated '+e(date(t.updatedAt)):' · provider update time not supplied'}</small></div>
 <div class="number-tile"><label>MARKET CAP</label><strong>${compact(t.marketCap)}</strong><small>${t.marketCap?'Circulating supply estimate · '+e(t.marketCapSource):'Circulating market cap unavailable. Not replaced with fully diluted value.'}</small></div>
 <div class="number-tile"><label>POOL LIQUIDITY</label><strong>${compact(s.pool?.liquidityUsd)}</strong><small>${s.pool?.liquidityUsd?'Reported in one pool · '+e(s.pool.dex||s.pool.provider):'Not returned for this pool.'}<br>Not a sell quote or proof of locked liquidity.</small></div>
 <div class="number-tile"><label>FULLY DILUTED VALUE</label><strong>${compact(t.fdv)}</strong><small>Values all supply at the current price.<br>Not the same as circulating market cap.</small></div>
 </div>
 <p class="freshness-note">${primarySource?.cached?'Includes cached provider data. ':''}Market snapshots and price history can be cached for up to 5 minutes; pool responses typically one minute. Refreshing immediately may return the same observations. Providers may update less often.</p>
 <div class="report-body"><section class="surface"><div class="chart-heading"><h3>The bigger picture</h3><span>${e(s.historyLabel||'NO HISTORY RETURNED')}</span></div>${chart(s)}
 ${b?`<div class="benchmark"><div><strong>${e(t.symbol)} ${b.vsSolPct>=0?'outpaced':'lagged'} SOL over this period</strong><p>${e(t.symbol)} ${signed(b.tokenPct)} in USD · SOL ${signed(b.solPct)} in USD<br>${e(date(b.from))} → ${e(date(b.to))}</p></div><span>${signed(b.vsSolPct)}</span></div><p class="chart-caption">This compares price changes, not simulated returns. Relative to SOL means the token’s price ratio divided by SOL’s price ratio. Excludes fees, slippage and execution.</p>`:'<div class="benchmark"><div><strong>Not enough shared history to compare with SOL.</strong><p>The benchmark needs overlapping observations. Missing history stays missing.</p></div></div>'}
 </section><section class="surface"><h3>What this check actually tells you</h3><div class="fact-list">${facts.map(f=>`<article class="fact ${e(f.status)}"><span class="fact-icon">${f.status==='observed'?'✓':f.status==='attention'?'!':'?'}</span><div><h4>${e(f.title)}${f.id==='price'&&f.value!==null?' · '+f.value.toFixed(2)+'%':''}</h4><p>${e(f.detail)}</p><span class="tiny">${f.status==='observed'?'OBSERVED · NOT A SAFETY VERDICT':f.status==='attention'?'WORTH A CLOSER LOOK':'NOT ESTABLISHED BY THIS CHECK'}</span></div></article>`).join('')}</div></section></div>
 <div class="report-help"><span class="help-icon">◇</span><div><h3>What would change your mind?</h3><p>Save your own price and liquidity conditions. Next time, see what moved against your original plan—without sharing your amount or private notes.</p></div><button class="primary" id="create-plan">Make a private plan <span>↗</span></button></div>
 <details class="evidence-details"><summary>Where the numbers came from <span>＋</span></summary><div class="evidence-body">${s.sources.map(p=>`<div class="source-row"><strong>${e(p.provider)}</strong><div><a href="${safeURL(p.url)}" target="_blank" rel="noreferrer">${e(p.url.replace(/^https:\/\//,''))} ↗</a><p>Fetched ${e(date(p.fetchedAt))}${p.cached?' · cached response':''}. ${e(p.error||'')}</p></div><span class="status ${e(p.status)}">${p.status==='ok'?'DATA RECEIVED':'UNAVAILABLE'}</span></div>`).join('')}
 <p class="pool-note">Selected pool: ${e(s.pool?.address||'No pool returned')}<br>${e(s.pool?.name||'')} · ${e(s.pool?.dex||'')} · ${e(s.pool?.provider||'Unknown source')}<br>CoinGecko’s aggregate price and DexScreener’s selected-pool price may differ. These providers are not guaranteed independent. Fetched time is when this app received the response, not the last onchain update.</p><button id="download-check" class="secondary">Download this market check ↗</button></div></details>
 <div class="coverage-note"><strong>Before committing funds:</strong> confirm the Contract Address through trusted project sources and use a specialist contract checker for authorities, holders and transfer restrictions. This check does not prove a token can be sold, detect every scam, or tell you to buy or sell.</div>
 </article>`;
}
