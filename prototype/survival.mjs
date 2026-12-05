// Survie : the 30-minute reference run of bible 01_GAMEPLAY §3 and 11_SYSTEMES (v1.21).
// Every number is prototype tuning to be measured, not balanced data.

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

// Missions that run the full build loop (bible 00_VISION §6, ranks 1–3).
export const RUN_MISSIONS = Object.freeze(new Set(["mission_extract", "mission_salvage", SURVIVAL_MISSION]));

// Extraction and Survie stay inside Aliens (1986); Archives is the mixed simulation.
export const F86_TYPES = Object.freeze(new Set(["warrior", "hugger", "egg", "elite", "chestburster", "queen"]));
export const ARCHIVE_ONLY_WEAPONS = Object.freeze(new Set(["weapon_f44aa"]));
export const ARCHIVE_ONLY_CREW = Object.freeze(new Set(["rain_carradine"]));

export const singleContinuity = missionId => missionId === "mission_extract" || missionId === SURVIVAL_MISSION;

export function weaponAllowedIn(missionId, weaponId) {
  return !(singleContinuity(missionId) && ARCHIVE_ONLY_WEAPONS.has(weaponId));
}

// XP curve v1.21: unchanged up to level 20, steeper afterwards.
export function survivalNeeded(level) {
  return 8 + 6 * (level - 1) + Math.max(0, level - 3) * 4 +
    12 * Math.max(0, level - 20) + Math.floor(.5 * Math.max(0, level - 40) ** 2);
}

// Respiration (00_VISION §5): build-up, peak, lull. Returns a multiplier on the spawn interval.
export function breathPhase(seconds) {
  if (seconds >= SURVIVAL.bossAt - 60) return "pic";
  const t = seconds % SURVIVAL.cycle;
  if (t >= SURVIVAL.lullAt) return "accalmie";
  if (t >= SURVIVAL.peakAt) return "pic";
  return "montée";
}

export function breathIntervalFactor(seconds) {
  const phase = breathPhase(seconds);
  if (phase === "accalmie") return 3;
  if (phase === "pic") return .6;
  const t = (seconds % SURVIVAL.cycle) / SURVIVAL.peakAt;
  return 1.3 - .5 * t;
}

export function survivalSpawnInterval(seconds) {
  if (seconds >= SURVIVAL.duration) return 8;
  const base = Math.max(14, 100 - Math.floor(seconds / 18));
  return Math.max(8, Math.round(base * breathIntervalFactor(seconds)));
}

// Extra XP per kill every ten minutes, so the longer curve keeps a steady pace.
export const survivalXpBonus = seconds => Math.floor(seconds / 600);

// Aliens (1986) composition. Composition time is compressed so the mix grows over 30 minutes.
export function f86Type(seconds, roll, eggs, alarm = false, longRun = false) {
  const c = longRun ? seconds / 6 : seconds;
  if (alarm && roll < .35) return "hugger";
  if (c > 60 && roll < .18) return "hugger";
  if (c > 20 && eggs < 6 && roll < .26) return "egg";
  return "warrior";
}
