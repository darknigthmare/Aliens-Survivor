import {sensorDetects,sensingRange} from "./sensing.mjs";
// v1.42 (BL-LORE-22) : castes ajoutées hors du registre v1.25 verrouillé ; fusionnées plus bas.
import {CASTES,CASTE_IDS,CASTE_STEPS,stepCaste,casteFilmHorde,casteOffspring,casteArchiveType} from "./castes-v142.mjs";
import {V148_ENEMIES} from "./contenu-v148.mjs";
import {V155_ENEMIES} from "./contenu-v155.mjs";
import {V156_ENEMIES} from "./contenu-v156.mjs";
import {V160_ENEMIES} from "./contenu-v160.mjs";
// Registre de la franchise (prototype v1.25) : xénomorphes, organismes du pathogène, synthétiques et
// humains hostiles des films et des jeux licenciés, intégrés comme ENNEMIS par archétypes de comportement.
//
// Classement (bible 06) :
//   canon_film       — l'organisme ou le personnage est vu à l'écran (F79, F86, F92, F97, P12, C17, F24) ;
//   licensed_game    — vient d'un jeu licencié (G13 Colonial Marines, G14 Isolation, G21 Fireteam Elite) ;
//   extended         — référence secondaire licenciée (manuel technique, comics) ;
//   ori              — création originale du projet (copies reprogrammées, synthétique de combat).
// Le RÔLE dans la horde, les PV, la vitesse et les attaques sont TOUJOURS une adaptation de gameplay
// (ADAPTED_GAMEPLAY), jamais un fait de film. Aucune image n'est reprise : les dessins sont des Canvas
// procéduraux marqués prototype (franchise-art.mjs).
// `sourceStatus` : "film_seen" (vu à l'écran), "game_seen" (vu en jeu), "to_verify" (référence à revoir
// avant toute production d'asset, cf. data/franchise/base/bioforms.json).
//
// Unités : pixels et ticks (60 par seconde), comme core.mjs.

export const ROSTER_PREFIX = "fr_";

// Archétypes de comportement (bible 09 : rôles dans la horde).
export const ARCHETYPES = Object.freeze({
  chaser: "Poursuite au contact",
  swarm: "Nuée rapide et fragile",
  leaper: "Bond télégraphié",
  stalker: "Embuscade : invisible au-delà de 130 px hors détecteur, puis bond",
  charger: "Charge en ligne droite après un temps d'armement",
  brute: "Lourd : repousse le Marine au contact",
  ranged: "Tir à distance télégraphié, garde ses distances",
  exploder: "Éclate au contact",
  spawner: "Invoque des petits",
  pod: "Fixe : libère des spores à l'approche"
});

const e = (id, def) => Object.freeze({id: ROSTER_PREFIX + id, ...def});

