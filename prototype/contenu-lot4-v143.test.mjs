// Quatrième lot de contenu v1.43 (BL-LORE-22 et 23) : castes, armes et PNJ à poste fixe.
// Chaque entrée du registre data/content-lot4.v143.json est couverte par une boucle de ce fichier.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, addEnemy, deploy, rebuildNav, fits, MISSION_DEFS, WEAPON_DEFS, TILE, COLS, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {ROSTER_IDS, ALL_ROSTER_IDS, ROSTER_BY_ID, ROSTER_STATS, ARCHETYPES, FILM_SURVIVALS, isRoster, archiveRosterType} from "./franchise-roster.mjs";
import {CASTE_IDS, CASTE_SHAPES} from "./castes-v142.mjs";
import {FACTION_IDS, FACTION_ENCOUNTER} from "./archetypes-v142.mjs";
import {WEAPON_SOURCES, NEW_WEAPON_DEFS} from "./franchise-arsenal.mjs";
import {ARMES_V142_DEFS, ANNEE_MARINES, SOURCES_HADLEY} from "./armes-v142.mjs";
import {weaponAllowedIn, starterWeapon} from "./survival.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {CLOSED_MAPS, CLOSED_MISSIONS_ALL} from "./cartes-fermees-v142.mjs";
import {LOT2_CASTE_IDS, LOT2_ARMES_DEFS, lot2ArchiveType} from "./contenu-lot2-v142.mjs";
import {LOT3_CASTE_IDS, LOT3_ARMES_DEFS, LOT3_ARCHIVE, LOT3_PNJ_BY_ID, LOT3_PNJ_IDS, lot3ArchiveType} from "./contenu-lot3-v142.mjs";
import {LOT4_CASTES, LOT4_CASTE_IDS, LOT4_CASTE_BY_ID, LOT4_ARCHETYPES, LOT4_SOURCES, LOT4_ARCHIVE, LOT4_VERIFY, LOT4_VISUAL,
  LOT4_ARMES_DEFS, LOT4_ARMES_IDS, LOT4_ARMES_BLOCKOUT, LOT4_ERA_RULE, LOT4_TOOL_LABEL, isLot4Caste, lot4ArchiveType, lot4MenuOptions, drawLot4Arme,
  LOT4_PNJ, LOT4_PNJ_IDS, LOT4_PNJ_BY_ID, LOT4_PNJ_FAMILIES, LOT4_PNJ_BEHAVIORS, LOT4_PNJ_CODED, LOT4_PNJ_RULES, LOT4_POSTE_STATES,
  lot4PosteFor, lot4PosteContract, lot4PosteCreate, lot4PosteStep, lot4PosteValid, lot4PosteBilan, drawLot4Poste, lot4Registry} from "./contenu-lot4-v143.mjs";
import {lot4ArmeAdmise} from "./contenu-lot4-v143-epoque.mjs";

const read = name => fs.readFileSync(new URL(name, import.meta.url), "utf8");
const data = JSON.parse(read("../data/content-lot4.v143.json"));
const canonOf = s => /^[FPC]\d\d$/.test(s) ? "canon_film" : /^G\d\d$/.test(s) ? "licensed_game" : s === "EXT" ? "extended" : "ori";
const quiet = s => { s.nextSpawn = 1e9; return s; };
const archive = (seed = 3, weapon = "weapon_m41a") => quiet(create(seed, weapon, "mission_salvage"));
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const recorder = () => { const calls = [], texts = [];
  const ctx = new Proxy({}, {get: (t, k) => k === "fillText" ? text => texts.push(text) : typeof k === "string" && !(k in t) ? () => calls.push(k) : t[k], set: (t, k, v) => (t[k] = v, true)});
  return {ctx, calls, texts}; };

