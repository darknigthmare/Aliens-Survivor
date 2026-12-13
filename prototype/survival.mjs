// Survie : the 30-minute reference run of bible 01_GAMEPLAY §3 and 11_SYSTEMES (v1.21).
// Every number is prototype tuning to be measured, not balanced data.

import {FILM_MISSIONS, isFilmSurvival, filmOf} from "./franchise-roster.mjs";
import {WEAPON_SOURCES, CREW_SOURCES, F86_SPHERE, FILM_STARTERS} from "./franchise-arsenal.mjs";
import {armeAdmiseParEpoque} from "./armes-v142.mjs";
import {lot2ArmeAdmise} from "./contenu-lot2-v142-epoque.mjs";
import {lot3ArmeAdmise} from "./contenu-lot3-v142-epoque.mjs";
import {lot4ArmeAdmise} from "./contenu-lot4-v143-epoque.mjs";
import {ENDLESS_MISSION,ENDLESS,ENDLESS_ELITE_TIMES,isEndless,endlessClock,endlessPressure} from "./endless.mjs";
export {isFilmSurvival};

export const SURVIVAL_MISSION = "mission_survival";

export const SURVIVAL = Object.freeze({
  duration: 1800,     // 30:00 — the colony switches to purge
  bossAt: 1440,       // 24:00 — final elite (stand-in for the Queen outside her nest)
  extractAt: 1500,    // 25:00 — extraction opens once the boss is down and the relay is live
  bossHp: 900,
  cycle: 180,         // one build-up, peak and lull every three minutes
  peakAt: 130,
  lullAt: 160
});

// Intermediate elites every two minutes from 3:00 to 23:00.
export const SURVIVAL_ELITE_TIMES = Object.freeze(
  Array.from({length: 11}, (_, i) => 180 + i * 120)
);

// v1.24 (BL-COH-06a/03) « Survie : convoi APC » : 40 min, APC en soutien dès le départ, extraction à bord
// de l'APC, crédits ×1,2. Même secteur, même directeur ; seule la chronologie s'allonge.
export const SURVIVAL_APC_MISSION = "mission_survival_apc";
// v1.44 (bible 181, décision 65) : Survie du Derelict, contrat propre sur LV-426. Même chronologie et même horde
// que la Survie de Hadley (mission_survival) ; seul le plan change (quartiers-derelict-v144.mjs).
export const DERELICT_SURVIVAL_MISSION = "mission_survival_derelict";
export const isLv426Survival = missionId => missionId === SURVIVAL_MISSION || missionId === DERELICT_SURVIVAL_MISSION;
export const SURVIVAL_APC = Object.freeze({...SURVIVAL, duration: 2400, bossAt: 2040, extractAt: 2100, bossHp: 1100, creditFactor: 1.2});
export const SURVIVAL_APC_ELITE_TIMES = Object.freeze(Array.from({length: 16}, (_, i) => 180 + i * 120));
// Infini keeps a finite 30-minute director template. Its local cycle repeats; the run clock,
// build and first-leader victory never reset. The core owns voluntary withdrawal, not this timer.
export const SURVIVAL_ENDLESS = Object.freeze({...SURVIVAL,duration:ENDLESS.cycleSeconds,extractAt:ENDLESS.withdrawAt,endless:true});
// v1.25 : une Survie de 30 min par film (franchise-roster.mjs). Même chronologie, horde du film.
export const isSurvival = missionId => isLv426Survival(missionId) || missionId === SURVIVAL_APC_MISSION || isEndless(missionId) || isFilmSurvival(missionId);
export const survivalTimeline = missionId => isEndless(missionId)?SURVIVAL_ENDLESS:missionId === SURVIVAL_APC_MISSION ? SURVIVAL_APC : SURVIVAL;
export const survivalEliteTimes = missionId => isEndless(missionId)?ENDLESS_ELITE_TIMES:missionId === SURVIVAL_APC_MISSION ? SURVIVAL_APC_ELITE_TIMES : SURVIVAL_ELITE_TIMES;

// Missions that run the full build loop (bible 00_VISION §6, ranks 1–3).
export const RUN_MISSIONS = Object.freeze(new Set(["mission_extract", "mission_salvage", SURVIVAL_MISSION, DERELICT_SURVIVAL_MISSION, SURVIVAL_APC_MISSION, ENDLESS_MISSION, "mission_hunt_lv426", ...FILM_MISSIONS]));

// Extraction and Survie stay inside Aliens (1986); Archives is the mixed simulation.
export const F86_TYPES = Object.freeze(new Set(["warrior", "hugger", "egg", "elite", "chestburster", "queen"]));
// v1.25 : l'univers d'Aliens (1986) admet le film, le manuel technique et les jeux qui le prolongent
// (F86_SPHERE). Une Survie de film n'admet que son film et les créations originales.
export const ARCHIVE_ONLY_WEAPONS = Object.freeze(new Set(Object.keys(WEAPON_SOURCES).filter(id => !WEAPON_SOURCES[id].some(c => F86_SPHERE.has(c)))));
export const ARCHIVE_ONLY_CREW = Object.freeze(new Set(Object.keys(CREW_SOURCES).filter(id => !F86_SPHERE.has(CREW_SOURCES[id]))));

// Contrats de la seule continuité Aliens (1986).
export const singleContinuity = missionId => missionId === "mission_extract" || missionId === "mission_hunt_lv426" || isLv426Survival(missionId) || missionId === SURVIVAL_APC_MISSION || isEndless(missionId);

