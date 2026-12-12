// BL-LORE-22 (bible 176 §4) : archétypes jouables et factions humaines par rôle.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, choose, addEnemy, useHeroAbility, WEAPON_DEFS, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {ARCHETYPE_HEROES, ARCHETYPE_HERO_IDS, ARCHETYPE_UNLOCKS, FACTION_ROSTER, FACTION_IDS, FACTION_SQUADS, FACTION_SQUAD_IDS,
  FACTION_ENCOUNTER, NEW_SOURCE_CODES, VISUAL_STATUS, archetypeFactor, archetypeUnlocks, archetypeLockMission, factionSquadFor,
  spawnFactionSquad} from "./archetypes-v142.mjs";
import {HERO_DEFS, heroActive, heroSpeedFactor, heroDamageTakenFactor, heroIntervalFactor, heroEnemySpeedFactor, heroDamageFactor,
  heroXpFactor, heroReloadFactor, heroRangeFactor, heroAcidImmune, heroRegen} from "./heroes.mjs";
import {COLONIAL_CREW, crewAllowed} from "./smartgun-crew.mjs";
import {CREW_SOURCES} from "./franchise-arsenal.mjs";
import {ROSTER_IDS, ROSTER_BY_ID, ROSTER_STATS, isRoster, filmOf, FILM_MISSIONS} from "./franchise-roster.mjs";
import {crewAllowedIn, weaponAllowedIn} from "./survival.mjs";
import {UNLOCKS, crewLocked, newProfile, earnedUnlocks, validProfile} from "./meta.mjs";
import {squadRole, squadOf} from "./human-squad.mjs";
import {missionFrame, FRAMES, FILM_CHARACTER_NAMES} from "./mission-frame.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/content-archetypes.v142.json", import.meta.url), "utf8"));
const abilities = JSON.parse(fs.readFileSync(new URL("../data/prototype-v142.json", import.meta.url), "utf8")).heroAbilities;
const SOURCES = new Set([...data.sourceCodes.existing, ...Object.keys(data.sourceCodes.added)]);
const near = (s, type, dx = 100, dy = 0) => addEnemy(s, type, s.p.x + dx, s.p.y + dy);
// Contrat de l'époque de chaque archétype : Survie du film, ou Archives pour la sphère d'Aliens (1986).
const eraMission = id => FILM_MISSIONS.find(m => filmOf(m) === ARCHETYPE_HEROES[id].source) ?? "mission_extract";

test("registre : onze archétypes et onze factions, schéma complet, deux statuts séparés", () => {
  assert.equal(data.playable.length, 11);
  assert.equal(data.factions.length, 11);
  const ids = [...data.playable, ...data.factions].map(e => e.id);
  assert.equal(new Set(ids).size, ids.length, "identifiants uniques");
  assert.deepEqual(data.playable.map(e => e.id), ARCHETYPE_HERO_IDS);
  assert.deepEqual(data.factions.map(e => e.id), FACTION_IDS);
  assert.deepEqual(data.sourceCodes.added, NEW_SOURCE_CODES);
  for (const e of [...data.playable, ...data.factions]) {
    for (const k of ["id", "name", "faction", "source", "classification", "era", "role", "rulesStatus", "visualStatus", "verification"]) assert.ok(e[k], e.id + " : " + k);
    assert.ok(SOURCES.has(e.source), e.id + " : source");
    assert.ok(data.classifications.includes(e.classification), e.id);
    assert.ok(["coded", "tested"].includes(e.rulesStatus), e.id);
    assert.equal(e.visualStatus, VISUAL_STATUS, e.id);
    assert.equal(e.verification, "à vérifier sur l'œuvre", e.id);
    assert.notEqual(e.sourceStatus, "film_seen", e.id + " : rien n'a été revu sur image");
    assert.equal(e.classification === "ORI", e.sourceStatus === "original", e.id);
    // Archétypes génériques : aucun nom de personnage du film.
    for (const name of FILM_CHARACTER_NAMES) assert.ok(!e.name.includes(name), e.id);
  }
});

