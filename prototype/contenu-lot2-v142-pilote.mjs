// Pilote scripté de la carte fermée du second lot (BL-LORE-23) : preuve de jouabilité déterministe, pas un
// équilibrage. Même méthode que cartes-fermees-v142-pilote.mjs (entrées du joueur seulement, pilote
// vulnérable, état public de la partie), avec une marche au chef et une distance de repli réglable : l'arme de départ de cette
// carte porte à 150 px, moins que la distance de repli du pilote du premier lot (170 px), qui ne tirait
// donc jamais sur le chef. Rejouable à la main :
//   node prototype/contenu-lot2-v142-pilote.mjs [graine]
import {create, step, choose, canExtract, fits, TILE, COLS, TICK} from "./core.mjs";
import {CLOSED_MAPS} from "./cartes-fermees-v142.mjs";
import {LOT2_CARTE} from "./contenu-lot2-v142.mjs";

export const LOT2_PILOT = Object.freeze({seed: 7, fleeHold: 95, fleeWalk: 70, fleeExit: 45, chiefRange: 110});
const ROWS = 44, cellOf = p => Math.floor(p.y / TILE) * COLS + Math.floor(p.x / TILE);
const centre = i => ({x: (i % COLS + .5) * TILE, y: (Math.floor(i / COLS) + .5) * TILE});
const DIRS = Array.from({length: 16}, (_, i) => ({x: Math.cos(i * Math.PI / 8), y: Math.sin(i * Math.PI / 8)}));
const pick = (offers, hurt) => (hurt && offers.find(o => o === "heal")) || offers.find(o => o === "damage") || offers.find(o => o === "cadence") || offers.find(o => o === "armor") || offers[0];

function bfs(grid, sources) {
  const out = new Int16Array(grid.length).fill(-1), queue = [];
  for (const i of sources) if (grid[i] && out[i] < 0) { out[i] = 0; queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % COLS;
    for (const j of [i - COLS, i + COLS, x > 0 ? i - 1 : -1, x < COLS - 1 ? i + 1 : -1])
      if (j >= 0 && j < COLS * ROWS && grid[j] && out[j] < 0) { out[j] = out[i] + 1; queue.push(j); }
  }
  return out;
}

export function lot2PilotInput(s, memo, tune = LOT2_PILOT) {
  const def = CLOSED_MAPS[s.missionId], c = s.closed, p = s.p;
  const extract = canExtract(s), o = def.objectives[c.step];
  const threats = s.enemies.filter(e => !e.dead && e.type !== "egg");
  let near = Infinity;
  for (const e of threats) near = Math.min(near, Math.hypot(e.x - p.x, e.y - p.y) - e.r);
  const chest = s.chests.find(k => !k.deferred) ?? null;
  // Objectifs tenus, chef en vie : le pilote marche au chef jusqu'à portée de son arme, au lieu de l'attendre.
  const chief = !extract && !o ? s.enemies.find(e => e.finalElite && !e.dead) ?? null : null;
  const goal = extract ? s.exit : o && !c.holdUntil ? o.point : chief ?? chest ?? (o ? o.point : p);
  const atGoal = Math.hypot(goal.x - p.x, goal.y - p.y) < (chief ? tune.chiefRange : 30);
  const interact = (atGoal && (extract || Boolean(o && !c.holdUntil))) || s.chests.some(k => Math.hypot(k.x - p.x, k.y - p.y) < 40);
  const fleeing = near < (extract ? tune.fleeExit : chief || (o && !c.holdUntil) ? tune.fleeWalk : tune.fleeHold);
  if (s.tick % 6 === 0 || !memo.nav || memo.fleeing !== fleeing || memo.goal !== cellOf(goal)) {
    memo.fleeing = fleeing; memo.goal = cellOf(goal);
    let target = cellOf(goal);
    if (fleeing) {
      const mine = bfs(s.grid, [cellOf(p)]), theirs = bfs(s.grid, threats.map(cellOf)), toGoal = bfs(s.grid, [cellOf(goal)]);
      let best = -Infinity;
      for (let i = 0; i < mine.length; i++) {
        if (mine[i] < 0 || mine[i] > 16) continue;
        const safety = theirs[i] < 0 ? 40 : theirs[i];
        if (safety <= mine[i]) continue;
        const score = Math.min(safety, 14) * 2 - mine[i] * .6 - Math.max(0, toGoal[i]) * .25;
        if (score > best) { best = score; target = i; }
      }
    }
    memo.nav = bfs(s.grid, [target]); memo.target = target;
  }
  const nav = memo.nav, aim = centre(memo.target);
  if (!fleeing && atGoal) return {x: 0, y: 0, interact};
  let best = null, bestScore = -Infinity;
  for (const d of DIRS) {
    const x = p.x + d.x * 26, y = p.y + d.y * 26;
    if (!fits(s.grid, x, y, p.r + 1) || !fits(s.grid, p.x + d.x * 8, p.y + d.y * 8, p.r)) continue;
    const steps = nav[cellOf({x, y})];
    if (steps < 0) continue;
    let gap = Infinity;
    for (const e of threats) gap = Math.min(gap, Math.hypot(e.x - x, e.y - y) - e.r);
    const score = -(steps * TILE + Math.hypot(aim.x - x, aim.y - y) * .2) + Math.min(gap, 70) * (fleeing ? 1.2 : .5);
    if (score > bestScore) { bestScore = score; best = d; }
  }
  return best ? {x: best.x, y: best.y, interact} : {x: 0, y: 0, interact};
}

// Joue la carte jusqu'à l'extraction, la mort ou la limite de temps.
export function playLot2Map(seed = LOT2_PILOT.seed, {limitSeconds = 900, crewId, onTick = null, tune = LOT2_PILOT, missionId = LOT2_CARTE} = {}) {
  let s = create(seed, undefined, missionId, crewId);
  const memo = {}, seen = new Set();
  let minHp = s.p.hp, peak = 0;
  while (s.state !== "won" && s.state !== "dead" && s.tick < limitSeconds * TICK) {
    if (s.state === "upgrade") { if (!choose(s, pick(s.offers, s.p.hp < s.p.maxHp * .6))) throw new Error("Choix refusé : " + s.offers.join()); continue; }
    step(s, lot2PilotInput(s, memo, tune));
    for (const e of s.enemies) seen.add(e.type);
    minHp = Math.min(minHp, s.p.hp); peak = Math.max(peak, s.enemies.length);
    if (onTick) s = onTick(s) ?? s;
  }
  return {missionId, seed, state: s.state, seconds: Math.round(s.tick / TICK), step: s.closed.step, kills: s.kills, level: s.p.level,
    hp: Math.round(s.p.hp), minHp: Math.round(minHp), peakEnemies: peak, bossDefeated: s.bossDefeated, elites: s.eliteMilestones.length,
    seenTypes: [...seen].sort(), weaponId: s.weaponId, crewId: s.crewId, run: s};
}

if (import.meta.url === new URL(process.argv[1] ?? "", "file://").href) {
  const {run, ...report} = playLot2Map(Number(process.argv[2]) || LOT2_PILOT.seed);
  console.log(JSON.stringify(report));
}