test("registre du quatrième lot : identique au code, statuts séparés, tout à vérifier, aucune fidélité déclarée", () => {
  assert.deepEqual(data, JSON.parse(JSON.stringify(lot4Registry())));
  assert.equal(data.version, "1.43"); assert.equal(data.productionReady, false); assert.equal(data.balance_status, "not_measured_with_players");
  const all = [...data.castes.entries, ...data.armes.entries, ...data.pnj.entries];
  assert.equal(new Set(all.map(x => x.id)).size, all.length);
  for (const x of all) {
    assert.equal(x.verification, LOT4_VERIFY, x.id); assert.equal(x.visual_status, LOT4_VISUAL, x.id);
    assert.equal(x.productionReady, false, x.id); assert.equal(x.sourceStatus, "to_verify", x.id);
    assert.equal(x.rules_status, "tested", x.id);
    assert.ok(Object.hasOwn(LOT4_SOURCES, x.source), x.id + " : code d'œuvre non documenté");
    assert.equal(x.canon, canonOf(x.source), x.id);
  }
  for (const x of [...data.castes.entries, ...data.armes.entries]) assert.notEqual(x.source, "ORI", x.id);
  assert.ok(!JSON.stringify(data).includes("film_seen") && !JSON.stringify(data).includes("game_seen"));
});

// ---- A. Castes ------------------------------------------------------------------------------------
test("castes : ids neufs, source et classement cohérents, archétypes existants", () => {
  assert.ok(LOT4_CASTES.length >= 4 && LOT4_CASTES.length <= 12, String(LOT4_CASTES.length));
  assert.equal(new Set(LOT4_CASTE_IDS).size, LOT4_CASTES.length);
  for (const x of LOT4_CASTES) {
    assert.match(x.id, /^fr_[a-z0-9_]+$/);
    assert.ok(![...ALL_ROSTER_IDS, ...FACTION_IDS, ...LOT2_CASTE_IDS, ...LOT3_CASTE_IDS].includes(x.id), x.id + " double un id existant");
    assert.ok(x.name && x.work && x.era && x.edition && x.behaviorNote, x.id);
    assert.ok(LOT4_ARCHETYPES.includes(x.archetype) && Object.hasOwn(ARCHETYPES, x.archetype), x.id + " : archétype inconnu");
    assert.ok(Object.hasOwn(CASTE_SHAPES, x.look.shape) && x.look.blockout === true, x.id + " : forme BLOCKOUT");
    assert.ok(isRoster(x.id) && isLot4Caste(x.id) && ROSTER_BY_ID[x.id] === x);
    const st = ROSTER_STATS[x.id];
    assert.deepEqual([st.hp, st.r, st.speed, st.damage, st.xp, st.archetype], [x.hp, x.r, x.speed, x.damage, x.xp, x.archetype], x.id);
  }
  const names = Object.values(ROSTER_BY_ID).map(r => r.name);
  for (const x of LOT4_CASTES) assert.equal(names.filter(v => v === x.name).length, 1, x.id + " : nom déjà porté par une autre entrée");
  assert.deepEqual(ALL_ROSTER_IDS, [...ROSTER_IDS, ...CASTE_IDS], "les registres antérieurs restent tels quels");
});

for (const x of LOT4_CASTES) {
  test("caste " + x.id + " : naît, agit selon son archétype, se sauvegarde, se dessine en BLOCKOUT", () => {
    const s = archive(5);
    const e = addEnemy(s, x.id, s.p.x + 90, s.p.y);
    assert.ok(e, "apparition refusée");
    assert.deepEqual([e.type, e.hp, e.r, e.speed, e.damage, e.archetype], [x.id, x.hp, x.r, x.speed, x.damage, x.archetype]);
    s.p.reload = 1e9; // le Marine ne tire pas : seul le comportement de la caste joue
    const hp0 = s.p.hp, d0 = far(e, s.p);
    let hurt = false, moved = false;
    for (let i = 0; i < 600 && !(hurt && (moved || x.archetype === "ranged")); i++) {
      step(s);
      if (s.p.hp < hp0) hurt = true;
      if (Math.abs(far(e, s.p) - d0) > 4) moved = true;
      if (s.state === "upgrade") { s.state = "run"; s.offers = []; }
      if (s.state !== "run") break;
    }
    assert.ok(hurt, x.id + " n'a jamais touché le Marine en 10 s");
    if (x.archetype !== "ranged") assert.ok(moved, x.id + " n'a pas bougé"); // le tireur tient sa distance, comme au second lot
    const back = restoreRun(serializeRun(s));
    assert.equal(serializeRun(back), serializeRun(s), "relecture à l'identique");
    assert.ok(s.state === "dead" || back.enemies.some(k => k.type === x.id));
    const {ctx, calls} = recorder();
    drawFranchiseEnemy(ctx, {...e, x: 0, y: 0}, s.p, s.tick);
    assert.ok(calls.includes("fill") && !calls.includes("drawImage"), x.id + " : dessin par formes, sans image");
  });
}

