// v1.26 (BL-COH-34, BL-COH-06c) : fiches de Dossiers et Dossiers de lieux.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, WEAPON_DEFS, MISSION_DEFS} from "./core.mjs";
import {runDossiers, newProfile, recordPlaceDossiers, validProfile, DOSSIER_CAP} from "./meta.mjs";
import {ROSTER_IDS, FILM_MISSIONS} from "./franchise-roster.mjs";
import {reachableDossiers, dossierSheet, CANON_CLASSES, WORLD_ZONES, WORLD_PLACES, worldDossier, zoneDossier} from "./dossier-sheets.mjs";
import {hadley} from "./world-hadley.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {starterWeapon} from "./survival.mjs";

const RE = /^(enemy|weapon|evolution|place):[a-z0-9_:]{1,60}$/;

test("une fiche par identifiant atteignable, classée et sous le plafond du profil", () => {
  const ids = reachableDossiers();
  assert.ok(ids.length <= DOSSIER_CAP, String(ids.length));
  for (const id of ids) {
    const f = dossierSheet(id);
    assert.ok(RE.test(id), id);
    assert.ok(CANON_CLASSES.includes(f.canon), id);
    assert.ok(f.title && f.text.length > 20 && f.sourceLabel, id);
    assert.equal(f.review, "à revoir");
    if (id.startsWith("place:")) assert.equal(f.layout, "ori", id);
  }
  for (const id of ROSTER_IDS) assert.ok(dossierSheet("enemy:" + id), id);
  for (const id of Object.keys(WEAPON_DEFS)) assert.ok(dossierSheet("weapon:" + id) && dossierSheet("evolution:" + id), id);
  for (const id of Object.keys(MISSION_DEFS)) assert.ok(dossierSheet("place:" + id), id);
  assert.equal(dossierSheet("evolution:weapon_m41a").canon, "ori");
  assert.equal(dossierSheet("enemy:fr_big_chap").canon, "canon_film");
});

test("les Dossiers produits par des parties réelles ont tous une fiche", () => {
  for (const mission of ["mission_survival", "mission_salvage", ...FILM_MISSIONS]) {
    const s = create(21, starterWeapon(mission), mission);
    for (let i = 0; i < 1800 && s.state === "run"; i++) { step(s, {x: Math.cos(i / 90), y: Math.sin(i / 70)}); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run"; }
    for (const id of runDossiers(s)) assert.ok(dossierSheet(id), mission + " → " + id);
  }
});

test("Exploration libre : chaque monde et chaque zone ont une fiche ; l'enregistrement ne donne ni crédit ni déblocage", () => {
  for (const w of [hadley, ...otherWorlds]) {
    assert.ok(WORLD_PLACES[w.id], w.id);
    assert.deepEqual([...w.zones.map(z => z.id)].sort(), [...WORLD_ZONES[w.id]].sort(), w.id);
    assert.ok(dossierSheet(worldDossier(w.id)));
    for (const z of w.zones) assert.ok(dossierSheet(zoneDossier(z.id)), z.id);
  }
  assert.equal(worldDossier(hadleyHorde.id), worldDossier("hadley"));
  const p = newProfile(), before = {credits: p.credits, unlocks: [...p.unlocks], runs: p.runs};
  const got = recordPlaceDossiers(p, [worldDossier("fury161"), zoneDossier("fury-foundry"), "enemy:drone", "place:mauvais id!"]);
  assert.deepEqual(got, ["place:world:fury161", "place:zone:fury_foundry"]);
  assert.deepEqual(recordPlaceDossiers(p, [worldDossier("fury161")]), []);
  assert.deepEqual({credits: p.credits, unlocks: p.unlocks, runs: p.runs}, before);
  assert.ok(validProfile(p));
});
