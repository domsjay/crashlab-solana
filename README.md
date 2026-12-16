# CrashLab

See what a bad day could cost your Solana token mix.

Choose up to five tokens and enter hypothetical dollar amounts. CrashLab uses CoinGecko history to find their worst shared observed day, shows the loss in dollars, and lets you test smaller positions against the same sample.

[Open CrashLab](https://crashlab-solana.vercel.app) · [Watch the demo](https://youtu.be/ApLGBBRMAoE) · [Try a rehearsal](#try-a-rehearsal) · [Screenshots](#screenshots) · [Recorded example](#a-recorded-example) · [Run locally](#run-locally)

## Who it helps

A Solana trader can check how several tokens fell together before choosing how much to put at risk. CrashLab shows each token's contribution to the loss and recalculates the sample when you reduce an amount. It helps you review exposure; it does not place trades or predict a maximum future loss.

You can use the app without an account or wallet. Entered dollar amounts are calculated in your browser. Public token searches still go to the server and named data providers.

Our separate project, [AgentBench](https://github.com/domsjay/solana-agentbench), tests an agent's trading choices. CrashLab tests a token mix chosen by you.

## Try a rehearsal

1. Open the [live app](https://crashlab-solana.vercel.app/#stress) and choose **DREAMS + SOL** or **SOL + BONK + JUP**. Each example starts with hypothetical amounts of $100 per token.
2. Check the names, Contract Addresses, prices, market caps and available history. You can change the amounts or look up other Solana tokens.
3. Choose **Show my downside**. Read the worst shared observed day and which tokens contributed to its dollar loss.
4. Enter a sample loss budget and choose **Show smaller mix**, or reduce individual amounts under **Rehearse a smaller mix**.
5. Compare the recalculated loss and the hypothetical cash left over. Review the dates and coverage before using the result to inform your own decision.

Allow the live data requests to finish. If history is missing or CoinGecko is rate limited, the app explains the gap and pauses the historical result. Retry later or explicitly remove the affected token and retest. Tokens are not silently dropped and missing returns are not made flat.

## Screenshots

### Build a token mix

![CrashLab example mix with SOL, BONK and JUP](docs/screenshots/crashlab-01-token-mix-20261216.png)

This capture shows $100 each in SOL, BONK and JUP. CoinGecko supplies token identity, price, market cap and history coverage. These are sample amounts, not actual holdings.

### Read the loss and try a change

![CrashLab shared-day loss and smaller-position controls](docs/screenshots/crashlab-02-loss-review-20261216.png)

For this saved $300 example, repeating the worst shared observed day would produce a $54.27 loss. The controls below let you reduce each amount and compare the same historical sample. Fresh runs can show different values as the history window moves.

## A recorded example

A [public-data check saved on 15 December 2026](examples/daydreams-live-2026-12-15T04-19-35-301Z.json) used DREAMS and SOL with 29 shared daily moves:

| Measure | Original mix | Smaller mix |
|---|---|---|
| DREAMS amount | $100.00 | $48.66 |
| SOL amount | $100.00 | $48.66 |
| Hypothetical cash | $0.00 | $102.68 |
| Total being rehearsed | $200.00 | $200.00 |
| Worst observed sample loss | $41.10 | $20.00 |

The smaller mix came from a $20 sample loss budget, rounded down to cents and checked again across every shared day. The unrounded recalculated loss was $19.9987750615. These are hypothetical outcomes, not trades or earned returns. The screenshot above uses a different, three-token mix.

The useful finding is that several token positions can lose value on the same day. Reducing the amounts changes that observed dollar exposure. It cannot guarantee that a future loss stays within the entered budget.

To repeat the provider check against the live deployment with Node.js 24:

```sh
node scripts/verify-live.mjs https://crashlab-solana.vercel.app
```

Run it from the cloned repository. It requests public token data, uses explicit $100 example amounts and saves a new timestamped JSON file in `examples/`. Results depend on the current history window and API availability; they need not match the saved record.

## How the calculation works

CrashLab takes the last valid price observation in each completed UTC day, excludes the current partial day and aligns the same dates across all tokens. It requires at least seven shared adjacent daily moves. It does not combine each token's separate worst day into one fictional crash.

For each shared day, it multiplies each token's daily return by the amount you entered and adds the changes. Every day starts from the same mix. This is a set of separate daily scenarios, not a cumulative trading backtest.

When you reduce amounts, CrashLab recalculates every original shared day; the worst date may change. The difference stays as hypothetical cash with a zero daily return. The budget helper only reduces the original positions and rounds amounts down to cents. See the [calculation code](public/stress.mjs) and [sizing helper](public/sizing.mjs).

## How CoinGecko API is used

CoinGecko history is the input to the loss calculation and smaller-mix comparison.

| API data | Use in CrashLab |
|---|---|
| `/search` and `/coins/{id}` | Find a listing and resolve its actual Solana Contract Address |
| `/coins/solana/contract/{address}` | Confirm identity and show price, market cap and source timestamps |
| `/coins/markets` | Share market requests for pinned example tokens |
| `/coins/{id}/market_chart?vs_currency=usd&days=30` | Calculate daily moves, same-day losses, contributions and comparisons |
| Plan-supported Solana onchain endpoints | Add token, pool and candle data where access permits |

Without suitable CoinGecko onchain access, public GeckoTerminal data supplies separately labelled pool views. DexScreener provides a second pool view and recent token profiles; profiles can be promotional and are not organic rankings or endorsements. Pool history and aggregate market history can disagree. Missing market cap is not replaced with fully diluted value.

Public CoinGecko access can work without a key and can be rate limited. An optional Demo/Pro key stays on the server. [CoinGecko API](https://www.coingecko.com/en/api) · [Data providers](server/providers.mjs)

## How Solana is used

CrashLab looks up Solana tokens by Contract Address, resolves their CoinGecko identities, and reads Solana pool data where available. Tokens on another network are not silently substituted. SOL is the comparison asset in token-detail views.

The app uses Solana market and onchain pool data. It does not connect a wallet, send transactions or deploy a custom Solana program.

## Privacy and current scope

Dollar amounts, loss budgets and comparison calculations stay in the browser. The optional private notebook can be encrypted locally with AES-256-GCM. Keep its passphrase separately; there is no cloud recovery. Public token names, searches and Contract Addresses leave the device, and hosting/data providers may retain logs. This is not anonymous browsing or a privacy-network service.

| Feature | Evidence available |
|---|---|
| Shared-day loss and smaller-mix rehearsal | Live-data checks, saved JSON examples and automated tests |
| Token lookup, price, market cap and coverage messages | Provider checks and browser walkthroughs |
| Local notebook encryption | Automated integrity checks; protects saved notes, not an unlocked device |
| Hosted agent guide | Stateless public market reads; no private notebook or trading access |
| Local agent pairing | Approval/revocation tests and a deterministic example client; no external AI performance claim |

Fees, slippage, liquidation, taxes, vanished liquidity, hacks and token failure are excluded from the daily scenarios. Historical sample loss is not maximum possible loss. Pool reserves are not a quote for an executable exit. The app reports coverage gaps instead of issuing a safety verdict.

## Run locally

Use Node.js 24. No package installation or build step is needed; internet access is required for live market data.

```sh
git clone https://github.com/domsjay/crashlab-solana.git
cd crashlab-solana
npm start
```

Open <http://127.0.0.1:4318/#stress>.

For optional keyed access, copy [.env.example](.env.example) to `.env`, set your own `COINGECKO_API_KEY` and matching `COINGECKO_KEY_TYPE=demo` or `pro`, then restart. `npm start` loads the file if present. Never commit it.

```sh
npm test
npm run check
```

The 15 December verification recorded 40 tests and syntax checks passing, including same-day math, coverage handling, private-field rejection, encryption and hosted agent restrictions. These documentation edits do not claim a new full test run. See the dated [verification record](VERIFICATION.md) and [public-data examples](examples/).

## Further reading

[Demo walkthrough](DEMO.md) · [Deployment](DEPLOYMENT.md) · [Submission requirements](SUBMISSION.md) · [Earlier development notes](docs/development-notes-20261216.md)

The live demo runs on Vercel. GitHub `main` is connected to frontend publication; local edits alone do not update the public site. This README describes the working product and the evidence available, without claiming verified demand or future returns.
