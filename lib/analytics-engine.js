export function median(values) {
  const arr = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!arr.length) return 0;
  const mid = Math.floor(arr.length / 2);
  return arr.length % 2 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2;
}

export function fmtCompactUsd(n) {
  const v = Number(n) || 0;
  const sign = v < 0 ? "-" : "";
  const a = Math.abs(v);
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(1)}K`;
  return `${sign}$${a.toFixed(0)}`;
}

export function analyzeCorporateTreasuries(treasuryPayload, solSpotPrice) {
  const rawCompanies = treasuryPayload?.companies || [];
  const totalHoldings = Number(treasuryPayload?.total_holdings || 0);
  const reportedValue = Number(treasuryPayload?.total_value_usd || 0);
  const supplyDominancePct = Number(treasuryPayload?.market_cap_dominance || 0);
  const spot = Number(solSpotPrice) || (totalHoldings > 0 ? reportedValue / totalHoldings : 0);
  const totalValueUsd = totalHoldings * spot;

  const companies = rawCompanies
    .map((c) => {
      const holdings = Number(c.total_holdings || 0);
      const entryUsd = Number(c.total_entry_value_usd || 0);
      const currentUsd = holdings * spot;
      const costBasisDisclosed = entryUsd > 0 && holdings > 0;
      const avgCostUsd = costBasisDisclosed ? Number((entryUsd / holdings).toFixed(2)) : null;
      const unrealizedPnlUsd = costBasisDisclosed ? Number((currentUsd - entryUsd).toFixed(2)) : null;
      const unrealizedPnlPct = costBasisDisclosed ? Number((((currentUsd - entryUsd) / entryUsd) * 100).toFixed(1)) : null;
      const shareOfCorporatePct = totalHoldings > 0 ? Number(((holdings / totalHoldings) * 100).toFixed(1)) : 0;

      return {
        name: c.name || "Unknown",
        symbol: c.symbol || "",
        country: c.country || "",
        holdings: Number(holdings.toFixed(2)),
        supplyPct: Number(c.percentage_of_total_supply || 0),
        shareOfCorporatePct,
        costBasisDisclosed,
        entryUsd: costBasisDisclosed ? Number(entryUsd.toFixed(2)) : null,
        avgCostUsd,
        currentUsd: Number(currentUsd.toFixed(2)),
        unrealizedPnlUsd,
        unrealizedPnlPct,
      };
    })
    .sort((a, b) => b.holdings - a.holdings);

  const disclosed = companies.filter((c) => c.costBasisDisclosed);
  const disclosedHoldings = disclosed.reduce((s, c) => s + c.holdings, 0);
  const disclosedEntryUsd = disclosed.reduce((s, c) => s + (c.entryUsd || 0), 0);
  const disclosedCurrentUsd = disclosed.reduce((s, c) => s + c.currentUsd, 0);
  const disclosedPnlUsd = disclosedCurrentUsd - disclosedEntryUsd;
  const disclosedPnlPct = disclosedEntryUsd > 0 ? Number(((disclosedPnlUsd / disclosedEntryUsd) * 100).toFixed(1)) : 0;
  const weightedAvgBreakevenSol = disclosedHoldings > 0 ? Number((disclosedEntryUsd / disclosedHoldings).toFixed(2)) : 0;

  const top1SharePct = companies[0]?.shareOfCorporatePct || 0;
  const top3SharePct = Number(
    companies
      .slice(0, 3)
      .reduce((s, c) => s + c.shareOfCorporatePct, 0)
      .toFixed(1)
  );

  const underwaterCount = disclosed.filter((c) => (c.unrealizedPnlUsd || 0) < 0).length;

  return {
    solSpotUsd: Number(spot.toFixed(2)),
    companyCount: companies.length,
    totalHoldingsSol: Number(totalHoldings.toFixed(2)),
    totalValueUsd: Number(totalValueUsd.toFixed(2)),
    supplyDominancePct,
    top1Company: companies[0]?.name || "",
    top1SharePct,
    top3SharePct,
    disclosedSummary: {
      count: disclosed.length,
      holdingsSol: Number(disclosedHoldings.toFixed(2)),
      entryUsd: Number(disclosedEntryUsd.toFixed(2)),
      currentUsd: Number(disclosedCurrentUsd.toFixed(2)),
      pnlUsd: Number(disclosedPnlUsd.toFixed(2)),
      pnlPct: disclosedPnlPct,
      weightedAvgBreakevenSol,
      underwaterCount,
    },
    companies,
  };
}

export function normalizeCohortPool(raw, dexMap, cohortLabel) {
  const a = raw?.attributes || {};
  const dexId = raw?.relationships?.dex?.data?.id || "other";
  const dexName = dexMap.get(dexId) || dexId;
  const reserveUsd = Number(a.reserve_in_usd || 0);
  const vol24h = Number(a.volume_usd?.h24 || 0);
  const change24h = Number(a.price_change_percentage?.h24 || 0);
  const buys24h = Number(a.transactions?.h24?.buys || 0);
  const sells24h = Number(a.transactions?.h24?.sells || 0);
  const createdAt = a.pool_created_at || null;
  const ageHours = createdAt ? Math.max(0, (Date.now() - Date.parse(createdAt)) / 3_600_000) : null;

  return {
    address: a.address || "",
    name: a.name || "Unknown Pool",
    dexId,
    dexName,
    cohort: cohortLabel,
    reserveUsd: Number(reserveUsd.toFixed(2)),
    vol24h: Number(vol24h.toFixed(2)),
    change24h: Number(change24h.toFixed(2)),
    tx24h: buys24h + sells24h,
    buyRatioPct: buys24h + sells24h > 0 ? Number(((buys24h / (buys24h + sells24h)) * 100).toFixed(1)) : 50,
    createdAt,
    ageDays: ageHours !== null ? Number((ageHours / 24).toFixed(1)) : null,
    isLiquidSurvivor: reserveUsd >= 25_000,
    isActiveSurvivor: reserveUsd >= 25_000 && vol24h >= 10_000,
  };
}

function summarizePoolSet(pools) {
  const total = pools.length;
  const liquid = pools.filter((p) => p.isLiquidSurvivor).length;
  const active = pools.filter((p) => p.isActiveSurvivor).length;
  return {
    sampleSize: total,
    liquidCount: liquid,
    activeCount: active,
    liquidRatePct: total ? Number(((liquid / total) * 100).toFixed(1)) : 0,
    activeRatePct: total ? Number(((active / total) * 100).toFixed(1)) : 0,
    medianReserveUsd: Number(median(pools.map((p) => p.reserveUsd)).toFixed(2)),
    totalVol24h: Number(pools.reduce((s, p) => s + p.vol24h, 0).toFixed(2)),
  };
}

export function analyzeLaunchpadCohorts(freshPools, cohort7dPools, cohort30dPools, launchpadPools) {
  const dedup = (arr) => {
    const seen = new Set();
    return arr.filter((p) => {
      if (!p.address || seen.has(p.address)) return false;
      seen.add(p.address);
      return true;
    });
  };

  // The newest two pages are a snapshot. Enforce the stated age cutoff before counting.
  const now = Date.now();
  const fresh = dedup(freshPools).filter(p => {
    if (!Object.hasOwn(p, "createdAt")) return true;
    const age = now - Date.parse(p.createdAt);
    return age >= 0 && age < 86_400_000;
  });
  const c7d = dedup(cohort7dPools);
  const c30d = dedup(cohort30dPools);
  const lpAll = dedup([...c7d, ...c30d, ...launchpadPools]);

  // Group matured 7-30d pools by venue/launchpad
  const venueBuckets = new Map();
  for (const p of lpAll) {
    const key = p.dexName || p.dexId;
    if (!venueBuckets.has(key)) venueBuckets.set(key, []);
    venueBuckets.get(key).push(p);
  }

  const byVenue = Array.from(venueBuckets.entries())
    .map(([venue, pools]) => ({
      venue,
      ...summarizePoolSet(pools),
      topPool: [...pools].sort((a, b) => b.vol24h - a.vol24h)[0] || null,
    }))
    .sort((a, b) => b.totalVol24h - a.totalVol24h)
    .slice(0, 8);

  const breakoutSurvivors = [...lpAll]
    .filter((p) => p.reserveUsd >= 25_000)
    .sort((a, b) => b.vol24h - a.vol24h)
    .slice(0, 10);

  return {
    thresholds: {
      liquidReserveUsd: 25_000,
      activeVol24hUsd: 10_000,
    },
    cohorts: {
      fresh24h: { label: "Fresh Launches (<24h)", ...summarizePoolSet(fresh) },
      week1to2: { label: "7–14 Day Cohort", ...summarizePoolSet(c7d) },
      week2to4: { label: "14–30 Day Survivors", ...summarizePoolSet(c30d) },
    },
    byVenue,
    freshSample: fresh.slice(0, 8),
    breakoutSurvivors,
  };
}

const TARGET_NARRATIVES = [
  { id: "real-world-assets-rwa", label: "Real World Assets (RWA)", tag: "Institutional" },
  { id: "tokenized-stock", label: "Tokenized Stocks", tag: "Solana xStocks" },
  { id: "artificial-intelligence", label: "Artificial Intelligence", tag: "Macro AI" },
  { id: "ai-agents", label: "AI Agents", tag: "Autonomous" },
  { id: "depin", label: "DePIN", tag: "Solana Infra" },
  { id: "solana-meme-coins", label: "Solana Memecoins", tag: "Retail Velocity" },
  { id: "liquid-staking", label: "Liquid Staking", tag: "SOL Yield" },
  { id: "pump-fun", label: "Pump.fun Ecosystem", tag: "Launchpad" },
];

export function analyzeNarrativeRotation(allCategories) {
  const byId = new Map((allCategories || []).map((c) => [c.id, c]));
  const sectors = TARGET_NARRATIVES.map((spec) => {
    const raw = byId.get(spec.id);
    if (!raw) return null;
    const mcap = Number(raw.market_cap || 0);
    const vol24h = Number(raw.volume_24h || 0);
    const change24h = Number(raw.market_cap_change_24h || 0);
    const turnoverPct = mcap > 0 ? Number(((vol24h / mcap) * 100).toFixed(2)) : 0;
    return {
      id: spec.id,
      name: spec.label,
      tag: spec.tag,
      marketCapUsd: Number(mcap.toFixed(0)),
      volume24hUsd: Number(vol24h.toFixed(0)),
      change24hPct: Number(change24h.toFixed(2)),
      turnoverPct,
      topCoins: (raw.top_3_coins || []).slice(0, 3),
    };
  })
    .filter(Boolean)
    .sort((a, b) => b.change24hPct - a.change24hPct);

  const strongest = sectors[0] || null;
  const weakest = sectors[sectors.length - 1] || null;
  const highestVelocity = [...sectors].sort((a, b) => b.turnoverPct - a.turnoverPct)[0] || null;

  return {
    sectors,
    strongest,
    weakest,
    highestVelocity,
  };
}

export function generateEditorialDispatch({ solSpotUsd, solChange24h, treasury, survival, narratives, generatedAt }) {
  const d = treasury.disclosedSummary;
  const top1 = treasury.companies[0];
  const fresh = survival.cohorts.fresh24h;
  const topBreakout = survival.breakoutSurvivors[0];
  const dateStr = new Date(generatedAt || Date.now()).toISOString().slice(0, 10);

  const size = (treasury.totalHoldingsSol / 1e6).toFixed(2);
  const move = d.pnlPct === 0 ? "at cost" : `${Math.abs(d.pnlPct)}% ${d.pnlPct < 0 ? "below" : "above"} cost`;
  const leadHeadline = `${treasury.companyCount} public firms hold ${size} million SOL`;
  const comparison = d.count
    ? `At $${solSpotUsd} per SOL, the ${d.count} firms reporting purchase costs are ${move} in aggregate.`
    : "No firms reported a purchase cost in this edition.";
  const concentration = top1
    ? `${top1.name} holds ${treasury.top1SharePct}% of this sample’s SOL. The three largest holders account for ${treasury.top3SharePct}%.`
    : "No company holdings were reported in this edition.";
  const leadDek = `${comparison} ${concentration}`;
  const liquidity = fresh.sampleSize
    ? `${fresh.liquidCount} of ${fresh.sampleSize} sampled Solana pools under 24 hours old hold at least $25K in liquidity. Median reserves are ${fmtCompactUsd(fresh.medianReserveUsd)}.`
    : "No fresh pools met the age filter in this edition.";
  const breakout = topBreakout
    ? `Among sampled liquid pools aged 7–30 days, ${topBreakout.name} on ${topBreakout.dexName} led with ${fmtCompactUsd(topBreakout.vol24h)} in 24h volume.`
    : "The older sample has no qualifying pools.";
  const strong = narratives.strongest;
  const fast = narratives.highestVelocity;
  const rotation = strong && fast
    ? `${strong.name} led market cap change (${strong.change24hPct}% in 24h). ${fast.name} had the highest turnover at ${fast.turnoverPct}% of market cap.`
    : "Sector data was unavailable for this edition.";

  const post1 = `Solana Data Dispatch · ${dateStr} · @coingecko_api\n\n${leadHeadline}, worth ${fmtCompactUsd(treasury.totalValueUsd)}. ${comparison}`;
  const post2 = `${concentration} The sample represents ${treasury.supplyDominancePct}% of the SOL supply.`;
  const post3 = `${liquidity}\n\n${breakout}`;
  const post4 = `${rotation}\n\nTest a price or embed a chart at https://solledger.vercel.app`;

  const newsletterMarkdown = [
    `# SolLedger · Solana Data Dispatch, ${dateStr}`,
    "",
    `## ${leadHeadline}`,
    leadDek,
    "",
    `Reported holdings are worth ${fmtCompactUsd(treasury.totalValueUsd)}. SOL changed ${solChange24h}% in 24 hours.`,
    d.count ? `The weighted entry price is $${d.weightedAvgBreakevenSol}. The combined unrealized result is ${fmtCompactUsd(d.pnlUsd)}.` : "",
    "",
    "## Launchpad liquidity",
    liquidity,
    breakout,
    "These are separate samples. They do not track the same pools over time.",
    "",
    "## Sector rotation",
    rotation,
    "",
    "[Open SolLedger](https://solledger.vercel.app) · [Powered by CoinGecko API](https://www.coingecko.com/en/api)",
  ].join("\n");

  return {
    dateStr,
    leadHeadline,
    leadDek,
    xThread: [post1, post2, post3, post4].map(post => post.length > 280 ? post.slice(0, 277).trimEnd() + "…" : post),
    newsletterMarkdown,
  };
}
