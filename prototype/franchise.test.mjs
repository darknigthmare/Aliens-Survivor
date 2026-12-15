// v1.25 « Franchise » : ennemis manquants (xénos, pathogène, synthétiques, humains), armes des films et
// des jeux licenciés, classes USCM et synthétiques jouables, une Survie par film.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, choose, addEnemy, equipWeapon, upgradeOffers, useHeroAbility, isEnemyConcealed, WEAPON_DEFS, MISSION_DEFS, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {FACTION_IDS} from "./archetypes-v142.mjs";
import {ROSTER, ROSTER_IDS, ROSTER_STATS, FILM_SURVIVALS, FILM_MISSIONS, ARCHIVE_ROSTER, archiveRosterType, filmTypes, rosterHurtFactor} from "./franchise-roster.mjs";
import {NEW_WEAPON_DEFS, WEAPON_SOURCES, CREW_SOURCES, FILM_STARTERS} from "./franchise-arsenal.mjs";
import {HERO_DEFS, USCM_CLASSES, heroActive, heroSpeedFactor, heroDamageTakenFactor, heroIntervalFactor, heroEnemySpeedFactor, heroDamageFactor, heroXpFactor, heroReloadFactor, heroBlastFactor} from "./heroes.mjs";
import {COLONIAL_CREW, crewAllowed} from "./smartgun-crew.mjs";
import {BATON_SOURCE} from "./seegson-contract.mjs";
import {isSurvival, weaponAllowedIn, crewAllowedIn, starterWeapon, SURVIVAL, RUN_MISSIONS} from "./survival.mjs";
import {META_MISSIONS, crewLocked, newProfile, UNLOCKS, earnedUnlocks, saveProfile, loadProfile} from "./meta.mjs";

const read = f => JSON.parse(fs.readFileSync(new URL("../data/" + f + ".json", import.meta.url), "utf8"));
const CANON = new Set(["canon_film", "licensed_game", "extended", "ori"]);
const quiet = s => { s.nextSpawn = 1e9; s.p.reload = 0; return s; };
const archive = (seed = 3, weapon = "weapon_m41a", crew) => quiet(create(seed, weapon, "mission_salvage", crew));
const near = (s, type, dx = 100, dy = 0) => addEnemy(s, type, s.p.x + dx, s.p.y + dy);

test("registre : chaque ennemi de la franchise est classé, sourcé et synchronisé avec data/", () => {
  assert.equal(new Set(ROSTER_IDS).size, ROSTER.length);
  for (const r of ROSTER) {
    assert.ok(r.id.startsWith("fr_") && CANON.has(r.canon) && r.source && r.sourceStatus, r.id);
    assert.ok(r.canon !== "ori" || r.source === "ORI", r.id);
    assert.ok(r.r <= 17 && r.hp > 0 && r.look?.shape, r.id);
  }
  const data = read("franchise-roster.v125");
  assert.deepEqual(data.roster.map(r => r.id), ROSTER_IDS);
  assert.ok(data.roster.every(r => r.productionReady === false && r.visual === "procedural_canvas_prototype"));
  assert.deepEqual(read("prototype-v125").roster.ids, ROSTER_IDS);
});

