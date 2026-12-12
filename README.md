# SolLedger

**A live Solana data desk for reporters.** Test what a different SOL price would mean for corporate treasuries, examine launch liquidity and publish a chart with the underlying sources attached.

[Read the dispatch](https://solledger.vercel.app) · [Inspect the JSON](https://solledger.vercel.app/api/dispatch) · [Action manifest](https://solledger.vercel.app/actions.json) · [Powered by CoinGecko API](https://www.coingecko.com/en/api)

Long Tail Hackathon · Superteam × CoinGecko · Analytics, Data & Media

![Live SolLedger edition showing the corporate treasury headline and market summary](docs/01_front_page.png)

## Follow a finding

1. Open **Treasuries**. Move the SOL price slider, try **Breakeven** and switch between all firms and those disclosing cost. Click a column twice to compare both sort directions.
2. Check **Launchpads**. Read the sample size and median reserve next to the share of pools holding at least $25,000.
3. Compare turnover with market cap change in **Narratives**. A high volume-to-market-cap ratio measures activity. It says nothing by itself about price direction.
4. Open **Share & Embed**. Copy a post, the four-post thread, newsletter Markdown or one of the live iframes. Copying never publishes anything. **Sources** lists all eight inputs with UTC timestamps and cache state.

## How an edition is built

[The dispatch handler](api/dispatch.js) fetches eight CoinGecko Pro inputs in parallel. [The analytics engine](lib/analytics-engine.js) computes the article, charts and exports from one response. The browser calls same-origin Node routes. The Pro key stays on the server.

| Source | Method |
| --- | --- |
| `/simple/price` and `/companies/public_treasury/solana` | Reprice reported SOL balances at spot or the scenario price. Only firms with a positive entry value and holdings enter aggregate P&L. Breakeven divides combined entry value by disclosed SOL before rounding for display. |
| Five Solana `/onchain/pools/megafilter` queries | Two newest pages filtered to the last 24 hours, two older volume-ranked samples and a reserve-ranked launchpad sample. Addresses are deduplicated. These snapshots cannot measure the probability that a given launch survives. |
| `/coins/categories` | Compare selected categories by 24-hour turnover and market cap change. Categories can overlap and include other chains. |

The page refreshes every three minutes while visible. Each widget reads the live edition, independent of your local scenario. [Treasuries](https://solledger.vercel.app/embed?widget=treasury) · [Liquidity](https://solledger.vercel.app/embed?widget=survival) · [Sectors](https://solledger.vercel.app/embed?widget=sectors)

The [Solana Action](https://solledger.vercel.app/api/actions/brief) serves a live treasury brief. Its POST links open article sections or the treasury widget. No signature or transaction is involved.

## Reproduce locally

Use Node.js 20+. The tests run offline with fixtures.

```sh
git clone https://github.com/webinstudio-plugins/solledger.git
cd solledger
npm test
cp .env.example .env.local
# Supply your own CoinGecko Pro key in the ignored file or server environment.
npm start
```

Visit [localhost:3103](http://127.0.0.1:3103). Vercel routes live in `vercel.json`. Set `COINGECKO_PRO_API_KEY` as a server secret in project settings. Keep credentials out of Git and browser code.

## Production views

![Treasury price scenario](docs/02_treasury_stress_test.png)
![Pool liquidity by age and trading venue](docs/03_launchpad_survival.png)
![Standalone chart for an article or newsletter](docs/04_live_embed_chart.png)
<details>
<summary>Mobile edition</summary>

<img src="docs/05_mobile.png" width="390" alt="SolLedger on a phone">

</details>
