# Earlier development notes

Archived on 16 December 2026 when the README was reorganized. This document preserves earlier implementation and verification notes. Statements about setup, deployment status, remaining work and test counts may have been superseded. Use the [current README](../README.md) for the supported walkthrough and current evidence summary.

---

# CrashLab — know your downside

**Live demo:** [crashlab-solana.vercel.app](https://crashlab-solana.vercel.app). Version 0.4.1 runs on Vercel with HTTPS host/origin checks, security headers and stateless public agent reads. The homepage, API status and live Daydreams/SOL history requests were verified without a signed-in session. See [deployment setup](../DEPLOYMENT.md).

**Source:** [domsjay/crashlab-solana](https://github.com/domsjay/crashlab-solana). Production branch: `main`. Pushes to `main` trigger Vercel builds and update the same live URL after the complete test suite passes. Local edits alone do not publish.

CrashLab helps a Solana trader understand a hypothetical dollar loss before committing money: **choose tokens → replay shared bad days → rehearse a smaller mix**. It uses real CoinGecko history and keeps entered dollar amounts in the browser. This is a public testing demo.

**Contest category: Trading & Financial Markets.** The [official track](https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data/) includes position sizing and management tools, risk dashboards and paper trading. CoinGecko data is the calculation input here, not a decorative price ticker. See [eligibility and sources](../ELIGIBILITY-AND-DIRECTION.md). No claim of guaranteed eligibility, unique competition or winning odds is made.

## Screenshots

### Choose a token mix

![CrashLab token mix with SOL, BONK and JUP](../docs/screenshots/crashlab-01-token-mix-20261216.png)

Enter the dollar amounts you want to test, or start with an example. This screen shows a hypothetical $300 mix split across SOL, BONK and JUP, with prices, market caps and available history from CoinGecko. These are sample amounts, not the user's holdings.

### Read the loss and try a smaller mix

![CrashLab historical loss review and smaller-mix controls](../docs/screenshots/crashlab-02-loss-review-20261216.png)

In this saved example, the worst shared day in the available history would reduce the $300 mix by $54.27. The controls let you reduce each amount and compare the result across the same observed days. This is a historical scenario, not a forecast or a limit on future losses; no trade is placed.

## Run

Node.js 24 recommended. No package install, build step, database, wallet or AI subscription is needed to run it.

```sh
npm start
```

Open **http://127.0.0.1:4318/#stress**. On this Mac, you can also double-click `Launch CrashLab.command` and leave Terminal running.

## Try the real flow

1. Click **DREAMS + SOL**, then **Show my downside**. The $100 per token amounts are clearly labelled examples.
2. Read the actual token names, price, market cap and history coverage. Daydreams resolves to `GMzuntWYJLpNuCizrSR7ZXggiMdDzTNiEmSNHHunpump`, confirmed against CoinGecko’s Solana platform entry.
3. Read the worst shared observed day in dollars and each token’s contribution. It is the same UTC day across the mix, not each token’s separate worst day combined.
4. Enter a sample loss budget, or edit amounts under **Rehearse a smaller mix**. Every shared day is recalculated locally. The difference stays as hypothetical cash at 0% daily return. No order is placed or recommended.
5. Search token names or paste a CoinGecko page link. Names produce explicit candidates. Selecting a listing must resolve a valid Solana Contract Address; there is no automatic ticker-to-token guess.
6. Under **Check a token**, inspect CoinGecko market context, selected-pool liquidity, DexScreener cross-checks and performance against SOL. Fresh DexScreener profiles have **Add to mix** actions. Profiles may be paid/promotional and are not organic trending rankings or endorsements.
7. Save personal review conditions in **My private plans**. Encrypt the notebook locally if you want to keep those plans between visits. The stress mix itself is session-only; its full JSON export contains entered amounts and comparison results.

## CoinGecko’s core role

- `/search` supplies listing candidates. `/coins/{id}` resolves CoinGecko links to the listing’s actual Solana Contract Address.
- `/coins/solana/contract/{address}` confirms listed-token identity and supplies price, circulating market cap, fully diluted value and update timestamps.
- `/coins/{id}/market_chart?vs_currency=usd&days=30` supplies the price observations used to calculate daily moves, same-day portfolio scenarios, loss contributions, correlations and changed-position comparisons. Both main and detail screens share this chart path and cache.
- SOL/BONK/JUP use pinned Contract Address mappings and one shared `/coins/markets` request to reduce API load. A failed current-price request does not discard an otherwise usable history.
- With a suitable configured key, `/onchain/networks/solana/...` supplies token, pool and OHLCV data. Without a key, the app uses the separately labelled public **GeckoTerminal API** for that pool data. This is not authenticated CoinGecko onchain access.
- DexScreener supplies promotional-profile discovery and another pool price/liquidity view. Reported market cap is labelled by source; fully diluted value is never substituted for circulating market cap. Providers can share upstream data.

Public CoinGecko API calls worked in the live test without a key, including Daydreams. They can be rate limited. For normal use, configure your own CoinGecko Demo or Pro key privately in `.env`, following `.env.example`, then restart. The key stays server-side in request headers. No key is created, purchased or bundled. Ordinary [Demo registration](https://docs.coingecko.com/docs/setting-up-your-api-key) is separate from the closed complimentary hackathon Analyst-access form.

## What “not enough data” now means

The former unfamiliar-token path fetched token history, a SOL benchmark and another longer history. A failed longer request could leave only a short series and produce a generic coverage message. Listed-token stress lookup now requests one 30-day chart directly after identity resolution. The detail view uses that same chart path.

Every asset is diagnosed separately: ready, rate limited, access required, provider unavailable, short history, stale history, or no usable observations. A failed chart request is never described as the token being too new or unlisted. Usable chart history is not hidden by an unrelated failed source.

At least seven shared adjacent daily moves must align. If blocked, the entire historical result is paused. The full mix remains in the explicitly hypothetical drop scenario. A user can choose **Remove & retest**; the next result explicitly says its scope covers only the remaining tokens. There is no silent omission or invented flat return.

## Method and practical limits

For each token, choose its last valid observation in each completed UTC day. Discard the current partial day, do not fill missing dates, and require closes across tokens to align within 90 minutes on both sides of each return. At least seven shared adjacent daily moves are required. Latest completed observations older than two UTC days block a current replay. Correlation needs at least eight shared moves and nonconstant series.

Each observed same-day return is applied independently to today’s entered dollar mix. Weights reset between scenarios. This is **not a continuous backtest, executable P&L, maximum possible loss, forecast or probability**. Fees, slippage, liquidation, taxes, token failure, hacks and vanished liquidity are excluded.

The smaller-mix comparison only permits reducing each original position. It recomputes every original shared day; the lowest day can change. Unallocated dollars are hypothetical cash with a zero daily return, not a stablecoin or cash-product guarantee. The budget helper scales proportionally; displayed amounts are rounded down to cents and the resulting sample is recalculated. Future losses can exceed any entered budget.

Listed-token charts are aggregate market histories. Pool charts are selected-pool histories, with daily candle close times represented at the end of the UTC bucket. Different feeds can disagree. Selected liquidity is the largest reported among returned pools, not all Solana liquidity or an executable exit quote.

Market/listing/history responses can cache for up to five minutes; most pool and discovery responses use one or two minutes. Failed responses cache for at most a minute. Original provider timestamps and fetch times are preserved separately. There is no hidden fixture fallback, proxy rotation or automatic failed-request retry.

## Privacy and agents

Dollar amounts, notes, conditions, budget and comparisons are computed in browser memory. Server endpoints reject private fields. Public token names, links and Contract Addresses are sent to the CrashLab server and named providers. Hosting and data providers may retain request logs. No third-party analytics, wallet connection, signing, remote fonts or automatic AI upload of private plans is used.

The optional notebook uses AES-256-GCM and PBKDF2-SHA256 with a random salt, 310,000 iterations and a random 96-bit IV. Encrypted backups can be restored into an empty notebook. Keep the passphrase separately; there is no cloud recovery. This protects stored notes, not an unlocked device or public token lookups. No privacy-network, post-quantum wallet or anonymous-trading claim is made.

**Connect agent** provides `/agent.md`. On the public demo, a compatible hosted or local agent can request stateless public market reads; no private notebook or trading access is granted. In the localhost version, a compatible local agent requests pairing, waits for owner approval, and receives an in-memory read-only public-market credential. It expires after one hour or server restart and can be revoked. Hosted agents cannot reach localhost. An example deterministic local client is in `scripts/local-agent.mjs`; it is not a language model.

Claude Fable 5.2 was used through the documented **Ace AI Chat MCP** for this build’s `public/sizing.mjs` helper. Its returned code was reviewed and tested. The earlier, larger diagnostics generation timed out; no code contribution is claimed for that failed request. Job state and responses are retained in the workspace `work/` folder, outside the shareable app. No paid AI inference is required for end users; their amounts are not sent to Fable.

## Verify and submit

```sh
npm test
npm run check
```

See [verification](../VERIFICATION.md), [demo script](../DEMO.md), [submission checklist](../SUBMISSION.md), and dated public-only examples in `examples/`. Examples are records of specific live checks, not current quotes or a replacement for live API responses.

Local mode binds to `127.0.0.1` and retains owner-approved pairing. The Vercel adapter accepts configured HTTPS hosts and uses stateless public-market agent reads instead of sharing local owner state across visitors. Private notebook contents remain in each browser. Request limits and caches are best effort per running instance; use distributed controls before significant traffic or paid API usage. The contest form is submitted separately from this repository.
