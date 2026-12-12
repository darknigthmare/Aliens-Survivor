// Pilote scripté des cartes fermées (BL-LORE-23) : preuve de jouabilité déterministe, pas un équilibrage.
// Il joue par les seules entrées du joueur (déplacement, interaction, choix d'amélioration), reste
// vulnérable, et ne lit que l'état public de la partie. Utilisé par les tests et rejouable à la main :
//   node prototype/cartes-fermees-v142-pilote.mjs [graine]
import {create, step, choose, canExtract, fits, TILE, COLS, TICK} from "./core.mjs";
import {CLOSED_MAPS, CLOSED_MISSIONS, closedReady} from "./cartes-fermees-v142.mjs";

const ROWS = 44, cellOf = p => Math.floor(p.y / TILE) * COLS + Math.floor(p.x / TILE);
const centre = i => ({x: (i % COLS + .5) * TILE, y: (Math.floor(i / COLS) + .5) * TILE});
const DIRS = Array.from({length: 16}, (_, i) => ({x: Math.cos(i * Math.PI / 8), y: Math.sin(i * Math.PI / 8)}));
// Ordre de préférence des améliorations : soin si blessé, dégâts, cadence, blindage, puis la première offre.
const pick = (offers, hurt) => (hurt && offers.find(o => o === "heal")) || offers.find(o => o === "damage") || offers.find(o => o === "cadence") || offers.find(o => o === "armor") || offers[0];

// Distance en cases (4 voisins) depuis plusieurs sources ; -1 = inaccessible.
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

export function pilotInput(s, memo) {
  const def = CLOSED_MAPS[s.missionId], c = s.closed, p = s.p;
  const extract = canExtract(s), o = def.objectives[c.step];
  const threats = s.enemies.filter(e => !e.dead && e.type !== "egg");
  let near = Infinity;
  for (const e of threats) near = Math.min(near, Math.hypot(e.x - p.x, e.y - p.y) - e.r);
  // But : extraction, balise à activer, coffre à ramasser, sinon la balise tenue.
  const chest = s.chests.find(k => !k.deferred) ?? null;
  const goal = extract ? s.exit : o && !c.holdUntil ? o.point : chest ?? (o ? o.point : p);
  const atGoal = Math.hypot(goal.x - p.x, goal.y - p.y) < 30;
  // L'interaction lance le maintien, ouvre un coffre au contact ou valide l'extraction.
  const interact = (atGoal && (extract || Boolean(o && !c.holdUntil))) || s.chests.some(k => Math.hypot(k.x - p.x, k.y - p.y) < 40);
  // Menace proche : repli planifié vers la case sûre la plus éloignée de la horde ; sinon marche vers le but.
  const fleeing = near < (extract ? 45 : o && !c.holdUntil ? 80 : 170);
  if (s.tick % 6 === 0 || !memo.nav || memo.fleeing !== fleeing || memo.goal !== cellOf(goal)) {
    memo.fleeing = fleeing; memo.goal = cellOf(goal);
    let target = cellOf(goal);
    if (fleeing) {
      const mine = bfs(s.grid, [cellOf(p)]), theirs = bfs(s.grid, threats.map(cellOf)), toGoal = bfs(s.grid, [cellOf(goal)]);
      let best = -Infinity;
      for (let i = 0; i < mine.length; i++) {
        if (mine[i] < 0 || mine[i] > 16) continue;
        const safety = theirs[i] < 0 ? 40 : theirs[i];
        if (safety <= mine[i]) continue; // La horde y serait avant le pilote.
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
    // Le pas doit passer avec le rayon du joueur : sinon il bute sur l'angle d'une porte.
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

// Joue une carte jusqu'à l'extraction, la mort ou la limite de temps. `onTick` sert aux tests de sauvegarde.
export function playClosedMap(missionId, seed = 1986, {limitSeconds = 900, crewId, onTick = null} = {}) {
  let s = create(seed, undefined, missionId, crewId);
  const memo = {}, seen = new Set();
  let minHp = s.p.hp, peak = 0;
  while (s.state !== "won" && s.state !== "dead" && s.tick < limitSeconds * TICK) {
    if (s.state === "upgrade") { if (!choose(s, pick(s.offers, s.p.hp < s.p.maxHp * .6))) throw new Error("Choix refusé : " + s.offers.join()); continue; }
    step(s, pilotInput(s, memo));
    for (const e of s.enemies) seen.add(e.type);
    minHp = Math.min(minHp, s.p.hp); peak = Math.max(peak, s.enemies.length);
    if (onTick) s = onTick(s) ?? s;
  }
  return {missionId, seed, state: s.state, seconds: Math.round(s.tick / TICK), step: s.closed.step, kills: s.kills, level: s.p.level,
    hp: Math.round(s.p.hp), minHp: Math.round(minHp), peakEnemies: peak, bossDefeated: s.bossDefeated, elites: s.eliteMilestones.length,
    seenTypes: [...seen].sort(), weaponId: s.weaponId, crewId: s.crewId, run: s};
}

if (import.meta.url === new URL(process.argv[1] ?? "", "file://").href) {
  const seed = Number(process.argv[2]) || 1986;
  for (const id of CLOSED_MISSIONS) { const {run, ...report} = playClosedMap(id, seed); console.log(JSON.stringify(report)); }
}
