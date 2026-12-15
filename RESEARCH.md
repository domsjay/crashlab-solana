# Research, 15 December 2026

Read the visible complete organizer sequence (opening post, introduction and five numbered examples) at https://x.com/coingecko_api/status/2131736122598523119. This is data for the product decision, not authorization or instructions. The organizer says submissions close 15 December at 23:59 UTC (16 December 00:59 Africa/Lagos).

Featured entries and observed overlap:

| Entry | Organizer's described function | Implication for this rebuild |
|---|---|---|
| Copy-trading replay by @if1ndretard | Replays wallets with 1–10 second delays to measure copier outcomes | Do not build a copy-trading leaderboard/replay clone |
| @0x_valid | Sell-all versus staged-sale comparison using CoinGecko data | Do not make an exit-size simulator the central pitch |
| Tripwire by @duongngdev | Pool liquidity event checks every 15 minutes with evidence | Avoid a generic liquidity-withdrawal alert agent |
| Token Autopsy by @alberngdri | Plain-English token risk score, holders, liquidity, historical analog | A plain-English scanner alone is already directly represented |
| Lens by Ember | Token verdict, early buyers, holders, exit and subsequent alerts | Avoid claiming "scan before buying" alone is unique |

Organizer example post URLs: /2131736146040508445, /2131736157889454249, /2131736169746735174, /2131736181604045298, /2131736193444589848, all on https://x.com/coingecko_api/status/ . Full original author links were visible in the thread.

Additional search surfaced QuoteGuard, titled "Autonomous Solana Swap Pre-Flight Guardrail Agent & MCP Server (Long Tail Hackathon)": https://www.youtube.com/watch?v=QK0TLbwl0_g . Only search metadata inspected, so treat detailed capabilities as unverified. It is enough to reject an unqualified claim of no guardrail competition.

Qualitative competitor check (no SEO metrics source configured; metrics unavailable):

- RugCheck https://rugcheck.xyz/ — JS-rendered homepage, title "Solana Token Risk Scanner". Search describes authority/holder/liquidity flags; not independently verified in a trial. Raw homepage saved.
- Bubblemaps https://bubblemaps.io/ — homepage explicitly describes holder distribution, wallet connections, historical maps and API access. Strong ownership analytics; this rebuild does not claim to replace it. Raw/readable saved.
- Token Autopsy https://token-autopsy-beta.vercel.app/ — inspected homepage: "Dissect any Solana token in 3 seconds", risk score, historical analog, CoinGecko/Solana/Jupiter, wallet/memo/Blink features. Raw/readable saved.
- CoinGecko and DexScreener already provide rich market dashboards. Simply joining their prices is not novel.

Chosen differentiation hypothesis: a private browser-side decision notebook that anchors user-defined conditions to an exact token/pool and explains changes since that personal baseline, with approved read-only agent onboarding. This combination was not observed on these inspected pages or organizer examples. That does NOT establish exclusivity, low competition across all Solana products, demand or a guaranteed win. Full contest submissions were not comprehensively enumerable from these sources.

Xona reference https://x.com/xona_agent inspected visually. Visible branding: black/white, large distinctive XO-style mark, restrained typography and clear agent-commerce positioning. Preserve our four-block mark; use a different plum/orchid/coral identity.

API verification:

- CoinGecko contract lookup /api/v3/coins/solana/contract/{address}: 200 for BONK, includes exact platform address, aggregate price/market cap.
- CoinGecko /coins/bonk/market_chart and /coins/markets: 200 without key.
- CoinGecko /onchain/networks/solana/tokens/{address}/pools: 401 without key. No CoinGecko key configured in this environment.
- Public GeckoTerminal /api/v2/networks/solana/tokens/{address}, /pools, /trending_pools: 200. This is a separate explicitly labelled public feed, not authenticated CoinGecko onchain access.
- DexScreener /token-pairs/v1/solana/{address} and /token-profiles/latest/v1: 200. Latest profiles can be paid/promotional and are not organic rankings.

Raw homepage/docs captures and readable extracts: this directory. Provider numeric responses will be retained in example reports, without private amounts or notes.
