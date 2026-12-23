// Second lot de contenu v1.42 (BL-LORE-22 et 23) : castes, armes et quatrième carte fermée.
// Chaque entrée du registre data/content-lot2.v142.json est couverte par une boucle de ce fichier.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, addEnemy, canExtract, MISSION_DEFS, WEAPON_DEFS, field, fits, TILE, COLS, ROWS, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {ROSTER_IDS, ALL_ROSTER_IDS, ROSTER_BY_ID, ROSTER_STATS, ARCHETYPES, FILM_SURVIVALS, isRoster, filmType, filmTypes, archiveRosterType} from "./franchise-roster.mjs";
import {CASTE_IDS, CASTE_SHAPES, CASTE_ARCHIVE} from "./castes-v142.mjs";
import {FACTION_IDS, FACTION_ENCOUNTER} from "./archetypes-v142.mjs";
import {WEAPON_SOURCES, NEW_WEAPON_DEFS} from "./franchise-arsenal.mjs";
import {ARMES_V142_DEFS, ANNEE_MARINES, SOURCES_HADLEY, armeAdmiseParEpoque} from "./armes-v142.mjs";
import {weaponAllowedIn} from "./survival.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {missionFrame, frameBanner, FRAMES} from "./mission-frame.mjs";
import {CLOSED_MAPS, CLOSED_MISSIONS, CLOSED_MISSIONS_ALL, CLOSED, isClosedMap, closedGrid, closedType, closedInstruction, closedObjective} from "./cartes-fermees-v142.mjs";
import {CLOSED_PALETTES, drawClosedTile, drawClosedMap} from "./cartes-fermees-v142-art.mjs";
import {LOT2_CASTES, LOT2_CASTE_IDS, LOT2_CASTE_BY_ID, LOT2_ARCHETYPES, LOT2_SOURCES, LOT2_FILM_HORDE, LOT2_ARCHIVE, LOT2_VERIFY, LOT2_VISUAL,
  LOT2_ARMES_DEFS, LOT2_ARMES_IDS, LOT2_ARMES_BLOCKOUT, LOT2_ERA_RULE, LOT2_CARTE, LOT2_CARTES, LOT2_CARTE_IDS,
  isLot2Caste, lot2ArchiveType, lot2MenuOptions, drawLot2Arme, lot2Registry} from "./contenu-lot2-v142.mjs";
import {lot2ArmeAdmise} from "./contenu-lot2-v142-epoque.mjs";
import {playLot2Map, LOT2_PILOT} from "./contenu-lot2-v142-pilote.mjs";

const read = name => fs.readFileSync(new URL(name, import.meta.url), "utf8");
const data = JSON.parse(read("../data/content-lot2.v142.json"));
const canonOf = s => /^[FPC]\d\d$/.test(s) ? "canon_film" : /^G\d\d$/.test(s) ? "licensed_game" : s === "EXT" ? "extended" : "ori";
const quiet = s => { s.nextSpawn = 1e9; return s; };
const archive = (seed = 3, weapon = "weapon_m41a") => quiet(create(seed, weapon, "mission_salvage"));
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const cellOf = p => Math.floor(p.y / TILE) * COLS + Math.floor(p.x / TILE);
const recorder = () => { const calls = [], texts = [];
  const ctx = new Proxy({}, {get: (t, k) => k === "fillText" ? text => texts.push(text) : typeof k === "string" && !(k in t) ? () => calls.push(k) : t[k], set: (t, k, v) => (t[k] = v, true)});
  return {ctx, calls, texts}; };

test("registre du second lot : identique au code, statuts séparés, tout à vérifier, aucune fidélité déclarée", () => {
  const {pilot, ...carte} = data.cartes[0];
  assert.deepEqual({...data, cartes: [carte]}, JSON.parse(JSON.stringify(lot2Registry())));
  assert.equal(data.version, "1.42"); assert.equal(data.productionReady, false); assert.equal(data.balance_status, "not_measured_with_players");
  const all = [...data.castes.entries, ...data.armes.entries, ...data.cartes];
  for (const x of all) {
    assert.equal(x.verification, LOT2_VERIFY, x.id);
    assert.equal(x.rules_status, "tested", x.id); assert.equal(x.visual_status, LOT2_VISUAL, x.id);
    assert.equal(x.productionReady, false, x.id); assert.equal(x.sourceStatus, "to_verify", x.id);
    assert.ok(Object.hasOwn(LOT2_SOURCES, x.source), x.id + " : code d'œuvre non documenté");
    assert.notEqual(x.source, "ORI", x.id);
  }
  assert.ok(!JSON.stringify(data).includes("film_seen"));
});

