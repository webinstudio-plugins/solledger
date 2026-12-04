# SolLedger — The Solana Data Dispatch

**Live Editorial Data Journal: Corporate Solana Treasury Stress-Test, Launchpad Liquidity Survival Study, Sector Narrative Rotation & Embeddable Charts for Writers.**

Built from scratch during **Long Tail: A CoinGecko API × Superteam Solana Hackathon** (*Analytics, Data & Media* track, Dec 2026).

- **Live Production App:** https://solledger.vercel.app
- **Live Embeddable Treasury Chart (`<iframe>`):** https://solledger.vercel.app/embed?widget=treasury
- **Live Embeddable Launchpad Survival Chart (`<iframe>`):** https://solledger.vercel.app/embed?widget=survival
- **Live Embeddable Sector Rotation Chart (`<iframe>`):** https://solledger.vercel.app/embed?widget=sectors
- **Solana Blink Manifest (`/actions.json`):** https://solledger.vercel.app/actions.json
- **Live Solana Brief Blink API:** https://solledger.vercel.app/api/actions/brief

---

## Why SolLedger?

Most crypto analytics dashboards dump raw tables without explaining **what the numbers mean** — and screenshots in Substack newsletters or X posts go stale within hours.

**SolLedger** turns live CoinGecko Pro onchain and institutional treasury data into a **shareable editorial data journal** with live self-updating chart embeds:

1. **Corporate Solana Treasury Stress-Test (`24 Public Companies`):** Tracks 18.82M+ SOL held across public corporate treasuries (`3.17%` of supply), transparently distinguishing firms that disclose acquisition cost basis from those that do not. Drag the interactive **SOL Price Scenario Slider (`$30` – `$300`)** to reprice every public treasury live against its cost-basis tick mark.
2. **Solana Launchpad Liquidity Survival Study (CoinGecko Megafilter):** Compares freshly launched Solana pools (`<24h`) against matured `7–14 day` and `14–30 day` cohorts across venues (`PumpSwap`, `Raydium CLMM`, `Meteora`, `Orca`, `ZeroFi`, etc.) to measure real `$25K+` liquidity survival and surface surviving breakout pools with 1-click Solscan verification.
3. **Sector Narrative Rotation & Capital Velocity:** Pairs 24h capital turnover (`Vol / MCap %`) against 24h market-cap returns across `Real World Assets (RWA)`, `Tokenized Stocks`, `AI Agents`, `DePIN`, `Solana Memecoins`, `Liquid Staking`, and `Pump.fun Ecosystem`.
4. **Publish & Share Studio + Live `<iframe>` Embeds + Solana Blinks:** Auto-generates a 100% live-number-grounded 4-post X thread and Markdown newsletter dispatch, provides 3 drop-in self-updating chart embeds for Substack/Ghost/Notion writers, and exposes a live Solana Action / Blink brief at `/api/actions/brief`.

---

## Screenshots (Live Production)

### 1. Front-Page Live Editorial Dispatch
![SolLedger Front Page](docs/01_front_page.png)

### 2. Interactive Corporate Solana Treasury Stress-Test (Holdings vs. Disclosed Purchase Cost Ticks)
![Corporate Treasury Stress-Test](docs/02_treasury_stress_test.png)

### 3. Solana Launchpad Liquidity Survival Study & Breakout Survivors
![Launchpad Survival Study](docs/03_launchpad_survival.png)

### 4. Standalone Self-Updating `<iframe>` Chart Embed for Writers (`/embed?widget=treasury`)
![Embeddable Live Chart](docs/04_live_embed_chart.png)

---

## How CoinGecko API is used

All CoinGecko Pro API requests run strictly **server-side** (`api/*.js` and `lib/coingecko.js`) using `COINGECKO_PRO_API_KEY` from environment variables (never committed to git and never exposed to browser clients). Every live endpoint path and UTC timestamp is listed inside the **Methodology & Provenance** colophon.

| Editorial Module | CoinGecko Pro API Endpoint |
| :--- | :--- |
| Live SOL Spot & Market Cap | `GET /simple/price?ids=solana,bitcoin&vs_currencies=usd&include_24hr_change=true&include_market_cap=true` |
| Public Corporate SOL Treasuries (24 Firms) | `GET /companies/public_treasury/solana` |
| Fresh Solana Pool Launches (`<24h`, 40 Pools) | `GET /onchain/pools/megafilter?networks=solana&sort=pool_created_at_desc&include=dex&page=1..2` |
| 7–14 Day & 14–30 Day Cohort Survival | `GET /onchain/pools/megafilter?networks=solana&pool_created_hour_min=168..336&sort=h24_volume_usd_desc&include=dex` |
| Launchpad-Specific Survival (`PumpSwap`, `Raydium LaunchLab`, `Meteora DBC`) | `GET /onchain/pools/megafilter?networks=solana&dexes=pumpswap,pump-fun,raydium-launchlab,meteora-dbc&pool_created_hour_min=168&pool_created_hour_max=720` |
| Sector Narrative Rotation & Velocity | `GET /coins/categories?order=market_cap_desc` |

---

## How Solana is used

1. **Solana Onchain Cohort Analytics (Megafilter):** Continuously audits newly launched and 7–30 day Solana DEX pools across PumpSwap, Raydium CLMM, Meteora, Orca, and launchpads, surfacing onchain buy/sell order flow ratios and direct Solscan pool links.
2. **Corporate SOL Supply & Concentration Tracking:** Measures institutional corporate SOL holdings as a live percentage of total Solana supply and lets analysts stress-test corporate balance-sheet breakevens across SOL spot scenarios.
3. **Solana Actions / Blinks (`/actions.json` + `/api/actions/brief`):** Exposes CORS-compliant Solana Actions metadata so today's live Corporate SOL Treasury & Launchpad Dispatch unfurls directly inside Blink-compatible clients.

---

## Run Locally in 15 Seconds (Zero External Dependencies)

Requires **Node.js 20+** and a CoinGecko Pro / Analyst API key (no `npm install` needed).

```bash
git clone https://github.com/webinstudio-plugins/solledger.git
cd solledger

# 1. Copy example env and add your CoinGecko Pro API key
cp .env.example .env.local
# Edit .env.local -> set COINGECKO_PRO_API_KEY=your_key

# 2. Run analytics math & X-thread unit tests
npm test

# 3. Start the server
npm start
# Open http://127.0.0.1:3103
```

---

## Attribution & Disclaimer

SolLedger is an analytical data journalism and research publication. Corporate cost-basis figures reflect publicly reported CoinGecko treasury disclosures (`costBasisDisclosed: false` entries are excluded from unrealized P&L aggregates). Nothing on SolLedger is financial advice.

Market & onchain data powered by [CoinGecko API](https://www.coingecko.com/en/api).