test("castes : Archives seulement — aucune Survie de film, aucune carte fermée", () => {
  for (const [id, m] of Object.entries(FILM_SURVIVALS)) for (const h of m.horde) assert.ok(!isLot4Caste(h.type), id);
  for (const id of CLOSED_MISSIONS_ALL) for (const h of CLOSED_MAPS[id].horde) assert.ok(!isLot4Caste(h.type), id);
  assert.deepEqual(data.castes.presence.filmSurvivals, {});
  assert.equal(LOT4_ARCHIVE.mission, "mission_salvage");
});

test("Archives : bande propre du second tirage, après 5 min, toutes les castes tirables, rien d'autre ne change", () => {
  assert.ok(LOT4_ARCHIVE.bandFrom >= LOT3_ARCHIVE.bandTo && LOT4_ARCHIVE.bandTo <= FACTION_ENCOUNTER.from, "bande libre");
  const seen = new Set(), N = 4000; let n = 0;
  for (let i = 0; i < N; i++) {
    const roll = (i % 80) / 80, band = Math.floor(i / 80) / 50;
    assert.equal(lot4ArchiveType("mission_salvage", roll, band, LOT4_ARCHIVE.from - 1), null);
    assert.equal(lot4ArchiveType("mission_extract", roll, band, 900), null);
    const t = lot4ArchiveType("mission_salvage", roll, band, LOT4_ARCHIVE.from);
    if (t) { n++; seen.add(t); assert.ok(band >= LOT4_ARCHIVE.bandFrom && band < LOT4_ARCHIVE.bandTo);
      assert.equal(lot2ArchiveType("mission_salvage", roll, band, 900), null, "bande du second lot intacte");
      assert.equal(lot3ArchiveType("mission_salvage", roll, band, 900), null, "bande du troisième lot intacte"); }
    assert.ok(!isLot4Caste(archiveRosterType(roll, band, 900)), "le tirage du registre n'est pas modifié");
  }
  assert.deepEqual([...seen].sort(), [...LOT4_CASTE_IDS].sort());
  assert.ok(Math.abs(n / N - (LOT4_ARCHIVE.bandTo - LOT4_ARCHIVE.bandFrom)) < .02);
});

test("Archives, partie réelle : aucune caste du lot avant 5 min, au moins une ensuite, sauvegarde relue", () => {
  const before = new Set(), after = new Set();
  let last = null;
  for (const seed of [21, 22, 23]) {
    const s = last = create(seed, "weapon_m41a", "mission_salvage");
    while (s.tick < 480 * TICK && s.state !== "dead" && s.state !== "won") {
      step(s); keep(s);
      for (const e of s.enemies) if (isLot4Caste(e.type)) (s.tick < LOT4_ARCHIVE.from * TICK ? before : after).add(e.type);
    }
    if (after.size) break;
  }
  assert.equal(before.size, 0);
  assert.ok(after.size >= 1, "aucune caste du lot en 3 min d'Archives sur trois graines");
  const back = restoreRun(serializeRun(last));
  assert.equal(serializeRun(back), serializeRun(last));
});