export const ROSTER = Object.freeze([
  // ---- Films : xénomorphes et pathogène -------------------------------------------------------
  e("big_chap", {name: "Big Chap (Drone adulte)", family: "xeno", source: "F79", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "stalker", hp: 42, r: 11, speed: 70, damage: 10, xp: 4, look: {shape: "xeno", body: "#24292b", accent: "#8a9a9e", dome: true}}),
  e("runner", {name: "Runner (Dragon)", family: "xeno", source: "F92", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "charger", hp: 32, r: 10, speed: 92, damage: 8, xp: 3, look: {shape: "quadruped", body: "#5b3f2a", accent: "#c8995f"}}),
  e("resurrection_warrior", {name: "Guerrier cloné de l'Auriga", family: "xeno", source: "F97", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "chaser", hp: 36, r: 10, speed: 74, damage: 8, xp: 3, look: {shape: "xeno", body: "#2b2a33", accent: "#8f88a8"}}),
  e("newborn", {name: "Newborn", family: "xeno", source: "F97", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "brute", hp: 160, r: 15, speed: 50, damage: 16, xp: 12, look: {shape: "giant", body: "#c9b2a0", accent: "#7a5547"}}),
  e("hammerpede", {name: "Hammerpede", family: "pathogen", source: "P12", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "leaper", hp: 14, r: 7, speed: 88, damage: 5, xp: 2, look: {shape: "worm", body: "#d7d1c4", accent: "#8f8778"}}),
  e("infected_fifield", {name: "Fifield muté", family: "pathogen", source: "P12", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "brute", hp: 90, r: 13, speed: 55, damage: 14, xp: 6, look: {shape: "humanoid", body: "#8d7b6a", accent: "#b04a3b", twisted: true}}),
  e("deacon", {name: "Deacon", family: "pathogen", source: "P12", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "chaser", hp: 50, r: 11, speed: 80, damage: 10, xp: 4, look: {shape: "xeno", body: "#6f8a95", accent: "#b9d1da"}}),
  e("trilobite", {name: "Trilobite", family: "pathogen", source: "P12", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "spawner", hp: 200, r: 17, speed: 34, damage: 14, xp: 14, minion: "hammerpede", look: {shape: "tentacle", body: "#c9c0b0", accent: "#8a7e6c"}}),
  e("neomorph", {name: "Néomorphe", family: "pathogen", source: "C17", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "leaper", hp: 34, r: 10, speed: 92, damage: 9, xp: 4, look: {shape: "pale", body: "#e7e1d6", accent: "#b6aa98"}}),
  e("bloodburster", {name: "Bloodburster (néomorphe juvénile)", family: "pathogen", source: "C17", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "swarm", hp: 8, r: 6, speed: 110, damage: 3, xp: 1, look: {shape: "pale", body: "#efe9df", accent: "#c86a62", small: true}}),
  e("spore_pod", {name: "Sac de spores", family: "pathogen", source: "C17", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "pod", hp: 12, r: 8, speed: 0, damage: 6, xp: 1, look: {shape: "pod", body: "#4d5a3f", accent: "#a8b77d"}}),
  e("protomorph", {name: "Protomorphe", family: "xeno", source: "C17", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "chaser", hp: 60, r: 12, speed: 84, damage: 11, xp: 5, look: {shape: "xeno", body: "#1f2326", accent: "#6f7d82"}}),
  e("romulus_warrior", {name: "Xénomorphe de Renaissance", family: "xeno", source: "F24", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "chaser", hp: 34, r: 10, speed: 76, damage: 8, xp: 3, look: {shape: "xeno", body: "#202629", accent: "#7d8b8f"}}),
  e("offspring", {name: "Offspring", family: "xeno", source: "F24", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "brute", hp: 200, r: 16, speed: 48, damage: 18, xp: 14, look: {shape: "giant", body: "#cfc5bd", accent: "#5a4b47"}}),
  // ---- Jeux licenciés : castes -------------------------------------------------------------------
  e("praetorian", {name: "Prétorien", family: "xeno", source: "G21", canon: "licensed_game", sourceStatus: "to_verify",
    archetype: "brute", guard: true, hp: 120, r: 15, speed: 58, damage: 14, xp: 8, look: {shape: "giant", body: "#1d2124", accent: "#7c868a", crest: true}}),
  e("crusher", {name: "Crusher", family: "xeno", source: "G13", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "charger", guard: true, hp: 140, r: 16, speed: 54, damage: 16, xp: 9, look: {shape: "quadruped", body: "#23272a", accent: "#9aa4a8", plate: true}}),
  e("boiler", {name: "Boiler", family: "xeno", source: "G13", canon: "licensed_game", sourceStatus: "to_verify",
    archetype: "exploder", hp: 40, r: 12, speed: 62, damage: 22, xp: 4, look: {shape: "xeno", body: "#3c3a1e", accent: "#d8e05a", swollen: true}}),
  e("lurker", {name: "Lurker", family: "xeno", source: "G13", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "stalker", hp: 40, r: 10, speed: 80, damage: 10, xp: 4, look: {shape: "xeno", body: "#191c1e", accent: "#5f6b6f"}}),
  e("raven", {name: "Raven", family: "xeno", source: "G13", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "brute", guard: true, hp: 260, r: 17, speed: 46, damage: 20, xp: 16, look: {shape: "giant", body: "#141618", accent: "#5c6064", crest: true}}),
  e("prowler", {name: "Prowler", family: "xeno", source: "G21", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "stalker", hp: 30, r: 10, speed: 88, damage: 8, xp: 3, look: {shape: "xeno", body: "#242a24", accent: "#7c8c74"}}),
  e("burster", {name: "Burster", family: "xeno", source: "G21", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "exploder", hp: 26, r: 10, speed: 78, damage: 16, xp: 3, look: {shape: "xeno", body: "#33361d", accent: "#c4d35a", swollen: true}}),
  e("fte_runner", {name: "Runner (Fireteam Elite)", family: "xeno", source: "G21", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "swarm", hp: 16, r: 8, speed: 104, damage: 5, xp: 2, look: {shape: "quadruped", body: "#2a2c2e", accent: "#868e92", small: true}}),
  e("isolation_drone", {name: "Drone de Sévastopol", family: "xeno", source: "G14", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "stalker", hp: 90, r: 12, speed: 82, damage: 12, xp: 7, look: {shape: "xeno", body: "#1b1f21", accent: "#9aa6aa", dome: true}}),
  // ---- Synthétiques ------------------------------------------------------------------------------
  e("ash", {name: "Ash", family: "synthetic", source: "F79", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "brute", hp: 70, r: 10, speed: 66, damage: 14, xp: 6, look: {shape: "humanoid", body: "#d9dfe3", accent: "#e8f0f2", synth: true}}),
  e("david", {name: "David", family: "synthetic", source: "C17", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "spawner", hp: 80, r: 10, speed: 60, damage: 8, xp: 8, minion: "bloodburster", look: {shape: "humanoid", body: "#5c4636", accent: "#efe7da", synth: true}}),
  e("rook", {name: "Rook", family: "synthetic", source: "F24", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "ranged", shot: "kinetic", shotDamage: 8, hp: 60, r: 10, speed: 40, damage: 6, xp: 6, look: {shape: "humanoid", body: "#cfd3d6", accent: "#f2f4f5", synth: true, half: true}}),
  e("andy_reprogrammed", {name: "Andy reprogrammé", family: "synthetic", source: "F24", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "ranged", shot: "kinetic", shotDamage: 7, hp: 55, r: 10, speed: 62, damage: 6, xp: 5, look: {shape: "humanoid", body: "#4c5a6b", accent: "#e9eef2", synth: true}}),
  e("wy_combat_synth", {name: "Synthétique de combat Weyland-Yutani", family: "synthetic", source: "ORI", canon: "ori", sourceStatus: "original",
    archetype: "ranged", shot: "kinetic", shotDamage: 6, burst: 3, hp: 70, r: 11, speed: 64, damage: 8, xp: 6, look: {shape: "humanoid", body: "#2d3135", accent: "#e8c34a", synth: true}}),
  e("bishop_copy", {name: "Copie reprogrammée de Bishop", family: "synthetic", source: "ORI", canon: "ori", sourceStatus: "original",
    archetype: "leaper", hp: 50, r: 10, speed: 96, damage: 9, xp: 5, look: {shape: "humanoid", body: "#3f5a46", accent: "#eef2ee", synth: true}}),
  e("call_copy", {name: "Copie reprogrammée de Call", family: "synthetic", source: "ORI", canon: "ori", sourceStatus: "original",
    archetype: "ranged", shot: "kinetic", shotDamage: 6, hp: 45, r: 9, speed: 78, damage: 6, xp: 4, look: {shape: "humanoid", body: "#6b5a46", accent: "#f1ece4", synth: true}}),
  e("walter_copy", {name: "Copie reprogrammée de Walter", family: "synthetic", source: "ORI", canon: "ori", sourceStatus: "original",
    archetype: "brute", hp: 90, r: 11, speed: 66, damage: 12, xp: 7, look: {shape: "humanoid", body: "#3d4650", accent: "#e7ecef", synth: true}}),
  // ---- Humains hostiles --------------------------------------------------------------------------
  e("wy_commando", {name: "Commando Weyland-Yutani", family: "human", source: "F92", canon: "canon_film", sourceStatus: "film_seen",
    archetype: "ranged", shot: "kinetic", shotDamage: 7, hp: 40, r: 10, speed: 64, damage: 6, xp: 4, look: {shape: "humanoid", body: "#1f2a33", accent: "#c9d3da"}}),
  e("wy_pmc", {name: "Mercenaire Weyland-Yutani", family: "human", source: "G13", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "ranged", shot: "kinetic", shotDamage: 6, burst: 3, hp: 46, r: 10, speed: 66, damage: 6, xp: 5, look: {shape: "humanoid", body: "#262626", accent: "#d0a23c"}}),
  e("upp_soldier", {name: "Soldat de l'UPP", family: "human", source: "EXT", canon: "extended", sourceStatus: "to_verify",
    archetype: "ranged", shot: "kinetic", shotDamage: 7, hp: 42, r: 10, speed: 64, damage: 6, xp: 4, look: {shape: "humanoid", body: "#4a4f2c", accent: "#b5353a"}}),
  e("seegson_marshal", {name: "Marshal de Sévastopol", family: "human", source: "G14", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "ranged", shot: "kinetic", shotDamage: 9, hp: 40, r: 10, speed: 60, damage: 6, xp: 4, look: {shape: "humanoid", body: "#36404a", accent: "#e1b45a"}}),
  e("sevastopol_survivor", {name: "Survivant hostile de Sévastopol", family: "human", source: "G14", canon: "licensed_game", sourceStatus: "game_seen",
    archetype: "chaser", hp: 28, r: 9, speed: 70, damage: 6, xp: 2, look: {shape: "humanoid", body: "#5b4c3e", accent: "#a89580"}})
]);