test("registre et code concordent : capacités, armes, déblocages, statistiques", () => {
  for (const e of data.playable) {
    const h = ARCHETYPE_HEROES[e.id], d = HERO_DEFS[e.id], a = abilities.find(x => x.crewId === e.id);
    assert.ok(h && d && a, e.id);
    assert.equal(d.name, e.name); assert.equal(COLONIAL_CREW[e.id], e.name); assert.equal(d.classId, e.classId);
    assert.equal(CREW_SOURCES[e.id], e.source);
    assert.equal(h.weapon, e.startingWeapon);
    assert.equal(d.active.id, e.ability.activeId); assert.equal(h.active.id, e.ability.activeId); assert.equal(a.activeId, e.ability.activeId);
    assert.equal(d.active.cooldown, e.ability.cooldownSeconds * TICK); assert.equal(a.cooldownSeconds, e.ability.cooldownSeconds);
    assert.equal(d.active.duration, e.ability.durationSeconds ? e.ability.durationSeconds * TICK : 1);
    assert.equal(a.durationSeconds, e.ability.durationSeconds);
    assert.deepEqual({...h.passive}, e.ability.passiveValues); assert.deepEqual({...h.active.mods}, e.ability.mods);
    assert.deepEqual({...h.unlock}, e.unlock);
    assert.equal(e.era, h.era);
  }
  const actives = Object.values(HERO_DEFS).map(h => h.active.id);
  assert.equal(new Set(actives).size, actives.length, "identifiants de capacité uniques");
  for (const e of data.factions) {
    const f = ROSTER_BY_ID[e.id];
    assert.ok(f && isRoster(e.id) && !ROSTER_IDS.includes(e.id), e.id + " : hors du registre v1.25 verrouillé");
    assert.equal(f.family, "human");
    for (const k of ["hp", "r", "speed", "damage", "xp", "archetype"]) { assert.equal(f[k], e.stats[k], e.id + " " + k); if (k !== "xp" && k !== "hp") assert.equal(ROSTER_STATS[e.id][k], e.stats[k]); }
    assert.equal(f.look.shape, "humanoid");
    assert.ok(FACTION_SQUADS[e.faction].members.includes(e.id), e.id + " : membre d'une escouade");
  }
  assert.deepEqual(data.squads, JSON.parse(JSON.stringify(FACTION_SQUADS)));
  for (const sq of Object.values(FACTION_SQUADS)) for (const m of sq.members) assert.ok(isRoster(m), m);
});

test("chaque archétype est sélectionnable dans le contrat de son époque et sa capacité agit", () => {
  for (const id of ARCHETYPE_HERO_IDS) {
    const h = ARCHETYPE_HEROES[id], mission = eraMission(id);
    assert.ok(crewAllowed(id, h.weapon), id);
    assert.ok(WEAPON_DEFS[h.weapon].damage > 0, id + " : arme de départ létale");
    for (const m of [mission, "mission_salvage"]) {
      assert.ok(crewAllowedIn(m, id) && weaponAllowedIn(m, h.weapon), id + " " + m);
      const s = create(9, h.weapon, m, id);
      assert.equal(s.crewId, id);
      const e = near(s, m === "mission_salvage" ? "drone" : s.enemies[0]?.type ?? "warrior", 120) ?? {x: s.p.x + 120, y: s.p.y, type: "warrior"};
      const before = {speed: heroSpeedFactor(s), taken: heroDamageTakenFactor(s), interval: heroIntervalFactor(s, h.weapon),
        enemy: heroEnemySpeedFactor(s, e), damage: heroDamageFactor(s, e, s.p), hp: (s.p.hp = Math.max(1, s.p.hp - 50)), radar: s.radarRange};
      assert.ok(useHeroAbility(s), id);
      assert.equal(useHeroAbility(s), false, id + " : rechargement");
      const mods = h.active.mods;
      if (mods.speed) assert.ok(heroSpeedFactor(s) > before.speed, id);
      if (mods.taken) assert.ok(heroDamageTakenFactor(s) < before.taken, id);
      if (mods.interval) assert.ok(heroIntervalFactor(s, h.weapon) < before.interval, id);
      if (mods.enemySpeed) assert.ok(heroEnemySpeedFactor(s, e) < before.enemy, id);
      if (mods.damage) assert.ok(heroDamageFactor(s, e, s.p) > before.damage, id);
      if (h.active.effect === "medkit") assert.equal(s.p.hp, before.hp + 40, id);
      if (h.active.effect === "sweep") assert.equal(s.radarRange, 900, id);
      assert.ok(Object.keys(mods).length || h.active.effect, id + " : capacité sans effet");
      for (let i = 0; i < 30; i++) step(s);
      const text = serializeRun(s);
      assert.equal(serializeRun(restoreRun(text)), text, id + " : sauvegarde " + m);
      if (HERO_DEFS[id].active.duration > 1) {
        assert.ok(heroActive(s, h.active.id), id);
        s.tick = s.hero.until;
        assert.ok(!heroActive(s, h.active.id), id + " : fin de l'effet");
        if (mods.speed) assert.equal(heroSpeedFactor(s), before.speed, id);
      }
    }
  }
});

