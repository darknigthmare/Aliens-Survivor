// Troisième lot de contenu v1.42 (BL-LORE-22 et 23) : castes, armes et PNJ non hostiles.
// Chaque entrée du registre data/content-lot3.v142.json est couverte par une boucle de ce fichier ; les
// PNJ au comportement non codé portent « specified » et ne sont exercés par aucun test de jeu.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, addEnemy, rebuildNav, fits, MISSION_DEFS, WEAPON_DEFS, TILE, COLS, TICK, DURATION} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {ROSTER_IDS, ALL_ROSTER_IDS, ROSTER_BY_ID, ROSTER_STATS, ARCHETYPES, FILM_SURVIVALS, isRoster, archiveRosterType} from "./franchise-roster.mjs";
import {CASTE_IDS, CASTE_SHAPES} from "./castes-v142.mjs";
import {FACTION_IDS, FACTION_ENCOUNTER} from "./archetypes-v142.mjs";
import {WEAPON_SOURCES, NEW_WEAPON_DEFS} from "./franchise-arsenal.mjs";
import {ARMES_V142_DEFS, ANNEE_MARINES, SOURCES_HADLEY} from "./armes-v142.mjs";
import {weaponAllowedIn, starterWeapon} from "./survival.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {CLOSED_MAPS, CLOSED_MISSIONS_ALL} from "./cartes-fermees-v142.mjs";
import {LOT2_CASTE_IDS, LOT2_ARMES_DEFS, LOT2_ARCHIVE, lot2ArchiveType} from "./contenu-lot2-v142.mjs";
import {LOT3_CASTES, LOT3_CASTE_IDS, LOT3_CASTE_BY_ID, LOT3_ARCHETYPES, LOT3_SOURCES, LOT3_ARCHIVE, LOT3_VERIFY, LOT3_VISUAL,
  LOT3_ARMES_DEFS, LOT3_ARMES_IDS, LOT3_ARMES_BLOCKOUT, LOT3_ERA_RULE, isLot3Caste, lot3ArchiveType, lot3MenuOptions, drawLot3Arme,
  LOT3_PNJ, LOT3_PNJ_IDS, LOT3_PNJ_BY_ID, LOT3_PNJ_FAMILIES, LOT3_PNJ_BEHAVIORS, LOT3_PNJ_CODED, LOT3_PNJ_RULES,
  lot3PnjFor, lot3PnjContract, lot3PnjCreate, lot3PnjStep, lot3PnjExtract, lot3PnjValid, drawLot3Pnj, lot3Registry,
  lot3PnjLure, lot3PnjBilan, lot3PnjMaxHp} from "./contenu-lot3-v142.mjs";
import {lot3ArmeAdmise} from "./contenu-lot3-v142-epoque.mjs";

const read = name => fs.readFileSync(new URL(name, import.meta.url), "utf8");
const data = JSON.parse(read("../data/content-lot3.v142.json"));
const canonOf = s => /^[FPC]\d\d$/.test(s) ? "canon_film" : /^G\d\d$/.test(s) ? "licensed_game" : s === "EXT" ? "extended" : "ori";
const quiet = s => { s.nextSpawn = 1e9; return s; };
const archive = (seed = 3, weapon = "weapon_m41a") => quiet(create(seed, weapon, "mission_salvage"));
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const recorder = () => { const calls = [], texts = [];
  const ctx = new Proxy({}, {get: (t, k) => k === "fillText" ? text => texts.push(text) : typeof k === "string" && !(k in t) ? () => calls.push(k) : t[k], set: (t, k, v) => (t[k] = v, true)});
  return {ctx, calls, texts}; };

test("registre du troisième lot : identique au code, statuts séparés, tout à vérifier, aucune fidélité déclarée", () => {
  assert.deepEqual(data, JSON.parse(JSON.stringify(lot3Registry())));
  assert.equal(data.version, "1.42"); assert.equal(data.productionReady, false); assert.equal(data.balance_status, "not_measured_with_players");
  const all = [...data.castes.entries, ...data.armes.entries, ...data.pnj.entries];
  assert.equal(new Set(all.map(x => x.id)).size, all.length);
  for (const x of all) {
    assert.equal(x.verification, LOT3_VERIFY, x.id); assert.equal(x.visual_status, LOT3_VISUAL, x.id);
    assert.equal(x.productionReady, false, x.id); assert.equal(x.sourceStatus, "to_verify", x.id);
    assert.ok(Object.hasOwn(LOT3_SOURCES, x.source), x.id + " : code d'œuvre non documenté");
    assert.equal(x.canon, canonOf(x.source), x.id);
  }
  for (const x of [...data.castes.entries, ...data.armes.entries]) { assert.equal(x.rules_status, "tested", x.id); assert.notEqual(x.source, "ORI", x.id); }
  assert.ok(!JSON.stringify(data).includes("film_seen"));
});