// ROSTER et ROSTER_IDS restent le registre v1.25 (36 entrées, data/franchise-roster.v125.json).
// ALL_ROSTER ajoute les castes v1.42 : toute recherche par id, statistique et dessin les voit.
export const ALL_ROSTER = Object.freeze([...ROSTER, ...CASTES]);
export const ALL_ROSTER_IDS = Object.freeze([...ROSTER.map(r => r.id), ...CASTE_IDS]);
// BL-LORE-22 : les factions humaines par rôle (archetypes-v142.mjs) partagent le comportement, les statistiques
// et le dessin du registre, sans entrer dans ROSTER, ROSTER_IDS ni ALL_ROSTER (tirages inchangés).
const WITH_FACTIONS = Object.freeze([...ALL_ROSTER, ...FACTION_ROSTER, ...LOT2_CASTES, ...LOT3_CASTES, ...LOT4_CASTES, ...V148_ENEMIES, ...V155_ENEMIES, ...V156_ENEMIES, ...V160_ENEMIES]); // historical registries remain unchanged
export const ROSTER_BY_ID = Object.freeze(Object.fromEntries(WITH_FACTIONS.map(r => [r.id, r])));
import {stepSquad} from "./human-squad.mjs";
import {FACTION_ROSTER} from "./archetypes-v142.mjs";
import {LOT2_CASTES,lot2FilmHorde} from "./contenu-lot2-v142.mjs";
import {LOT3_CASTES} from "./contenu-lot3-v142.mjs";
import {LOT4_CASTES} from "./contenu-lot4-v143.mjs";
export const ROSTER_IDS = Object.freeze(ROSTER.map(r => r.id));
export const isRoster = type => Object.hasOwn(ROSTER_BY_ID, type);
export const rosterFamily = type => ROSTER_BY_ID[type]?.family ?? null;

