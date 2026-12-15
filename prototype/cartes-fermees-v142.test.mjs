// Cartes fermées v1.42 (BL-LORE-23) : structure des cartes, pilote scripté, sauvegarde et branchement.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, canExtract, MISSION_DEFS, field, fits, toggleDoor, TILE, COLS, ROWS} from "./core.mjs";
import {CLOSED_MAPS, CLOSED_MISSIONS, CLOSED, isClosedMap, closedGrid, closedType, closedReady, closedInstruction, closedObjective, validClosedState} from "./cartes-fermees-v142.mjs";
import {playClosedMap} from "./cartes-fermees-v142-pilote.mjs";
import {CLOSED_ART_STATUS, CLOSED_PALETTES, drawClosedTile, drawClosedMap} from "./cartes-fermees-v142-art.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {missionFrame, frameBanner, FRAMES} from "./mission-frame.mjs";
import {ROSTER_BY_ID, ROSTER_PREFIX} from "./franchise-roster.mjs";
import {WEAPON_SOURCES} from "./franchise-arsenal.mjs";

const read = name => fs.readFileSync(new URL(name, import.meta.url), "utf8");
const registry = JSON.parse(read("../data/content-cartes-fermees.v142.json"));
const cellOf = p => Math.floor(p.y / TILE) * COLS + Math.floor(p.x / TILE);
const SEED = 7;

test("trois cartes fermées, chacune déclarée dans MISSION_DEFS avec l'arme de l'époque du lieu", () => {
  assert.equal(CLOSED_MISSIONS.length, 3);
  for (const id of CLOSED_MISSIONS) {
    const def = CLOSED_MAPS[id];
    assert.ok(isClosedMap(id) && MISSION_DEFS[id].label === def.label && MISSION_DEFS[id].starter === def.starter);
    assert.ok(WEAPON_SOURCES[def.starter].includes(def.source), id + " : arme de départ hors de l'œuvre");
    assert.equal(create(1, "weapon_m56", id).weaponId, def.starter, "l'arme de départ est imposée");
  }
  assert.ok(!isClosedMap("mission_betty_route") && !isClosedMap(null));
});

test("plan : salles de tailles variées, tout point utile accessible, sas fermés dans l'ordre", () => {
  for (const id of CLOSED_MISSIONS) {
    const def = CLOSED_MAPS[id], open = closedGrid(id, def.objectives.length);
    assert.equal(open.length, COLS * ROWS);
    for (let x = 0; x < COLS; x++) assert.ok(!open[x] && !open[(ROWS - 1) * COLS + x], id + " : bord ouvert");
    for (let y = 0; y < ROWS; y++) assert.ok(!open[y * COLS] && !open[y * COLS + COLS - 1], id + " : bord ouvert");
    const areas = def.zones.map(z => z.rect[2] * z.rect[3]);
    assert.ok(def.zones.length >= 5 && Math.max(...areas) >= 3 * Math.min(...areas), id + " : salles de tailles variées");
    const nav = field(open, cellOf(def.start));
    for (const p of [def.exit, ...def.objectives.map(o => o.point), ...def.mouths]) {
      assert.ok(nav[cellOf(p)] >= 0, id + " : point inaccessible");
      assert.ok(fits(open, p.x, p.y, 12), id + " : point dans un mur");
    }
    assert.ok(fits(open, def.start.x, def.start.y, 10));
    // Carte ouverte : aucune case de sol isolée.
    for (let i = 0; i < open.length; i++) assert.ok(!open[i] || nav[i] >= 0, id + " : sol isolé");
    // Chaque objectif est joignable à son étape ; le suivant et l'extraction sont derrière un sas.
    def.objectives.forEach((o, i) => {
      const at = field(closedGrid(id, i), cellOf(def.start));
      assert.ok(at[cellOf(o.point)] >= 0, id + " : objectif " + i + " injoignable");
      if (i < def.seals.length) assert.ok(at[cellOf(def.objectives[i + 1].point)] < 0, id + " : sas " + i + " contourné");
    });
    assert.ok(field(closedGrid(id, 0), cellOf(def.start))[cellOf(def.exit)] < 0, id + " : extraction ouverte au départ");
    assert.ok(Math.hypot(def.exit.x - def.objectives.at(-1).point.x, def.exit.y - def.objectives.at(-1).point.y) > 80);
  }
});

