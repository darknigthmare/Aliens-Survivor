// BL-COH-01: ten seeded Survie runs to 25:00 (bible 14_BACKLOG_EXECUTION).
// The Marine is a bot: invulnerable, circling the map, walking to chests and crates, and
// ranking offers toward an evolution (BL-COH-23): evolution, primary rank, primary passive,
// support ranks, then the rest.
// This proves the run does not block and measures pacing; it says nothing about fun or difficulty.
// Usage: node scripts/sim_survival_seeds.mjs [seeds] > report.json
//        node scripts/sim_survival_seeds.mjs [seeds] --heroes > per-hero.json   (BL-COH-10, v1.23)
import {create, step, choose, canExtract, TICK} from "../prototype/core.mjs";
import {SURVIVAL_MISSION, SURVIVAL_APC_MISSION, survivalTimeline, starterWeapon} from "../prototype/survival.mjs";
import {FILM_MISSIONS, FILM_SURVIVALS, filmTypes} from "../prototype/franchise-roster.mjs";
import {defaultCrew} from "../prototype/smartgun-crew.mjs";
// v1.24 : --apc mesure « Survie : convoi APC » (40 min) avec la même méthode.
const MISSION = process.argv.includes("--apc") ? SURVIVAL_APC_MISSION : SURVIVAL_MISSION;
const SURVIVAL = survivalTimeline(MISSION);

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rank = id => id.startsWith("evolve:") ? 0 : id === "damage" ? 1 : id === "cadence" || id === "specialization" ? 2 :
  id.startsWith("rank:") ? 3 : id.startsWith("passive:") ? 4 : id.startsWith("equip:") ? 5 : 6;
const pick = offers => [...offers].sort((a, b) => rank(a) - rank(b))[0];

const SEEDS = Number(process.argv[2] ?? 10);
const LEVEL_MARKS = [60, 300, 600, 900, 1200, 1500, 1800, 2100];

// Survie kits per playable hero (Rain is Archives only, bible 154 §3).
const HERO_KITS = [["marine", "weapon_m41a"], ["dwayne_hicks", "weapon_m41a"], ["jenette_vasquez", "weapon_m56"],
  ["mark_drake", "weapon_m56"], ["william_hudson", "weapon_motion_tracker"], ["ellen_ripley", "weapon_m240"]];
function run(seed, crewId = "dwayne_hicks", weaponId = "weapon_m41a", mission = MISSION) {
  const s = create(seed, weaponId, mission, crewId);
  const seenTypes = new Set(), started = performance.now();
  let bossSkin = null;
  const apcAtStart = s.supportWeapons.some(w => w.weaponId === "weapon_apc_support");
  let damageTaken = 0;
  s.terminal.activated = true; // the relay walk is covered by other tests
  const levels = {}, peaks = {"0-5": 0, "5-10": 0, "10-15": 0, "15-20": 0, "20-25": 0, ...(MISSION === SURVIVAL_APC_MISSION ? {"25-30": 0, "30-35": 0} : {})};
  let bossAt = null, extractableAt = null, upgrades = 0, firstEvolution = null, ambushes = 0, frenzies = 0, crates = 0;
  const end = SURVIVAL.extractAt * TICK + TICK;
  while (s.tick < end && s.state !== "won") {
    damageTaken += s.p.maxHp - s.p.hp;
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
    for (const e of s.enemies) seenTypes.add(e.type);
    if (Number.isInteger(sec) && LEVEL_MARKS.includes(sec)) levels[sec] = s.p.level;
    if (s.bossSpawned && bossAt === null) { bossAt = Math.floor(sec); bossSkin = s.enemies.find(e => e.finalElite)?.skin ?? null; }
    // The bot cannot aim at the boss: count the fight as won 30 s after it spawns.
    if (bossAt !== null && sec > bossAt + 30 && !s.bossDefeated) s.bossDefeated = true;
    if (extractableAt === null && canExtract(s)) extractableAt = Math.floor(sec);
  }
  const evolutions = Number(s.evolved) + s.supportWeapons.filter(w => w.evolved).length;
  return {seed, crewId, weaponId, apcAtStart, abilityUses: s.hero.uses, damageTaken, modules: s.sector.modules, barricades: s.sector.barricades.length, reachedSeconds: Math.floor(s.tick / TICK),
    state: s.state, levelAt: levels, finalLevel: s.p.level, upgrades, kills: s.kills, peakEnemiesByWindow: peaks,
    finalEliteSpawnedAt: bossAt, extractionOpenAt: extractableAt, weapons: 1 + s.supportWeapons.length,
    evolutions, firstEvolutionAt: firstEvolution, ambushes, frenzies, crates, seenTypes: [...seenTypes].sort(), bossSkin, wallMs: Math.round(performance.now() - started)};
}