// V157 : le technicien F92 porte une caméra. Son hostilité et ses déplacements
// d'escouade restent une simulation ORI ; rWindup/rReady servent au cadrage.
// Exception runtime : les statistiques v1.42 et les champs/IDs sauvegardés
// restent inchangés, mais leur ancien tir cinétique n'est plus exécuté.
export const rosterUsesCamera = type => type === "fr_wy_recovery_tech";

// Statistiques fusionnées dans `stats` de core.mjs (mêmes clés que les ennemis existants).
export const ROSTER_STATS = Object.freeze(Object.fromEntries(WITH_FACTIONS.map(r => [r.id, Object.freeze({
  hp: r.hp, r: r.r, speed: r.speed, damage: r.damage, xp: r.xp, family: r.family, archetype: r.archetype,
  ...(r.cloak || r.archetype === "stalker" ? {cloak: true} : {}), ...(r.guard ? {guard: true} : {})
})])));

// Champs de comportement ajoutés à la création ; tous entiers ou angles, validés par save.mjs.
export const rosterRuntime = () => ({rWindup: 0, rTicks: 0, rAngle: 0, rReady: 0});
export const ROSTER_LIMITS = Object.freeze({windup: 40, ticks: 24});

const TIMINGS = Object.freeze({
  leaper: {min: 40, max: 160, windup: 20, ticks: 14, speed: 270, cooldown: 150},
  stalker: {min: 30, max: 130, windup: 16, ticks: 14, speed: 280, cooldown: 170},
  charger: {min: 90, max: 270, windup: 34, ticks: 22, speed: 245, cooldown: 280},
  ranged: {min: 90, max: 300, windup: 30, cooldown: 160},
  spawner: {cooldown: 360, range: 420, cap: 6},
  pod: {range: 80}
});
export const ROSTER_TIMINGS = TIMINGS;
export const STALKER_REVEAL = 130;