export function weaponAllowedIn(missionId, weaponId) {
  const sources = WEAPON_SOURCES[weaponId];
  if (!sources) return true;
  if (!armeAdmiseParEpoque(missionId, weaponId) || !lot2ArmeAdmise(missionId, weaponId) || !lot3ArmeAdmise(missionId, weaponId) || !lot4ArmeAdmise(missionId, weaponId)) return false; // v1.42 : règle d'époque du lot « Armes »
  if (isFilmSurvival(missionId)) return sources.includes(filmOf(missionId)) || sources.includes("ORI");
  if (singleContinuity(missionId)) return sources.some(c => F86_SPHERE.has(c));
  return true;
}
// Arme de départ par défaut d'un contrat : M41A, sauf dans une Survie de film.
export const starterWeapon = missionId => isFilmSurvival(missionId) ? FILM_STARTERS[filmOf(missionId)] : "weapon_m41a";
export function crewAllowedIn(missionId, crewId) {
  const source = CREW_SOURCES[crewId];
  if (!source) return true;
  if (isFilmSurvival(missionId)) return source === filmOf(missionId) || source === "ORI";
  if (singleContinuity(missionId)) return F86_SPHERE.has(source);
  return true;
}

// XP curve v1.21: unchanged up to level 20, steeper afterwards.
export function survivalNeeded(level) {
  return 8 + 6 * (level - 1) + Math.max(0, level - 3) * 4 +
    12 * Math.max(0, level - 20) + Math.floor(.5 * Math.max(0, level - 40) ** 2);
}

// Respiration (00_VISION §5): build-up, peak, lull. Returns a multiplier on the spawn interval.
export function breathPhase(seconds, timeline = SURVIVAL) {
  if(timeline.endless)seconds=endlessClock(seconds);
  if (seconds >= timeline.bossAt - 60) return "pic";
  const t = seconds % SURVIVAL.cycle;
  if (t >= SURVIVAL.lullAt) return "accalmie";
  if (t >= SURVIVAL.peakAt) return "pic";
  return "montée";
}

export function breathIntervalFactor(seconds, timeline = SURVIVAL) {
  const phase = breathPhase(seconds, timeline);
  if (phase === "accalmie") return 3;
  if (phase === "pic") return .6;
  const t = (seconds % SURVIVAL.cycle) / SURVIVAL.peakAt;
  return 1.3 - .5 * t;
}

export function survivalSpawnInterval(seconds, timeline = SURVIVAL) {
  if (!timeline.endless && seconds >= timeline.duration) return 8;
  const base = Math.max(14, 100 - Math.floor(seconds / 18));
  return Math.max(8, Math.round(base * breathIntervalFactor(seconds, timeline)/(timeline.endless?endlessPressure(seconds):1)));
}

// Extra XP per kill every ten minutes, so the longer curve keeps a steady pace.
export const survivalXpBonus = seconds => Math.floor(seconds / 600);
// v1.22: packs multiply kills, so an adult drops 2 samples in Survie instead of 3 (measured, bible 155).
// The +1 per ten minutes of bible 11 §2 is not applied in Survie: the denser horde already keeps the pace.
export const survivalDropXp = xp => xp > 0 ? Math.max(1, Math.round(xp * 2 / 3)) : 0;

// Aliens (1986) composition. Composition time is compressed so the mix grows over 30 minutes.
export function f86Type(seconds, roll, eggs, alarm = false, longRun = false) {
  const c = longRun ? seconds / 6 : seconds;
  if (alarm && roll < .35) return "hugger";
  if (c > 60 && roll < .18) return "hugger";
  if (c > 20 && eggs < eggCap(seconds, longRun) && roll < .26) return "egg";
  return "warrior";
}

// v1.22 director: packs, conduit ambushes, elite groups (bible 11 §3, 09 « Composition des vagues »).
// Pack size grows by one every five minutes; the peak adds one; a lull sends single contacts.
export function survivalPackSize(seconds, timeline = SURVIVAL) {
  const phase = breathPhase(seconds, timeline);
  if (phase === "accalmie") return 1;
  return Math.min(7, 1 + Math.floor(seconds / 300) + (phase === "pic" ? 1 : 0));
}
// Intermediate elites: one before 10:00, two until 20:00, then three (bible 11 §3).
export const survivalEliteCount = seconds => seconds < 600 ? 1 : seconds < 1200 ? 2 : 3;
// Conduit ambushes start at 8:00; a rattle warns 1.5 s before the drop.
export const AMBUSH = Object.freeze({from: 480, chance: .07, warning: 90, minDistance: 150, maxDistance: 720, pending: 3});
// Eggs grow into clusters in the nest modules after 15:00.
export const NEST_FROM = 900;
export const eggCap = (seconds, longRun) => longRun && seconds >= NEST_FROM ? 15 : 6;
// Elites become frenzied under 40 % health: faster and harder-hitting, with a warning.
export const ENRAGE = Object.freeze({ratio: .4, speed: 1.35, damage: 4});
// Common crates (bible 11 §5): 0.16 % of kills (CRATE.chance), soin or aimant d’XP.
// Render benchmark v1.22: 300 Warriors hold 60 fps (p95) in headless Chromium; 260 keeps a margin
// for bullets, acid and effects (bible 155 §5).
export const SURVIVAL_ENEMY_CAP = 260;
export const CRATE = Object.freeze({chance: .0016, cap: 4, heal: 25, magnetTicks: 120, reach: 26});
