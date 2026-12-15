const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const pct=(a,b)=>num(a)!==null&&num(b)!==null&&b>0?Math.round((a/b-1)*10000)/100:null;
export function assess(s){
 const token=s.token,pool=s.pool,spread=token.price>0&&s.crossCheck?.price>0?Math.round(Math.abs(s.crossCheck.price/token.price-1)*10000)/100:null;
 return [
  {id:'identity',status:s.identity?.matched?'observed':'unknown',title:s.identity?.matched?'Contract Address matched':'No CoinGecko listing match',detail:s.identity?.matched?'CoinGecko lists this exact Solana Contract Address. A listing is not a security audit.':'This exact address has not been matched to a CoinGecko listing. That alone does not mean a scam. Confirm the address independently.'},
  {id:'marketcap',status:token.marketCap>0?'observed':'unknown',title:token.marketCap>0?'Market cap is available':'Market cap is not verified',detail:token.marketCap>0?'Market cap uses the provider’s circulating-supply estimate. It is not cash in the pool.':'Fully diluted value may be available, but it is not substituted for circulating market cap.'},
  {id:'liquidity',status:pool?.liquidityUsd>0?'observed':'unknown',title:pool?.liquidityUsd>0?'Pool liquidity is visible':'Pool liquidity is unavailable',detail:'This is reported liquidity in one selected pool, not a sell quote, locked liquidity, or a guarantee that you can exit. Rechecks use this exact pool.'},
  {id:'price',status:spread===null?'unknown':spread>5?'attention':'observed',value:spread,title:spread===null?'Only one usable price source':spread>5?'Price sources differ':'Two market views compared',detail:'CoinGecko/GeckoTerminal and DexScreener may sample different markets at different times and may share upstream data. A gap is a reason to check, not an arbitrage quote.'},
  {id:'security',status:'unknown',title:'Contract security has not been checked',detail:'Holder concentration, freeze controls, transfer restrictions and the ability to sell are outside this market check. Use a specialist checker before committing funds.'}
 ];
}
export function compareSnapshots(before,after,rules){
 if(before.address!==after.address)throw Error('Contract Addresses do not match');
 const samePriceSource=before.token.priceSource===after.token.priceSource;
 const priceChangePct=samePriceSource?pct(after.token.price,before.token.price):null;
 const samePool=Boolean(before.pool?.address)&&before.pool.address===after.pool?.address&&before.pool.provider===after.pool?.provider;
 const liquidityChangePct=samePool?pct(after.pool.liquidityUsd,before.pool.liquidityUsd):null;
 const spread=after.token.price>0&&after.crossCheck?.price>0?Math.abs(after.crossCheck.price/after.token.price-1)*100:null;
 const fetchAge=Date.now()-Date.parse(after.fetchedAt);
 const providerAge=after.token.updatedAt?Date.now()-Date.parse(after.token.updatedAt):null;
 const dataCurrent=Number.isFinite(fetchAge)&&fetchAge>=-60000&&fetchAge<600000&&(providerAge===null||Number.isFinite(providerAge)&&providerAge>=-60000&&providerAge<600000);
 const evaluations=[
  {id:'price',title:'Price drop',status:priceChangePct===null?'unknown':priceChangePct<=-rules.priceDropPct?'crossed':'within',value:priceChangePct,threshold:rules.priceDropPct,detail:samePriceSource?'Compared with the same price feed when you saved this plan.':'The primary price feed changed. A price-change claim is withheld to avoid comparing different markets.'},
  {id:'liquidity',title:'Liquidity drop',status:liquidityChangePct===null?'unknown':liquidityChangePct<=-rules.liquidityDropPct?'crossed':'within',value:liquidityChangePct,threshold:rules.liquidityDropPct,detail:samePool?'Compared with reported liquidity in your original pool from the same feed. A change does not establish a withdrawal event.':'Original pool and data feed could not both be matched. No liquidity-change claim is made.'},
  {id:'spread',title:'Price-source difference',status:spread===null?'unknown':spread>=rules.spreadPct?'crossed':'within',value:spread===null?null:Math.round(spread*100)/100,threshold:rules.spreadPct,detail:'Difference between the primary price and DexScreener. Not a trade quote.'}
 ];
 if(!dataCurrent)for(const r of evaluations){r.status='unknown';r.detail='The recheck snapshot or provider price timestamp is older than ten minutes, invalid, or in the future. Refresh before relying on this comparison.';}
 return {status:evaluations.some(r=>r.status==='crossed')?'review':evaluations.some(r=>r.status==='unknown')?'incomplete':'within',priceChangePct,liquidityChangePct,rules:evaluations,dataCurrent};
}
export function relativePerformance(history,solHistory){
 const clean=h=>(h||[]).filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&p[1]>0).sort((a,b)=>a[0]-b[0]);
 const a=clean(history),b=clean(solHistory);if(a.length<2||b.length<2)return null;
 const start=Math.max(a[0][0],b[0][0]),end=Math.min(a.at(-1)[0],b.at(-1)[0]);if(end-start<3600000)return null;
 const nearest=(h,t)=>h.reduce((best,p)=>Math.abs(p[0]-t)<Math.abs(best[0]-t)?p:best,h[0]);
 const a0=nearest(a,start),b0=nearest(b,start),a1=nearest(a,end),b1=nearest(b,end);
 if([Math.abs(a0[0]-b0[0]),Math.abs(a1[0]-b1[0])].some(d=>d>7200000)||a1[0]<=a0[0]||b1[0]<=b0[0])return null;
 const tokenRatio=a1[1]/a0[1],solRatio=b1[1]/b0[1];
 return {tokenPct:(tokenRatio-1)*100,solPct:(solRatio-1)*100,vsSolPct:(tokenRatio/solRatio-1)*100,from:Math.max(a0[0],b0[0]),to:Math.min(a1[0],b1[0]),note:'Historical price comparison over overlapping observations; excludes fees, slippage and execution.'};
}
