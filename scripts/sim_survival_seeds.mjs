// BL-COH-01: ten seeded Survie runs to 25:00 (bible 14_BACKLOG_EXECUTION).
// The Marine is a bot: invulnerable, circling the map, always taking the first offer.
// This proves the run does not block and measures pacing; it says nothing about fun or difficulty.
// Usage: node scripts/sim_survival_seeds.mjs [seeds] > report.json
import {create, step, choose, canExtract, TICK} from "../prototype/core.mjs";
import {SURVIVAL, SURVIVAL_MISSION} from "../prototype/survival.mjs";

const SEEDS = Number(process.argv[2] ?? 10);
const LEVEL_MARKS = [60, 300, 600, 900, 1200, 1500];

function run(seed) {
  const s = create(seed, "weapon_m41a", SURVIVAL_MISSION, "dwayne_hicks");
  s.terminal.activated = true; // the relay walk is covered by other tests
  const levels = {}, phases = {montée: 0, pic: 0, accalmie: 0};
  let peak = 0, bossAt = null, bossDownAt = null, extractableAt = null, upgrades = 0;
  const end = SURVIVAL.extractAt * TICK + TICK;
  while (s.tick < end && s.state !== "won") {
    s.p.hp = s.p.maxHp;
    if (s.state === "upgrade") { choose(s, s.offers[0]); upgrades++; continue; }
    const a = s.tick / 900;
    step(s, {x: Math.cos(a), y: Math.sin(a * 1.3), ability: s.tick % (50 * TICK) === 0});
    peak = Math.max(peak, s.enemies.length);
    const sec = s.tick / TICK;
    if (Number.isInteger(sec) && LEVEL_MARKS.includes(sec)) levels[sec] = s.p.level;
    if (s.bossSpawned && bossAt === null) bossAt = Math.floor(sec);
    // The bot cannot aim at the boss: count the fight as won 30 s after it spawns.
    if (bossAt !== null && sec > bossAt + 30 && !s.bossDefeated) { s.bossDefeated = true; bossDownAt = Math.floor(sec); }
    if (extractableAt === null && canExtract(s)) extractableAt = Math.floor(sec);
  }
  return {seed, reachedSeconds: Math.floor(s.tick / TICK), state: s.state, levelAt: levels, finalLevel: s.p.level,
    upgrades, kills: s.kills, peakEnemies: peak, finalEliteSpawnedAt: bossAt, extractionOpenAt: extractableAt,
    weapons: 1 + s.supportWeapons.length, evolved: Boolean(s.evolved)};
}

const rows = [];
for (let i = 0; i < SEEDS; i++) rows.push(run(1000 + i * 7919));
const ok = rows.every(r => r.reachedSeconds >= SURVIVAL.extractAt && r.finalEliteSpawnedAt === SURVIVAL.bossAt && r.extractionOpenAt === SURVIVAL.extractAt);
console.log(JSON.stringify({
  version: "v1.21", node: process.version, seeds: SEEDS,
  method: "Bot invulnérable, déplacement circulaire, première offre choisie, relais activé d’office, élite finale comptée vaincue 30 s après son apparition.",
  limits: "Ne mesure ni difficulté, ni plaisir, ni lisibilité. Ne remplace pas les 3 playtests filmés de 05_ROADMAP R1.",
  acceptance: {criterion: "10 seeds atteignent 25:00 sans blocage, élite finale à 24:00, extraction ouverte à 25:00", passed: ok},
  rows
}, null, 2));
