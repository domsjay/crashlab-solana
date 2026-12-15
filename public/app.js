import {assess,compareSnapshots} from './analysis.mjs';
import {encryptNotebook,decryptNotebook} from './privacy.mjs';
import {reportMarkup} from './report.mjs';
import {initStress} from './stress-ui.mjs';
import {pickToken} from './token-picker.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>typeof x==='number'&&Number.isFinite(x)?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:x<.01?9:2}).format(x):'Not available';
const shortMoney=x=>typeof x==='number'&&x>0?'$'+new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(x):'Not verified';
const signed=x=>typeof x==='number'&&Number.isFinite(x)?(x>0?'+':'')+x.toFixed(2)+'%':'Unknown';
const date=x=>x?new Date(x).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'Not supplied';
const BONK='DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',JUP='JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';
const error=(selector,message)=>{const el=$(selector);el.textContent=message?.message||message||'';el.hidden=!message;};
let toastTimer;
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,4500);}
async function api(path,body){const r=await fetch(path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw Error(d.error||'Could not complete the request.');return d;}
const avatar=symbol=>`<span class="token-avatar">${esc(String(symbol).slice(0,3))}</span>`;
let snapshot=null,plans=[],vaultPassphrase=null,vaultMode='save',vaultExists=false,locked=false,planDraft=null,checking=false;
const storageKey='crashlab.encrypted-notebook.v1';
try{vaultExists=Boolean(localStorage.getItem(storageKey));locked=vaultExists;}catch{}
function publicSnapshot(s){return {id:s.id,address:s.address,fetchedAt:s.fetchedAt,token:s.token,pool:s.pool,crossCheck:s.crossCheck,identity:s.identity,sources:s.sources,benchmark:s.benchmark};}
function renderReport(s){
 const facts=assess(s),b=s.benchmark,t=s.token;
 const coverage=facts.filter(f=>f.status==='unknown').length;
 $('#token-report').hidden=false;
 $('#token-report').innerHTML=reportMarkup(s,facts,b,coverage);
 $('#copy-address').onclick=()=>copy(s.address,'Contract Address copied.');
 $('#report-refresh').onclick=()=>checkToken(s.address,s.pool?.address);
 $('#create-plan').onclick=()=>openPlan(s);
 $('#download-check').onclick=()=>download('crashlab-market-'+s.address.slice(0,6)+'.json',JSON.stringify(s,null,2));
 const add=document.createElement('button');add.className='secondary add-market-to-mix';add.textContent='Test this token in my mix ↗';add.onclick=()=>window.dispatchEvent(new CustomEvent('crashlab:add-token',{detail:{address:s.address,name:s.token.name,symbol:s.token.symbol}}));$('#token-report').append(add);
}
async function checkToken(address,poolAddress){
 if(checking)return;checking=true;$('#check-button').disabled=true;$('#loading').hidden=false;error('#check-error',null);
 $('#token-report').hidden=true;$('#address').value=address;
 try{snapshot=await api('/api/check',{address,...(poolAddress?{poolAddress}:{})});renderReport(snapshot);$('#token-report').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}
 catch(e){error('#check-error',e);}
 finally{checking=false;$('#check-button').disabled=false;$('#loading').hidden=true;}
}
$('#check-form').onsubmit=e=>{e.preventDefault();const query=$('#address').value.trim();if(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(query))checkToken(query);else pickToken(query,$('#check-picker'),token=>checkToken(token.address));};
$$('[data-example]').forEach(button=>button.onclick=()=>checkToken(({bonk:BONK,jup:JUP,dreams:'GMzuntWYJLpNuCizrSR7ZXggiMdDzTNiEmSNHHunpump'})[button.dataset.example]));
window.addEventListener('crashlab:check-token',event=>{location.hash='check';checkToken(event.detail);});
async function copy(value,message){try{await navigator.clipboard.writeText(value);toast(message);}catch{toast('Copy was blocked by the browser. Select and copy the visible text.');}}
function download(name,data){const link=document.createElement('a');const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
let discoveryLoaded=false;
async function loadDiscovery(){
 $('#refresh-discovery').disabled=true;
 try{
 const d=await api('/api/discover');discoveryLoaded=true;
 $('#market-reference').innerHTML=d.references.length?d.references.map(t=>`${t.address?'<button class="reference" data-discover="'+esc(t.address)+'">':'<article class="reference">'}${avatar(t.symbol)}<div class="reference-name"><strong>${esc(t.symbol)}</strong><small>${t.reference?'SOLANA BENCHMARK':'MCAP '+shortMoney(t.marketCap)}</small></div><div class="reference-price"><strong>${money(t.price)}</strong><span class="${t.change24h<0?'negative':'positive'}">${signed(t.change24h)}</span></div>${t.address?'</button>':'</article>'}`).join(''):'<p class="muted">CoinGecko market context is unavailable. Try refreshing shortly.</p>';
 $('#fresh-tokens').innerHTML=d.fresh.length?`<table class="token-table"><thead><tr><th>TOKEN / SOLANA</th><th>PRICE</th><th>MARKET CAP</th><th>LIQUIDITY</th><th>24H</th><th></th></tr></thead><tbody>${d.fresh.map(t=>`<tr><td><div class="token-name">${avatar(t.symbol)}<div><strong>${esc(t.symbol)}</strong><small>${esc(t.name)}</small></div></div></td><td>${money(t.price)}</td><td>${t.marketCap?shortMoney(t.marketCap):'Not verified'}</td><td>${shortMoney(t.liquidityUsd)}</td><td class="${t.change24h<0?'negative':'positive'}">${signed(t.change24h)}</td><td><button class="secondary" data-discover="${esc(t.address)}">Check ↗</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty"><p>No fresh Solana profiles could be loaded. Paste a Contract Address above to check a specific token.</p></div>';
 $$('[data-discover]').forEach(button=>button.onclick=()=>checkToken(button.dataset.discover));
 $$('#fresh-tokens [data-discover]').forEach(button=>{const token=d.fresh.find(t=>t.address===button.dataset.discover);const add=document.createElement('button');add.className='text-button add-discovery-mix';add.textContent='Add to mix ＋';add.onclick=()=>window.dispatchEvent(new CustomEvent('crashlab:add-token',{detail:token}));button.parentElement.append(add);});
 }catch(e){$('#market-reference').innerHTML=`<p class="muted">${esc(e.message)}</p>`;$('#fresh-tokens').innerHTML='<div class="empty"><p>Discovery unavailable. You can still try a Contract Address above.</p></div>';}
 finally{$('#refresh-discovery').disabled=false;}
}
$('#refresh-discovery').onclick=loadDiscovery;

function updateNotebookStatus(){
 $('#plans-count').textContent=locked?'◇':plans.length;
 $('#notebook-status').textContent=locked?'Encrypted notebook is locked':vaultPassphrase?'Encrypted notebook is unlocked':'Session notebook';
 $('#notebook-detail').textContent=locked?'Unlock on this device to read your plans. Your passphrase is never sent.':vaultPassphrase?'Changes are encrypted on this device. Lock when you are done.':'Plans disappear on reload unless you encrypt and save them.';
 $('#unlock-notebook').hidden=!locked;$('#encrypt-notebook').hidden=locked||Boolean(vaultPassphrase);$('#encrypt-notebook').textContent=vaultExists?'Save session into notebook':'Encrypt & save';$('#lock-notebook').hidden=!vaultPassphrase;$('#backup-notebook').hidden=!vaultExists;
}
async function persistPlans(nextPlans=plans){
 if(vaultPassphrase){const encrypted=await encryptNotebook(nextPlans,vaultPassphrase);try{localStorage.setItem(storageKey,JSON.stringify(encrypted));}catch{throw Error('Could not save encrypted changes. Browser storage may be full or disabled. Keep this tab open.');}vaultExists=true;}
 plans=nextPlans;renderPlans();
}
function planRulesHTML(plan){
 const result=plan.comparison;
 const defaults=[{id:'price',title:'Price drop',threshold:plan.rules.priceDropPct},{id:'liquidity',title:'Liquidity drop',threshold:plan.rules.liquidityDropPct},{id:'spread',title:'Price-source difference',threshold:plan.rules.spreadPct}];
 return (result?.rules||defaults).map(r=>`<div class="plan-rule ${esc(r.status||'')}" aria-label="${esc(r.title)}: ${r.status||'not rechecked'}"><label>${esc(r.title)}</label><strong>${r.status?(r.status==='unknown'?'Unknown':signed(r.value)):r.threshold+'% limit'}</strong><small>${r.status==='crossed'?'REVIEW CONDITION MET':r.status==='within'?'WITHIN YOUR CONDITION':r.status==='unknown'?'COULD NOT BE VERIFIED':'Recheck to compare with your saved baseline.'}${r.status?' · review threshold '+r.threshold+'%':''}${r.detail?'<br>'+esc(r.detail):''}</small></div>`).join('');
}
function renderPlans(){
 updateNotebookStatus();const el=$('#plans-list');
 if(locked){el.innerHTML='<div class="empty"><span class="empty-icon">◇</span><h2>Only you hold the words.</h2><p>Your encrypted notebook is saved on this browser. Unlock it with your passphrase to read your plans or check what changed.</p><button class="primary" id="empty-unlock">Unlock my notebook ↗</button></div>';$('#empty-unlock').onclick=()=>openVault('unlock');return;}
 if(!plans.length){el.innerHTML='<div class="empty"><span class="empty-icon">✳</span><h2>Your next trade deserves a plan.</h2><p>Check a token, save the conditions that matter to you, and come back for a second look. Your reason stays private.</p><a class="primary" href="#check">Check my first token ↗</a></div>';return;}
 el.innerHTML=plans.map(plan=>{
 const c=plan.comparison,latest=plan.latest,baseline=plan.baseline,t=latest?.token||baseline.token;
 const status=c?.status==='review'?'TAKE A SECOND LOOK':c?.status==='within'?'WITHIN YOUR CONDITIONS':c?.status==='incomplete'?'SOME DATA IS MISSING':'READY TO RECHECK';
 const amount=plan.amount;
 const units=amount&&baseline.token.price?amount/baseline.token.price:null;
 const markValue=units&&latest?.token.price&&baseline.token.priceSource===latest.token.priceSource?units*latest.token.price:null;
 const poolRatio=amount&&baseline.pool?.liquidityUsd?amount/baseline.pool.liquidityUsd*100:null;
 return `<article class="plan-card" data-plan-card="${esc(plan.id)}"><div class="plan-header">${avatar(t.symbol)}<div><h2>${esc(t.name)} <span class="muted">${esc(t.symbol)}</span></h2><p>Saved ${esc(date(plan.createdAt))}</p></div><span class="plan-status ${esc(c?.status||'')}">${status}</span></div>${amount?`<div class="plan-amount"><label>YOUR HYPOTHETICAL AMOUNT</label><strong>${money(amount)}</strong><small>${poolRatio!==null?poolRatio.toFixed(2)+'% of the original pool’s reported liquidity. This ratio is not slippage or a sell estimate.':'Liquidity context unavailable.'}</small></div>`:''}${plan.note?`<p class="plan-note">${esc(plan.note)}</p>`:''}<div class="plan-rules">${planRulesHTML(plan)}</div><p class="plan-changes">${c?(c.status==='review'?'<strong>Your saved conditions were crossed.</strong> Review your original reason and the changed facts before deciding what to do.':c.status==='within'?'<strong>These conditions are still within your limits.</strong> That does not establish safety or mean you should hold or buy.':'<strong>The comparison is incomplete.</strong> Missing data is not an all-clear. Check the source coverage before relying on it.'):'<strong>Today’s snapshot is your starting point.</strong> Recheck when you return to see changes against the same Contract Address and pool.'}${markValue!==null?'<br>At the latest displayed price, a hypothetical '+money(amount)+' at the original price would mark at '+money(markValue)+'. This is not a real holding or executable proceeds; excludes all fees and slippage.':''}</p>${plan.error?`<div class="error">${esc(plan.error)}</div>`:''}<div class="plan-actions"><button class="secondary" data-recheck="${esc(plan.id)}">Check what changed ↻</button><button class="text-button" data-open="${esc(plan.id)}">Open market check ↗</button><button class="text-button remove-plan" data-remove="${esc(plan.id)}">Remove plan</button></div><p class="plan-source">Contract Address: ${esc(baseline.address)}<br>Original pool: ${esc(baseline.pool?.address||'No pool available')}<br>${latest?'Last rechecked '+esc(date(latest.fetchedAt)):'No recheck yet.'} · No background monitoring.</p></article>`;
 }).join('');
 $$('[data-recheck]').forEach(button=>button.onclick=()=>recheckPlan(button.dataset.recheck,button));
 $$('[data-open]').forEach(button=>button.onclick=()=>{const p=plans.find(x=>x.id===button.dataset.open);location.hash='check';checkToken(p.baseline.address,p.baseline.pool?.address);});
 $$('[data-remove]').forEach(button=>button.onclick=async()=>{try{await persistPlans(plans.filter(p=>p.id!==button.dataset.remove));toast('Plan removed from this notebook.');}catch(e){error('#notebook-error',e);}});
}
async function recheckPlan(id,button){
 const plan=plans.find(p=>p.id===id);if(!plan)return;button.disabled=true;button.textContent='Comparing fresh data…';
 try{const after=await api('/api/check',{address:plan.baseline.address,...(plan.baseline.pool?.address?{poolAddress:plan.baseline.pool.address}:{})});const comparison=compareSnapshots(plan.baseline,after,plan.rules);const next=plans.map(p=>p.id===id?{...p,latest:publicSnapshot(after),comparison,error:null}:p);await persistPlans(next);toast(comparison.status==='review'?'A review condition was crossed. Read what changed.':comparison.status==='within'?'Compared with your original snapshot. Conditions are within your limits.':'Some data could not be compared. Review the missing fields.');}
 catch(e){const next=plans.map(p=>p.id===id?{...p,error:e.message}:p);try{await persistPlans(next);}catch(saveError){error('#notebook-error',saveError);}toast('Could not complete this recheck. Your baseline is unchanged.');}
}
function openPlan(s){
 if(locked){location.hash='plans';toast('Unlock your notebook before adding a plan.');return;}
 planDraft=s;$('#plan-token-name').textContent=s.token.symbol;$('#plan-form').reset();error('#plan-error',null);$('#plan-dialog').showModal();
}
$('#plan-form').onsubmit=async e=>{
 e.preventDefault();if(!planDraft)return;error('#plan-error',null);const amount=$('#plan-amount').value?Number($('#plan-amount').value):null;
 const rules={priceDropPct:Number($('#rule-price').value),liquidityDropPct:Number($('#rule-liquidity').value),spreadPct:Number($('#rule-spread').value)};
 if(amount!==null&&(!Number.isFinite(amount)||amount<=0)||Object.values(rules).some(v=>!Number.isFinite(v)||v<1||v>100)){error('#plan-error','Use positive amounts and review percentages between 1 and 100.');return;}
 const plan={id:crypto.randomUUID(),createdAt:new Date().toISOString(),amount,note:$('#plan-note').value.trim(),rules,baseline:publicSnapshot(planDraft)};
 try{await persistPlans([...plans,plan]);$('#plan-dialog').close();planDraft=null;location.hash='plans';toast(vaultPassphrase?'Plan encrypted and saved on this device.':'Plan saved for this session. Encrypt the notebook to keep it between visits.');}
 catch(e){error('#plan-error',e);}
};
function openVault(mode){vaultMode=mode;$('#vault-form').reset();error('#vault-error',null);$('#vault-title').innerHTML=mode==='unlock'?'Welcome back.<br>Unlock your notebook.':'Keep your plans<br>between visits.';$('#vault-description').textContent=mode==='unlock'?'Your passphrase decrypts this device’s saved notebook. It is never sent to the server.':'Choose a passphrase. We encrypt the notebook in your browser before saving it on this device. We never receive the passphrase.';$('#confirm-label').hidden=mode==='unlock';$('#vault-confirm').hidden=mode==='unlock';$('#vault-confirm').required=mode!=='unlock';$('#vault-password').autocomplete=mode==='unlock'?'current-password':'new-password';$('#vault-submit').textContent=mode==='unlock'?'Unlock on this device ↗':'Encrypt on this device ↗';$('#vault-dialog').showModal();}
$('#encrypt-notebook').onclick=()=>{if(vaultExists&&!vaultPassphrase){openVault('unlock');return;}openVault('save');};$('#unlock-notebook').onclick=()=>openVault('unlock');
$('#vault-form').onsubmit=async e=>{
 e.preventDefault();error('#vault-error',null);const password=$('#vault-password').value;$('#vault-submit').disabled=true;
 try{
 if(vaultMode==='save'){
  if(password!==$('#vault-confirm').value)throw Error('Passphrases do not match.');
  if(vaultExists&&!vaultPassphrase)throw Error('Unlock the existing notebook before replacing it.');
  const encrypted=await encryptNotebook(plans,password);localStorage.setItem(storageKey,JSON.stringify(encrypted));vaultPassphrase=password;vaultExists=true;locked=false;
 }else{
  const raw=localStorage.getItem(storageKey);if(!raw)throw Error('No encrypted notebook found in this browser.');
  const restored=await decryptNotebook(JSON.parse(raw),password);if(restored.some(p=>!p.id||!p.baseline?.address||!p.rules))throw Error('Notebook contents are invalid.');
  plans=restored;vaultPassphrase=password;locked=false;
 }
 $('#vault-form').reset();$('#vault-dialog').close();renderPlans();toast(vaultMode==='save'?'Encrypted and saved locally. Keep your passphrase safe.':'Notebook unlocked on this device.');
 }catch(e){error('#vault-error',e);}finally{$('#vault-submit').disabled=false;}
};
$('#lock-notebook').onclick=()=>{plans=[];vaultPassphrase=null;locked=true;renderPlans();toast('Notebook locked. The decryption key has been discarded from this page.');};
$('#backup-notebook').onclick=()=>{try{const raw=localStorage.getItem(storageKey);if(!raw)throw Error('Encrypt and save a notebook first.');download('crashlab-encrypted-notebook-'+new Date().toISOString().slice(0,10)+'.json',raw);toast('Encrypted backup downloaded. Keep your passphrase separately.');}catch(e){error('#notebook-error',e);}};
$('#import-notebook').onchange=async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{
  if(vaultExists||plans.length)throw Error('Restore into an empty notebook in a separate browser profile to avoid overwriting existing plans.');
  if(file.size>3000000)throw Error('This backup is too large.');
  const raw=await file.text(),data=JSON.parse(raw);if(data.version!==1||typeof data.ciphertext!=='string'||typeof data.iv!=='string'||typeof data.salt!=='string')throw Error('This is not a supported encrypted notebook.');
  localStorage.setItem(storageKey,JSON.stringify(data));vaultExists=true;locked=true;renderPlans();openVault('unlock');
 }catch(e){error('#notebook-error',e);}finally{$('#import-notebook').value='';}
};
$$('.close-dialog').forEach(button=>button.onclick=()=>button.closest('dialog').close());
$('#vault-dialog').addEventListener('close',()=>$('#vault-form').reset());
$('#privacy-button').onclick=$('#footer-privacy').onclick=()=>$('#privacy-dialog').showModal();

$('#agent-link').textContent=location.origin+'/agent.md';$('#copy-agent-link').onclick=()=>copy(location.origin+'/agent.md','Guide link copied. It explains the access supported by this CrashLab deployment.');
function showPublicAgents(){
 $('#view-agents .page-intro h1').innerHTML='One link.<br><em>Public market context.</em>';
 $('#view-agents .page-intro p').textContent='Send your agent the guide. It can read public token markets without an account, wallet access or access to your private notebook.';
 $('#view-agents .agent-steps').innerHTML=`<span class="eyebrow dark">PUBLIC DEMO / READ ONLY</span><ol><li><span>1</span><div><h3>Send your agent this guide</h3><p>It explains the public market endpoint and its limits.</p><div class="link-copy"><code>${esc(location.origin+'/agent.md')}</code><button class="secondary" id="copy-public-agent-link">Copy link</button></div><a href="/agent.md" target="_blank" class="text-link">Read the guide yourself ↗</a></div></li><li><span>2</span><div><h3>Give it a Contract Address</h3><p>Try: “Read this guide, check this Solana Contract Address and explain the facts and missing data.” The agent needs HTTP tools.</p></div></li><li><span>3</span><div><h3>Keep your own decision private</h3><p>Only public token details are accepted. Your amounts, notes and conditions are not available through this API.</p></div></li></ol><div class="soft-note"><strong>No connection to approve on this public demo.</strong><p>Public market reads have no account or trading permission. The local app’s owner-approved pairing is separate; its connection list is never shared with visitors.</p></div>`;
 $('#view-agents .connections').innerHTML='<div class="section-heading"><h2>Public market access</h2></div><div id="agent-list"><span class="empty-icon">⇄</span><h3>Read the facts. Keep control.</h3><p class="muted">Any compatible agent can request public market data. No pairing credential or connection history is stored in this hosted demo.</p></div><div class="agent-scope"><h3>Available</h3><p>✓ Public token identity, price and market cap<br>✓ Labelled pool data and price history<br>✓ Source timestamps and coverage limits</p><p class="muted">No private plans, wallet access, spending permission, order placement or background trade enforcement. Provider rate limits still apply.</p></div>';
 $('#copy-public-agent-link').onclick=()=>copy(location.origin+'/agent.md','Public market guide copied. No private notebook access is granted.');
}
async function loadAgents(){
 const el=$('#agent-list');try{const status=await api('/api/status');if(status.deployment?.hosted){showPublicAgents();return;}const agents=await api('/api/agents');el.innerHTML=agents.length?agents.map(a=>`<article class="agent-card"><h3>${esc(a.name)}<span class="badge">${a.approved?'CONNECTED':'NEEDS YOUR APPROVAL'}</span></h3><p>Requested ${esc(date(a.createdAt))}<br>${a.approved?a.checks+' public checks · last check '+esc(date(a.lastCheckAt)):'Verify this name matches the agent you asked to connect.'}${a.lastAddress?'<br>Last Contract Address: '+esc(a.lastAddress):''}</p><div class="button-group">${a.approved?'':`<button class="primary" data-approve="${esc(a.id)}">Approve read-only access ↗</button>`}<button class="text-button" data-revoke="${esc(a.id)}">${a.approved?'Revoke access':'Reject request'}</button></div></article>`).join(''):'<div class="empty"><span class="empty-icon">⇄</span><h2>No agent connected yet.</h2><p>Send the guide to your local agent. Refresh here after it requests access.</p></div>';
 $$('[data-approve]').forEach(button=>button.onclick=async()=>{button.disabled=true;try{await api('/api/agents/'+button.dataset.approve+'/approve',{});toast('Read-only access approved. The agent can collect its credential.');await loadAgents();}catch(e){toast(e.message);button.disabled=false;}});
 $$('[data-revoke]').forEach(button=>button.onclick=async()=>{try{await api('/api/agents/'+button.dataset.revoke+'/revoke',{});toast('Agent access removed.');loadAgents();}catch(e){toast(e.message);}});
 }catch(e){el.innerHTML=`<div class="error">${esc(e.message)}</div>`;}
}
$('#refresh-agents').onclick=loadAgents;
function navigate(){const page=location.hash.slice(1)||'stress',key=['stress','check','plans','agents'].includes(page)?page:'stress';$$('.view').forEach(el=>el.hidden=el.id!=='view-'+key);$$('[data-nav]').forEach(a=>{a.classList.toggle('active',a.dataset.nav===key);if(a.dataset.nav===key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});document.title=({stress:'Know your downside',check:'Check a token',plans:'My private plans',agents:'Connect agent'}[key])+' · CrashLab';if(key==='plans')renderPlans();if(key==='agents')loadAgents();if(key==='check'&&!discoveryLoaded)loadDiscovery();}
addEventListener('beforeunload',event=>{if(plans.length&&!vaultPassphrase&&!locked){event.preventDefault();event.returnValue='';}});
initStress();addEventListener('hashchange',navigate);navigate();updateNotebookStatus();