// ---- B. Armes -------------------------------------------------------------------------------------
test("armes : entrées neuves, une source, motif existant, règle d'époque des lots précédents, outil détourné signalé", () => {
  assert.ok(LOT4_ARMES_IDS.length >= 3 && LOT4_ARMES_IDS.length <= 10, String(LOT4_ARMES_IDS.length));
  assert.deepEqual(LOT4_ERA_RULE, {year: ANNEE_MARINES, hadleySources: [...SOURCES_HADLEY]});
  const labels = Object.values(WEAPON_DEFS).map(o => o.label), names = Object.values(WEAPON_DEFS).map(o => o.evolution);
  for (const id of LOT4_ARMES_IDS) {
    const d = LOT4_ARMES_DEFS[id];
    assert.ok(!Object.hasOwn(NEW_WEAPON_DEFS, id) && !Object.hasOwn(ARMES_V142_DEFS, id) && !Object.hasOwn(LOT2_ARMES_DEFS, id) && !Object.hasOwn(LOT3_ARMES_DEFS, id), id + " déjà présent");
    assert.equal(WEAPON_DEFS[id], d); assert.deepEqual(WEAPON_SOURCES[id], [d.source]);
    assert.equal(d.canon, canonOf(d.source)); assert.equal(d.visual, "BLOCKOUT"); assert.equal(d.sourceStatus, "to_verify");
    assert.ok(["melee", "cone", "burst"].includes(d.pattern), id + " : motif existant");
    assert.ok(Object.values(ARMES_V142_DEFS).some(o => o.pattern === d.pattern));
    assert.ok(Object.values(WEAPON_DEFS).some(o => o !== d && o.passive === d.passive), id + " : passif existant");
    assert.ok(LOT4_ARMES_BLOCKOUT[id] && d.evolution && Number.isInteger(d.era));
    const hadley = d.era === 2179 && SOURCES_HADLEY.includes(d.source);
    for (const m of ["mission_survival", "mission_extract", "mission_hunt_lv426", "mission_queen_operation"]) {
      assert.equal(lot4ArmeAdmise(m, id), hadley, id + " @ " + m);
      assert.equal(weaponAllowedIn(m, id), hadley, id + " @ " + m);
    }
    assert.equal(weaponAllowedIn("mission_salvage", id), true, id + " : Archives (Simulation)");
    for (const m of Object.keys(FILM_SURVIVALS)) assert.equal(weaponAllowedIn(m, id), false, id + " hors de son œuvre @ " + m);
    assert.equal(labels.filter(v => v === d.label).length, 1, id + " : libellé unique");
    assert.equal(names.filter(v => v === d.evolution).length, 1, id + " : nom d'évolution unique");
  }
  assert.equal(lot4ArmeAdmise("mission_survival", "weapon_m41a"), true, "les autres armes ne sont pas concernées");
  assert.deepEqual(lot4MenuOptions().map(o => o.id), LOT4_ARMES_IDS);
  assert.ok(lot4MenuOptions().every(o => /BLOCKOUT/.test(o.label)));
  // Outil montré par l'œuvre : jouable comme arme, mais toujours sous la mention « outil détourné ».
  const tools = LOT4_ARMES_IDS.filter(id => LOT4_ARMES_DEFS[id].tool);
  assert.deepEqual(tools, ["weapon_power_loader", "weapon_ion_torch"]);
  for (const o of lot4MenuOptions()) assert.equal(o.label.includes(LOT4_TOOL_LABEL), tools.includes(o.id), o.id);
  for (const e of data.armes.entries) assert.equal(Boolean(e.tool && e.adaptation?.includes(LOT4_TOOL_LABEL)), tools.includes(e.id), e.id);
});

for (const id of LOT4_ARMES_IDS) {
  test("arme " + id + " : équipée, frappe ou tire selon son motif, blesse, se sauvegarde, se trace en BLOCKOUT", () => {
    const d = LOT4_ARMES_DEFS[id], s = archive(9, id);
    assert.equal(s.weaponId, id);
    const e = addEnemy(s, "warrior", s.p.x + (d.pattern === "burst" ? 110 : 30), s.p.y);
    e.hp = 1e6; e.speed = 0; e.damage = 0;
    const hp0 = e.hp; let most = 0, swings = 0;
    for (let i = 0; i < 400; i++) {
      step(s); keep(s);
      most = Math.max(most, s.bullets.filter(b => b.sourceWeapon === id).length);
      swings = Math.max(swings, s.shot);
    }
    if (d.pattern === "burst") assert.ok(swings > 0, id + " n'a jamais tiré");
    if (d.pattern === "burst") assert.ok(most >= d.burst, id + " : rafale de " + d.burst);
    if (d.pattern !== "burst") assert.equal(most, 0, id + " : coup ou jet au contact, aucun projectile");
    assert.ok(s.p.mag > 0, id + " : chargeur lu depuis sa définition (aucun identifiant déjà réservé)");
    assert.ok(e.hp < hp0, id + " n'a pas blessé la cible");
    const back = restoreRun(serializeRun(s));
    assert.equal(back.weaponId, id); assert.equal(serializeRun(back), serializeRun(s));
    const {ctx, calls} = recorder();
    assert.equal(drawLot4Arme(ctx, s), true);
    assert.ok(calls.filter(c => c === "fill").length >= 20 && !calls.includes("drawImage"), id + " : profil à plusieurs pièces");
    assert.equal(drawLot4Arme(ctx, {weaponId: "weapon_m41a", p: s.p}), false);
  });
}

