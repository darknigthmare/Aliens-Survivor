// Density benchmark (bible 153 COH-05, decision of 5 December 2026: measure before raising ENEMY_CAP).
// Measures the simulation only (no rendering) with N living Warriors around an invulnerable Marine.
// Usage: node scripts/bench_density.mjs [ticks] > report.json
import {performance} from "node:perf_hooks";
import {step, TICK, ENEMY_CAP} from "../prototype/core.mjs";
import {benchRun, immortal} from "../prototype/density-bench.mjs";
import {SURVIVAL_ENEMY_CAP} from "../prototype/survival.mjs";

const TICKS = Number(process.argv[2] ?? 600);
// v1.26 (BL-COH-37) : --franchise remplace les Guerriers par le mélange des ennemis fr_.
const FRANCHISE = process.argv.includes("--franchise");
const COUNTS = [100, ENEMY_CAP, SURVIVAL_ENEMY_CAP, 500, 1500];
const BUDGET_MS = 1000 / TICK / 4; // a quarter of a 60 Hz frame for the simulation

function measure(count) {
  const s = benchRun(count, {franchise: FRANCHISE});
  const samples = [];
  for (let i = 0; i < TICKS + 60; i++) {
    immortal(s);
    if (s.state === "upgrade") s.state = "run";
    const t0 = performance.now();
    step(s, {x: Math.sin(i / 40), y: Math.cos(i / 55)});
    if (i >= 60) samples.push(performance.now() - t0);
  }
  samples.sort((a, b) => a - b);
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  const p95 = samples[Math.floor(samples.length * .95)];
  return {requested: count, measured: s.enemies.length, meanMs: +mean.toFixed(3), p95Ms: +p95.toFixed(3),
    maxMs: +samples.at(-1).toFixed(3), withinBudget: p95 <= BUDGET_MS};
}

const rows = COUNTS.map(measure);
const safe = rows.filter(r => r.withinBudget).map(r => r.measured);
console.log(JSON.stringify({
  version: FRANCHISE ? "v1.26" : "v1.22", node: process.version, ticks: TICKS, population: FRANCHISE ? "mélange des ennemis fr_ (hors nacelles), comportements d'archétype actifs" : "Guerriers", budgetMsP95: +BUDGET_MS.toFixed(3), enemyCap: ENEMY_CAP, survivalEnemyCap: SURVIVAL_ENEMY_CAP,
  scope: "Simulation seule, une machine, sans rendu Canvas ni navigateur. Ne vaut pas mesure sur matériel cible.",
  rows, largestWithinBudget: safe.length ? Math.max(...safe) : 0
}, null, 2));
