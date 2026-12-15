# Submission eligibility and product direction — checked 15 December 2026

## The closed form is for complimentary API access

The screenshot says "Complimentary API access registrations are no longer being accepted." The official Consumer and Trading listings were read directly. Both showed **Submissions Open** and **Submit Now** when checked at approximately 00:40–00:46 UTC on 15 December.

The Analyst access form cutoff was **12 December, 23:59 UTC**. The project submission deadline is **15 December, 23:59 UTC**, equivalent to **16 December, 00:59 Africa/Lagos**. No eligibility clause on the inspected listings says that claiming the complimentary key is mandatory to enter. This supports proceeding with a submission before the deadline, subject to the other eligibility requirements and the actual submission form accepting it. It is not a personal eligibility ruling from the organizer.

Sources:

- https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data/
- https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data/

The rules require CoinGecko API data to be a **core part** of the product. Other APIs are welcome. Solana onchain data qualifies as Solana use; a custom program or transaction is not mandatory. One project enters one track. Public repo, live demo, up-to-three-minute video, setup README, `.env.example`, API/Solana explanations, attribution and 2–4 screenshots/GIFs are required. No fabricated results or exposed keys. The local prototype alone is not yet a complete submission package.

A strong stress-test workflow fits **Trading & Financial Markets**. The organizer explicitly permits risk dashboards and paper trading and says the numbers must be right and risks visible. The final track should follow the final product, not prize counts or an unsupported guess about ease of winning.

## We are already using the actual CoinGecko API

Direct calls to `api.coingecko.com/api/v3` currently power listed-token Contract Address matching, aggregate prices/market caps and price histories. Those are CoinGecko API calls, not substitutes.

Public `api.geckoterminal.com/api/v2` supplies onchain pool data when no key is configured; it is separately labelled. It should not be claimed as authenticated CoinGecko onchain access. The app already switches onchain requests to CoinGecko when a proper key is configured.

The **normal free Demo API** documents the top-pools-by-token endpoint at:
https://docs.coingecko.com/demo/reference/top-pools-contract-address

Its documented header is `x-cg-demo-api-key`. Ordinary API-key setup remains documented at:
https://docs.coingecko.com/docs/setting-up-your-api-key

The hackathon Analyst form closing is not evidence that normal Demo signup closed. No paid plan is needed just to claim a free Demo key; exact endpoint limits and account eligibility still apply. No account/key was created or purchased during this research. A key must be configured privately, never pasted into chat. Paid-exclusive endpoints cannot be assumed available to Demo users.

## Stronger main task: crash test my bag

Current notebook-only functionality is useful but too close to a lightweight screener/decision log. The organizer itself provides a **Screener with a decision log** reference recipe, inspected at:
https://faint-thicket-5vqq.here.now/recipes/trading-screener/

The implementation was not copied from it, but concept overlap weakens differentiation. The rules warn that reskinned reference recipes are not considered for prizes. Add substantive distinct behavior, not more panels.

Chosen main addition: **a private, wallet-free portfolio stress rehearsal**. The trader enters a hypothetical mix; CoinGecko histories supply real shared daily price moves. The browser computes the worst observed shared-day impact, each token's contribution, and relationships between daily returns. The trader can edit amounts and replay again. Private amounts do not go to the server or an AI model.

This changes the task from remembering a note to answering a concrete question: "If a bad day in this sample repeated, which part of this mix would hurt me, and by how much?"

Limits are part of the output: up to 30 days is a short sample, current holdings are not verified, price marks are not executable proceeds, no liquidity crash/sellability simulation, no future loss bound, seven shared daily moves minimum. New-token coverage gaps stay explicit. Historical daily scenarios reset weights; this is not a continuous backtest. The separate user-chosen shock has no probability claim.

No search can establish that this feature has no competition. Broader portfolio tools already offer stress testing. The claim is a focused workflow for Solana assets with local private amounts and clear provenance, not invention of portfolio risk analysis. User demand and willingness to pay remain hypotheses.

## What crypto leaders actually asked for

Verified primary X post by Helius's Mert, dated **24 October 2025**:
https://x.com/mert/status/1981690369608978668

He asked for a "true privacy-first wallet" and default private swaps, sends and bridging, describing privacy as reducing information leaks. Important qualification: his thread includes a **6 November 2025** follow-up saying he met a team already building a privacy-only Solana wallet:
https://x.com/mert/status/1986397007007916294

That supports privacy as a real concern; it does not prove demand for CrashLab or a currently empty wallet market. Search also surfaced later private-wallet products. Do not build a whole new wallet under deadline or imply a leader requested this exact stress-test feature. Other narrow X searches for portfolio/risk requests produced weak or unrelated results; they are not promoted into demand evidence.

## Privacy network: meaningful use, not a badge

Arcium's official Hello World guide was inspected:
https://docs.arcium.com/developers/hello-world

It requires an encrypted Arcis circuit, a Solana program, computation definitions, queue/finalization/callback handling and real deployment/testing. Its example uses X25519 for client/MXE key agreement. Confidential computation and post-quantum resistance are separate claims.

Useful later integration: private shared analysis across several people/agents, such as a team revealing only a risk-limit result while keeping individual holdings secret. That is a reason for MPC. For one person computing on their own device, sending secret shares to a network adds cost/complexity without being necessary for the calculation. No Arcium call or network verification is claimed in this release.

## Post-quantum scope

Inspected Anza's **3 December 2026** post:
https://www.anza.xyz/blog/solanas-post-quantum-path-in-the-ai-era

It distinguishes a prototype cluster and planned protocol/key-registry changes from today's Solana signature paths. An app cannot replace Solana transaction authorization simply by adding ML-KEM/ML-DSA to a notebook. NIST's algorithm standardization likewise does not certify a complete application:
https://csrc.nist.gov/projects/post-quantum-cryptography

A future narrow feature could encrypt a shared research envelope to an agent using a reviewed hybrid post-quantum key exchange, with explicit interoperability and key verification. It would protect that envelope only, not the wallet, chain, API provider logs or trades. Current passphrase/AES-256 notebook encryption is not branded as an end-to-end post-quantum system.

Recommendation: ship the real stress rehearsal and make CoinGecko usage obvious. Keep network MPC and post-quantum sharing as separate, scoped future work unless a verifiable implementation is completed. They do not automatically improve the published judging criteria.