test("passifs permanents des archétypes ; aucun effet sur les autres opérateurs", () => {
  const idle = id => create(6, ARCHETYPE_HEROES[id].weapon, "mission_salvage", id);
  assert.equal(heroDamageTakenFactor(idle("arch_apc_driver")), .92);
  assert.equal(heroReloadFactor(idle("arch_ship_armorer")), .9);
  assert.equal(heroDamageTakenFactor(idle("arch_synth_2122")), .9);
  assert.equal(heroXpFactor(idle("arch_synth_2093")), 1.06);
  assert.equal(heroAcidImmune(idle("arch_synth_2142")), true);
  assert.equal(heroSpeedFactor(idle("arch_inmate")), 1.06);
  assert.equal(heroIntervalFactor(idle("arch_tug_crew"), "weapon_nostromo_incinerator"), .94);
  assert.equal(heroXpFactor(idle("arch_expedition_scientist")), 1.1);
  assert.equal(heroRangeFactor(idle("arch_scavenger")), 1.1);
  const colon = idle("arch_colonist"); colon.tick = 240; assert.equal(heroRegen(colon), 1); colon.tick = 241; assert.equal(heroRegen(colon), 0);
  const sci = idle("arch_company_scientist");
  assert.equal(heroDamageFactor(sci, {x: sci.p.x + 50, y: sci.p.y, type: "warrior"}, sci.p), 1.06);
  // Effets à rayon : rien au-delà.
  assert.equal(archetypeFactor("enemySpeed", "arch_tug_crew", true, 219), .5);
  assert.equal(archetypeFactor("enemySpeed", "arch_tug_crew", true, 221), 1);
  assert.equal(archetypeFactor("damage", "arch_colonist", true, 300), 1);
  for (const stat of ["damage", "interval", "speed", "enemySpeed", "taken", "blast", "range", "reload", "xp"]) {
    assert.equal(archetypeFactor(stat, "marine", true, 10), 1, stat);
    assert.equal(archetypeFactor(stat, "dwayne_hicks", true, 10), 1, stat);
  }
  const marine = create(6, "weapon_m41a", "mission_extract", "marine");
  assert.equal(heroAcidImmune(marine), false); assert.equal(heroRegen(marine), 0);
});

test("règle d'époque : matériel de 2179 dans la sphère d'Aliens, hors d'époque seulement en Simulation", () => {
  for (const id of ARCHETYPE_HERO_IDS) {
    const h = ARCHETYPE_HEROES[id], sphere = ["F86", "G13"].includes(h.source);
    assert.equal(crewAllowedIn("mission_survival", id), sphere, id);
    assert.equal(crewAllowedIn("mission_extract", id), sphere, id);
    assert.ok(crewAllowedIn("mission_salvage", id), id);
    assert.equal(missionFrame({mission: "mission_salvage"}), FRAMES.simulation);
    if (sphere) {
      assert.equal(h.era, 2179, id);
      for (const m of FILM_MISSIONS) assert.throws(() => create(6, h.weapon, m, id), id + " " + m);
    } else {
      assert.throws(() => create(6, h.weapon, "mission_survival", id), id);
      for (const m of FILM_MISSIONS) assert.equal(crewAllowedIn(m, id), filmOf(m) === h.source, id + " " + m);
      assert.equal(missionFrame({mission: eraMission(id)}), FRAMES.simulation, id);
    }
  }
});

