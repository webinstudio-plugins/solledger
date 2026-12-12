import { cgFetch } from "../lib/coingecko.js";
import {
  analyzeCorporateTreasuries,
  normalizeCohortPool,
  analyzeLaunchpadCohorts,
  analyzeNarrativeRotation,
  generateEditorialDispatch,
} from "../lib/analytics-engine.js";

function buildDexMap(responses) {
  const map = new Map();
  for (const r of responses) {
    for (const inc of r?.data?.included || []) {
      if (inc.type === "dex") {
        map.set(inc.id, inc.attributes?.name || inc.id);
      }
    }
  }
  return map;
}

export default async function handler(req, res) {
  try {
    const [
      spotRes,
      treasuryRes,
      fresh1Res,
      fresh2Res,
      cohort7dRes,
      cohort30dRes,
      launchpadsRes,
      categoriesRes,
    ] = await Promise.all([
      cgFetch("/simple/price?ids=solana,bitcoin&vs_currencies=usd&include_24hr_change=true&include_market_cap=true", 45_000),
      cgFetch("/companies/public_treasury/solana", 180_000),
      cgFetch("/onchain/pools/megafilter?networks=solana&sort=pool_created_at_desc&include=dex&page=1", 60_000),
      cgFetch("/onchain/pools/megafilter?networks=solana&sort=pool_created_at_desc&include=dex&page=2", 60_000),
      cgFetch("/onchain/pools/megafilter?networks=solana&pool_created_hour_min=168&pool_created_hour_max=336&sort=h24_volume_usd_desc&include=dex&page=1", 90_000),
      cgFetch("/onchain/pools/megafilter?networks=solana&pool_created_hour_min=336&pool_created_hour_max=720&sort=h24_volume_usd_desc&include=dex&page=1", 90_000),
      cgFetch("/onchain/pools/megafilter?networks=solana&dexes=pumpswap,pump-fun,raydium-launchlab,meteora-dbc&pool_created_hour_min=168&pool_created_hour_max=720&sort=reserve_in_usd_desc&include=dex&page=1", 90_000),
      cgFetch("/coins/categories?order=market_cap_desc", 180_000),
    ]);

    const solSpotUsd = Number(spotRes.data?.solana?.usd || 0);
    if (!(solSpotUsd > 0 && Number.isFinite(solSpotUsd))) throw new Error("No valid SOL price.");
    const solChange24h = Number((spotRes.data?.solana?.usd_24h_change || 0).toFixed(2));
    const solMcapUsd = Number(spotRes.data?.solana?.usd_market_cap || 0);

    const treasury = analyzeCorporateTreasuries(treasuryRes.data, solSpotUsd);

    const dexMap = buildDexMap([fresh1Res, fresh2Res, cohort7dRes, cohort30dRes, launchpadsRes]);
    const freshPools = [
      ...(fresh1Res.data?.data || []).map((p) => normalizeCohortPool(p, dexMap, "fresh24h")),
      ...(fresh2Res.data?.data || []).map((p) => normalizeCohortPool(p, dexMap, "fresh24h")),
    ];
    const cohort7dPools = (cohort7dRes.data?.data || []).map((p) => normalizeCohortPool(p, dexMap, "week1to2"));
    const cohort30dPools = (cohort30dRes.data?.data || []).map((p) => normalizeCohortPool(p, dexMap, "week2to4"));
    const launchpadPools = (launchpadsRes.data?.data || []).map((p) => normalizeCohortPool(p, dexMap, "launchpad"));

    const survival = analyzeLaunchpadCohorts(freshPools, cohort7dPools, cohort30dPools, launchpadPools);
    const narratives = analyzeNarrativeRotation(categoriesRes.data);
    const generatedAt = new Date().toISOString();

    const editorial = generateEditorialDispatch({
      solSpotUsd,
      solChange24h,
      treasury,
      survival,
      narratives,
      generatedAt,
    });

    const host = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers?.host) ? req.headers.host : "solledger.vercel.app";
    const proto = host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https";

    const payload = {
      ok: true,
      generatedAt,
      market: {
        solSpotUsd: Number(solSpotUsd.toFixed(2)),
        solChange24h,
        solMcapUsd: Number(solMcapUsd.toFixed(0)),
      },
      editorial,
      treasury,
      survival,
      narratives,
      embeds: {
        treasury: `${proto}://${host}/embed?widget=treasury`,
        survival: `${proto}://${host}/embed?widget=survival`,
        sectors: `${proto}://${host}/embed?widget=sectors`,
        blinkUrl: `${proto}://${host}/api/actions/brief`,
      },
      provenance: [
        spotRes,
        treasuryRes,
        fresh1Res,
        fresh2Res,
        cohort7dRes,
        cohort30dRes,
        launchpadsRes,
        categoriesRes,
      ].map((r) => ({ endpoint: r.endpoint, cached: r.cached, fetchedAt: r.fetchedAt })),
    };

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(payload));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ ok: false, error: "A complete edition could not be assembled. Please retry." }));
  }
}
