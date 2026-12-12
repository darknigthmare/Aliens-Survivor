// v1.26 (BL-COH-37, BL-COH-32) : bot VULNÉRABLE. Contrairement aux bots de BL-COH-01/06a, il n'est
// jamais soigné par le script : il meurt si la partie le tue. Il s'écarte des contacts proches
// (somme des répulsions dans 220 px), ramasse coffres et caisses quand la voie est dégagée, déclenche
// sa capacité toutes les 50 s, fait un pas de côté quand un contact télégraphie une attaque et classe les offres vers l'évolution. Il ne vise jamais (tir auto).
// Ce bot est une sonde de tenue, pas un joueur : ses résultats bornent grossièrement la difficulté
// et ne remplacent aucun playtest (bible 05 R1).
// Usage : node scripts/sim_vulnerable_bot.mjs [seedsFilm=3] [seedsHorde=5] > report.json
import {create, step, choose, TICK} from "../prototype/core.mjs";
import {survivalTimeline, starterWeapon} from "../prototype/survival.mjs";
import {FILM_MISSIONS, FILM_SURVIVALS} from "../prototype/franchise-roster.mjs";
import {defaultCrew} from "../prototype/smartgun-crew.mjs";
import {beginWorld, stepWorld, interact} from "../prototype/world-engine.mjs";
import {hadleyHorde, chooseHorde, HORDE, onHordePad} from "../prototype/world-horde.mjs";
import {nearbyChest,chooseChest} from "../prototype/world-rewards.mjs";

const FILM_SEEDS = Number(process.argv[2] ?? 3), HORDE_SEEDS = Number(process.argv[3] ?? 5);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rank = id => id.startsWith("evolve:") ? 0 : id === "damage" ? 1 : id === "cadence" || id === "specialization" ? 2 :
  id.startsWith("rank:") ? 3 : id === "passive:armor" || id === "passive:hp" ? 3.5 : id.startsWith("passive:") ? 4 : id.startsWith("equip:") ? 5 : 6;
const pick = offers => [...offers].sort((a, b) => rank(a) - rank(b))[0];

function survie(mission, seed) {
  const weapon = process.env.BOT_WEAPON ?? starterWeapon(mission), s = create(seed, weapon, mission, defaultCrew(weapon));
  const end = survivalTimeline(mission).extractAt * TICK + TICK;
  s.terminal.activated = true; // le trajet vers le relais est couvert par d'autres tests
  while (s.tick < end && s.state !== "won" && s.state !== "dead") {
    if (s.state === "upgrade") { choose(s, pick(s.offers)); continue; }
    let rx = 0, ry = 0, threat = 0;
    for (const e of s.enemies) {
      if (e.dead || e.type === "egg") continue;
      const d = dist(e, s.p);
      if (d < 220 && d > 0) { const w = (220 - d) / 220; rx += (s.p.x - e.x) / d * w; ry += (s.p.y - e.y) / d * w; threat += w; }
      // Lecture des télégraphies (bond, charge, tir) : pas de côté perpendiculaire à la ligne d'attaque.
      const tele = (e.rWindup ?? 0) > 0 || (e.windup ?? 0) > 0;
      if (tele && d < 320) { const q = e.rWindup > 0 ? e.rAngle : Math.atan2(s.p.y - e.y, s.p.x - e.x), side = (e.id & 1) ? 1 : -1; rx += -Math.sin(q) * side * 2.5; ry += Math.cos(q) * side * 2.5; threat += 1; }
    }
    const loot = [...s.chests, ...s.crates].sort((a, b) => dist(a, s.p) - dist(b, s.p))[0];
    const a = s.tick / 900;
    let x = Math.cos(a) * .4 + rx, y = Math.sin(a * 1.3) * .4 + ry;
    if (threat < .6 && loot && dist(loot, s.p) < 700) { const d = dist(loot, s.p) || 1; x += (loot.x - s.p.x) / d; y += (loot.y - s.p.y) / d; }
    const n = Math.hypot(x, y) || 1, bx = s.p.x, by = s.p.y;
    step(s, {x: x / n, y: y / n, ability: s.tick % (50 * TICK) === 0});
    if (Math.hypot(s.p.x - bx, s.p.y - by) < .5) step(s, {x: (s.tick >> 7) & 1 ? 1 : -1, y: (s.tick >> 8) & 1 ? 1 : -1});
  }
  return {seed, state: s.state, seconds: Math.floor(s.tick / TICK), level: s.p.level, kills: s.kills, hp: s.p.hp,
    survived: s.state !== "dead"};
}