// ---- C. PNJ à poste fixe ----------------------------------------------------------------------------
const R = LOT4_PNJ_RULES;
const withPoste = (type, seed = 3) => {
  const s = archive(seed);
  lot4PosteCreate(s, fits, type);
  assert.equal(s.poste.type, type); assert.equal(s.poste.state, "attente");
  return s;
};
const goTo = (s, dx = 0) => { s.p.x = s.poste.x + dx; s.p.y = s.poste.y; rebuildNav(s); return s; };
// Case libre à `min`..`max` pixels du poste, pour placer le joueur dans la zone de guet sans mur.
const spotNear = (s, min, max) => {
  for (let i = 0; i < s.nav.length; i++) {
    const x = (i % COLS + .5) * TILE, y = (Math.floor(i / COLS) + .5) * TILE, d = Math.hypot(x - s.poste.x, y - s.poste.y);
    if (d >= min && d <= max && fits(s.grid, x, y, 12)) return {x, y};
  }
  assert.fail("aucune case libre entre " + min + " et " + max + " px du poste");
};

test("PNJ à poste : archétypes génériques sans nom propre, chacun code un rôle resté « specified » au troisième lot", () => {
  assert.deepEqual(Object.keys(LOT4_PNJ_FAMILIES), ["service", "neutre"]);
  assert.deepEqual(LOT4_PNJ.map(x => x.behavior), [...LOT4_PNJ_CODED]);
  assert.equal(new Set(LOT4_PNJ_IDS).size, LOT4_PNJ.length);
  const named = /ripley|newt|burke|hicks|hudson|vasquez|gorman|bishop|ash\b|dallas|kane|lambert|parker|brett|clemens|dillon|golic|morse|andrews|call\b|johner|vriess|purvis|shaw|vickers|daniels|tennessee|rain\b|andy\b|tyler|amanda|samuels|taylor|waits|axel|ricardo/i;
  const specified = LOT3_PNJ_IDS.filter(id => !LOT3_PNJ_BY_ID[id].coded);
  assert.deepEqual(LOT4_PNJ.map(x => x.realise).sort(), [...specified].sort(), "les trois rôles inscrits sans code au troisième lot");
  for (const x of LOT4_PNJ) {
    assert.match(x.id, /^pnj_[a-z0-9_]+$/);
    assert.ok(!LOT3_PNJ_IDS.includes(x.id), x.id + " double un id du troisième lot");
    assert.ok(x.name && x.role && x.work && x.era && x.note, x.id);
    assert.ok(!named.test(x.name) && !named.test(x.role), x.id + " : personnage nommé");
    assert.equal(x.hostile, false); assert.equal(x.individual, "ori"); assert.equal(x.look.blockout, true);
    assert.ok(Object.hasOwn(LOT4_PNJ_BEHAVIORS, x.behavior) && Object.hasOwn(LOT4_PNJ_FAMILIES, x.family), x.id);
    assert.equal(LOT3_PNJ_BY_ID[x.realise].behavior, x.behavior); assert.equal(LOT3_PNJ_BY_ID[x.realise].source, x.source);
    assert.equal(x.coded, true); assert.equal(x.rulesStatus, "tested");
    assert.deepEqual([...x.contracts], ["mission_salvage"], x.id + " : Archives seulement");
  }
  assert.ok(ROSTER_IDS.includes(R.hostileType), "le pillard hostile est un ennemi du registre v1.25, déjà admis dans les Archives");
  assert.equal(ROSTER_BY_ID[R.hostileType].source, LOT4_PNJ_BY_ID.pnj_pillard_guetteur.source);
});