test("horde : seuls des types de l'œuvre du lieu, tirés selon leur poids", () => {
  const sphere = {F86: new Set(["warrior", "hugger"]), F92: new Set(), F97: new Set(["hugger"])};
  for (const id of CLOSED_MISSIONS) {
    const def = CLOSED_MAPS[id];
    for (const h of def.horde) {
      const roster = h.type.startsWith(ROSTER_PREFIX) ? ROSTER_BY_ID[h.type] : null;
      assert.ok(roster ? roster.source === def.source : sphere[def.source].has(h.type), id + " : " + h.type + " hors époque");
    }
    assert.equal(def.horde[0].from, 0);
    assert.equal(closedType(id, 0, .999), def.horde[0].type);
    const late = new Set(Array.from({length: 200}, (_, i) => closedType(id, 600, i / 200)));
    assert.deepEqual([...late].sort(), def.horde.map(h => h.type).sort());
  }
});

test("départ : état propre, sas inertes, extraction fermée, consigne affichée", () => {
  for (const id of CLOSED_MISSIONS) {
    const s = create(SEED, undefined, id), def = CLOSED_MAPS[id];
    assert.deepEqual(s.closed, {step: 0, holdUntil: 0});
    assert.deepEqual({x: s.p.x, y: s.p.y}, {...def.start});
    assert.deepEqual(s.exit, {...def.exit});
    assert.equal(canExtract(s), false);
    assert.equal(toggleDoor(s, "hangar_bulkhead"), false);
    assert.match(closedInstruction(s), /Objectif 1\/3/);
    assert.equal(closedObjective(s), def.objectives[0].label);
    assert.equal(create(SEED, undefined, "mission_extract").closed, undefined, "aucun champ ajouté aux autres contrats");
  }
});

test("un maintien se lance à la balise, ouvre le sas à son terme et n'ouvre pas l'extraction sans chef", () => {
  const id = "mission_carte_sulaco", def = CLOSED_MAPS[id], s = create(SEED, undefined, id);
  s.p.hp = s.p.maxHp = 1e9;
  step(s, {interact: true});
  assert.equal(s.closed.holdUntil, 0, "trop loin de la balise");
  Object.assign(s.p, def.objectives[0].point);
  step(s, {interact: true});
  assert.equal(s.closed.holdUntil, s.tick + def.objectives[0].hold);
  assert.ok(s.terminal.activated);
  const sealed = cellOf({x: (def.seals[0][0] + .5) * TILE, y: (def.seals[0][1] + .5) * TILE});
  assert.equal(s.grid[sealed], 0);
  while (s.closed.step === 0 && s.tick < 60 * 60) { if (s.state === "upgrade") { s.state = "run"; s.offers = []; } step(s, {}); }
  assert.equal(s.closed.step, 1);
  assert.equal(s.grid[sealed], 1, "sas ouvert");
  s.closed.step = def.objectives.length; s.closed.holdUntil = 0;
  assert.ok(closedReady(s) && !canExtract(s));
  assert.match(closedInstruction(s), /chef/);
  s.bossSpawned = s.bossDefeated = true;
  assert.ok(canExtract(s));
});

for (const id of CLOSED_MISSIONS) {
  test("pilote scripté (graine " + SEED + ") : " + id + " lancée, tenue, chef neutralisé, extraction", () => {
    const def = CLOSED_MAPS[id], a = playClosedMap(id, SEED);
    assert.equal(a.state, "won", JSON.stringify({...a, run: undefined}));
    assert.equal(a.step, def.objectives.length);
    assert.ok(a.bossDefeated && a.minHp > 0 && a.kills > 0 && a.elites >= 1);
    assert.ok(a.peakEnemies <= CLOSED.enemyCap);
    assert.equal(a.weaponId, def.starter);
    const allowed = new Set([...def.horde.map(h => h.type), "elite"]);
    for (const type of a.seenTypes) assert.ok(allowed.has(type), id + " : contact hors époque " + type);
    assert.ok(Math.hypot(a.run.p.x - def.exit.x, a.run.p.y - def.exit.y) < 40, "gagné sur le point d'extraction");
    // Déterminisme : même graine, même partie.
    const b = playClosedMap(id, SEED);
    assert.deepEqual({...b, run: null}, {...a, run: null});
    // Le registre consigne ce résultat tel qu'il a été mesuré.
    const card = registry.cards.find(c => c.missionId === id);
    assert.deepEqual(card.pilot.reference, {state: a.state, seconds: a.seconds, kills: a.kills, level: a.level, minHp: a.minHp,
      elites: a.elites, bossDefeated: a.bossDefeated, seenTypes: a.seenTypes});
  });

  test("sauvegarde et relecture : " + id + " reprise toutes les 20 s finit comme la partie continue", () => {
    const direct = playClosedMap(id, SEED);
    let saves = 0;
    const resumed = playClosedMap(id, SEED, {onTick: s => {
      if (s.tick % 1200 !== 0 || s.state === "dead") return s;
      saves++;
      const text = serializeRun(s), back = restoreRun(text);
      assert.equal(serializeRun(back), text, "relecture à l'identique");
      return back;
    }});
    assert.ok(saves >= 6);
    assert.deepEqual({...resumed, run: null}, {...direct, run: null});
    assert.equal(restoreRun(serializeRun(resumed.run)).state, "won", "une partie gagnée se relit");
  });
}

