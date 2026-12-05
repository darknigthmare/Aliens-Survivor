// v1.24 : parties seedées de « Opération : Route de la Betty ». Le Marine est un bot invulnérable
// (dégâts subis comptés puis soignés) qui suit un champ de distance vers l'objectif courant, interagit,
// tourne autour du point pendant le maintien, ramasse les coffres proches et prend la première offre.
// Mesure les montées de niveau, la densité et la durée ; ne dit rien de la difficulté ni du plaisir.
// Usage : node scripts/sim_betty_route.mjs [seeds] > report.json
import {create, step, choose, TICK} from "../prototype/core.mjs";
import {BETTY_MISSION, BETTY, bettyReady} from "../prototype/betty.mjs";

const SEEDS = Number(process.argv[2] ?? 10);
const COLS = 64, ROWS = 44, TILE = 32;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function field(grid, goal) {
  const d = new Int32Array(COLS * ROWS).fill(-1), q = [Math.floor(goal.y / TILE) * COLS + Math.floor(goal.x / TILE)];
  d[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % COLS, y = (i / COLS) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, j = ny * COLS + nx;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || !grid[j] || d[j] >= 0) continue;
      d[j] = d[i] + 1; q.push(j);
    }
  }
  return d;
}
function heading(s, goal, f) {
  const x = Math.floor(s.p.x / TILE), y = Math.floor(s.p.y / TILE);
  let best = null, bd = f[y * COLS + x];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const j = (y + dy) * COLS + x + dx;
    if (f[j] >= 0 && f[j] < bd && (dx === 0 || dy === 0 || (f[y * COLS + x + dx] >= 0 && f[(y + dy) * COLS + x] >= 0))) { bd = f[j]; best = [dx, dy]; }
  }
  const target = best ? {x: (x + best[0] + .5) * TILE, y: (y + best[1] + .5) * TILE} : goal;
  const d = dist(target, s.p) || 1;
  return {x: (target.x - s.p.x) / d, y: (target.y - s.p.y) / d};
}

function run(seed) {
  const s = create(seed, "weapon_m41a", BETTY_MISSION, "marine");
  let upgrades = 0, peak = 0, damageTaken = 0, fieldFor = "", f = null;
  const doneAt = [], levelAt = {};
  const limit = 25 * 60 * TICK;
  while (s.tick < limit && s.state === "run" || s.state === "upgrade") {
    if (s.tick >= limit) break;
    damageTaken += s.p.maxHp - s.p.hp; s.p.hp = s.p.maxHp;
    if (s.state === "upgrade") { choose(s, s.offers[0]); upgrades++; continue; }
    const b = s.betty, ready = bettyReady(s), obj = BETTY.objectives[b.step];
    let goal = ready ? BETTY.exit : obj.point;
    const chest = s.chests.find(c => dist(c, s.p) < 260);
    if (chest) goal = chest;
    if (b.holdUntil && !chest) { const a = s.tick / 200; goal = {x: obj.point.x + Math.cos(a) * 60, y: obj.point.y + Math.sin(a) * 60}; }
    const key = Math.floor(goal.x / TILE) + "," + Math.floor(goal.y / TILE) + ":" + b.step;
    if (key !== fieldFor || s.tick % 60 === 0) { f = field(s.grid, goal); fieldFor = key; }
    const dir = dist(goal, s.p) < 20 ? {x: 0, y: 0} : heading(s, goal, f);
    const before = b.step;
    step(s, {...dir, interact: dist(s.p, ready ? BETTY.exit : obj.point) < 44, ability: s.tick % (50 * TICK) === 0});
    if (s.betty.step !== before) doneAt.push(Math.floor(s.tick / TICK));
    peak = Math.max(peak, s.enemies.length);
    const sec = s.tick / TICK;
    if (Number.isInteger(sec) && sec % 180 === 0) levelAt[sec] = s.p.level;
  }
  return {seed, state: s.state, seconds: Math.floor(s.tick / TICK), objectivesDoneAt: doneAt, upgrades, finalLevel: s.p.level,
    levelAt, kills: s.kills, peakEnemies: peak, elitesSpawned: s.eliteMilestones.length, damageTaken};
}
const rows = Array.from({length: SEEDS}, (_, i) => run(3000 + i * 7919));
console.log(JSON.stringify({
  version: "v1.24", node: process.version, seeds: SEEDS, enemyCap: BETTY.enemyCap,
  method: "Bot invulnérable guidé par champ de distance vers l'objectif courant, interagit, tourne autour du point pendant le maintien, ramasse les coffres à moins de 260 px, prend la première offre ; décolle dès que la Betty est prête.",
  limits: "Ne mesure ni la difficulté (le bot ne meurt pas), ni la lisibilité, ni le plaisir. Ne remplace pas un playtest filmé.",
  acceptance: {"Route de la Betty": {criterion: "3 objectifs tenus, décollage, au moins 10 montées de niveau sur chaque seed", passed: rows.every(r => r.state === "won" && r.objectivesDoneAt.length === 3 && r.upgrades >= 10)}},
  rows
}, null, 2));