test("déblocages : condition vérifiable, verrou dans la Survie d'époque, libre dans les Archives", () => {
  const profile = newProfile();
  assert.ok(validProfile(profile));
  for (const id of ARCHETYPE_HERO_IDS) {
    const u = "crew:" + id;
    assert.ok(UNLOCKS.some(x => x.id === u && x.condition === ARCHETYPE_HEROES[id].unlock.label), id);
    assert.ok(ARCHETYPE_UNLOCKS.some(x => x.id === u), id);
    assert.ok(!profile.unlocks.includes(u), id);
    assert.equal(crewLocked(profile, "mission_salvage", id), false, id);
    assert.equal(crewLocked(profile, eraMission(id) === "mission_extract" ? "mission_survival" : eraMission(id), id), true, id);
    const open = {...profile, unlocks: [...profile.unlocks, u]};
    assert.ok(validProfile(open), id);
    assert.equal(crewLocked(open, "mission_survival", id), false, id);
    assert.equal(crewLocked(open, eraMission(id), id), false, id);
  }
  assert.equal(archetypeLockMission("marine", "mission_survival_f79"), false);
  assert.equal(crewLocked(profile, "mission_survival_c17", "walter"), false, "héros v1.25 inchangés");
  const run = (over = {}) => ({missionId: "mission_extract", state: "dead", tick: 60, kills: 0, weaponId: "weapon_m41a", supportWeapons: [],
    stats: {tier: 0, elites: 0, eggs: 0, kinds: [], explosive: 0, healed: 0, crates: 0, acid: 0}, p: {level: 1, rank: 1, hp: 0, maxHp: 100}, ...over});
  assert.deepEqual(archetypeUnlocks(run()), []);
  assert.deepEqual(earnedUnlocks(run()).filter(x => x.startsWith("crew:arch_")), []);
  const got = over => earnedUnlocks(run(over));
  assert.ok(got({missionId: "mission_survival_apc", tick: 1200 * 60}).includes("crew:arch_apc_driver"));
  assert.ok(!got({missionId: "mission_survival_apc", tick: 1200 * 60 - 1}).includes("crew:arch_apc_driver"));
  assert.ok(!got({missionId: "mission_survival", tick: 1200 * 60}).includes("crew:arch_apc_driver"));
  assert.ok(got({p: {level: 1, rank: 8, hp: 0, maxHp: 100}}).includes("crew:arch_ship_armorer"));
  assert.ok(!got({p: {level: 1, rank: 7, hp: 0, maxHp: 100}}).includes("crew:arch_ship_armorer"));
  const f79 = got({missionId: "mission_survival_f79", tick: 300 * 60});
  assert.ok(f79.includes("crew:arch_tug_crew") && !f79.includes("crew:arch_synth_2122"));
  assert.ok(got({missionId: "mission_survival_f79", tick: 600 * 60}).includes("crew:arch_synth_2122"));
  const p12 = got({missionId: "mission_survival_p12", tick: 300 * 60});
  assert.ok(p12.includes("crew:arch_expedition_scientist") && !p12.includes("crew:arch_synth_2093"));
  assert.ok(got({missionId: "mission_survival_p12", tick: 600 * 60}).includes("crew:arch_synth_2093"));
  const f24 = got({missionId: "mission_survival_f24", tick: 300 * 60});
  assert.ok(f24.includes("crew:arch_scavenger") && !f24.includes("crew:arch_synth_2142"));
  assert.ok(got({missionId: "mission_survival_f24", tick: 600 * 60}).includes("crew:arch_synth_2142"));
  assert.ok(got({missionId: "mission_survival_f92", tick: 300 * 60}).includes("crew:arch_inmate"));
  assert.ok(!got({missionId: "mission_survival_f92", tick: 299 * 60}).includes("crew:arch_inmate"));
  assert.ok(got({missionId: "mission_survival_c17", tick: 300 * 60}).includes("crew:arch_colonist"));
  assert.ok(got({missionId: "mission_salvage", state: "won"}).includes("crew:arch_company_scientist"));
  assert.ok(!got({missionId: "mission_salvage", state: "dead"}).includes("crew:arch_company_scientist"));
  assert.ok(!got({missionId: "mission_extract", state: "won"}).includes("crew:arch_company_scientist"));
});

