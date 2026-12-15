# Verification — 15 December 2026

## Public deployment and repository

- Live demo: https://crashlab-solana.vercel.app. Public source: https://github.com/domsjay/crashlab-solana (`main`). No account was required to fetch the production homepage or API.
- The deployed server returned HTTP 200 for `/api/status`, `/agent.md`, all checked JavaScript/CSS assets, and real Daydreams/SOL histories with 721 observations each. The complete live $100-per-token rehearsal had 29 shared moves and a $41.0990034144 worst observed sample loss. Rounded $48.66 positions and $102.68 hypothetical cash produced a recomputed $19.9987750615 sample loss. See the 04:19 UTC dated public-only example.
- Production rejected private fields with HTTP 400, an incorrect browser origin with 403, and shared pairing creation with 410. Hosted agent reads are stateless and cannot open the notebook.
- All 40 tests passed locally and in Vercel. An initial build exposed ambient Vercel environment variables changing local-test mode; the app factory now takes an explicit hosting mode, and the Vercel entry explicitly enables it. Both local and hosted test cases remain enforced.
- GitHub publication is complete. The official Vercel GitHub App was approved for the single selected CrashLab repository, the Vercel project was connected, and `main` was configured as its production branch. Production builds run the syntax checks and all 40 tests before publishing. No contest submission has been performed.

The following sections retain earlier development observations and limitations.

## Version 0.4.1 deployment preparation

- 40 automated tests and all module syntax checks pass locally, including hosted HTTPS origin/host checks, rejection of private API fields, stateless public-agent reads and refusal to share local pairing state.
- `api/index.mjs`, Vercel routing/security configuration, Node 24 engine/lockfile, deploy ignore rules and mode-aware agent UI/guide are prepared. Repository initialized in this app directory; parent workspace and tool state are excluded.
- Vercel CLI displayed a cached username, but an actual project API request returned `login_required` because the saved login is expired. GitHub CLI is not authenticated. This is not a verified deployment; both browser authorization steps are required before publication and Git integration can be checked.

## Version 0.4 current build

- 38 automated tests pass. All application, server, test and script JavaScript modules pass syntax checks. The new cases cover exact CoinGecko link resolution, wrong-network rejection, explicit search candidates, Daydreams’ single 30-day stress chart request, shared chart paths between screens, usable history despite a failed current-price request, error/coverage diagnosis, stale-history replay blocking, loss-budget sizing and changed-position comparisons.
- The regression cases were observed failing before the corresponding implementation, then passing. The original user’s exact earlier response was not captured; the request-heavy path and misleading failure handling were reproduced and corrected. We do not claim to know which upstream response failed on that original attempt.
- Fresh local HTTP verification fetched **721 CoinGecko observations each for DREAMS and SOL**, with all four listing/market/history source requests returning HTTP 200. The $100-per-token example had **29 shared daily moves**. Worst observed shared day was 4 December 2026: **−$41.0990034144** on the $200 example. A $20 sample budget produced $48.66 per token after cent rounding, $102.68 hypothetical cash, and a recomputed **$19.9987750615** sample loss. These are historical examples, not current holdings, trade recommendations or loss limits. See the dated `examples/daydreams-live-*.json` record.
- Browser verification resolved “daydreams” through selectable CoinGecko search, confirmed the supplied Solana Contract Address, and showed its real price, market cap, 30-day chart and SOL-relative comparison. The former token-detail path was found still using a separate seven-day chart and corrected before final verification.
- Browser verification exercised a live DREAMS + SOL rehearsal, proportional $20 budget, manual position edit, comparison reset and invalidation on input changes. Generated comparison amounts now display in cents.
- A live latest-profile DexScreener token (USEFUL) was added through **Add to mix**. Price and reported market cap returned, but no completed daily history. The full historical replay paused; the full $300 mix remained in the separate hypothetical drop. **Remove & retest** explicitly identified the omitted token and produced a $200 remaining-token replay. No silent exclusion or fake history was used.
- Desktop and 390 × 844 viewport-override checks: the document fit the available viewport (1157/1157 CSS pixels on desktop and 375/375 after mobile scrollbar space). Browser error log was empty. Native screenshots were inspected; exporting image files was blocked by the browser runtime’s filesystem permissions, so submission screenshots are still outstanding.
- Claude Fable 5.2 through Ace MCP successfully generated the proportional sizing helper used by this build. The code was reviewed and tested. Its bounded request completed and its job/result are saved in workspace `work/fable-sizing-*`. The earlier diagnostics-generation request returned an MCP native-request timeout; its failed state is retained and no generated module from that job is claimed.
- No CoinGecko key is configured; public endpoints worked during this check and can still be rate limited. No key, account permission, proxy or rate-limit bypass was created. No runtime AI inference or third-party transmission of private amounts was added.
- Server remains localhost-only. No public hosting, repository/video publication or contest submission has occurred. Local agent pairing and notebook encryption tests remain passing; this turn did not connect a third-party trading agent or create a real user passphrase.