// ---- A. Castes ------------------------------------------------------------------------------------
test("castes : ids neufs, source et classement cohérents, archétypes existants", () => {
  assert.ok(LOT3_CASTES.length >= 5 && LOT3_CASTES.length <= 12, String(LOT3_CASTES.length));
  assert.equal(new Set(LOT3_CASTE_IDS).size, LOT3_CASTES.length);
  for (const x of LOT3_CASTES) {
    assert.match(x.id, /^fr_[a-z0-9_]+$/);
    assert.ok(![...ALL_ROSTER_IDS, ...FACTION_IDS, ...LOT2_CASTE_IDS].includes(x.id), x.id + " double un id existant");
    assert.ok(x.name && x.work && x.era && x.edition && x.behaviorNote, x.id);
    assert.ok(LOT3_ARCHETYPES.includes(x.archetype) && Object.hasOwn(ARCHETYPES, x.archetype), x.id + " : archétype inconnu");
    assert.ok(Object.hasOwn(CASTE_SHAPES, x.look.shape) && x.look.blockout === true, x.id + " : forme BLOCKOUT");
    assert.ok(isRoster(x.id) && isLot3Caste(x.id) && ROSTER_BY_ID[x.id] === x);
    const st = ROSTER_STATS[x.id];
    assert.deepEqual([st.hp, st.r, st.speed, st.damage, st.xp, st.archetype], [x.hp, x.r, x.speed, x.damage, x.xp, x.archetype], x.id);
    assert.equal(Boolean(st.guard), Boolean(x.guard), x.id);
  }
  assert.deepEqual(ALL_ROSTER_IDS, [...ROSTER_IDS, ...CASTE_IDS], "les registres antérieurs restent tels quels");
});

for (const x of LOT3_CASTES) {
  test("caste " + x.id + " : naît, agit selon son archétype, se sauvegarde, se dessine en BLOCKOUT", () => {
    const s = archive(5);
    const e = addEnemy(s, x.id, s.p.x + 90, s.p.y);
    assert.ok(e, "apparition refusée");
    assert.deepEqual([e.type, e.hp, e.r, e.speed, e.damage, e.archetype], [x.id, x.hp, x.r, x.speed, x.damage, x.archetype]);
    s.p.reload = 1e9; // le Marine ne tire pas : seul le comportement de la caste joue
    const hp0 = s.p.hp, d0 = far(e, s.p);
    let hurt = false, moved = false;
    for (let i = 0; i < 600 && !(hurt && moved); i++) {
      step(s);
      if (s.p.hp < hp0) hurt = true;
      if (Math.abs(far(e, s.p) - d0) > 4) moved = true;
      if (s.state === "upgrade") { s.state = "run"; s.offers = []; }
      if (s.state !== "run") break;
    }
    assert.ok(hurt, x.id + " n'a jamais touché le Marine en 10 s");
    assert.ok(moved, x.id + " n'a pas bougé");
    const back = restoreRun(serializeRun(s));
    assert.equal(serializeRun(back), serializeRun(s), "relecture à l'identique");
    assert.ok(s.state === "dead" || back.enemies.some(k => k.type === x.id));
    const {ctx, calls} = recorder();
    drawFranchiseEnemy(ctx, {...e, x: 0, y: 0}, s.p, s.tick);
    assert.ok(calls.includes("fill") && !calls.includes("drawImage"), x.id + " : dessin par formes, sans image");
  });
}

test("castes : Archives seulement — aucune Survie de film, aucune carte fermée", () => {
  for (const [id, m] of Object.entries(FILM_SURVIVALS)) for (const h of m.horde) assert.ok(!isLot3Caste(h.type), id);
  for (const id of CLOSED_MISSIONS_ALL) for (const h of CLOSED_MAPS[id].horde) assert.ok(!isLot3Caste(h.type), id);
  assert.deepEqual(data.castes.presence.filmSurvivals, {});
});

test("Archives : bande propre du second tirage, après 5 min, toutes les castes tirables, rien d'autre ne change", () => {
  assert.ok(LOT3_ARCHIVE.bandFrom >= LOT2_ARCHIVE.bandTo && LOT3_ARCHIVE.bandTo <= FACTION_ENCOUNTER.from, "bande libre");
  const seen = new Set(), N = 4000; let n = 0;
  for (let i = 0; i < N; i++) {
    const roll = (i % 80) / 80, band = Math.floor(i / 80) / 50;
    assert.equal(lot3ArchiveType("mission_salvage", roll, band, LOT3_ARCHIVE.from - 1), null);
    assert.equal(lot3ArchiveType("mission_extract", roll, band, 900), null);
    const t = lot3ArchiveType("mission_salvage", roll, band, LOT3_ARCHIVE.from);
    if (t) { n++; seen.add(t); assert.ok(band >= LOT3_ARCHIVE.bandFrom && band < LOT3_ARCHIVE.bandTo);
      assert.equal(lot2ArchiveType("mission_salvage", roll, band, 900), null, "bande du second lot intacte"); }
    assert.ok(!isLot3Caste(archiveRosterType(roll, band, 900)), "le tirage du registre n'est pas modifié");
  }
  assert.deepEqual([...seen].sort(), [...LOT3_CASTE_IDS].sort());
  assert.ok(Math.abs(n / N - (LOT3_ARCHIVE.bandTo - LOT3_ARCHIVE.bandFrom)) < .02);
});

