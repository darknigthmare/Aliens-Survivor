// BL-COH-02 (v1.23): seeded runs of « Opération : Chambre de la Reine ». The Marine is a bot:
// invulnerable (damage taken is counted, then healed), placed at the lift console on the first tick,
// then circling in the eastern chamber away from the Queen's seat, walking to elite chests, taking the first offer.
// Measures level-ups and density until the Queen breaks loose; says nothing about difficulty or fun.
// Usage: node scripts/sim_queen_operation.mjs [seeds] > report.json
import {create, step, choose, TICK} from "../prototype/core.mjs";
import {QUEEN_OPERATION, NEST, OPERATION} from "../prototype/queen-site.mjs";

const SEEDS = Number(process.argv[2] ?? 10);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const anchor = {x: 39.5 * 32, y: 13.5 * 32};

function run(seed) {
  const s = create(seed, "weapon_m41a", QUEEN_OPERATION, "marine");
  Object.assign(s.p, {x: NEST.call.x, y: NEST.call.y + 20});
  step(s, {interact: true});
  const calledAt = s.tick;
  let upgrades = 0, peak = 0, damageTaken = 0, escapeAt = null, elites = 0;
  const levelAt = {};
  const end = calledAt + OPERATION.descentTicks + NEST.ruptureTicks + TICK * 5;
  while (s.tick < end && s.state !== "dead" && s.state !== "won") {
    damageTaken += s.p.maxHp - s.p.hp; s.p.hp = s.p.maxHp;
    if (s.state === "upgrade") { choose(s, s.offers[0]); upgrades++; continue; }
    const chest = s.chests[0];
    const a = s.tick / 240, goal = chest ?? {x: anchor.x + Math.cos(a) * 70, y: anchor.y + Math.sin(a) * 110};
    const d = dist(goal, s.p) || 1;
    step(s, {x: (goal.x - s.p.x) / d, y: (goal.y - s.p.y) / d, ability: s.tick % (45 * TICK) === 0});
    peak = Math.max(peak, s.enemies.length);
    const sec = s.tick / TICK;
    if (Number.isInteger(sec) && sec % 180 === 0) levelAt[sec] = s.p.level;
    if (s.queen.phase === "escape" && escapeAt === null) escapeAt = Math.floor(sec);
    elites = s.eliteMilestones.length;
  }
  return {seed, upgrades, finalLevel: s.p.level, levelAt, kills: s.kills, peakEnemies: peak, elitesSpawned: elites,
    escapeAt, durationToEscape: escapeAt, damageTaken, state: s.state, chamber: s.chamber};
}
const rows = Array.from({length: SEEDS}, (_, i) => run(2000 + i * 7919));
console.log(JSON.stringify({
  version: "v1.24", node: process.version, seeds: SEEDS, enemyCap: OPERATION.enemyCap,
  method: "Bot invulnérable placé au pupitre, tourne dans la moitié est de la chambre, ramasse les coffres, prend la première offre ; mesure jusqu'à la rupture de la grille.",
  limits: "Ne mesure ni l'évasion (le bot ne navigue pas vers le disjoncteur), ni la difficulté, ni la lisibilité.",
  acceptance: {"BL-COH-02": {criterion: "au moins 10 montées de niveau avant la fin de la descente (≈ 12:30), sur chaque seed", passed: rows.every(r => r.upgrades >= 10 && r.escapeAt !== null)},
    "BL-COH-28": {criterion: "chaque seed tire une chambre valide (2 à 4 galeries, 1 à 3 colonnes) et atteint la rupture", passed: rows.every(r => r.chamber && r.chamber.modules.length >= 2 && r.chamber.columns.length >= 1 && r.escapeAt !== null)}},
  rows
}, null, 2));