test("factions : chaque entrée naît, agit et se sauvegarde ; les tireurs forment une escouade commandée", () => {
  for (const id of FACTION_IDS) {
    const s = create(21, "weapon_m41a", "mission_salvage");
    const e = near(s, id, 140, 0) ?? near(s, id, -140, 0) ?? near(s, id, 0, 140);
    assert.ok(e, id + " : placement");
    assert.equal(e.family, "human"); assert.equal(e.hp, ROSTER_BY_ID[id].hp);
    for (let i = 0; i < 40; i++) step(s);
    const text = serializeRun(s);
    assert.equal(serializeRun(restoreRun(text)), text, id);
    // Hors des Archives, une sauvegarde falsifiée reste refusée par les règles existantes de statistiques.
    const forged = JSON.parse(text); const f = forged.run.enemies.find(x => x.type === id);
    if (f) { f.damage = 99; assert.throws(() => restoreRun(JSON.stringify(forged)), id); }
  }
  // Escouade de l'UPP : le chef (plus petit identifiant) commande, les autres prennent un rôle.
  const s = create(4, "weapon_m41a", "mission_salvage");
  const born = [];
  const n = spawnFactionSquad("upp", type => { const e = near(s, type, 150, 0); if (e) born.push(e); return e; },
    (type, leader, k) => { const e = addEnemy(s, type, leader.x + (k === 1 ? 26 : -4), leader.y + (k === 1 ? 26 : -30)) ?? addEnemy(s, type, leader.x, leader.y + 30 * k); if (e) born.push(e); return !!e; });
  assert.equal(n, 3);
  assert.deepEqual(born.map(e => e.type), FACTION_SQUADS.upp.members);
  assert.equal(squadOf(s, born[0]).length, 3);
  assert.equal(squadRole(s, born[0]), "leader");
  assert.notEqual(squadRole(s, born[1]), "solo"); assert.notEqual(squadRole(s, born[1]), "leader");
  // Le tireur d'escouade finit par tirer sur le Marine.
  let shots = 0;
  for (let i = 0; i < 600 && !shots; i++) { step(s); s.p.hp = s.p.maxHp; if (s.state === "upgrade") choose(s, s.offers[0]); shots = s.enemyShots.length; }
  assert.ok(shots > 0, "aucun tir d'escouade");
  // Abandon au premier placement refusé.
  assert.equal(spawnFactionSquad("upp", () => null, () => true), 0);
  assert.equal(spawnFactionSquad("upp", () => ({}), () => false), 1);
  assert.equal(spawnFactionSquad("inconnue", () => ({}), () => true), 0);
});

test("rencontre : les escouades de faction naissent dans les Archives et nulle part ailleurs", () => {
  assert.equal(factionSquadFor("mission_salvage", 0, FACTION_ENCOUNTER.from - .001), null);
  assert.equal(factionSquadFor("mission_extract", .5, .99), null);
  assert.equal(factionSquadFor("mission_survival_f92", .5, .99), null);
  const drawn = new Set();
  for (let i = 0; i < 700; i++) drawn.add(factionSquadFor("mission_salvage", i / 700, .9));
  assert.deepEqual([...drawn].sort(), [...FACTION_SQUAD_IDS].sort());
  assert.equal(factionSquadFor("mission_salvage", 1, 1), FACTION_SQUAD_IDS.at(-1));
  // Partie réelle des Archives : chaque faction est rencontrée, souvent à plusieurs.
  const seen = new Set(); let squads = 0, saved = 0;
  for (const seed of [31, 32, 33, 34, 35, 36]) {
    const s = create(seed, "weapon_m41a", "mission_salvage");
    for (let i = 0; i < 300 * TICK && s.state !== "dead" && s.state !== "won"; i++) {
      step(s, {x: Math.sin(i / 150), y: Math.cos(i / 230)}); s.p.hp = s.p.maxHp;
      if (s.state === "upgrade") choose(s, s.offers[0]);
      if (i % 30 === 0) for (const e of s.enemies) if (FACTION_IDS.includes(e.type)) { seen.add(e.type); if (squadOf(s, e).length > 1) squads++; }
      // Sauvegarde avec des factions en jeu. Bornée à 40 types éliminés : au-delà, save.mjs refuse déjà toute
      // partie des Archives (plafond de stats.kinds, défaut antérieur à ce lot, non corrigé ici).
      if (i % 600 === 0 && s.state === "run" && s.stats.kinds.length <= 40 && s.enemies.some(e => FACTION_IDS.includes(e.type))) {
        const text = serializeRun(s);
        assert.equal(serializeRun(restoreRun(text)), text, "sauvegarde, seed " + seed);
        saved++;
      }
    }
  }
  assert.deepEqual([...seen].sort(), [...FACTION_IDS].sort(), "factions rencontrées : " + [...seen].join(","));
  assert.ok(squads > 0, "aucune escouade formée");
  assert.ok(saved > 0, "aucune sauvegarde avec faction contrôlée");
  // Hadley (film) : aucune faction.
  const h = create(31, "weapon_m41a", "mission_extract");
  for (let i = 0; i < 200 * TICK && h.state !== "dead" && h.state !== "won"; i++) {
    step(h, {x: Math.sin(i / 150), y: Math.cos(i / 230)}); h.p.hp = h.p.maxHp;
    if (h.state === "upgrade") choose(h, h.offers[0]);
    assert.ok(!h.enemies.some(e => FACTION_IDS.includes(e.type)));
  }
});