test("Archives, partie réelle : aucune caste du lot avant 5 min, au moins une ensuite, sauvegarde relue", () => {
  const s = create(22, "weapon_m41a", "mission_salvage"); // v1.77 : la graine 21 n’en tire aucune avec le chargeur de 99 coups
  const before = new Set(), after = new Set();
  while (s.tick < 480 * TICK && s.state !== "dead" && s.state !== "won") {
    step(s); keep(s);
    for (const e of s.enemies) if (isLot3Caste(e.type)) (s.tick < LOT3_ARCHIVE.from * TICK ? before : after).add(e.type);
  }
  assert.equal(before.size, 0);
  assert.ok(after.size >= 1, "aucune caste du lot en 3 min d'Archives");
  const back = restoreRun(serializeRun(s));
  assert.equal(serializeRun(back), serializeRun(s));
});

// ---- B. Armes -------------------------------------------------------------------------------------
test("armes : entrées neuves, une source, motif existant, règle d'époque des deux premiers lots", () => {
  assert.ok(LOT3_ARMES_IDS.length >= 3 && LOT3_ARMES_IDS.length <= 10, String(LOT3_ARMES_IDS.length));
  assert.deepEqual(LOT3_ERA_RULE, {year: ANNEE_MARINES, hadleySources: [...SOURCES_HADLEY]});
  for (const id of LOT3_ARMES_IDS) {
    const d = LOT3_ARMES_DEFS[id];
    assert.ok(!Object.hasOwn(NEW_WEAPON_DEFS, id) && !Object.hasOwn(ARMES_V142_DEFS, id) && !Object.hasOwn(LOT2_ARMES_DEFS, id), id + " déjà présent");
    assert.equal(WEAPON_DEFS[id], d); assert.deepEqual(WEAPON_SOURCES[id], [d.source]);
    assert.equal(d.canon, canonOf(d.source)); assert.equal(d.visual, "BLOCKOUT");
    assert.ok(["spread", "pierce", "burst"].includes(d.pattern), id + " : motif existant");
    assert.ok(Object.values(ARMES_V142_DEFS).some(o => o.pattern === d.pattern));
    assert.ok(Object.values(WEAPON_DEFS).some(o => o !== d && o.passive === d.passive), id + " : passif existant");
    assert.ok(LOT3_ARMES_BLOCKOUT[id] && d.evolution && Number.isInteger(d.era));
    const hadley = d.era === 2179 && SOURCES_HADLEY.includes(d.source);
    for (const m of ["mission_survival", "mission_extract", "mission_hunt_lv426", "mission_queen_operation"]) {
      assert.equal(lot3ArmeAdmise(m, id), hadley, id + " @ " + m);
      assert.equal(weaponAllowedIn(m, id), hadley, id + " @ " + m);
    }
    assert.equal(weaponAllowedIn("mission_salvage", id), true, id + " : Archives (Simulation)");
    for (const m of Object.keys(FILM_SURVIVALS)) assert.equal(weaponAllowedIn(m, id), false, id + " hors de son œuvre @ " + m);
  }
  assert.equal(lot3ArmeAdmise("mission_survival", "weapon_m41a"), true, "les autres armes ne sont pas concernées");
  assert.deepEqual(lot3MenuOptions().map(o => o.id), LOT3_ARMES_IDS);
  assert.ok(lot3MenuOptions().every(o => /BLOCKOUT/.test(o.label)));
  const names = Object.values(WEAPON_DEFS).map(o => o.evolution);
  for (const id of LOT3_ARMES_IDS) assert.equal(names.filter(v => v === LOT3_ARMES_DEFS[id].evolution).length, 1, id + " : nom d'évolution unique");
});

for (const id of LOT3_ARMES_IDS) {
  test("arme " + id + " : équipée, tire selon son motif, blesse, se sauvegarde, se trace en BLOCKOUT", () => {
    const d = LOT3_ARMES_DEFS[id], s = archive(9, id);
    assert.equal(s.weaponId, id);
    const e = addEnemy(s, "warrior", s.p.x + 110, s.p.y);
    e.hp = 1e6; e.speed = 0;
    const hp0 = e.hp; let fired = 0, most = 0;
    for (let i = 0; i < 400; i++) {
      step(s); keep(s);
      const mine = s.bullets.filter(b => b.sourceWeapon === id);
      most = Math.max(most, mine.length); if (mine.length) fired++;
    }
    assert.ok(fired > 0, id + " n'a pas tiré");
    if (d.pattern === "burst") assert.ok(most >= d.burst, id + " : rafale de " + d.burst);
    if (d.pattern === "spread") assert.ok(most >= d.pellets, id + " : gerbe de " + d.pellets);
    assert.ok(e.hp < hp0, id + " n'a pas blessé la cible");
    const back = restoreRun(serializeRun(s));
    assert.equal(back.weaponId, id); assert.equal(serializeRun(back), serializeRun(s));
    const {ctx, calls} = recorder();
    assert.equal(drawLot3Arme(ctx, s), true);
    assert.ok(calls.filter(c => c === "fill").length >= 20 && !calls.includes("drawImage"), id + " : profil à plusieurs pièces");
    assert.equal(drawLot3Arme(ctx, {weaponId: "weapon_m41a", p: s.p}), false);
  });
}

