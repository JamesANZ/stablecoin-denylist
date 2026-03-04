# Stablecoin Denylist

Maintains a merged denylist of addresses from **OFAC** and from on-chain blacklist/freeze events for **USDC**, **USDT**, **PayPal USD (PYUSD)**, and **USDS (USDP)** on Ethereum mainnet. Output is suitable for feeding into a stablecoin smart contract.

## Setup

1. Copy `.env.example` to `.env` and set your Infura project API key:
   ```bash
   cp .env.example .env
   # Edit .env: INFURA_API_KEY=your_infura_project_id
   ```
2. Install and run a full sync:
   ```bash
   npm install
   npm run sync
   ```
   The first sync can take several minutes (Infura rate limits). If chain syncs fail with "Too Many Requests", run `npm run sync` again later; OFAC and any already-synced lists will be merged.

## Commands

- **`npm run sync`** — Fetch OFAC lists, sync USDC/USDT/PYUSD/USDS blacklist events from mainnet, write merged `data/denylist.json`, and **inline the denylist into root `index.html`**. The site is fully static: serve the repo root (e.g. open `index.html` in a browser or use GitHub Pages); **no Node server needed**. When you run sync again, `index.html` is updated with the latest data.
- **`npm start`** — Start the API and frontend server (default port 3000).

## Contract creation blocks

Deploy blocks are hardcoded in `src/lib/ethers.js` (`DEPLOY_BLOCKS`):

- USDC: 6082465
- USDT: 4634748
- PYUSD: 15921958
- USDS (USDP): 6294931

## API

- `GET /api/ofac` — OFAC Ethereum (and USDC/USDT ticker) addresses.
- `GET /api/usdc` — USDC blacklisted addresses.
- `GET /api/usdt` — USDT blacklisted addresses.
- `GET /api/pyusd` — PayPal USD (PYUSD) frozen addresses.
- `GET /api/usds` — USDS (USDP) frozen addresses.
- `GET /api/denylist` — Merged, deduplicated list for smart contract use (`{ addresses: string[], updatedAt: string }`).

## Data files

Written under `data/` (create with `npm run sync`):

- `ofac-addresses.json`
- `usdc-blacklist.json`, `usdt-blacklist.json`, `pyusd-blacklist.json`, `usds-blacklist.json`
- `denylist.json` — merged array for contract use

Each sync **rewrites root `index.html`** with the current lists inlined in a `<script>` tag (`window.DENYLIST_DATA`). When `denylist.json` is updated by sync, the frontend is updated because sync regenerates `index.html` with the new data.

## GitHub Pages

The site is static (no server). To host on GitHub Pages: run `npm run sync` once to generate `index.html`, then in the repo **Settings → Pages** choose "Deploy from a branch" and select your branch with source **/ (root)**. Commit and push `index.html`, `app.js`, `styles.css`, and `index.template.html`; after each sync, commit the updated `index.html` to publish new data.
