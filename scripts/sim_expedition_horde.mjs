// v1.24 (BL-COH-06a / BL-COH-03) : « Expédition de survie » sur la carte ouverte de Hadley's Hope.
// Bot invulnérable (dégâts subis comptés puis soignés) qui NE TIRE JAMAIS lui-même : seul le tir
// automatique agit. Il tourne autour de la plateforme coloniale, prend la première carte, puis rejoint
// la plateforme après 15:00. Mesure montées de niveau, densité et fin de partie ; rien sur le plaisir.
// Usage : node scripts/sim_expedition_horde.mjs [seeds] > report.json
import {beginWorld, stepWorld, interact} from "../prototype/world-engine.mjs";
import {hadleyHorde, chooseHorde, HORDE, onHordePad} from "../prototype/world-horde.mjs";

const SEEDS = Number(process.argv[2] ?? 5);
function run(seed) {
  const world = hadleyHorde, s = beginWorld(world);
  s.horde.rng = seed;
  let damageTaken = 0, peak = 0, steps = 0;
  const ex = world.extraction, levelAt = {};
  while (s.result === "playing" && s.horde.elapsed < HORDE.duration + 120) {
    if (s.horde.offers.length) { chooseHorde(s, 0); continue; }
    if (!s.horde.hold && onHordePad(world,s)) interact(world,s);
    damageTaken += 100 - s.hp; s.hp = 100;
    const a = s.horde.elapsed / 9, ready = s.horde.elapsed >= HORDE.duration;
    const goal = ready ? ex : {x: ex.x + Math.cos(a) * 14, y: ex.y + Math.sin(a) * 10};
    const dx = goal.x - s.player.x, dy = goal.y - s.player.y, d = Math.hypot(dx, dy) || 1;
    stepWorld(world, s, {x: dx / d, y: dy / d, fire: false}, 1 / 60);
    peak = Math.max(peak, s.horde.enemies.length);
    if (++steps % 10800 === 0) levelAt[Math.round(s.horde.elapsed)] = s.horde.level;
  }
  return {seed, result: s.result, seconds: Math.round(s.horde.elapsed), levelUps: s.horde.levelUps, level: s.horde.level,
    kills: s.horde.kills, peakEnemies: peak, damageTaken: Math.round(damageTaken), ranks: s.horde.ranks, levelAt};
}
const rows = Array.from({length: SEEDS}, (_, i) => run(1 + i * 7919));
console.log(JSON.stringify({
  version: "v1.34", node: process.version, seeds: SEEDS, world: hadleyHorde.id, duration: HORDE.duration,
  method: "Bot invulnérable sans touche de tir, tourne autour de la plateforme, prend la première carte, ignore les coffres et appelle le dropship après 15:00. Maintien de 30 s.",
  limits: "Ne mesure ni la difficulté (le bot ne meurt pas), ni la lisibilité, ni le plaisir ; une seule zone extérieure parcourue.",
  acceptance: {"BL-COH-03": {criterion: "partie terminée sans touche de tir, au moins 15 montées de niveau, sur chaque seed", passed: rows.every(r => r.result === "complete" && r.levelUps >= 15)}},
  rows
}, null, 2));