test("PNJ à poste : Archives seulement, un par partie, placé sans tirage aléatoire, distinct du PNJ à secourir", () => {
  assert.ok(lot4PosteContract("mission_salvage"));
  const a = create(4, "weapon_m41a", "mission_salvage"), b = create(4, "weapon_m41a", "mission_salvage");
  assert.ok(lot4PosteValid(a.poste, "mission_salvage"), JSON.stringify(a.poste));
  assert.equal(a.poste.state, "attente"); assert.deepEqual(a.poste, b.poste, "même graine, même poste");
  assert.ok(fits(a.grid, a.poste.x, a.poste.y, R.radius) && a.nav[Math.floor(a.poste.y / TILE) * COLS + Math.floor(a.poste.x / TILE)] >= R.nearCells, "accessible, loin du départ");
  assert.ok(far(a.poste, a.pnj) >= TILE * 4, "pas sur le PNJ à secourir");
  const rng = a.rng; lot4PosteCreate(a, fits); assert.equal(a.rng, rng, "aucun tirage");
  for (const m of Object.keys(MISSION_DEFS).filter(m => m !== "mission_salvage")) {
    assert.ok(!lot4PosteContract(m), m);
    assert.ok(!Object.hasOwn(create(4, MISSION_DEFS[m].starter ?? starterWeapon(m), m), "poste"), m);
  }
  const types = new Set(Array.from({length: 6}, (_, seed) => create(seed, "weapon_m41a", "mission_salvage").poste.type));
  assert.deepEqual([...types].sort(), lot4PosteFor("mission_salvage").map(x => x.id).sort(), "chaque poste sort pour une graine");
  assert.equal(lot4PosteCreate({missionId: "mission_salvage", seed: 1, rules: {daily: "2026-12-12"}}, fits), null, "défi quotidien : aucun poste");
});

for (const x of LOT4_PNJ) {
  test("PNJ " + x.id + " : reste à son poste (" + x.behavior + "), n'est jamais visé, se sauvegarde, se trace en BLOCKOUT", () => {
    const s = withPoste(x.id), spot = {x: s.poste.x, y: s.poste.y}, e = addEnemy(s, "warrior", spot.x, spot.y);
    assert.ok(e); e.speed = 0; e.damage = 0; e.hp = 1e6;
    for (let i = 0; i < 120; i++) { step(s); keep(s); }
    assert.deepEqual({x: s.poste.x, y: s.poste.y}, spot, "immobile");
    assert.equal(s.poste.state, "attente", "un ennemi au contact ne change rien : ni visé, ni blessé");
    const back = restoreRun(serializeRun(s));
    assert.equal(serializeRun(back), serializeRun(s)); assert.deepEqual(back.poste, s.poste);
    const {ctx, calls, texts} = recorder();
    assert.equal(drawLot4Poste(ctx, s), true);
    assert.ok(calls.includes("fill") && !calls.includes("drawImage") && texts.length === 1);
    assert.equal(drawLot4Poste(ctx, {poste: {...s.poste, state: "hostile"}}), false);
    assert.match(lot4PosteBilan(s)[1], /jamais (rejoint|approché)/);
  });
}