test("chaque ennemi de la franchise apparaît dans les Archives et y agit sans planter", () => {
  for (const id of ROSTER_IDS) {
    const s = archive(5);
    const e = near(s, id, 150);
    assert.ok(e, id);
    assert.equal(e.family, ROSTER_STATS[id].family);
    for (let i = 0; i < 240; i++) { step(s); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run"; }
    assert.equal(s.state, "run", id);
  }
});

test("archétypes : bond télégraphié, tir à distance, éclatement, spores, invocation", () => {
  // Bond (hammerpede) : télégraphie rWindup puis course rTicks.
  let s = archive(); let e = near(s, "fr_hammerpede", 120);
  let windup = false, rush = false;
  for (let i = 0; i < 120 && !rush; i++) { step(s); s.p.hp = s.p.maxHp; windup ||= e.rWindup > 0; rush ||= e.rTicks > 0; }
  assert.ok(windup && rush);
  // Tir (WY commando) : projectile cinétique.
  s = archive(); near(s, "fr_wy_commando", 200);
  for (let i = 0; i < 120 && !s.enemyShots.length; i++) { step(s); s.p.hp = s.p.maxHp; }
  assert.ok(s.enemyShots.some(b => b.kind === "kinetic"));
  // Éclatement (Boiler) : meurt au contact et blesse.
  s = archive(); e = near(s, "fr_boiler", 40); const hp = s.p.hp;
  for (let i = 0; i < 200 && !e.dead; i++) step(s);
  assert.ok(e.dead && s.p.hp < hp);
  // Capsule de spores : six spores puis disparaît.
  s = archive(); e = near(s, "fr_spore_pod", 60); step(s);
  assert.ok(e.dead && s.enemyShots.filter(b => b.kind === "spore").length === 6);
  // Invocation (David) : des bloodbursters apparaissent.
  s = archive(); s.p.reload = 1e9; near(s, "fr_david", 200);
  for (let i = 0; i < 60; i++) { step(s); s.p.hp = s.p.maxHp; }
  assert.ok(s.enemies.some(x => x.type === "fr_bloodburster"));
});

test("traqueur caché au loin, garde frontale, acide réservé aux xénos", () => {
  const s = archive(); const lurker = near(s, "fr_lurker", 260);
  assert.ok(isEnemyConcealed(s, lurker));
  s.radarUntil = s.tick + 60; s.radarRange = 400;
  assert.ok(isEnemyConcealed(s, lurker)); // Un champ brut n'accorde plus de détecteur gratuit.
  assert(equipWeapon(s,"weapon_motion_tracker"));
  lurker.sensorMotion={tick:s.tick,vx:-1,vy:0};
  assert.ok(!isEnemyConcealed(s, lurker));
  const g = archive(); const pr = near(g, "fr_praetorian", 100);
  assert.equal(pr.guard, true);
  assert.equal(rosterHurtFactor(g, pr, g.p), .5);
  assert.equal(rosterHurtFactor(g, pr, {x: pr.x + 100, y: pr.y}), 1);
  // Un synthétique abattu ne laisse pas d'acide ; un xéno oui.
  for (const [type, acid] of [["fr_rook", false], ["fr_runner", true]]) {
    const k = archive(7, "weapon_m41a"); k.p.reload = 0;
    const e = near(k, type, 70); e.hp = 1; const before = k.acid.length;
    for (let i = 0; i < 90 && !e.dead; i++) { step(k); k.p.hp = k.p.maxHp; }
    assert.ok(e.dead, type);
    assert.equal(k.acid.length > before, acid, type);
  }
});

test("Survie par film : 6 contrats de 30 min, horde du film seulement", () => {
  assert.equal(FILM_MISSIONS.length, 6);
  for (const m of FILM_MISSIONS) {
    assert.ok(Object.hasOwn(MISSION_DEFS, m) && isSurvival(m) && RUN_MISSIONS.has(m) && META_MISSIONS.has(m), m);
    const allowed = new Set([...filmTypes(m), "elite"]);
    const s = create(11, starterWeapon(m), m);
    s.terminal.activated = true;
    for (let i = 0; i < 260 * TICK; i++) {
      step(s, {x: Math.sin(i / 200), y: Math.cos(i / 300)}); s.p.hp = s.p.maxHp;
      if (s.state === "upgrade") choose(s, s.offers[0]);
      for (const e of s.enemies) assert.ok(allowed.has(e.type), m + " : " + e.type);
    }
    assert.ok(s.enemies.length > 0 || s.kills > 0, m);
  }
});

test("Survie par film : élite final à 24:00 avec la silhouette du boss du film", () => {
  for (const m of FILM_MISSIONS) {
    const s = create(12, starterWeapon(m), m);
    s.terminal.activated = true; s.tick = SURVIVAL.bossAt * TICK - 1;
    for (let i = 0; i < 120 && !s.bossSpawned; i++) { step(s); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run"; }
    const boss = s.enemies.find(e => e.type === "elite" && e.finalElite);
    assert.ok(boss, m);
    assert.equal(boss.skin, "fr_" + FILM_SURVIVALS[m].boss.look, m);
    const back = restoreRun(serializeRun(s));
    assert.equal(back.enemies.find(e => e.finalElite).skin, boss.skin);
  }
});

test("continuité : film + ORI dans une Survie de film, sphère d'Aliens en Extraction, tout aux Archives", () => {
  assert.throws(() => create(1, "weapon_m41a", "mission_survival_f79"), /continuité/);
  assert.throws(() => create(1, "weapon_f44aa", "mission_extract"), /continuité/);
  assert.throws(() => create(1, "weapon_covenant_rifle", "mission_survival", "walter"), /continuité/);
  assert.ok(create(1, "weapon_covenant_rifle", "mission_survival_c17", "walter"));
  assert.ok(create(1, "weapon_m41ae2", "mission_survival"), "jeu Colonial Marines dans la sphère d'Aliens");
  for (const id of Object.keys(WEAPON_DEFS)) assert.ok(weaponAllowedIn("mission_salvage", id), id);
  for (const id of Object.keys(CREW_SOURCES)) assert.ok(crewAllowedIn("mission_salvage", id), id);
  for (const m of FILM_MISSIONS) {
    const film = FILM_SURVIVALS[m].film;
    assert.ok(weaponAllowedIn(m, FILM_STARTERS[film]) && WEAPON_SOURCES[FILM_STARTERS[film]].includes(film), m);
    const s = create(4, starterWeapon(m), m);
    for (let k = 0; k < 20; k++) for (const o of upgradeOffers(s))
      if (WEAPON_DEFS[o]) assert.ok(weaponAllowedIn(m, o), m + " propose " + o);
  }
});

test("armes : les 16 armes manquantes tirent, blessent et sont classées", () => {
  const data = read("franchise-arsenal.v125");
  assert.deepEqual(data.weapons.map(w => w.id), Object.keys(NEW_WEAPON_DEFS));
  for (const [id, w] of Object.entries(NEW_WEAPON_DEFS)) {
    assert.ok(CANON.has(w.canon) && w.source && WEAPON_DEFS[id], id);
    const s = archive(9, id); s.p.reload = 0;
    const e = near(s, "warrior", Math.min(90, w.range * .6)); e.hp = 500;
    for (let i = 0; i < 240; i++) { step(s); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run"; }
    assert.ok(e.hp < 500, id + " n'a pas blessé");
  }
});

test("aiguillon électrique : arc au contact qui étourdit", () => {
  const s = archive(2, "weapon_cattle_prod");
  const e = near(s, "warrior", 40); e.hp = 500;
  for (let i = 0; i < 60 && !(e.stunUntil > s.tick); i++) step(s);
  assert.ok(e.hp < 500 && e.stunUntil > s.tick);
  assert.ok(s.effects.some(f => f.kind === "prod"));
});

test("héros : 10 classes et personnages, chacun avec une capacité qui agit", () => {
  const fresh = ["sergeant_apone", "robert_frost", "cpl_dietrich", "lieutenant_gorman", "cpl_ferro", "bishop", "annalee_call", "walter", "class_scout", "class_tech"];
  for (const id of fresh) assert.ok(HERO_DEFS[id] && COLONIAL_CREW[id] && CREW_SOURCES[id], id);
  assert.ok(Object.values(USCM_CLASSES).flatMap(c => c.heroes).every(h => HERO_DEFS[h]));
  const weaponOf = id => Object.keys(WEAPON_DEFS).find(w => crewAllowed(id, w));
  const checks = {
    sergeant_apone: s => s.sentries.length >= 1,
    robert_frost: s => s.mines.length === 3,
    cpl_dietrich: s => s.p.hp === Math.min(s.p.maxHp, 10 + 40),
    lieutenant_gorman: s => heroActive(s, "command"),
    cpl_ferro: s => s.strikes.length >= 1,
    bishop: s => heroActive(s, "diagnostic") && s.radarRange > 0,
    annalee_call: s => s.enemies.some(e => e.type === "fr_wy_combat_synth" && e.stunUntil > s.tick),
    walter: s => heroActive(s, "guardian"),
    class_scout: s => heroActive(s, "precision"),
    class_tech: s => s.sentries.length >= 1
  };
  for (const id of fresh) {
    const s = archive(6, weaponOf(id), id);
    assert.equal(s.crewId, id);
    if (id === "cpl_dietrich") s.p.hp = 10;
    if (id === "annalee_call") near(s, "fr_wy_combat_synth", 150);
    assert.ok(useHeroAbility(s), id);
    assert.ok(checks[id](s), id + " : effet absent");
    for (let i = 0; i < 30; i++) step(s);
    const text = serializeRun(s);
    assert.equal(serializeRun(restoreRun(text)), text, id + " : sauvegarde");
  }
});

// BL-LORE-06/07 (bible 175, LORE-07 et LORE-08).
test("BL-LORE-06 : aucune entrée originale (ORI) ne porte le statut film_seen, dans le code comme dans data/", () => {
  for (const r of ROSTER) if (r.source === "ORI" || r.canon === "ori") assert.equal(r.sourceStatus, "original", r.id);
  const data = read("franchise-roster.v125").roster;
  for (const r of data) {
    const code = ROSTER.find(x => x.id === r.id);
    assert.equal(r.sourceStatus, code.sourceStatus, r.id);
    assert.equal(r.source, code.source, r.id);
  }
  for (const [id, w] of Object.entries(NEW_WEAPON_DEFS)) assert.ok(w.source !== "ORI" || w.sourceStatus !== "film_seen", id);
});

test("BL-LORE-07 : la source d'une arme est la même dans data/weapons.json et dans le code", () => {
  const registry = Object.fromEntries(read("weapons").weapons.map(w => [w.id, w.continuity]));
  const differing = Object.keys(WEAPON_SOURCES).filter(id => registry[id] && !WEAPON_SOURCES[id].includes(registry[id]));
  // Écart restant, connu : la fusée éclairante (EXT au registre, ORI dans le code). La cible de la bible 25 est F86,
  // mais passer le code en F86 retirerait l'arme des Survies de film et de leurs sauvegardes : décision à prendre.
  assert.deepEqual(differing, ["weapon_flare"]);
  assert.equal(registry.weapon_pistol, "F86");
  assert.deepEqual(WEAPON_SOURCES.weapon_pistol, ["F86"]);
  assert.equal(registry.weapon_mines, "ORI");
  assert.deepEqual(WEAPON_SOURCES.weapon_mines, ["ORI"]);
  assert.equal(BATON_SOURCE, "G14");
});

// BL-LORE-20 : même modèle que les dix héros v1.25. Capacités, armes et déblocages sont des règles ORI.
test("BL-LORE-20 : Burke, Spunkmeyer, Wierzbowski et Crowe jouables, chacun avec une capacité qui agit", () => {
  const fresh = ["carter_burke", "spunkmeyer", "wierzbowski", "crowe"];
  for (const id of fresh) {
    assert.ok(HERO_DEFS[id] && COLONIAL_CREW[id], id);
    assert.equal(CREW_SOURCES[id], "F86", id);
    assert.equal(HERO_DEFS[id].name, COLONIAL_CREW[id], id);
    assert.ok(Object.values(USCM_CLASSES).some(c => c.heroes.includes(id)) && USCM_CLASSES[HERO_DEFS[id].classId].heroes.includes(id), id);
  }
  const ids = Object.values(HERO_DEFS).map(h => h.active.id);
  assert.equal(new Set(ids).size, ids.length, "identifiants de capacité uniques");
  const weapons = {carter_burke: "weapon_pistol", spunkmeyer: "weapon_pistol", wierzbowski: "weapon_m41a", crowe: "weapon_m41a"};
  const active = {carter_burke: "calculated_retreat", spunkmeyer: "loadmaster", wierzbowski: "barrage", crowe: "vanguard"};
  for (const id of fresh) {
    assert.ok(crewAllowed(id, weapons[id]) && weaponAllowedIn("mission_survival", weapons[id]), id);
    assert.ok(WEAPON_DEFS[weapons[id]].damage > 0, id + " : arme de départ létale");
    for (const mission of ["mission_survival", "mission_extract", "mission_salvage"]) {
      const s = create(6, weapons[id], mission, id);
      assert.equal(s.crewId, id);
      const e = near(s, "warrior", 120);
      const before = {
        speed: heroSpeedFactor(s), taken: heroDamageTakenFactor(s), interval: heroIntervalFactor(s, weapons[id]),
        enemy: heroEnemySpeedFactor(s, e), damage: heroDamageFactor(s, e, s.p)
      };
      assert.ok(useHeroAbility(s), id);
      assert.ok(heroActive(s, active[id]), id);
      assert.equal(useHeroAbility(s), false, id + " : rechargement");
      if (id === "carter_burke") assert.ok(heroSpeedFactor(s) > before.speed && heroDamageTakenFactor(s) < before.taken);
      if (id === "spunkmeyer") assert.ok(heroIntervalFactor(s, weapons[id]) < before.interval);
      if (id === "wierzbowski") assert.ok(heroEnemySpeedFactor(s, e) < before.enemy);
      if (id === "crowe") assert.ok(heroDamageFactor(s, e, s.p) > before.damage);
      for (let i = 0; i < 30; i++) step(s);
      const text = serializeRun(s);
      assert.equal(serializeRun(restoreRun(text)), text, id + " : sauvegarde " + mission);
      s.tick = s.hero.until;
      assert.ok(!heroActive(s, active[id]), id + " : fin de l'effet");
    }
  }
  // Passifs permanents.
  const idle = id => create(6, weapons[id], "mission_extract", id);
  assert.equal(heroXpFactor(idle("carter_burke")), 1.08);
  assert.equal(heroReloadFactor(idle("spunkmeyer")), .88);
  assert.equal(heroDamageTakenFactor(idle("wierzbowski")), .9);
  assert.equal(heroBlastFactor(idle("crowe")), 1.1);
  // Hors de la sphère d'Aliens (1986) : refusés dans une Survie d'un autre film.
  for (const id of fresh) assert.throws(() => create(6, weapons[id], "mission_survival_f79", id), id);
});

test("BL-LORE-20 : les quatre héros ont une condition de déblocage vérifiable (ORI)", () => {
  const profile = newProfile();
  const ids = ["carter_burke", "spunkmeyer", "wierzbowski", "crowe"];
  for (const id of ids) {
    assert.ok(UNLOCKS.some(u => u.id === "crew:" + id), id);
    assert.ok(crewLocked(profile, "mission_survival", id), id);
    assert.equal(crewLocked(profile, "mission_extract", id), false, id);
    assert.ok(!profile.unlocks.includes("crew:" + id), id);
  }
  const st = extra => ({tier: 0, elites: 0, eggs: 0, kinds: [], explosive: 0, healed: 0, crates: 0, acid: 0, ...extra});
  const got = (over = {}) => earnedUnlocks({missionId: "mission_survival", state: "dead", tick: 60, kills: 0, weaponId: "weapon_m41a",
    supportWeapons: [], stats: st(), p: {level: 1, rank: 1, hp: 0, maxHp: 100}, ...over});
  assert.deepEqual(got().filter(u => ids.includes(u.slice(5))), []);
  assert.ok(got({p: {level: 30, rank: 1, hp: 0, maxHp: 100}}).includes("crew:carter_burke"));
  assert.ok(!got({p: {level: 29, rank: 1, hp: 0, maxHp: 100}}).includes("crew:carter_burke"));
  assert.ok(got({stats: st({crates: 5})}).includes("crew:spunkmeyer"));
  assert.ok(!got({stats: st({crates: 4})}).includes("crew:spunkmeyer"));
  assert.ok(got({tick: 900 * 60}).includes("crew:wierzbowski"));
  assert.ok(!got({tick: 900 * 60 - 1}).includes("crew:wierzbowski"));
  assert.ok(!got({missionId: "mission_betty_route", tick: 900 * 60}).includes("crew:wierzbowski"));
  assert.ok(got({stats: st({eggs: 25})}).includes("crew:crowe"));
  assert.ok(!got({stats: st({eggs: 24})}).includes("crew:crowe"));
});

test("sauvegarde : ennemis de la franchise restaurés, falsifications refusées", () => {
  const s = archive(21);
  for (const [k, id] of ["fr_praetorian", "fr_hammerpede", "fr_wy_pmc", "fr_spore_pod", "fr_lurker"].entries()) near(s, id, 140, -80 + k * 40);
  for (let i = 0; i < 30; i++) step(s);
  s.enemyShots.push({x: s.p.x + 50, y: s.p.y, vx: 1, vy: 0, life: 20, damage: 6, kind: "spore"});
  const text = serializeRun(s);
  assert.equal(serializeRun(restoreRun(text)), text);
  const forge = edit => { const d = JSON.parse(text); edit(d.run); return () => restoreRun(JSON.stringify(d)); };
  const fr = d => d.enemies.find(e => e.type === "fr_hammerpede");
  assert.throws(forge(d => { fr(d).guard = true; }));
  assert.throws(forge(d => { d.bullets.push({x: d.p.x, y: d.p.y, vx: 1, vy: 0, damage: 5, life: 5, pierce: 9, hitIds: []}); }));
  assert.throws(forge(d => { fr(d).rWindup = 99; }));
  assert.throws(forge(d => { fr(d).damage = 99; }));
  assert.throws(forge(d => { d.enemies.find(e => e.type === "fr_praetorian").guard = undefined; }));
  assert.throws(forge(d => { d.enemies.push({...fr(d), id: d.nextId - 1 + 1000}); }));
  assert.throws(forge(d => { const w = d.enemies.find(e => e.type === "fr_wy_pmc"); w.type = "warrior"; }));
  const surv = create(22, "weapon_m41a", "mission_survival");
  const st = JSON.parse(serializeRun(surv));
  st.run.crewId = "walter"; st.run.weaponId = "weapon_covenant_rifle";
  assert.throws(() => restoreRun(JSON.stringify(st)), /opérateur/);
});

test("Archives : la simulation mêle les ennemis de la franchise après 45 s, boss de film rares", () => {
  for (const id of ["fr_trilobite", "fr_raven", "fr_offspring", "fr_newborn"]) assert.ok(!ARCHIVE_ROSTER.includes(id));
  const s = create(31, "weapon_m41a", "mission_salvage");
  const seen = new Set();
  for (let i = 0; i < 240 * TICK; i++) {
    step(s, {x: Math.sin(i / 150), y: Math.cos(i / 230)}); s.p.hp = s.p.maxHp;
    if (s.state === "upgrade") choose(s, s.offers[0]);
    for (const e of s.enemies) if (e.type.startsWith("fr_")) seen.add(e.type);
  }
  assert.ok(seen.size >= 3, [...seen].join(","));
  // BL-LORE-22 : les Archives admettent aussi les factions humaines par rôle (archetypes-v142.mjs).
  assert.ok([...seen].every(t => ROSTER_IDS.includes(t) || FACTION_IDS.includes(t)), [...seen].join(","));
  // Tirage lourd (boss de film) : 4 % des tirages de la simulation seulement.
  let heavy = 0;
  for (let i = 0; i < 2000; i++) if (!ARCHIVE_ROSTER.includes(archiveRosterType((i * 7919 % 2000) / 2000, (i * 104729 % 2000) / 2000))) heavy++;
  assert.ok(heavy > 0 && heavy <= 2000 * .05, String(heavy));
});

test("méta v1.26 : les 10 héros v1.25 ont une condition de déblocage vérifiable (ORI)", () => {
  const profile = newProfile();
  const ids = ["sergeant_apone", "robert_frost", "cpl_dietrich", "lieutenant_gorman", "cpl_ferro", "bishop", "annalee_call", "walter", "class_scout", "class_tech"];
  for (const id of ids) {
    assert.ok(UNLOCKS.some(u => u.id === "crew:" + id), id);
    assert.ok(crewLocked(profile, "mission_survival", id), id);
    assert.equal(crewLocked(profile, "mission_extract", id), false, id);
  }
  const run = (over = {}) => ({missionId: "mission_survival", state: "dead", tick: 60, kills: 0, weaponId: "weapon_m41a",
    supportWeapons: [], stats: {tier: 0, elites: 0, eggs: 0, kinds: [], explosive: 0, healed: 0, crates: 0, acid: 0}, p: {level: 1, rank: 1, hp: 0, maxHp: 100}, ...over});
  const got = over => earnedUnlocks(run(over));
  const st = extra => ({tier: 0, elites: 0, eggs: 0, kinds: [], explosive: 0, healed: 0, crates: 0, acid: 0, ...extra});
  assert.deepEqual(got({}).filter(u => ids.includes(u.slice(5))), []);
  const five = ["weapon_m56", "weapon_m240", "weapon_motion_tracker", "weapon_grenades", "weapon_mines"].map(weaponId => ({weaponId, rank: 2}));
  assert.ok(got({state: "won", supportWeapons: five, p: {level: 1, rank: 1, hp: 50, maxHp: 100}}).includes("crew:sergeant_apone"));
  assert.ok(!got({state: "won", supportWeapons: five.slice(1)}).includes("crew:sergeant_apone"));
  assert.ok(!got({state: "dead", supportWeapons: five}).includes("crew:sergeant_apone"));
  assert.ok(got({stats: st({explosive: 200})}).includes("crew:robert_frost"));
  assert.ok(!got({stats: st({explosive: 199})}).includes("crew:robert_frost"));
  assert.ok(got({stats: st({healed: 300})}).includes("crew:cpl_dietrich"));
  assert.ok(got({stats: st({crates: 3})}).includes("crew:lieutenant_gorman"));
  // BL-LORE-05 : contrat de la sphère d'Aliens (1986), et non plus la Route de la Betty.
  assert.ok(got({missionId: "mission_survival_apc", state: "won"}).includes("crew:cpl_ferro"));
  assert.ok(!got({missionId: "mission_survival_apc", state: "dead"}).includes("crew:cpl_ferro"));
  assert.ok(!got({missionId: "mission_betty_route", state: "won"}).includes("crew:cpl_ferro"));
  assert.match(UNLOCKS.find(u => u.id === "crew:cpl_ferro").condition, /convoi APC/);
  // Un profil qui possède déjà Ferro reste valide et la conserve après une nouvelle partie.
  const veteran = newProfile(); veteran.unlocks.push("crew:cpl_ferro");
  const storage = {data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; }};
  assert.ok(saveProfile(storage, veteran));
  assert.ok(loadProfile(storage).profile.unlocks.includes("crew:cpl_ferro"));
  assert.ok(got({missionId: "mission_queen_operation", state: "won", operationStats: {acid: 0, tracked: true}}).includes("crew:bishop"));
  assert.ok(got({missionId: "mission_survival_f97", state: "won"}).includes("crew:annalee_call"));
  assert.ok(got({missionId: "mission_survival_c17", state: "won"}).includes("crew:walter"));
  assert.ok(!got({missionId: "mission_survival_c17", state: "dead"}).includes("crew:walter"));
  assert.ok(got({kills: 1500}).includes("crew:class_scout"));
  assert.ok(got({supportWeapons: [{weaponId: "weapon_m56", rank: 8}]}).includes("crew:class_tech"));
  // Profil v1.25 sans ces identifiants : toujours valide, héros simplement verrouillés en Survie.
  const p = newProfile();
  assert.ok(p.unlocks.every(u => !ids.includes(u.slice(5))));
});

test("sauvegarde en plein tir : chaque arme de la franchise se restaure à l'identique", () => {
  for (const id of Object.keys(NEW_WEAPON_DEFS)) {
    const s = archive(4, id);
    for (let k = 0; k < 4; k++) { const e = near(s, "warrior", 120 + k * 20, -30 + k * 20); if (e) e.hp = 400; }
    for (let i = 0; i < 120; i++) {
      step(s); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run";
      if (i % 7 === 0) { const t = serializeRun(s); assert.equal(serializeRun(restoreRun(t)), t, id + " @" + i); }
    }
  }
});

test("v1.26: the backup weapon of a non-lethal kit stays inside the film's continuity", () => {
  for (const mission of FILM_MISSIONS) {
    const kit = Object.keys(WEAPON_DEFS).find(id => WEAPON_DEFS[id].damage === 0 && weaponAllowedIn(mission, id));
    if (!kit) continue;
    const s = create(1, kit, mission);
    assert.ok(s.supportWeapons.length >= 1, mission + " : arme de secours");
    for (const w of s.supportWeapons) assert.ok(weaponAllowedIn(mission, w.weaponId), mission + " : " + w.weaponId);
    assert.equal(s.supportWeapons[0].rank, 3);
  }
  const hadley = create(1, "weapon_motion_tracker", "mission_survival");
  assert.equal(hadley.supportWeapons[0].weaponId, "weapon_m41a");
});

test("v1.26: a long-range rocket in flight (SADAR, evolved) survives a save", () => {
  const s = create(1, "weapon_m83_sadar", "mission_salvage");
  s.nextSpawn = 10 ** 9;
  s.bullets.push({x: s.p.x, y: s.p.y, vx: 260, vy: 0, damage: 58, life: 97, flightTicks: 97, kind: "grenade", blast: 126});
  const back = restoreRun(serializeRun(s));
  assert.equal(back.bullets.at(-1).flightTicks, 97);
  assert.equal(back.bullets.at(-1).blast, 126);
});