// ---- A. Castes ------------------------------------------------------------------------------------
test("castes : 8 à 12 entrées, ids neufs, source et classement cohérents, archétypes existants", () => {
  assert.ok(LOT2_CASTES.length >= 8 && LOT2_CASTES.length <= 12, String(LOT2_CASTES.length));
  assert.equal(new Set(LOT2_CASTE_IDS).size, LOT2_CASTES.length);
  assert.ok(new Set(LOT2_CASTES.map(x => x.source)).size >= 5);
  for (const x of LOT2_CASTES) {
    assert.match(x.id, /^fr_[a-z0-9_]+$/);
    assert.ok(![...ALL_ROSTER_IDS, ...FACTION_IDS].includes(x.id), x.id + " double un id existant");
    assert.ok(x.name && x.work && x.era && x.edition && x.behaviorNote, x.id);
    assert.equal(x.canon, canonOf(x.source), x.id);
    assert.ok(LOT2_ARCHETYPES.includes(x.archetype) && Object.hasOwn(ARCHETYPES, x.archetype), x.id + " : archétype inconnu");
    assert.ok(Object.hasOwn(CASTE_SHAPES, x.look.shape) && x.look.blockout === true, x.id + " : forme BLOCKOUT");
    assert.ok(isRoster(x.id) && isLot2Caste(x.id) && ROSTER_BY_ID[x.id] === x);
    const st = ROSTER_STATS[x.id];
    assert.deepEqual([st.hp, st.r, st.speed, st.damage, st.xp, st.archetype], [x.hp, x.r, x.speed, x.damage, x.xp, x.archetype], x.id);
    assert.equal(Boolean(st.guard), Boolean(x.guard), x.id);
  }
  // Les registres antérieurs restent tels quels : ce lot n'entre ni dans ROSTER ni dans ALL_ROSTER.
  assert.deepEqual(ALL_ROSTER_IDS, [...ROSTER_IDS, ...CASTE_IDS]);
});

for (const x of LOT2_CASTES) {
  test("caste " + x.id + " : naît, agit selon son archétype, se sauvegarde, se dessine en BLOCKOUT", () => {
    const s = archive(5);
    const e = addEnemy(s, x.id, s.p.x + 90, s.p.y);
    assert.ok(e, "apparition refusée");
    assert.deepEqual([e.type, e.hp, e.r, e.speed, e.damage, e.archetype], [x.id, x.hp, x.r, x.speed, x.damage, x.archetype]);
    s.p.reload = 1e9; // le Marine ne tire pas : seul le comportement de la caste joue
    const hp0 = s.p.hp, d0 = Math.hypot(e.x - s.p.x, e.y - s.p.y);
    let hurt = false, moved = false, shots = 0;
    for (let i = 0; i < 600 && !(hurt && moved); i++) {
      step(s);
      if (s.p.hp < hp0) hurt = true;
      if (Math.abs(Math.hypot(e.x - s.p.x, e.y - s.p.y) - d0) > 4) moved = true;
      shots = Math.max(shots, s.enemyShots?.length ?? 0);
      if (s.state === "upgrade") { s.state = "run"; s.offers = []; }
      if (s.state !== "run") break;
    }
    assert.ok(hurt, x.id + " n'a jamais touché le Marine en 10 s");
    if (x.archetype !== "ranged") assert.ok(moved, x.id + " n'a pas bougé");
    const back = restoreRun(serializeRun(s));
    assert.equal(serializeRun(back), serializeRun(s), "relecture à l'identique");
    assert.ok(s.state === "dead" || back.enemies.some(k => k.type === x.id));
    const {ctx, calls} = recorder();
    drawFranchiseEnemy(ctx, {...e, x: 0, y: 0}, s.p, s.tick);
    assert.ok(calls.includes("fill") && !calls.includes("drawImage"), x.id + " : dessin par formes, sans image");
  });
}