// ---- C. PNJ non hostiles ----------------------------------------------------------------------------
const CODED = LOT3_PNJ.filter(x => x.coded);
const withPnj = (type, mission = "mission_salvage", seed = 3) => {
  const s = quiet(create(seed, mission === "mission_salvage" ? "weapon_m41a" : starterWeapon(mission), mission));
  lot3PnjCreate(s, fits, type);
  assert.equal(s.pnj.type, type); assert.equal(s.pnj.state, "attente");
  s.p.reload = 1e9;
  return s;
};
const contact = s => { s.p.x = s.pnj.x; s.p.y = s.pnj.y; rebuildNav(s); step(s); assert.equal(s.pnj.state, "suit"); return s; };
// Déplace le joueur au centre d'une case située à `cells` cases de marche du PNJ.
const walkAway = (s, cells) => {
  const i = s.nav.findIndex(v => v === cells);
  assert.ok(i >= 0, "aucune case à " + cells + " cases");
  s.p.x = (i % COLS + .5) * TILE; s.p.y = (Math.floor(i / COLS) + .5) * TILE; rebuildNav(s);
};

test("PNJ : quatre familles au registre, archétypes génériques sans nom propre, statut de règles honnête", () => {
  assert.deepEqual(Object.keys(LOT3_PNJ_FAMILIES), ["survivant", "allie_combattant", "service", "neutre"]);
  for (const f of Object.keys(LOT3_PNJ_FAMILIES)) assert.ok(LOT3_PNJ.some(x => x.family === f), "famille vide : " + f);
  assert.ok(LOT3_PNJ.some(x => x.family === "survivant" && x.coded), "au moins un survivant à secourir codé");
  assert.equal(new Set(LOT3_PNJ_IDS).size, LOT3_PNJ.length);
  const named = /ripley|newt|burke|hicks|hudson|vasquez|gorman|bishop|ash\b|dallas|kane|lambert|parker|brett|clemens|dillon|golic|morse|andrews|call\b|johner|vriess|purvis|shaw|vickers|daniels|tennessee|rain\b|andy\b|tyler|amanda|samuels|taylor|waits/i;
  for (const x of LOT3_PNJ) {
    assert.match(x.id, /^pnj_[a-z0-9_]+$/);
    assert.ok(x.name && x.role && x.work && x.era && x.note, x.id);
    assert.ok(!named.test(x.name), x.id + " : personnage nommé");
    assert.equal(x.hostile, false); assert.equal(x.individual, "ori"); assert.equal(x.look.blockout, true);
    assert.ok(Object.hasOwn(LOT3_PNJ_BEHAVIORS, x.behavior), x.id);
    assert.equal(x.coded, LOT3_PNJ_CODED.includes(x.behavior), x.id);
    assert.equal(x.rulesStatus, x.coded ? "tested" : "specified", x.id);
    if (!x.coded) assert.deepEqual([...x.contracts], [], x.id + " : non codé, donc dans aucun contrat");
    else assert.ok(x.contracts.length >= 1 && x.contracts.every(m => Object.hasOwn(MISSION_DEFS, m)), x.id);
  }
  for (const e of data.pnj.entries) assert.equal(e.rules_status, LOT3_PNJ_BY_ID[e.id].coded ? "tested" : "specified");
  for (const m of Object.keys(MISSION_DEFS)) for (const x of lot3PnjFor(m)) assert.ok(x.coded, m);
});

test("PNJ : présents dans les contrats de leur registre seulement, placés sans tirage aléatoire", () => {
  for (const m of ["mission_extract", "mission_salvage", "mission_survival_f79", "mission_survival_f92"]) {
    assert.ok(lot3PnjContract(m), m);
    const weapon = MISSION_DEFS[m].starter ?? starterWeapon(m), a = create(4, weapon, m), b = create(4, weapon, m);
    assert.ok(lot3PnjValid(a.pnj, m), m + " : " + JSON.stringify(a.pnj));
    assert.equal(a.pnj.state, "attente"); assert.deepEqual(a.pnj, b.pnj, "même graine, même PNJ");
    assert.ok(LOT3_PNJ_BY_ID[a.pnj.type].contracts.includes(m));
    assert.ok(fits(a.grid, a.pnj.x, a.pnj.y, LOT3_PNJ_RULES.radius) && a.nav[Math.floor(a.pnj.y / TILE) * COLS + Math.floor(a.pnj.x / TILE)] >= LOT3_PNJ_RULES.nearCells, "accessible, loin du départ");
    const rng = a.rng; lot3PnjCreate(a, fits); assert.equal(a.rng, rng, "aucun tirage");
  }
  for (const m of ["mission_survival", "mission_survival_f97", "mission_hunt_lv426", ...CLOSED_MISSIONS_ALL]) {
    assert.ok(!lot3PnjContract(m), m);
    assert.ok(!Object.hasOwn(create(4, MISSION_DEFS[m].starter ?? starterWeapon(m), m), "pnj"), m);
  }
  const types = new Set(Array.from({length: 12}, (_, seed) => create(seed, "weapon_m41a", "mission_salvage").pnj.type));
  assert.deepEqual([...types].sort(), lot3PnjFor("mission_salvage").map(x => x.id).sort(), "chaque PNJ des Archives sort pour une graine");
  assert.equal(lot3PnjCreate({missionId: "mission_salvage", seed: 1, rules: {daily: "2026-12-12"}}, fits), null, "défi quotidien : aucun PNJ");
});