test("PNJ armurier : rend les munitions à poste fixe, à intervalle, trois fois par partie", () => {
  const s = goTo(withPoste("pnj_armurier_comptoir")), k = s.poste;
  s.p.ammo = 1;
  step(s);
  assert.equal(s.p.ammo, s.p.mag, "chargeur rendu"); assert.equal(k.state, "service"); assert.equal(k.uses, R.uses - 1);
  assert.ok(s.events.some(ev => ev.text.includes("munitions rendues")));
  s.p.ammo = 1;
  for (let i = 0; i < R.period - 2; i++) step(s);
  assert.equal(s.p.ammo, 1, "délai entre deux services");
  const live = restoreRun(serializeRun(s)); assert.deepEqual(live.poste, k);
  for (let i = 0; i < 4; i++) step(s);
  assert.equal(s.p.ammo, s.p.mag); assert.equal(k.uses, R.uses - 2);
  // Loin du comptoir : rien.
  const away = withPoste("pnj_armurier_comptoir"); away.p.ammo = 1;
  for (let i = 0; i < 60; i++) step(away);
  assert.equal(away.p.ammo, 1, "aucun ravitaillement à distance"); assert.equal(away.poste.state, "attente");
  // Chargeur plein : aucun service dépensé.
  const full = goTo(withPoste("pnj_armurier_comptoir")); step(full);
  assert.equal(full.poste.uses, R.uses); assert.equal(full.poste.state, "service");
  // Dernier service : le poste ferme.
  k.next = 0; s.p.ammo = 1; step(s);
  assert.equal(k.uses, 0); assert.equal(k.state, "epuise");
  s.p.ammo = 1; for (let i = 0; i < R.period + 5; i++) step(s);
  assert.equal(s.p.ammo, 1, "poste fermé");
  assert.equal(lot4PosteBilan(s)[1], LOT4_PNJ_BY_ID.pnj_armurier_comptoir.name + " : 3 services sur 3");
  assert.equal(restoreRun(serializeRun(s)).poste.state, "epuise");
});

test("PNJ technicien : remet en état la sentinelle posée près de son poste, pas celle qui est loin", () => {
  const s = goTo(withPoste("pnj_technicien_poste")), k = s.poste;
  s.tick = Math.max(s.tick, s.deployReady ?? 0);
  assert.equal(deploy(s), true, "sentinelle posée au poste");
  const t = s.sentries[0];
  assert.equal(t.ammo, R.sentryAmmo, "munitions d'une sentinelle neuve");
  step(s);
  assert.equal(k.uses, R.uses, "sentinelle pleine : aucun service dépensé"); assert.equal(k.state, "service");
  t.ammo = 3; step(s);
  assert.equal(t.ammo, R.sentryAmmo, "sentinelle remise en état"); assert.equal(k.uses, R.uses - 1);
  assert.ok(s.events.some(ev => ev.text.includes("sentinelle remise en état")));
  const back = restoreRun(serializeRun(s)); assert.deepEqual(back.poste, k); assert.equal(back.sentries[0].ammo, R.sentryAmmo);
  t.ammo = 3; t.x = k.x + R.bench + 40; k.next = 0; step(s);
  assert.equal(t.ammo, 3, "hors de portée de l'atelier"); assert.equal(k.uses, R.uses - 1);
  t.x = k.x; s.p.x = k.x + R.reach + 30; step(s);
  assert.equal(t.ammo, 3, "le joueur doit être au poste");
});