test("castes de film : seulement dans la Survie de leur film, tard, sans changer les tirages antérieurs", () => {
  for (const [film, extras] of Object.entries(LOT2_FILM_HORDE)) {
    const mission = Object.keys(FILM_SURVIVALS).find(id => FILM_SURVIVALS[id].film === film);
    assert.ok(mission, film);
    for (const h of extras) {
      assert.equal(LOT2_CASTE_BY_ID[h.type].source, film);
      assert.deepEqual(FILM_SURVIVALS[mission].horde.at(-1), h, "en fin de composition");
      assert.ok(filmTypes(mission).has(h.type));
      const at = sec => { const out = new Set(); for (let k = 0; k < 2000; k++) out.add(filmType(mission, sec, k / 2000, 0, 99)); return out; };
      assert.ok(!at(h.from - 1).has(h.type) && at(h.from).has(h.type), h.type);
    }
  }
  for (const [id, m] of Object.entries(FILM_SURVIVALS))
    for (const h of m.horde) if (isLot2Caste(h.type)) assert.equal(LOT2_CASTE_BY_ID[h.type].source, m.film, id);
});

test("Archives : bande propre du second tirage, après 5 min, toutes les castes tirables, rien d'autre ne change", () => {
  assert.ok(LOT2_ARCHIVE.bandFrom >= .04 + CASTE_ARCHIVE.share && LOT2_ARCHIVE.bandTo <= FACTION_ENCOUNTER.from, "bande libre");
  const seen = new Set(), N = 4000; let n = 0;
  for (let i = 0; i < N; i++) {
    const roll = (i % 80) / 80, band = Math.floor(i / 80) / 50;
    assert.equal(lot2ArchiveType("mission_salvage", roll, band, LOT2_ARCHIVE.from - 1), null);
    assert.equal(lot2ArchiveType("mission_extract", roll, band, 900), null);
    const t = lot2ArchiveType("mission_salvage", roll, band, LOT2_ARCHIVE.from);
    if (t) { n++; seen.add(t); assert.ok(band >= LOT2_ARCHIVE.bandFrom && band < LOT2_ARCHIVE.bandTo); }
    assert.ok(!isLot2Caste(archiveRosterType(roll, band, 900)), "le tirage du registre n'est pas modifié");
  }
  assert.deepEqual([...seen].sort(), [...LOT2_CASTE_IDS].sort());
  assert.ok(Math.abs(n / N - (LOT2_ARCHIVE.bandTo - LOT2_ARCHIVE.bandFrom)) < .02);
});

test("Archives, partie réelle : aucune caste du lot avant 5 min, au moins une ensuite, sauvegarde relue", () => {
  const s = create(21, "weapon_m41a", "mission_salvage");
  const before = new Set(), after = new Set();
  while (s.tick < 420 * TICK && s.state !== "dead" && s.state !== "won") {
    step(s); keep(s);
    for (const e of s.enemies) if (isLot2Caste(e.type)) (s.tick < LOT2_ARCHIVE.from * TICK ? before : after).add(e.type);
  }
  assert.equal(before.size, 0);
  assert.ok(after.size >= 1, "aucune caste du lot en 2 min d'Archives");
  // La limite de types de stats.kinds (save.mjs) est traitée hors de ce lot : on ne relit ici que les contacts.
  const doc = JSON.parse(serializeRun(s));
  assert.ok(doc.run.enemies.every(e => typeof e.type === "string"));
});