// Embuscade : contact dissimulé hors portée de révélation et hors champ du détecteur.
export function rosterConcealed(s, e, observer, visible) {
  if (!e.cloak || e.rTicks > 0 || e.rWindup > 0) return false;
  const d = Math.hypot(e.x - observer.x, e.y - observer.y);
  const radar = sensorDetects(s,e,visible);
  return d > sensingRange(s,STALKER_REVEAL,e,visible) && !radar;
}

// Garde frontale (Prétorien, Crusher, Raven) : −50 % des dégâts venus de l'avant.
export function rosterHurtFactor(s, e, source) {
  if (!e.guard || !source) return 1;
  const facing = Math.atan2(s.p.y - e.y, s.p.x - e.x), from = Math.atan2(source.y - e.y, source.x - e.x);
  const delta = Math.abs(Math.atan2(Math.sin(from - facing), Math.cos(from - facing)));
  return delta < Math.PI / 3 ? .5 : 1;
}

// Un pas de comportement d'archétype. Retourne true si l'ennemi a agi (pas de déplacement standard).
// ctx : {clearLine, damage(amount, sourceEnemy), move, spawnNear, kill, effect, shoot, tick}
export function stepRoster(s, e, d, ctx) {
  const p = s.p, kind = e.archetype, contact = () => d < e.r + p.r + 3 && s.tick >= e.nextHit && ctx.clearLine(e, p);
  const t = TIMINGS[kind];
  if (Object.hasOwn(CASTE_STEPS, kind)) return stepCaste(s, e, d, ctx); // v1.42 : pondeuse, frappe et repli
  if (kind === "leaper" || kind === "stalker" || kind === "charger") {
    if (e.rTicks > 0) {
      e.rTicks--;
      const ox = e.x, oy = e.y, step = t.speed / 60;
      ctx.move(e, Math.cos(e.rAngle) * step, Math.sin(e.rAngle) * step);
      if (Math.hypot(e.x - ox, e.y - oy) < step * .3) e.rTicks = 0;
      if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r + 3 && s.tick >= e.nextHit && ctx.clearLine(e, p)) {
        ctx.damage(Math.max(1, e.damage - p.armor),e); e.nextHit = s.tick + 50; e.rTicks = 0;
        if (kind === "charger") ctx.push(e, 26);
      }
      return true;
    }
    if (e.rWindup > 0) { if (--e.rWindup === 0) e.rTicks = t.ticks; return true; }
    if (d > t.min && d < t.max && s.tick >= e.rReady && ctx.clearLine(e, p)) {
      e.rAngle = Math.atan2(p.y - e.y, p.x - e.x); e.rWindup = t.windup; e.rReady = s.tick + t.cooldown;
      return true;
    }
    return false;
  }
  if (kind === "ranged" && e.family === "human") {
    const def = ROSTER_BY_ID[e.type], n = def.burst ?? 1; // la rafale se lit dans le registre : l'ennemi ne la porte pas
    return stepSquad(s, e, d, ctx, t, () => {
      if (rosterUsesCamera(e.type)) return;
      for (let k = 0; k < n; k++) ctx.shoot(e, e.rAngle + (k - (n - 1) / 2) * .09, def.shotDamage ?? 6, def.shot ?? "kinetic");
    });
  }
  if (kind === "ranged") {
    if (e.rWindup > 0) {
      if (--e.rWindup === 0 && ctx.clearLine(e, p)) {
        const def = ROSTER_BY_ID[e.type], n = def.burst ?? 1; // la rafale se lit dans le registre : l'ennemi ne la porte pas
        for (let k = 0; k < n; k++) ctx.shoot(e, e.rAngle + (k - (n - 1) / 2) * .09, def.shotDamage ?? 6, def.shot ?? "kinetic");
        e.rReady = s.tick + t.cooldown;
      }
      return true;
    }
    if (d > 70 && d < t.max && ctx.clearLine(e, p)) {
      if (s.tick >= e.rReady) { e.rWindup = t.windup; e.rAngle = Math.atan2(p.y - e.y, p.x - e.x); }
      return true; // tient sa position tant qu'il voit le Marine entre 70 px et sa portée
    }
    return false;
  }
  if (kind === "exploder") {
    if (d < e.r + p.r + 10 && ctx.clearLine(e, p)) {
      ctx.damage(Math.max(1, e.damage - p.armor),e);
      ctx.effect(e.x, e.y, 46, "grenade_burst");
      ctx.kill(e);
      return true;
    }
    return false;
  }
  if (kind === "brute") {
    if (contact()) { ctx.damage(Math.max(1, e.damage - p.armor),e); e.nextHit = s.tick + 60; ctx.push(e, 22); return true; }
    return false;
  }
  if (kind === "spawner") {
    if (d < t.range && s.tick >= e.rReady) {
      e.rReady = s.tick + t.cooldown;
      const minion = ROSTER_PREFIX + ROSTER_BY_ID[e.type].minion;
      const live = s.enemies.filter(x => x.type === minion && !x.dead).length;
      if (live < t.cap) for (let k = 0; k < 2; k++) ctx.spawnNear(minion, e, k);
    }
    return false;
  }
  if (kind === "pod") {
    if (d < t.range && ctx.clearLine(e, p)) {
      for (let k = 0; k < 6; k++) ctx.shoot(e, k * Math.PI / 3, e.damage, "spore");
      ctx.kill(e);
    }
    return true;
  }
  return false; // chaser, swarm : déplacement standard de core.mjs
}

