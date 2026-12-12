import assert from "node:assert/strict";
import {
  analyzeCorporateTreasuries,
  analyzeLaunchpadCohorts,
  analyzeNarrativeRotation,
  generateEditorialDispatch,
} from "../lib/analytics-engine.js";

// 1. Treasury math check (disclosed vs undisclosed cost basis)
const tr = analyzeCorporateTreasuries(
  {
    total_holdings: 1000,
    total_value_usd: 70000,
    market_cap_dominance: 2.5,
    companies: [
      { name: "Alpha Corp", symbol: "ALPH", country: "US", total_holdings: 600, total_entry_value_usd: 0, total_current_value_usd: 42000, percentage_of_total_supply: 1.5 },
      { name: "Beta Corp", symbol: "BETA", country: "US", total_holdings: 400, total_entry_value_usd: 56000, total_current_value_usd: 28000, percentage_of_total_supply: 1.0 },
    ],
  },
  70
);
assert.equal(tr.top1SharePct, 60);
assert.equal(tr.disclosedSummary.count, 1);
assert.equal(tr.disclosedSummary.weightedAvgBreakevenSol, 140);
assert.equal(tr.disclosedSummary.pnlPct, -50);

// 2. Survival cohort check
const surv = analyzeLaunchpadCohorts(
  [
    { address: "p1", name: "A/SOL", dexId: "pumpswap", dexName: "PumpSwap", reserveUsd: 2000, vol24h: 1000, isLiquidSurvivor: false, isActiveSurvivor: false },
    { address: "p2", name: "B/SOL", dexId: "pumpswap", dexName: "PumpSwap", reserveUsd: 50000, vol24h: 25000, isLiquidSurvivor: true, isActiveSurvivor: true },
  ],
  [{ address: "p3", name: "C/USDC", dexId: "raydium", dexName: "Raydium", reserveUsd: 120000, vol24h: 80000, isLiquidSurvivor: true, isActiveSurvivor: true }],
  [],
  []
);
assert.equal(surv.cohorts.fresh24h.liquidRatePct, 50);
assert.equal(surv.breakoutSurvivors.length, 1);

// 3. Narrative & Dispatch check
const narr = analyzeNarrativeRotation([
  { id: "real-world-assets-rwa", market_cap: 50e9, volume_24h: 5e9, market_cap_change_24h: 1.2 },
  { id: "tokenized-stock", market_cap: 2e9, volume_24h: 1e9, market_cap_change_24h: -2.5 },
]);
assert.equal(narr.strongest.id, "real-world-assets-rwa");
assert.equal(narr.highestVelocity.id, "tokenized-stock");

const ed = generateEditorialDispatch({
  solSpotUsd: 70,
  solChange24h: -3.2,
  treasury: tr,
  survival: surv,
  narratives: narr,
  generatedAt: "2026-01-15T03:00:00Z",
});
assert.equal(ed.xThread.length, 4);
for (const post of ed.xThread) {
  assert.ok(post.length <= 280, `X post too long (${post.length}): ${post}`);
}

const repriced = analyzeCorporateTreasuries({
  total_holdings: 100, total_value_usd: 1,
  companies: [{ name: "Delta", total_holdings: 100, total_current_value_usd: 1, total_entry_value_usd: 8000 }],
}, 70);
assert.equal(repriced.totalValueUsd, 7000);
assert.equal(repriced.disclosedSummary.pnlUsd, -1000);
const empty = generateEditorialDispatch({
  solSpotUsd: 70, solChange24h: 1,
  treasury: analyzeCorporateTreasuries({},70),
  survival: analyzeLaunchpadCohorts([], [], [], []),
  narratives: analyzeNarrativeRotation([]),
});
assert.doesNotMatch(JSON.stringify(empty), /NaN|undefined|Infinity/);
const recent = { address: "a", createdAt: new Date(Date.now() - 60_000).toISOString() };
const old = { address: "b", createdAt: new Date(Date.now() - 90_000_000).toISOString() };
assert.equal(analyzeLaunchpadCohorts([recent, recent, old], [], [], []).cohorts.fresh24h.sampleSize, 1);
console.log("ALL SOLLEDGER ANALYTICS TESTS PASSED:", {
  top1SharePct: tr.top1SharePct,
  breakevenSol: tr.disclosedSummary.weightedAvgBreakevenSol,
  freshLiquidPct: surv.cohorts.fresh24h.liquidRatePct,
  xLengths: ed.xThread.map((p) => p.length),
});
