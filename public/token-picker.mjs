const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function post(path,query){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query})});const d=await r.json();if(!r.ok)throw Error(d.error||'Token lookup failed.');return d;
}
export async function pickToken(query,target,onSelect){
 target.hidden=false;target.innerHTML='<p class="picker-status" role="status">Searching CoinGecko…</p>';
 try{
  const data=await post('/api/token-search',query);
  if(data.candidates.length===1&&data.candidates[0].address){target.hidden=true;await onSelect(data.candidates[0]);return;}
  target.innerHTML=`<div class="picker-heading"><strong>Choose the exact listing</strong><button type="button" class="text-button" data-close-picker>Close ×</button></div><p class="picker-status">Names can be copied. We verify the Solana Contract Address after you choose.</p>${data.candidates.length?data.candidates.map((t,i)=>`<button type="button" class="token-candidate" data-candidate="${i}"><span class="token-avatar">${e(t.symbol?.slice(0,3))}</span><span><strong>${e(t.name)} <small>${e(t.symbol)}</small></strong><small>CoinGecko · ${e(t.coingeckoId)} · confirm Solana next</small></span><span>↗</span></button>`).join(''):'<p class="picker-status">No listings returned. Try the exact Contract Address instead.</p>'}<p class="picker-error error-text" role="status"></p>`;
  target.querySelector('[data-close-picker]').onclick=()=>{target.hidden=true;};
  target.querySelectorAll('[data-candidate]').forEach(button=>button.onclick=async()=>{
   target.querySelectorAll('button').forEach(b=>b.disabled=true);const status=target.querySelector('.picker-error');status.textContent='Confirming Solana Contract Address…';
   try{const t=data.candidates[Number(button.dataset.candidate)],resolved=await post('/api/token-resolve','https://www.coingecko.com/en/coins/'+encodeURIComponent(t.coingeckoId));await onSelect(resolved);target.hidden=true;}
   catch(error){status.textContent=error.message;target.querySelectorAll('button').forEach(b=>b.disabled=false);}
  });
 }catch(error){target.innerHTML=`<p class="picker-status error-text" role="alert">${e(error.message)}</p>`;}
}