for (const x of CODED) {
  test("PNJ " + x.id + " : attend, suit après le contact (" + x.behavior + "), se sauvegarde, se trace en BLOCKOUT", () => {
    const s = withPnj(x.id, x.contracts.at(-1)), spot = {x: s.pnj.x, y: s.pnj.y};
    for (let i = 0; i < 120; i++) step(s);
    assert.deepEqual({x: s.pnj.x, y: s.pnj.y}, spot, "immobile tant que personne ne l'a rejoint");
    assert.equal(s.pnj.state, "attente");
    contact(s);
    assert.ok(s.events.some(ev => ev.text.includes(x.name)));
    walkAway(s, 5);
    const d0 = far(s.pnj, s.p);
    for (let i = 0; i < 240; i++) step(s);
    assert.ok(far(s.pnj, s.p) < d0 - 60 && far(s.pnj, s.p) <= LOT3_PNJ_RULES.keep + 8, x.id + " n'a pas rejoint le joueur");
    assert.ok(fits(s.grid, s.pnj.x, s.pnj.y, LOT3_PNJ_RULES.radius), "jamais dans un mur");
    const back = restoreRun(serializeRun(s));
    assert.equal(serializeRun(back), serializeRun(s)); assert.deepEqual(back.pnj, s.pnj);
    const {ctx, calls, texts} = recorder();
    assert.equal(drawLot3Pnj(ctx, s), true);
    assert.ok(calls.includes("fill") && !calls.includes("drawImage") && texts.length === 1);
    assert.equal(drawLot3Pnj(ctx, {pnj: {...s.pnj, state: "sauve"}}), false);
  });
}

test("PNJ, comportements : se cache et panique devant un ennemi proche, le médecin soigne", () => {
  const menace = s => { const e = addEnemy(s, "warrior", s.pnj.x, s.pnj.y); assert.ok(e); e.hp = 1e6; e.speed = 0; e.damage = 0; return e; };
  // se_cache : immobile tant que la menace est proche, puis reprend sa marche.
  const hide = LOT3_PNJ.find(x => x.behavior === "se_cache"), a = contact(withPnj(hide.id));
  walkAway(a, 6); menace(a);
  const at = {x: a.pnj.x, y: a.pnj.y};
  for (let i = 0; i < 90; i++) { step(a); keep(a); }
  assert.deepEqual({x: a.pnj.x, y: a.pnj.y}, at, "se cache : ne bouge pas");
  a.enemies.length = 0;
  for (let i = 0; i < 90; i++) { step(a); keep(a); }
  assert.ok(far(a.pnj, at) > 30, "menace partie : reprend sa marche");
  // panique : s'éloigne de la menace au lieu de rejoindre le joueur.
  const panic = LOT3_PNJ.find(x => x.behavior === "panique"), b = contact(withPnj(panic.id));
  walkAway(b, 6);
  const foe = menace(b); foe.x += 6;
  for (let i = 0; i < 40; i++) { step(b); keep(b); }
  assert.ok(far(b.pnj, foe) > 20, "panique : s'écarte de la menace");
  // suit : la même menace ne l'arrête pas.
  const calm = LOT3_PNJ.find(x => x.behavior === "suit"), c = contact(withPnj(calm.id));
  walkAway(c, 6); menace(c);
  const d0 = far(c.pnj, c.p);
  for (let i = 0; i < 90; i++) { step(c); keep(c); }
  assert.ok(far(c.pnj, c.p) < d0 - 60, "suit : continue malgré la menace");
  // soigne : rend des points de vie à intervalle, à courte distance seulement.
  const medic = LOT3_PNJ.find(x => x.behavior === "soigne"), m = contact(withPnj(medic.id));
  m.p.hp = 50;
  for (let i = 0; i < LOT3_PNJ_RULES.period + 2; i++) step(m);
  assert.ok(m.p.hp > 50 && m.p.hp <= 50 + LOT3_PNJ_RULES.heal * 2, "soin reçu : " + m.p.hp);
  const lone = withPnj(medic.id); lone.p.hp = 50;
  for (let i = 0; i < LOT3_PNJ_RULES.period + 2; i++) step(lone);
  assert.equal(lone.p.hp, 50, "aucun soin sans contact");
});