// ---- Survie par film (v1.25) ------------------------------------------------------------------
// Composition : chaque entrée {type, from (s), weight}. Le premier type est la base de la horde et
// le type des embuscades par conduit. Œufs et facehuggers ne figurent que là où le film les montre.
const FILM_SURVIVALS_V125 = Object.freeze({
  mission_survival_f79: {film: "F79", label: "Survie : Nostromo (Alien, 1979)", boss: {name: "Big Chap", look: "big_chap"},
    horde: [{type: "fr_big_chap", from: 0, weight: 1}, {type: "egg", from: 120, weight: .14}, {type: "hugger", from: 300, weight: .1}, {type: "fr_ash", from: 600, weight: .04}]},
  mission_survival_f92: {film: "F92", label: "Survie : Fiorina 161 (Alien 3, 1992)", boss: {name: "Dragon", look: "runner"},
    horde: [{type: "fr_runner", from: 0, weight: 1}, {type: "hugger", from: 420, weight: .05}, {type: "fr_wy_commando", from: 900, weight: .08}]},
  mission_survival_f97: {film: "F97", label: "Survie : Auriga (Alien Resurrection, 1997)", boss: {name: "Newborn", look: "newborn"},
    horde: [{type: "fr_resurrection_warrior", from: 0, weight: 1}, {type: "egg", from: 120, weight: .12}, {type: "hugger", from: 300, weight: .1}]},
  mission_survival_p12: {film: "P12", label: "Survie : LV-223 (Prometheus, 2012)", boss: {name: "Trilobite", look: "trilobite"},
    horde: [{type: "fr_deacon", from: 300, weight: 1}, {type: "fr_hammerpede", from: 0, weight: .5}, {type: "fr_infected_fifield", from: 480, weight: .08}]},
    // David n'est pas dans cette horde : ses invocations sont des bloodbursters, créatures d'Alien: Covenant.
  mission_survival_c17: {film: "C17", label: "Survie : Planète 4 (Alien: Covenant, 2017)", boss: {name: "Protomorphe alpha", look: "protomorph"},
    horde: [{type: "fr_neomorph", from: 0, weight: 1}, {type: "fr_bloodburster", from: 0, weight: .3}, {type: "fr_spore_pod", from: 60, weight: .1}, {type: "fr_protomorph", from: 600, weight: .25}, {type: "egg", from: 900, weight: .06}, {type: "hugger", from: 900, weight: .06}, {type: "fr_david", from: 1200, weight: .02}]},
  mission_survival_f24: {film: "F24", label: "Survie : Renaissance (Alien: Romulus, 2024)", boss: {name: "Offspring", look: "offspring"},
    horde: [{type: "fr_romulus_warrior", from: 0, weight: 1}, {type: "hugger", from: 0, weight: .35}, {type: "egg", from: 180, weight: .1}, {type: "fr_andy_reprogrammed", from: 600, weight: .03}, {type: "fr_rook", from: 900, weight: .03}]}
});
// v1.42 : les castes de film rejoignent la horde de leur film, en fin de liste (tirages antérieurs inchangés).
export const FILM_SURVIVALS = Object.freeze(Object.fromEntries(Object.entries(FILM_SURVIVALS_V125).map(([id, m]) => [id, {...m, horde: [...m.horde, ...casteFilmHorde(m.film), ...lot2FilmHorde(m.film)]}])));
export const FILM_MISSIONS = Object.freeze(Object.keys(FILM_SURVIVALS));
export const isFilmSurvival = missionId => Object.hasOwn(FILM_SURVIVALS, missionId);
export const filmOf = missionId => FILM_SURVIVALS[missionId]?.film ?? null;
export const filmBase = missionId => FILM_SURVIVALS[missionId].horde.find(h => h.from === 0 && h.type.startsWith(ROSTER_PREFIX))?.type ?? FILM_SURVIVALS[missionId].horde[0].type;
export const filmTypes = missionId => new Set([...FILM_SURVIVALS[missionId].horde.map(h => h.type), "elite", "chestburster", ...FILM_SURVIVALS[missionId].horde.map(h => h.type).filter(t => isRoster(t) && ROSTER_BY_ID[t].minion).map(t => ROSTER_PREFIX + ROSTER_BY_ID[t].minion), ...FILM_SURVIVALS[missionId].horde.flatMap(h => casteOffspring(h.type))]);

