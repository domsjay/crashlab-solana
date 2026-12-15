const DAY=86400000;
export function diagnoseHistory(asset,{now=Date.now(),minimumMoves=7}={}){
 const today=Math.floor(now/DAY),closes=new Map();let observations=0;
 for(const point of [...(asset.history||[])].filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[1]>0).sort((a,b)=>a[0]-b[0])){
  if(point[0]<0||Math.floor(point[0]/DAY)>=today)continue;
  observations++;closes.set(Math.floor(point[0]/DAY),point);
 }
 const days=[...closes.keys()];let consecutiveMoves=0;
 for(let i=1;i<days.length;i++)if(days[i]-days[i-1]===1)consecutiveMoves++;
 const base={observations,completeDays:days.length,consecutiveMoves,firstAt:closes.get(days[0])?.[0]??null,lastAt:closes.get(days.at(-1))?.[0]??null,canReplay:false};
 const done=(code,title,detail,nextStep,canReplay=false)=>({...base,code,title,detail,nextStep,canReplay});
 const current=days.length&&days.at(-1)>=today-2;
 if(consecutiveMoves>=minimumMoves&&current)return done('ready','Ready to replay',`${days.length} completed UTC days · ${consecutiveMoves} daily moves.`, 'Run your mix to find the dates all tokens share.',true);
 const chartErrors=(asset.sources||[]).filter(s=>s.status!=='ok'&&/market_chart|\/ohlcv\//.test(s.url||''));
 const limited=chartErrors.find(s=>s.httpStatus===429),access=chartErrors.find(s=>[401,403].includes(s.httpStatus));
 if(limited)return {...done('rate_limited','History request was rate limited','The price provider paused this request. This says nothing about the token’s age or listing.','Wait at least one minute, then retry. A CoinGecko Demo key can improve access.'),retryAt:limited.retryAt||null};
 if(access)return done('access_required','History needs API access','The provider did not authorize this history request.','Configure a CoinGecko key with access to this endpoint, then retry.');
 if(chartErrors.length)return done('provider_unavailable','History could not be loaded','The price-history request failed. The token can still be listed and trading.','Retry when the source is available. You can still use the separate hypothetical drop.');
 if(days.length&&!current)return done('stale_history','History is out of date','The latest completed price day is more than two UTC days old.','Refresh the data or review the source. We do not present this as a current replay.');
 if(days.length)return done('short_history','More price history needed',`${consecutiveMoves} daily moves returned; at least ${minimumMoves} are needed. A listing alone does not ensure full history.`, 'Review the returned dates. Remove this token to test the remaining mix, or use a hypothetical drop.');
 return done('no_history','No usable price history returned','We found no valid completed daily price observations in this response.','Check the Contract Address and sources, then retry. Missing data never means zero risk.');
}