## Earlier version 0.3 record

Version 0.3 additions:

- 23 automated checks pass, including same-day weighted losses, exact contribution sums, refusal to combine separate crash dates, partial/missing-day handling, correlation limits, private-field rejection for stress requests, and an allowlisted summary that omits dollar amounts, allocations and arbitrary private fields.
- Browser tested a live $100 each SOL/BONK/JUP example with 29 shared daily moves. Worst observed shared day: 4 December 2026, approximately −$54.27 (−18.09%) for the $300 hypothetical mix. Changing SOL's test amount to $50 recalculated locally to approximately −$44.77 for the $250 mix. These are sample-specific historical price marks, not trading performance or loss forecasts.
- First public API attempt returned 429 errors and incomplete coverage. Duplicate requests were reduced and failures cached; later live run completed. No alternate keys, proxies or limit bypasses were used.
- Browser at 1440 × 1000 and 390 × 844; no main-document overflow; browser error log empty during the new flow. Results invalidated when inputs changed. A clean empty workspace was left after testing.
- Official Consumer and Trading listings were read directly, including eligibility and submission requirements. Free Analyst registration cutoff is distinct from submission cutoff. See `ELIGIBILITY-AND-DIRECTION.md`.
- No MPC network deployment or post-quantum product protection is claimed. Those require scoped, independently verifiable integration work.

- 16 automated checks passed: address format and chain matching, null market cap handling, quote-side pool attribution, same pool/feed comparisons, stale/future response handling, SOL-relative math, private-field rejection, read-only agent pairing/approval/revocation, escaped hostile token names, safe source URLs and AES-GCM/PBKDF2 notebook integrity.
- Server, providers, browser app and report modules passed JavaScript syntax checks.
- Live BONK check returned HTTP 200: CoinGecko identity/price/market cap/history, CoinGecko SOL history, GeckoTerminal token/pools and DexScreener pools all returned data. No provider fixture fallback.
- Live BONK recheck returned HTTP 200 and retained the original Contract Address, pool and liquidity feed. Public example reports are included.
- Live latest-profile token check returned HTTP 200 for PINO (address in its saved report). CoinGecko listing was 404, market cap stayed null, pool data/history were returned, insufficient shared benchmark history remained unavailable. This is coverage handling, not a safety verdict about that token.
- Browser journey exercised: BONK real check, readable report, create disposable $100 private plan/note, recheck, see outcome, remove test plan, navigate private notebook and agent guide. Encryption dialog opened and explanatory text inspected; no real user password was created or collected.
- Browser layouts inspected at 1440 × 1000 and 390 × 844. Main document width stayed within the viewport. Mobile discovery was changed to readable token cards with a visible check action. Final report browser error log was empty.
- No real third-party trading agent was attached. HTTP pairing lifecycle is tested with a stub; the included local client example is deterministic and plainly labelled. Remote agents cannot reach localhost.
- A focused Fable 5.2 review request through the existing Ace MCP adapter returned empty content. The attempt was saved and not silently repeated; no review result is claimed.

No public deployment, contest submission, wallet connection, transaction or payment was made. This verifies observed prototype behavior, not market demand, total competitive uniqueness, security certification or contest outcomes.