// ---- B. Armes -------------------------------------------------------------------------------------
test("armes : 6 à 10 entrées neuves, une source, motif existant, règle d'époque du premier lot", () => {
  assert.ok(LOT2_ARMES_IDS.length >= 6 && LOT2_ARMES_IDS.length <= 10, String(LOT2_ARMES_IDS.length));
  assert.deepEqual(LOT2_ERA_RULE, {year: ANNEE_MARINES, hadleySources: [...SOURCES_HADLEY]});
  for (const id of LOT2_ARMES_IDS) {
    const d = LOT2_ARMES_DEFS[id];
    assert.ok(!Object.hasOwn(NEW_WEAPON_DEFS, id) && !Object.hasOwn(ARMES_V142_DEFS, id), id + " déjà présent");
    assert.equal(WEAPON_DEFS[id], d); assert.deepEqual(WEAPON_SOURCES[id], [d.source]);
    assert.equal(d.canon, canonOf(d.source)); assert.equal(d.visual, "BLOCKOUT");
    assert.ok(["pierce", "burst", "rocket"].includes(d.pattern), id + " : motif existant");
    assert.ok(Object.values(ARMES_V142_DEFS).concat(Object.values(NEW_WEAPON_DEFS)).some(o => o.pattern === d.pattern));
    assert.ok(Object.values(WEAPON_DEFS).some(o => o !== d && o.passive === d.passive), id + " : passif existant");
    assert.ok(LOT2_ARMES_BLOCKOUT[id] && d.evolution && Number.isInteger(d.era));
    // Règle d'époque : Hadley (cadres « Le film » / « Avant ») n'admet que 2179 et la sphère du film.
    const hadley = d.era === 2179 && SOURCES_HADLEY.includes(d.source);
    for (const m of ["mission_survival", "mission_extract", "mission_hunt_lv426", "mission_queen_operation"]) {
      assert.equal(lot2ArmeAdmise(m, id), hadley, id + " @ " + m);
      assert.equal(weaponAllowedIn(m, id), hadley, id + " @ " + m);
    }
    assert.equal(weaponAllowedIn("mission_salvage", id), true, id + " : Archives (Simulation)");
    for (const m of Object.keys(FILM_SURVIVALS)) assert.equal(weaponAllowedIn(m, id), false, id + " hors de son œuvre @ " + m);
    for (const m of CLOSED_MISSIONS_ALL) assert.equal(lot2ArmeAdmise(m, id), true, "cadre Simulation");
  }
  assert.equal(lot2ArmeAdmise("mission_survival", "weapon_m41a"), true, "les autres armes ne sont pas concernées");
  assert.ok(Object.keys(ARMES_V142_DEFS).every(id => armeAdmiseParEpoque("mission_survival", id) === (ARMES_V142_DEFS[id].era === 2179 && SOURCES_HADLEY.includes(ARMES_V142_DEFS[id].source))), "même règle que le premier lot");
  assert.deepEqual(lot2MenuOptions().map(o => o.id), LOT2_ARMES_IDS);
  assert.ok(lot2MenuOptions().every(o => /BLOCKOUT/.test(o.label)));
});

for (const id of LOT2_ARMES_IDS) {
  test("arme " + id + " : équipée, tire selon son motif, blesse, se sauvegarde, se trace en BLOCKOUT", () => {
    const d = LOT2_ARMES_DEFS[id], s = archive(9, id);
    assert.equal(s.weaponId, id);
    const e = addEnemy(s, "warrior", s.p.x + 110, s.p.y);
    e.hp = 1e6; e.speed = 0;
    const hp0 = e.hp; let fired = 0, most = 0, pierced = 0;
    for (let i = 0; i < 400; i++) {
      step(s); keep(s);
      const mine = s.bullets.filter(b => b.sourceWeapon === id);
      most = Math.max(most, mine.length); if (mine.length) fired++;
      if (d.pattern === "rocket" && mine.length) assert.ok(mine.every(b => b.kind === "grenade" && b.blast >= d.blast));
      for (const b of mine) pierced = Math.max(pierced, b.pierce ?? 0);
    }
    assert.ok(fired > 0, id + " n'a pas tiré");
    if (d.pattern === "burst") assert.ok(most >= d.burst, id + " : rafale de " + d.burst);
    if (d.pattern === "pierce") assert.ok(pierced >= d.pierce, id + " : perforation de " + d.pierce);
    assert.ok(e.hp < hp0, id + " n'a pas blessé la cible");
    const back = restoreRun(serializeRun(s));
    assert.equal(back.weaponId, id); assert.equal(serializeRun(back), serializeRun(s));
    const {ctx, calls} = recorder();
    assert.equal(drawLot2Arme(ctx, s), true);
    assert.ok(calls.filter(c => c === "fill").length >= 20 && !calls.includes("drawImage"), id + " : profil à plusieurs pièces");
    assert.equal(drawLot2Arme(ctx, {weaponId: "weapon_m41a", p: s.p}), false);
  });
}

