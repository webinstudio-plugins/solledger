import { cgFetch } from "../lib/coingecko.js";
import { analyzeCorporateTreasuries, fmtCompactUsd } from "../lib/analytics-engine.js";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Content-Encoding, Accept-Encoding");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    const [spotRes, trRes] = await Promise.all([
      cgFetch("/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true", 60_000),
      cgFetch("/companies/public_treasury/solana", 180_000),
    ]);
    const solSpot = Number(spotRes.data?.solana?.usd || 0);
    const treasury = analyzeCorporateTreasuries(trRes.data, solSpot);
    const d = treasury.disclosedSummary;

    const host = req.headers?.host || "solledger.vercel.app";
    const proto = host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https";

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(
      JSON.stringify({
        type: "action",
        icon: "https://assets.coingecko.com/coins/images/4128/large/solana.png",
        title: `SolLedger · ${treasury.companyCount} Public Firms Hold ${(treasury.totalHoldingsSol / 1e6).toFixed(2)}M SOL`,
        description: `Corporate SOL value: ${fmtCompactUsd(treasury.totalValueUsd)} (${treasury.supplyDominancePct}% of supply) at $${solSpot.toFixed(2)} SOL. Disclosed cost-basis treasuries sit ${d.pnlPct}% (${fmtCompactUsd(d.pnlUsd)}) vs. $${d.weightedAvgBreakevenSol} avg entry. Powered by CoinGecko Pro API.`,
        label: "Read Live Dispatch",
        links: {
          actions: [
            { label: "Treasury Stress-Test", href: `${proto}://${host}/#treasury` },
            { label: "Launchpad Survival", href: `${proto}://${host}/#survival` },
            { label: "Embed Live Chart", href: `${proto}://${host}/embed?widget=treasury` },
          ],
        },
      })
    );
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ message: err.message }));
  }
}
