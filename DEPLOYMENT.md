# Vercel and GitHub deployment

Live production alias: **https://crashlab-solana.vercel.app**. Project: `crashlab-solana`, owner scope: `domsjay01-7415s-projects` (Doms Jay Ventures). The production alias is accessible without Vercel sign-in; unique preview deployment URLs may remain protected.

This source directory is the repository root. Do not publish the parent workspace: it contains older builds and private tool state.

## Runtime

- Node.js 24, native ES modules, no application dependencies.
- `public/` is the static frontend. `api/index.mjs` adapts the existing Node handler to one Vercel Function.
- `vercel.json` sends `/api/*` to that function and applies the same CSP, MIME and referrer protections to static files.
- Vercel builds run syntax checks and the complete test suite. A failing build must not replace the live production deployment.
- The hosted server accepts Vercel's own deployment/production hostnames, plus an optional `CRASHLAB_PUBLIC_ORIGIN=https://your-domain.example` for a custom domain.

## Environment

Set CoinGecko credentials in Vercel's project environment-variable settings, never browser code or Git. `COINGECKO_API_KEY` and `COINGECKO_KEY_TYPE=demo` are the normal Demo configuration. Use `pro` only with a real Pro key. Public CoinGecko access is attempted when no key is configured; it can be rate limited.

No Ace/Fable key is needed to run the app. No private amounts, conditions, passphrases or notes are sent to the API. Browser storage is isolated by domain: the new website cannot read a localhost notebook. Use an encrypted notebook backup if you choose to transfer your own plans.

## Hosted agent behavior

Serverless instances cannot safely share the old in-memory owner-approval list. Hosted mode instead exposes only stateless public market reads at `/api/agent/check`. It rejects all private fields and does not create connections or expose local pairing state. The public guide explains this mode. The local app retains explicit owner approval, expiry and revocation.

Market caches and per-client request limits are currently in-memory and best effort per running instance. They are useful for a public testing demo, not a distributed abuse-control guarantee. Provider limits remain visible. Add a shared cache and distributed limiter before heavy traffic or paid API usage.

## Publish and connect

1. Sign in with the official GitHub CLI and Vercel CLI. Verify the actual account/API access, not only a cached username.
2. Publish this directory to the owner's new public `crashlab-solana` repository, checking for a name conflict first. Exclude `.env`, `.vercel`, logs and workspace tool state.
3. Create and link a Vercel project for this repository. Deploy production, then check the public URL without a logged-in session.
4. Connect the Git repository in Vercel using `vercel git connect <repository-url>`. Production branch: `main`. Vercel's GitHub integration may require the owner's approval if it has no access to the repository.
5. Test public `/api/status`, the homepage, real token history, private-field rejection, the notebook UI and hosted agent guide.
6. Make a small reviewable documentation commit and push it to verify that GitHub triggers a second Vercel deployment. Confirm the production alias now points to that commit.

After the connection is verified, future fixes are committed and pushed to `main`; Vercel builds, tests and updates the same production URL. A local file edit alone does not publish anything.

## Current preparation

Vercel production deployment is live. All 40 tests pass, including under Vercel's environment variables. Production requests returned HTTP 200 for the homepage, `/api/status`, `/agent.md`, and real Daydreams and SOL history (721 observations each). Private-field requests were rejected, cross-origin browser market requests were rejected, and shared pairing creation was disabled as intended. No API credentials are included in source or browser code.

Source repository: **https://github.com/domsjay/crashlab-solana**, public, production branch `main`. The official Vercel GitHub App is approved for this selected repository and the project is connected. Other repositories were not selected for write access. A push to `main` triggers a production build; Vercel runs `npm run check && npm test` and updates the existing production alias after success. No manual CLI deployment is required for subsequent pushed fixes.

To check a particular update, compare its full Git commit SHA with Vercel's deployment metadata and confirm that the deployment is ready for production. The source branch, build result and public API should all match the intended change. Preview deployments may require Vercel sign-in; test the production alias anonymously.