// ---- C. Quatrième carte fermée ----------------------------------------------------------------------
test("carte de la navette : fusionnée aux cartes fermées sans toucher la liste du premier lot", () => {
  assert.deepEqual(LOT2_CARTE_IDS, [LOT2_CARTE]);
  assert.equal(CLOSED_MISSIONS.length, 3);
  assert.deepEqual(CLOSED_MISSIONS_ALL, [...CLOSED_MISSIONS, LOT2_CARTE]);
  const def = CLOSED_MAPS[LOT2_CARTE];
  assert.equal(def, LOT2_CARTES[LOT2_CARTE]);
  assert.ok(isClosedMap(LOT2_CARTE) && MISSION_DEFS[LOT2_CARTE].label === def.label && MISSION_DEFS[LOT2_CARTE].starter === def.starter);
  assert.equal(def.source, "F79");
  assert.ok(WEAPON_SOURCES[def.starter].includes("F79"), "arme de départ de l'époque du lieu");
  assert.equal(create(1, "weapon_m56", LOT2_CARTE).weaponId, def.starter, "l'arme de départ est imposée");
  // Un type du socle (sans source propre, comme sur les cartes du premier lot) est admis ; un type de la franchise doit être F79.
  for (const h of def.horde) assert.equal(ROSTER_BY_ID[h.type]?.source ?? "F79", "F79", h.type + " hors époque");
  assert.equal(def.horde[0].from, 0); assert.equal(closedType(LOT2_CARTE, 0, .999), def.horde[0].type);
  assert.deepEqual([...new Set(Array.from({length: 200}, (_, i) => closedType(LOT2_CARTE, 600, i / 200)))].sort(), def.horde.map(h => h.type).sort());
  assert.ok(CLOSED_PALETTES[def.palette]);
});

test("carte de la navette : plan borné, tout point utile accessible, sas fermés dans l'ordre", () => {
  const id = LOT2_CARTE, def = CLOSED_MAPS[id], open = closedGrid(id, def.objectives.length);
  assert.equal(open.length, COLS * ROWS);
  for (let x = 0; x < COLS; x++) assert.ok(!open[x] && !open[(ROWS - 1) * COLS + x]);
  for (let y = 0; y < ROWS; y++) assert.ok(!open[y * COLS] && !open[y * COLS + COLS - 1]);
  const areas = def.zones.map(z => z.rect[2] * z.rect[3]);
  assert.ok(def.zones.length >= 5 && Math.max(...areas) >= 3 * Math.min(...areas));
  const nav = field(open, cellOf(def.start));
  for (const p of [def.exit, ...def.objectives.map(o => o.point), ...def.mouths]) {
    assert.ok(nav[cellOf(p)] >= 0, "point inaccessible"); assert.ok(fits(open, p.x, p.y, 12), "point dans un mur");
  }
  for (let i = 0; i < open.length; i++) assert.ok(!open[i] || nav[i] >= 0, "sol isolé");
  assert.equal(def.objectives.length, 3); assert.equal(def.seals.length, 2);
  def.objectives.forEach((o, i) => {
    const at = field(closedGrid(id, i), cellOf(def.start));
    assert.ok(at[cellOf(o.point)] >= 0, "objectif " + i + " injoignable");
    if (i < def.seals.length) assert.ok(at[cellOf(def.objectives[i + 1].point)] < 0, "sas " + i + " contourné");
  });
  assert.ok(field(closedGrid(id, 0), cellOf(def.start))[cellOf(def.exit)] < 0, "extraction ouverte au départ");
  assert.ok(Math.hypot(def.exit.x - def.objectives.at(-1).point.x, def.exit.y - def.objectives.at(-1).point.y) > 80);
  const s = create(7, undefined, id);
  assert.deepEqual(s.closed, {step: 0, holdUntil: 0}); assert.deepEqual({x: s.p.x, y: s.p.y}, {...def.start});
  assert.equal(canExtract(s), false); assert.match(closedInstruction(s), /Objectif 1\/3/); assert.equal(closedObjective(s), def.objectives[0].label);
});

