# CrashLab 0.2 — private second look

Problem: a trader sees a token, reads conflicting dashboards, makes a plan, then loses the original context. A generic score cannot tell them whether their own conditions still hold.

Primary task: **check a real Solana token → understand the facts → privately save conditions → recheck what changed**. No real-money recommendations, wallet access or automatic trades. Token price, market cap, fully diluted value and selected-pool liquidity stay visibly distinct. No opaque safety score.

CoinGecko core role: contract-address identity match, aggregate price/market cap, historical price comparison with SOL, onchain price/pool context (authenticated where configured). Public GeckoTerminal onchain API is explicitly labelled when used. DexScreener contributes latest token profiles and pool-level price/liquidity; paid profile discovery is not called organic trending or an endorsement. Feeds can share upstream data.

Private by design within this prototype: market-only server requests; the intended amount, rules and notes never leave the browser. Session-only until the user chooses to save an encrypted notebook. AES-GCM encryption with a passphrase-derived key; server has no decryption key. Public token addresses still go to data providers through the server. No trackers or wallet signatures. No claim of anonymous trading.

Agent onboarding: readable /agent.md link, local agent registration, owner approval in the dashboard, per-agent in-memory read-only bearer credential. Agent can check public token data; cannot read notebook/amounts/notes or trade. Remote hosted agents cannot reach localhost without deliberate deployment; do not pretend otherwise.

Distinctive visual direction: near-black plum, pale orchid, warm coral, spacious consumer layout and the retained four-block CrashLab mark. Inspired by the clarity and recognizable mark of Xona's visible black/white branding, not a copied palette/layout.

Build remains separate from the original developer prototype.