test("PNJ : suit le joueur jusqu'au point d'extraction à travers la carte réelle", () => {
  const s = contact(withPnj("pnj_colon_survivant", "mission_extract"));
  s.p.x = s.exit.x; s.p.y = s.exit.y; rebuildNav(s);
  for (let i = 0; i < 6000 && far(s.pnj, s.exit) > LOT3_PNJ_RULES.saveRange; i++) { step(s); keep(s); }
  assert.ok(far(s.pnj, s.exit) <= LOT3_PNJ_RULES.saveRange, "resté à " + Math.round(far(s.pnj, s.exit)) + " px de l'extraction");
});

test("PNJ : l'extraction avec le survivant rapporte sa prime de score ; sans lui, rien", () => {
  const run = follow => {
    const s = withPnj("pnj_colon_survivant", "mission_extract");
    Object.assign(s, {tick: DURATION * TICK, bossSpawned: true, bossDefeated: true}); s.terminal.activated = true;
    s.eliteMilestones = [75, 120, 165, 210, 255];
    s.p.x = s.exit.x; s.p.y = s.exit.y; rebuildNav(s);
    if (follow) Object.assign(s.pnj, {state: "suit", x: s.exit.x, y: s.exit.y});
    for (let i = 0; i < 2400 && s.state !== "won"; i++) { step(s, {interact: true}); keep(s); quiet(s); s.enemies.length = 0; }
    assert.equal(s.state, "won");
    return s;
  };
  const bonus = LOT3_PNJ_BY_ID.pnj_colon_survivant.bonusScore;
  assert.ok(bonus > 0);
  const saved = run(true), alone = run(false);
  assert.equal(saved.pnj.state, "sauve"); assert.equal(saved.chestRewards.score - alone.chestRewards.score, bonus);
  assert.equal(alone.pnj.state, "attente");
  assert.ok(saved.events.some(ev => ev.text.includes(String(bonus))));
  assert.equal(restoreRun(serializeRun(saved)).pnj.state, "sauve");
  assert.equal(lot3PnjExtract(saved), 0, "prime versée une seule fois");
  const stepped = {...saved.pnj}; lot3PnjStep(saved, {}); assert.deepEqual(saved.pnj, stepped, "un PNJ sauvé n'agit plus");
});

test("PNJ, sauvegarde : ancienne sauvegarde reprise sans PNJ, document falsifié refusé", () => {
  const s = withPnj("pnj_colon_survivant", "mission_extract"), doc = JSON.parse(serializeRun(s));
  const old = structuredClone(doc); delete old.run.pnj;
  const back = restoreRun(JSON.stringify(old));
  assert.deepEqual(back.pnj, {type: null, x: 0, y: 0, state: "absent", next: 0});
  for (let i = 0; i < 60; i++) step(back);
  assert.equal(back.pnj.state, "absent");
  const bad = change => { const d = structuredClone(doc); change(d.run.pnj); assert.throws(() => restoreRun(JSON.stringify(d)), /PNJ/); };
  bad(k => { k.type = "pnj_medecin_colonie"; });      // PNJ d'un autre contrat
  bad(k => { k.type = "pnj_technicien_colonie"; });   // PNJ non codé
  bad(k => { k.x = -5; });
  bad(k => { k.state = "hostile"; });
  bad(k => { k.extra = 1; });
  const noPnj = JSON.parse(serializeRun(create(4, "weapon_m41a", "mission_survival")));
  noPnj.run.pnj = doc.run.pnj;
  assert.throws(() => restoreRun(JSON.stringify(noPnj)));
});