test("carte de la navette, pilote scripté (graine de référence) : trois balises tenues, élites, chef neutralisé, extraction", () => {
  const def = CLOSED_MAPS[LOT2_CARTE], a = playLot2Map(LOT2_PILOT.seed);
  assert.equal(a.state, "won", JSON.stringify({...a, run: undefined}));
  assert.equal(a.step, 3);
  assert.ok(a.bossDefeated && a.minHp > 0 && a.kills > 0 && a.elites >= 1 && a.peakEnemies <= CLOSED.enemyCap);
  assert.equal(a.weaponId, def.starter);
  const allowed = new Set([...def.horde.map(h => h.type), "elite"]);
  for (const type of a.seenTypes) assert.ok(allowed.has(type), "contact hors époque " + type);
  assert.ok(Math.hypot(a.run.p.x - def.exit.x, a.run.p.y - def.exit.y) < 40, "gagné sur le point d'extraction");
  assert.deepEqual({...playLot2Map(LOT2_PILOT.seed), run: null}, {...a, run: null}, "même graine, même partie");
  assert.equal(data.cartes[0].pilot.seed, LOT2_PILOT.seed);
  assert.deepEqual(data.cartes[0].pilot.reference, {state: a.state, seconds: a.seconds, kills: a.kills, level: a.level, minHp: a.minHp,
    elites: a.elites, bossDefeated: a.bossDefeated, seenTypes: a.seenTypes});
});

test("carte de la navette : reprise sur sauvegarde toutes les 20 s, même fin que la partie continue", () => {
  const direct = playLot2Map(LOT2_PILOT.seed);
  let saves = 0;
  const resumed = playLot2Map(LOT2_PILOT.seed, {onTick: s => {
    if (s.tick % 1200 !== 0 || s.state === "dead") return s;
    saves++;
    const text = serializeRun(s), back = restoreRun(text);
    assert.equal(serializeRun(back), text, "relecture à l'identique");
    return back;
  }});
  assert.ok(saves >= 6);
  assert.deepEqual({...resumed, run: null}, {...direct, run: null});
  assert.equal(restoreRun(serializeRun(resumed.run)).state, "won");
});

test("carte de la navette : cadre « Simulation », menus, briefing et rendu BLOCKOUT branchés", () => {
  const index = read("./index.html"), accueil = read("./accueil.html"), id = LOT2_CARTE;
  assert.equal(missionFrame({mission: id}), FRAMES.simulation);
  assert.equal(frameBanner(missionFrame({mission: id}), id), "Simulation");
  assert.ok(index.includes('<option value="' + id + '">') && accueil.includes('href="./index.html?contrat=' + id + '"'));
  const brief = index.slice(index.indexOf('data-briefing="' + id + '"')).split("</p>")[0];
  assert.match(brief, /Simulation/); assert.match(brief, /BLOCKOUT/); assert.match(brief, /non fidèle/);
  for (const o of CLOSED_MAPS[id].objectives) assert.ok(brief.includes(o.hold / 60 + " s"));
  const c = data.cartes[0];
  assert.equal(c.fidelity, "ADAPTED"); assert.equal(c.faithful, false); assert.equal(c.frame, "simulation");
  assert.equal(c.placeCanon, "canon_film"); assert.equal(c.scenarioCanon, "ori"); assert.equal(c.layoutCanon, "ori");
  const {ctx, calls, texts} = recorder(), s = create(7, undefined, id);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawClosedTile(ctx, s.grid, COLS, x, y, id);
  s.closed.holdUntil = s.tick + 600;
  drawClosedMap(ctx, s);
  for (const z of CLOSED_MAPS[id].zones) assert.ok(texts.includes(z.label));
  assert.ok(texts.some(t => /BLOCKOUT/.test(t)) && calls.includes("fillRect") && !calls.includes("drawImage"));
});