function horde(seed) {
  const world = hadleyHorde, s = beginWorld(world);
  s.horde.rng = seed;
  const ex = world.extraction;
  while (s.result === "playing" && s.horde.elapsed < HORDE.duration + 120) {
    if (s.horde.offers.length) { chooseHorde(s, 0); continue; }
    if (s.horde.rewards.pending) { chooseChest(s,0); continue; }
    if ((!s.horde.hold && onHordePad(world,s)) || (!s.horde.hold && nearbyChest(s))) interact(world,s);
    const a = s.horde.elapsed / 9, ready = s.horde.elapsed >= HORDE.duration;
    const goal = ready ? ex : {x: ex.x + Math.cos(a) * 14, y: ex.y + Math.sin(a) * 10};
    let x = goal.x - s.player.x, y = goal.y - s.player.y;
    const g = Math.hypot(x, y) || 1; x /= g; y /= g;
    for (const e of s.horde.enemies) {
      if (e.zone !== s.zone) continue;
      const d = Math.hypot(e.x - s.player.x, e.y - s.player.y);
      if (d < 6 && d > 0) { const w = (6 - d) / 6 * 1.6; x += (s.player.x - e.x) / d * w; y += (s.player.y - e.y) / d * w; }
    }
    const n = Math.hypot(x, y) || 1;
    stepWorld(world, s, {x: x / n, y: y / n, fire: false}, 1 / 60);
  }
  return {seed, result: s.result, seconds: Math.round(s.horde.elapsed), level: s.horde.level, kills: s.horde.kills, hp: s.hp,
    hold:s.horde.hold,evolutions:s.horde.rewards.evolutions};
}

// Référence : la Survie de Hadley's Hope avec le même bot, pour lire les films par comparaison.
const ONLY = process.argv.find(a => a.startsWith("--only="))?.slice(7);
const films = FILM_SEEDS===0 ? [] : ["mission_survival", ...FILM_MISSIONS].filter(m => !ONLY || ONLY.split(",").includes(m)).map(mission => {
  const runs = Array.from({length: FILM_SEEDS}, (_, i) => survie(mission, 2000 + i * 7919));
  return {mission, film: FILM_SURVIVALS[mission]?.film ?? "F86 (référence Hadley)", survived: runs.filter(r => r.survived).length, runs};
});
const hordeRuns = ONLY ? [] : Array.from({length: HORDE_SEEDS}, (_, i) => horde(11 + i * 7919));
const hordeDone = hordeRuns.filter(r => r.result === "complete").length;
console.log(JSON.stringify({
  version: "v1.35", node: process.version, seedsPerFilm: FILM_SEEDS, hordeSeeds: HORDE_SEEDS,
  expeditionMethod:"60 Hz, sans soin injecté, première offre de niveau et premier choix des coffres à portée, appel à pied après 15 min, maintien de 30 s sous la horde.",
  method: "Bot vulnérable (jamais soigné par le script), pas de côté sur télégraphie (bond, charge, tir), répulsion des contacts à moins de 220 px (6 unités en monde ouvert), ramassage quand la voie est dégagée, capacité toutes les 50 s, offres classées vers l'évolution, tir automatique seul.",
  limits: "Un bot n'est pas un joueur : il ne vise pas, n'utilise ni portes ni objets, et son esquive est grossière. Le résultat indique un ordre de grandeur de difficulté, pas un équilibrage. Les playtests humains restent à faire (BL-COH-24/31/33).",
  acceptance: {
    "BL-COH-32 (bot)": {criterion: "horde en monde ouvert : au moins 3 seeds sur 5 terminées par le bot vulnérable", passed: hordeRuns.length ? hordeDone >= 3 : null, measured: hordeRuns.length ? hordeDone + "/" + HORDE_SEEDS : "Non exécuté"},
    "BL-COH-37 (bot)": {criterion: "mesure rapportée sur 3 seeds par Survie de film (pas de seuil fixé par la bible)", passed: films.length ? films.every(f => f.runs.length === FILM_SEEDS) : null, measured: films.length ? films.map(f => f.film + " " + f.survived + "/" + FILM_SEEDS).join(", ") : "Non exécuté"}
  },
  films, horde: hordeRuns
}, null, 2));