// ---- PNJ vulnérables (décision 48) ------------------------------------------------------------------
const foeAt = (s, x, y, id) => { const e = addEnemy(s, "warrior", x, y); assert.ok(e); e.hp = 1e6; e.speed = 0; if (id) e.id = id; return e; };
test("PNJ vulnérable : à l'abri tant qu'il attend, blessé au contact dès qu'il suit, mort = prime perdue et bilan", () => {
  const R = LOT3_PNJ_RULES, def = LOT3_PNJ_BY_ID.pnj_colon_survivant;
  const w = withPnj(def.id, "mission_extract");
  assert.equal(w.pnj.hp, R.hp); assert.equal(lot3PnjMaxHp(def), R.hp);
  foeAt(w, w.pnj.x, w.pnj.y);
  for (let i = 0; i < 200; i++) { step(w); keep(w); }
  assert.equal(w.pnj.hp, R.hp, "en attente : aucun dégât");
  assert.equal(lot3PnjBilan(w)[1], def.name + " : jamais rejoint, aucune prime");
  const s = contact(withPnj(def.id, "mission_extract"));
  const e = foeAt(s, s.pnj.x, s.pnj.y), hit = Math.max(R.hurtMin, Math.round(e.damage * R.hurtFactor));
  step(s); keep(s);
  assert.equal(s.pnj.hp, R.hp - hit, "première blessure");
  for (let i = 0; i < R.hitGap - 2; i++) { step(s); keep(s); s.pnj.x = e.x; s.pnj.y = e.y; }
  assert.equal(s.pnj.hp, R.hp - hit, "délai entre deux blessures");
  const live = restoreRun(serializeRun(s)); assert.deepEqual(live.pnj, s.pnj);
  for (let i = 0; i < 6000 && s.pnj.state === "suit"; i++) { step(s); keep(s); s.pnj.x = e.x; s.pnj.y = e.y; }
  assert.equal(s.pnj.state, "mort"); assert.equal(s.pnj.hp, 0);
  assert.ok(s.events.some(ev => ev.text.includes("prime d'extraction est perdue")));
  const score = s.chestRewards.score;
  assert.equal(lot3PnjExtract(s), 0); assert.equal(s.chestRewards.score, score, "aucune prime pour un PNJ mort");
  assert.match(lot3PnjBilan(s)[1], /mort en mission, prime d'extraction perdue/);
  assert.equal(restoreRun(serializeRun(s)).pnj.state, "mort");
  const frozen = {...s.pnj}; for (let i = 0; i < 30; i++) { step(s); keep(s); } assert.deepEqual(s.pnj, frozen, "un PNJ mort n'agit plus");
  assert.equal(drawLot3Pnj({save() {}, restore() {}, translate() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fillText() {}}, s), true);
  assert.equal(lot3PnjBilan({pnj: {type: null, state: "absent"}}), null);
  assert.match(lot3PnjBilan({pnj: {...s.pnj, state: "sauve"}})[1], new RegExp("prime de " + def.bonusScore));
});

test("PNJ vulnérable : une part seulement des ennemis le vise ; se cacher et paniquer réduisent l'exposition", () => {
  const R = LOT3_PNJ_RULES, by = b => LOT3_PNJ.find(x => x.behavior === b && x.contracts.includes("mission_salvage"));
  const s = contact(withPnj(by("suit").id)), k = s.pnj, at = (dx, id, type = "warrior") => ({x: k.x + dx, y: k.y, id, type});
  assert.equal(lot3PnjLure(s, at(R.aggro - 5, R.share * 4)), k);
  assert.equal(lot3PnjLure(s, at(R.aggro + 5, R.share * 4)), null, "trop loin");
  for (let i = 1; i < R.share; i++) assert.equal(lot3PnjLure(s, at(20, R.share * 4 + i)), null, "les autres poursuivent le joueur");
  assert.equal(lot3PnjLure(s, at(20, R.share, "queen")), null); assert.equal(lot3PnjLure(s, at(20, R.share, "hugger")), null);
  assert.ok(R.hideAggro < R.panicAggro && R.panicAggro < R.aggro && R.hideFactor < 1 && R.panicSpeed > 1 && R.share >= 2);
  const h = contact(withPnj(by("se_cache").id)), p = contact(withPnj(by("panique").id));
  for (const [run, range] of [[h, R.hideAggro], [p, R.panicAggro]]) {
    const q = dx => ({x: run.pnj.x + dx, y: run.pnj.y, id: R.share, type: "warrior"});
    assert.equal(lot3PnjLure(run, q(range - 4)), run.pnj); assert.equal(lot3PnjLure(run, q(range + 4)), null, "exposition réduite");
  }
  const waiting = withPnj(by("suit").id);
  assert.equal(lot3PnjLure(waiting, {x: waiting.pnj.x, y: waiting.pnj.y, id: R.share, type: "warrior"}), null, "en attente : jamais visé");
  // Caché : la même griffe blesse moins qu'un PNJ qui suit à découvert.
  const e = foeAt(h, h.pnj.x, h.pnj.y); step(h); keep(h);
  assert.equal(R.hp - h.pnj.hp, Math.max(R.hurtMin, Math.round(e.damage * R.hurtFactor * R.hideFactor)));
  assert.ok(R.hp - h.pnj.hp < Math.max(R.hurtMin, Math.round(e.damage * R.hurtFactor)));
  // Panique : fuit plus vite que la marche normale.
  walkAway(p, 6); const f = foeAt(p, p.pnj.x + 6, p.pnj.y); f.damage = 0;
  let best = 0; for (let i = 0; i < 20; i++) { const o = {x: p.pnj.x, y: p.pnj.y}; step(p); keep(p); best = Math.max(best, far(p.pnj, o)); }
  assert.ok(best > R.speed / TICK + 1e-6 && best <= R.speed * R.panicSpeed / TICK + 1e-6, "allure de fuite : " + best);
});

test("PNJ vulnérable : l'ennemi désigné marche vers le PNJ, son jumeau non désigné poursuit le joueur", () => {
  const R = LOT3_PNJ_RULES, run = id => {
    const s = contact(withPnj("pnj_colon_survivant", "mission_extract")), home = {x: s.pnj.x, y: s.pnj.y};
    walkAway(s, 8);
    const i = Math.floor(home.y / TILE) * COLS + Math.floor(home.x / TILE);
    const j = s.nav.findIndex((v, n) => v === s.nav[i] + 2 && Math.hypot((n % COLS + .5) * TILE - home.x, (Math.floor(n / COLS) + .5) * TILE - home.y) <= 2 * TILE + 1);
    assert.ok(j >= 0, "aucune case derrière le PNJ");
    const e = addEnemy(s, "warrior", (j % COLS + .5) * TILE, (Math.floor(j / COLS) + .5) * TILE); assert.ok(e); e.hp = 1e6; e.id = id;
    for (let n = 0; n < 240; n++) { step(s); keep(s); Object.assign(s.pnj, {...home, hp: R.hp, state: "suit"}); }
    return far(e, home);
  };
  const lured = run(R.share * 50), free = run(R.share * 50 + 1);
  assert.ok(lured < 40, "désigné resté à " + Math.round(lured) + " px du PNJ");
  assert.ok(free > lured + 40, "non désigné à " + Math.round(free) + " px du PNJ");
});

test("PNJ allié combattant : le Marine isolé suit et tire sur l'ennemi visible le plus proche ; mort, il se tait", () => {
  const R = LOT3_PNJ_RULES, def = LOT3_PNJ_BY_ID.pnj_marine_isole;
  assert.equal(def.behavior, "combat"); assert.equal(def.coded, true); assert.equal(lot3PnjMaxHp(def), R.hpCombat);
  const s = contact(withPnj(def.id, "mission_extract"));
  assert.equal(s.pnj.hp, R.hpCombat);
  const near = foeAt(s, s.pnj.x + 40, s.pnj.y), farther = foeAt(s, s.pnj.x - 90, s.pnj.y);
  near.damage = 0; farther.damage = 0;
  for (let i = 0; i < R.shotGap * 4 + 2; i++) { step(s); keep(s); }
  const shots = 1e6 - near.hp;
  assert.ok(shots > 0 && shots <= R.shotDamage * 5 * 3, "dégâts modestes : " + shots);
  assert.equal(farther.hp, 1e6, "seul le plus proche est visé");
  const quietRun = contact(withPnj(def.id, "mission_extract")), out = foeAt(quietRun, quietRun.pnj.x + R.shotRange + 60, quietRun.pnj.y);
  out.damage = 0; quietRun.pnj.next = 0;
  const calls = []; lot3PnjStep(quietRun, {move() {}, event() {}, heal() {}, clear: () => true, hurt: (_, e, n) => calls.push(n)});
  assert.deepEqual(calls, [], "hors de portée : aucun tir");
  out.x = quietRun.pnj.x + 50; lot3PnjStep(quietRun, {move() {}, event() {}, heal() {}, clear: () => false, hurt: (_, e, n) => calls.push(n)});
  assert.deepEqual(calls, [], "ligne de tir coupée : aucun tir");
  lot3PnjStep(quietRun, {move() {}, event() {}, heal() {}, clear: () => true, hurt: (_, e, n) => calls.push(n)});
  assert.deepEqual(calls, [R.shotDamage]);
  Object.assign(s.pnj, {state: "mort", hp: 0}); const hp = near.hp;
  for (let i = 0; i < R.shotGap * 3; i++) { step(s); keep(s); }
  assert.equal(near.hp, hp, "un allié mort ne tire plus");
});

test("PNJ vulnérable, médecin et sauvegarde : plus de soin après sa mort ; ancienne forme sans points de vie reprise", () => {
  const R = LOT3_PNJ_RULES, m = contact(withPnj("pnj_medecin_colonie"));
  Object.assign(m.pnj, {state: "mort", hp: 0}); m.p.hp = 50;
  for (let i = 0; i < R.period + 5; i++) step(m);
  assert.equal(m.p.hp, 50, "un médecin mort ne soigne plus");
  const s = contact(withPnj("pnj_colon_survivant", "mission_extract")), doc = JSON.parse(serializeRun(s));
  const old = structuredClone(doc); delete old.run.pnj.hp; delete old.run.pnj.hit;
  const back = restoreRun(JSON.stringify(old));
  assert.equal(back.pnj.state, "suit"); assert.ok(!Object.hasOwn(back.pnj, "hp"));
  step(back);
  assert.equal(back.pnj.hp, R.hp); assert.equal(back.pnj.hit, 0);
  assert.equal(serializeRun(restoreRun(serializeRun(back))), serializeRun(back));
  const bad = change => { const d = structuredClone(doc); change(d.run.pnj); assert.throws(() => restoreRun(JSON.stringify(d)), /PNJ/); };
  bad(k => { k.hp = R.hp + 1; }); bad(k => { k.hp = 0; }); bad(k => { k.state = "mort"; }); bad(k => { k.hp = 1.5; }); bad(k => { k.hit = -1; }); bad(k => { delete k.hit; });
});