test("sauvegarde : un état de carte incohérent est refusé", () => {
  const s = create(SEED, undefined, "mission_carte_betty");
  for (let i = 0; i < 120; i++) step(s, {});
  const doc = JSON.parse(serializeRun(s));
  const broken = mutate => { const d = structuredClone(doc); mutate(d.run); return JSON.stringify(d); };
  assert.ok(restoreRun(JSON.stringify(doc)));
  assert.throws(() => restoreRun(broken(r => { r.closed.step = 9; })));
  assert.throws(() => restoreRun(broken(r => { r.closed.holdUntil = r.tick + 999999; })));
  assert.throws(() => restoreRun(broken(r => { r.closed = null; })));
  assert.throws(() => restoreRun(broken(r => { r.closed.extra = 1; })));
  assert.throws(() => restoreRun(broken(r => { r.state = "won"; })));
  assert.throws(() => restoreRun(broken(r => { delete r.closed; })));
  assert.ok(validClosedState({missionId: "mission_extract"}) && !validClosedState({missionId: "mission_extract", closed: {step: 0, holdUntil: 0}}));
});

test("cadre « Simulation », menus et briefings branchés pour chaque carte", () => {
  const index = read("./index.html"), accueil = read("./accueil.html");
  const list = accueil.slice(accueil.indexOf('id="cartes-fermees"'), accueil.indexOf("</ul>", accueil.indexOf('id="cartes-fermees"')));
  assert.deepEqual([...list.matchAll(/contrat=(\w+)/g)].map(m => m[1]), CLOSED_MISSIONS);
  for (const id of CLOSED_MISSIONS) {
    assert.equal(missionFrame({mission: id}), FRAMES.simulation);
    assert.equal(frameBanner(missionFrame({mission: id}), id), "Simulation");
    assert.ok(index.includes('<option value="' + id + '">') && index.includes('data-briefing="' + id + '"'));
    const brief = index.slice(index.indexOf('data-briefing="' + id + '"')).split("</p>")[0];
    assert.match(brief, /Simulation/); assert.match(brief, /BLOCKOUT/); assert.match(brief, /non fidèle/);
    for (const o of CLOSED_MAPS[id].objectives) assert.ok(brief.includes(o.hold / 60 + " s"), id + " : durée de maintien du briefing");
  }
});

test("registre : chaque carte ADAPTED, non fidèle, à vérifier ; lieu de film, scénario ORI, visuel BLOCKOUT", () => {
  assert.equal(registry.version, "1.42");
  assert.deepEqual(registry.cards.map(c => c.missionId), CLOSED_MISSIONS);
  for (const c of registry.cards) {
    const def = CLOSED_MAPS[c.missionId];
    assert.equal(c.id, def.cardId); assert.equal(c.source, def.source); assert.equal(c.starterWeapon, def.starter);
    assert.equal(c.fidelity, "ADAPTED"); assert.equal(c.faithful, false); assert.equal(c.verification, "à vérifier sur l'œuvre");
    assert.equal(c.placeCanon, "canon_film"); assert.equal(c.scenarioCanon, "ori"); assert.equal(c.layoutCanon, "ori");
    assert.equal(c.frame, "simulation"); assert.equal(c.visual_status, CLOSED_ART_STATUS); assert.equal(c.rules_status, "tested");
    assert.equal(c.size.floorTiles, closedGrid(c.missionId, def.objectives.length).reduce((a, b) => a + b, 0));
    assert.deepEqual(c.objectives.map(o => [o.id, o.holdSeconds]), def.objectives.map(o => [o.id, o.hold / 60]));
  }
});

test("rendu BLOCKOUT : tuiles et décor se dessinent sans image, avec la mention affichée", () => {
  const calls = [], texts = [];
  const ctx = new Proxy({}, {get: (t, k) => k === "fillText" ? text => texts.push(text) : typeof k === "string" && !(k in t) ? () => calls.push(k) : t[k], set: (t, k, v) => (t[k] = v, true)});
  for (const id of CLOSED_MISSIONS) {
    const s = create(SEED, undefined, id);
    assert.ok(CLOSED_PALETTES[CLOSED_MAPS[id].palette]);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawClosedTile(ctx, s.grid, COLS, x, y, id);
    s.closed.holdUntil = s.tick + 600;
    drawClosedMap(ctx, s);
    for (const z of CLOSED_MAPS[id].zones) assert.ok(texts.includes(z.label));
  }
  assert.ok(texts.some(t => /BLOCKOUT/.test(t)) && calls.includes("fillRect") && !calls.includes("drawImage"));
});