// v1.25 : --film mesure les six Survies par film (Marine, arme de départ du film).
if (process.argv.includes("--film")) {
  const films = FILM_MISSIONS.map(mission => {
    const allowed = new Set([...filmTypes(mission), "elite"]);
    const runs = Array.from({length: SEEDS}, (_, i) => run(1000 + i * 7919, defaultCrew(starterWeapon(mission)), starterWeapon(mission), mission));
    return {mission, film: FILM_SURVIVALS[mission].film, weaponId: starterWeapon(mission), crewId: defaultCrew(starterWeapon(mission)),
      passed: runs.every(r => r.reachedSeconds >= SURVIVAL.extractAt && r.finalEliteSpawnedAt === SURVIVAL.bossAt && r.extractionOpenAt === SURVIVAL.extractAt && r.seenTypes.every(t => allowed.has(t)) && r.bossSkin === "fr_" + FILM_SURVIVALS[mission].boss.look),
      runs: runs.map(({seed, reachedSeconds, finalLevel, kills, peakEnemiesByWindow, finalEliteSpawnedAt, extractionOpenAt, evolutions, firstEvolutionAt, seenTypes, bossSkin, wallMs}) =>
        ({seed, reachedSeconds, finalLevel, kills, peakEnemiesByWindow, finalEliteSpawnedAt, extractionOpenAt, evolutions, firstEvolutionAt, seenTypes, bossSkin, wallMs}))};
  });
  console.log(JSON.stringify({
    version: "v1.25", node: process.version, seedsPerFilm: SEEDS,
    method: "Même bot que BL-COH-01 (invulnérable, offres classées vers l'évolution, relais activé d'office, élite finale comptée vaincue 30 s après son apparition), Marine (Rain pour le F44AA) avec l'arme de départ du film.",
    limits: "Prouve la tenue structurelle (25:00 sans blocage, horde du seul film, boss du film à 24:00) ; ne mesure ni difficulté, ni plaisir, ni lisibilité, ni fidélité visuelle.",
    acceptance: {"Survie par film": {criterion: "chaque film et chaque seed : 25:00 atteint, élite finale à 24:00 avec la silhouette du boss du film, extraction à 25:00, aucune menace hors du film", passed: films.every(f => f.passed)}},
    films
  }, null, 2));
  process.exit(0);
}
const HEROES = process.argv.includes("--heroes");
if (HEROES) {
  const heroes = HERO_KITS.map(([crewId, weaponId]) => {
    const runs = Array.from({length: SEEDS}, (_, i) => run(1000 + i * 7919, crewId, weaponId));
    const span = key => [Math.min(...runs.map(r => r[key] ?? Infinity)), Math.max(...runs.map(r => r[key] ?? -1))];
    return {crewId, weaponId, seeds: SEEDS,
      reached25: runs.filter(r => r.reachedSeconds >= SURVIVAL.extractAt && r.extractionOpenAt === SURVIVAL.extractAt).length,
      finalLevel: span("finalLevel"), kills: span("kills"), firstEvolutionAt: span("firstEvolutionAt"), evolutions: span("evolutions"),
      abilityUses: span("abilityUses"), damageTaken: span("damageTaken"), peak20to25: [Math.min(...runs.map(r => r.peakEnemiesByWindow["20-25"])), Math.max(...runs.map(r => r.peakEnemiesByWindow["20-25"]))],
      levelAt15: [Math.min(...runs.map(r => r.levelAt[900])), Math.max(...runs.map(r => r.levelAt[900]))]};
  });
  console.log(JSON.stringify({
    version: "v1.24", node: process.version, seedsPerHero: SEEDS,
    method: "Même bot que BL-COH-01 (invulnérable, dégâts subis comptés puis soignés), capacité active déclenchée toutes les 50 s, kit de départ du personnage (v1.24 : M41A de secours rang 3 et Marquage du détecteur pour Hudson).",
    limits: "Mesure la tenue structurelle et les écarts entre héros ; ne prouve ni l'équilibrage ni le ressenti.",
    acceptance: {"BL-COH-10": {criterion: "chaque héros jouable en Survie atteint 25:00 et l'extraction sur chaque seed, capacité utilisée", passed: heroes.every(h => h.reached25 === SEEDS && h.abilityUses[0] > 0)}},
    heroes
  }, null, 2));
  process.exit(0);
}
const rows = [];
for (let i = 0; i < SEEDS; i++) rows.push(run(1000 + i * 7919));
const ok = rows.every(r => r.reachedSeconds >= SURVIVAL.extractAt && r.finalEliteSpawnedAt === SURVIVAL.bossAt && r.extractionOpenAt === SURVIVAL.extractAt);
if (MISSION === SURVIVAL_APC_MISSION) {
  console.log(JSON.stringify({
    version: "v1.24", node: process.version, seeds: SEEDS, mission: MISSION,
    method: "Même bot que BL-COH-01 sur « Survie : convoi APC » : invulnérable, offres classées vers l’évolution, relais activé d’office, élite finale comptée vaincue 30 s après son apparition.",
    limits: "Ne mesure ni difficulté, ni plaisir, ni lisibilité ; 40 min tenues par un bot invulnérable ne prouvent pas qu'un joueur tient 40 min.",
    acceptance: {"Convoi APC": {criterion: "chaque seed atteint 35:00 sans blocage, élite finale à 34:00, APC à bord à 35:00, APC équipé au départ", passed: ok && rows.every(r => r.apcAtStart)}},
    rows
  }, null, 2));
  process.exit(0);
}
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
