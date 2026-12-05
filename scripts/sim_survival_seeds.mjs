// BL-COH-01: ten seeded Survie runs to 25:00 (bible 14_BACKLOG_EXECUTION).
// The Marine is a bot: invulnerable, circling the map, walking to chests and crates, and
// ranking offers toward an evolution (BL-COH-23): evolution, primary rank, primary passive,
// support ranks, then the rest.
// This proves the run does not block and measures pacing; it says nothing about fun or difficulty.
// Usage: node scripts/sim_survival_seeds.mjs [seeds] > report.json
import {create, step, choose, canExtract, TICK} from "../prototype/core.mjs";
import {SURVIVAL, SURVIVAL_MISSION} from "../prototype/survival.mjs";

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rank = id => id.startsWith("evolve:") ? 0 : id === "damage" ? 1 : id === "cadence" || id === "specialization" ? 2 :
  id.startsWith("rank:") ? 3 : id.startsWith("passive:") ? 4 : id.startsWith("equip:") ? 5 : 6;
const pick = offers => [...offers].sort((a, b) => rank(a) - rank(b))[0];

const SEEDS = Number(process.argv[2] ?? 10);
const LEVEL_MARKS = [60, 300, 600, 900, 1200, 1500];

function run(seed) {
  const s = create(seed, "weapon_m41a", SURVIVAL_MISSION, "dwayne_hicks");
  s.terminal.activated = true; // the relay walk is covered by other tests
  const levels = {}, peaks = {"0-5": 0, "5-10": 0, "10-15": 0, "15-20": 0, "20-25": 0};
  let bossAt = null, extractableAt = null, upgrades = 0, firstEvolution = null, ambushes = 0, frenzies = 0, crates = 0;
  const end = SURVIVAL.extractAt * TICK + TICK;
  while (s.tick < end && s.state !== "won") {
    s.p.hp = s.p.maxHp;
    if (s.state === "upgrade") { choose(s, pick(s.offers)); upgrades++; continue; }
    const loot = [...s.chests, ...s.crates].sort((a, b) => dist(a, s.p) - dist(b, s.p))[0];
    const a = s.tick / 900;
    let x = Math.cos(a), y = Math.sin(a * 1.3);
    if (loot && dist(loot, s.p) < 900) { const d = dist(loot, s.p) || 1; x = (loot.x - s.p.x) / d; y = (loot.y - s.p.y) / d; }
    // Slide along walls when the straight line to the loot is blocked.
    const bx = s.p.x, by = s.p.y, events = s.events.length && s.events.at(-1);
    step(s, {x, y, ability: s.tick % (50 * TICK) === 0});
    if (loot && Math.hypot(s.p.x - bx, s.p.y - by) < .5) step(s, {x: (s.tick >> 7) & 1 ? 1 : -1, y: (s.tick >> 8) & 1 ? 1 : -1});
    const last = s.events.at(-1);
    if (last && last !== events) {
      if (last.text.startsWith("Conduit")) ambushes++;
      if (last.text.includes("frénésie")) frenzies++;
      if (last.text.startsWith("Caisse")) crates++;
      if (last.text.startsWith("Évolution") && firstEvolution === null) firstEvolution = Math.floor(s.tick / TICK);
    }
    const sec = s.tick / TICK, minute = Math.floor(sec / 300) * 5, key = minute + "-" + (minute + 5);
    if (key in peaks) peaks[key] = Math.max(peaks[key], s.enemies.length);
    if (Number.isInteger(sec) && LEVEL_MARKS.includes(sec)) levels[sec] = s.p.level;
    if (s.bossSpawned && bossAt === null) bossAt = Math.floor(sec);
    // The bot cannot aim at the boss: count the fight as won 30 s after it spawns.
    if (bossAt !== null && sec > bossAt + 30 && !s.bossDefeated) s.bossDefeated = true;
    if (extractableAt === null && canExtract(s)) extractableAt = Math.floor(sec);
  }
  const evolutions = Number(s.evolved) + s.supportWeapons.filter(w => w.evolved).length;
  return {seed, modules: s.sector.modules, barricades: s.sector.barricades.length, reachedSeconds: Math.floor(s.tick / TICK),
    state: s.state, levelAt: levels, finalLevel: s.p.level, upgrades, kills: s.kills, peakEnemiesByWindow: peaks,
    finalEliteSpawnedAt: bossAt, extractionOpenAt: extractableAt, weapons: 1 + s.supportWeapons.length,
    evolutions, firstEvolutionAt: firstEvolution, ambushes, frenzies, crates};
}

const rows = [];
for (let i = 0; i < SEEDS; i++) rows.push(run(1000 + i * 7919));
const ok = rows.every(r => r.reachedSeconds >= SURVIVAL.extractAt && r.finalEliteSpawnedAt === SURVIVAL.bossAt && r.extractionOpenAt === SURVIVAL.extractAt);
const density = rows.every(r => r.peakEnemiesByWindow["20-25"] >= 200);
const evolution = rows.every(r => r.firstEvolutionAt !== null && r.firstEvolutionAt < 900);
console.log(JSON.stringify({
  version: "v1.22", node: process.version, seeds: SEEDS,
  method: "Bot invulnérable, déplacement circulaire, va chercher coffres et caisses, offres classées vers l’évolution, relais activé d’office, élite finale comptée vaincue 30 s après son apparition.",
  limits: "Ne mesure ni difficulté, ni plaisir, ni lisibilité. Ne remplace pas les 3 playtests filmés de 05_ROADMAP R1.",
  acceptance: {
    "BL-COH-01": {criterion: "10 seeds atteignent 25:00 sans blocage, élite finale à 24:00, extraction ouverte à 25:00", passed: ok},
    "BL-COH-21": {criterion: "pic ≥ 200 actifs entre 20 et 25 min sur chaque seed", passed: density},
    "BL-COH-23": {criterion: "au moins une évolution avant 15:00 sur chaque seed", passed: evolution}
  },
  rows
}, null, 2));
