import { cgFetch } from "../lib/coingecko.js";
import { analyzeCorporateTreasuries, fmtCompactUsd } from "../lib/analytics-engine.js";

import { actionHeaders } from "../lib/action-headers.js";

export default async function handler(req, res) {
  actionHeaders(res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    const host = req.headers?.host || "";
    const origin = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
      ? "http://" + host : "https://solledger.vercel.app";
    const pages = new Map([
      ["treasury", ["/#treasury", "Treasury stress test"]],
      ["survival", ["/#survival", "Launchpad liquidity"]],
      ["embed", ["/embed?widget=treasury", "Embed live chart"]],
    ]);
    if (req.method === "POST") {
      const view = new URL(req.url, origin).searchParams.get("view");
      const [path] = pages.get(view) || pages.get("treasury");
      return res.end(JSON.stringify({ type: "external-link", externalLink: origin + path }));
    }
    const [spotRes, trRes] = await Promise.all([
      cgFetch("/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true", 60_000),
      cgFetch("/companies/public_treasury/solana", 180_000),
    ]);
    const solSpot = Number(spotRes.data?.solana?.usd || 0);
    if (!(solSpot > 0 && Number.isFinite(solSpot))) throw new Error("No SOL price");
    const treasury = analyzeCorporateTreasuries(trRes.data, solSpot);
    const d = treasury.disclosedSummary;

    const comparison = d.count ? `The ${d.count} firms reporting costs are ${d.pnlPct}% versus entry.` : "No disclosed costs in this edition.";

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(
      JSON.stringify({
        type: "action",
        icon: "https://assets.coingecko.com/coins/images/4128/large/solana.png",
        title: `SolLedger · ${treasury.companyCount} Public Firms Hold ${(treasury.totalHoldingsSol / 1e6).toFixed(2)}M SOL`,
        description: `${fmtCompactUsd(treasury.totalValueUsd)} at $${solSpot.toFixed(2)} per SOL. ${comparison} Powered by CoinGecko API.`,
        label: "Read Live Dispatch",
        links: {
          actions: Array.from(pages, ([view, [, label]]) => ({
            type: "external-link",
            label,
            href: origin + "/api/actions/brief?view=" + view,
          })),
        },
      })
    );
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ message: "The live dispatch is unavailable. Please retry." }));
  }
}