// Tirage de la composition ; le temps est compressé comme f86Type (30 min de montée).
export function filmType(missionId, seconds, roll, eggs, eggLimit) {
  const open = FILM_SURVIVALS[missionId].horde.filter(h => seconds >= h.from && !(h.type === "egg" && eggs >= eggLimit));
  const base = open.find(h => h.type === filmBase(missionId)) ?? open[0];
  const extras = open.filter(h => h !== base);
  let acc = 0;
  for (const h of extras) { acc += h.weight * .5; if (roll < acc) return h.type; }
  return base.type;
}

// ---- Archives : simulation mixte (bible 06) -------------------------------------------------------
// Tous les ennemis du registre sauf les colosses (Trilobite, Raven, Offspring, Newborn), réservés aux
// élites ou aux pics rares.
const ARCHIVE_HEAVY = new Set(["fr_trilobite", "fr_raven", "fr_offspring", "fr_newborn"]);
export const ARCHIVE_ROSTER = Object.freeze(ROSTER_IDS.filter(id => !ARCHIVE_HEAVY.has(id)));
export function archiveRosterType(roll, heavyRoll, seconds = 0) {
  if (heavyRoll < .04) return [...ARCHIVE_HEAVY][Math.floor(roll * ARCHIVE_HEAVY.size)];
  const caste = casteArchiveType(roll, heavyRoll - .04, seconds); // v1.42 : castes après 5 min, mêmes tirages
  if (caste) return caste;
  return ARCHIVE_ROSTER[Math.floor(roll * ARCHIVE_ROSTER.length)];
}