test("PNJ pillard : neutre si le joueur approche sans avoir tiré, hostile s'il approche arme sortie", () => {
  const def = LOT4_PNJ_BY_ID.pnj_pillard_guetteur, looters = s => s.enemies.filter(e => e.type === R.hostileType);
  // Approche calme : dans la zone de guet, rien ; au contact, il reste neutre et le passage rapporte.
  const calm = withPoste(def.id), score = calm.chestRewards.score;
  Object.assign(calm.p, spotNear(calm, R.reach + 10, R.watch - 10)); rebuildNav(calm);
  for (let i = 0; i < 30; i++) step(calm);
  assert.equal(calm.poste.state, "attente", "arme rangée dans la zone de guet : il attend");
  goTo(calm); step(calm);
  assert.equal(calm.poste.state, "neutre"); assert.equal(looters(calm).length, 0);
  assert.equal(calm.chestRewards.score - score, def.bonusScore);
  for (let i = 0; i < 30; i++) step(calm);
  assert.equal(calm.chestRewards.score - score, def.bonusScore, "prime versée une seule fois");
  calm.shot++; step(calm);
  assert.equal(calm.poste.state, "neutre", "une fois neutre, il le reste");
  assert.match(lot4PosteBilan(calm)[1], /resté neutre/);
  assert.equal(restoreRun(serializeRun(calm)).poste.state, "neutre");
  // Approche arme sortie : un tir récent, puis entrée dans la zone de guet.
  const armed = withPoste(def.id);
  armed.shot++; step(armed);
  assert.equal(armed.poste.state, "attente", "tir loin du pillard : il ne voit rien");
  Object.assign(armed.p, spotNear(armed, R.reach + 10, R.watch - 10)); rebuildNav(armed); step(armed);
  assert.equal(armed.poste.state, "hostile");
  const foe = looters(armed);
  assert.equal(foe.length, 1); assert.ok(far(foe[0], armed.poste) < 8, "l'ennemi prend sa place (il a pu faire un pas)");
  assert.ok(armed.events.some(ev => ev.text.includes("arme sortie")));
  assert.equal(armed.chestRewards.score, score, "aucune prime");
  assert.match(lot4PosteBilan(armed)[1], /devenu hostile/);
  const back = restoreRun(serializeRun(armed)); assert.equal(back.poste.state, "hostile"); assert.equal(serializeRun(back), serializeRun(armed));
  for (let i = 0; i < 30; i++) { step(armed); keep(armed); }
  assert.equal(looters(armed).length, 1, "un seul ennemi, une seule fois");
  // Arme rangée depuis assez longtemps : le même trajet reste paisible.
  const late = withPoste(def.id);
  late.shot++; step(late);
  for (let i = 0; i < R.calm + 1; i++) step(late);
  Object.assign(late.p, spotNear(late, R.reach + 10, R.watch - 10)); rebuildNav(late); step(late);
  assert.equal(late.poste.state, "attente");
  // Tir réel du Marine dans la zone de guet : le pillard se retourne contre lui.
  const live = withPoste(def.id);
  Object.assign(live.p, spotNear(live, R.reach + 10, R.watch - 10)); rebuildNav(live);
  live.p.reload = 0;
  const target = addEnemy(live, "warrior", live.p.x + 30, live.p.y) ?? addEnemy(live, "warrior", live.p.x - 30, live.p.y);
  assert.ok(target); target.hp = 1e6; target.speed = 0; target.damage = 0;
  for (let i = 0; i < 240 && live.poste.state === "attente"; i++) { step(live); keep(live); }
  assert.equal(live.poste.state, "hostile", "le Marine a tiré dans la zone de guet");
  // Plafond d'ennemis atteint : il attend encore, sans changer d'état.
  const blocked = withPoste(def.id); blocked.shot = 5; goTo(blocked);
  lot4PosteStep(blocked, {event() {}, spawn: () => null});
  assert.equal(blocked.poste.state, "attente");
});

test("PNJ à poste, sauvegarde : ancienne sauvegarde reprise sans poste, document falsifié refusé", () => {
  const s = withPoste("pnj_armurier_comptoir"), doc = JSON.parse(serializeRun(s));
  const old = structuredClone(doc); delete old.run.poste;
  const back = restoreRun(JSON.stringify(old));
  assert.deepEqual(back.poste, {type: null, x: 0, y: 0, state: "absent", next: 0, uses: 0, shot: 0, armed: 0});
  for (let i = 0; i < 60; i++) step(back);
  assert.equal(back.poste.state, "absent"); assert.equal(drawLot4Poste({}, back), false);
  const bad = change => { const d = structuredClone(doc); change(d.run.poste); assert.throws(() => restoreRun(JSON.stringify(d)), /poste de service/); };
  bad(k => { k.type = "pnj_technicien_colonie"; });   // entrée du troisième lot, non codée
  bad(k => { k.type = "pnj_colon_survivant"; });      // PNJ d'un autre mécanisme
  bad(k => { k.x = -5; });
  bad(k => { k.state = "suit"; });
  bad(k => { k.state = "neutre"; });                  // état réservé au pillard
  bad(k => { k.uses = R.uses + 1; });
  bad(k => { k.uses = 0; });                          // épuisé sans l'état correspondant
  bad(k => { k.armed = -1; });
  bad(k => { k.extra = 1; });
  bad(k => { delete k.shot; });
  assert.ok(LOT4_POSTE_STATES.every(st => typeof st === "string"));
  const other = JSON.parse(serializeRun(create(4, "weapon_m41a", "mission_survival")));
  other.run.poste = doc.run.poste;
  assert.throws(() => restoreRun(JSON.stringify(other)));
  assert.equal(lot4PosteBilan({poste: {type: null, state: "absent"}}), null);
});
