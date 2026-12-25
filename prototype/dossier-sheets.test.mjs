// v1.26 (BL-COH-34, BL-COH-06c) : fiches de Dossiers et Dossiers de lieux.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create, step, WEAPON_DEFS, MISSION_DEFS} from "./core.mjs";
import {runDossiers, newProfile, recordPlaceDossiers, validProfile, DOSSIER_CAP} from "./meta.mjs";
import {ROSTER, ROSTER_IDS, FILM_MISSIONS} from "./franchise-roster.mjs";
import {NEW_WEAPON_DEFS} from "./franchise-arsenal.mjs";
import {reachableDossiers, dossierSheet, CANON_CLASSES, WORLD_ZONES, WORLD_PLACES, worldDossier, zoneDossier} from "./dossier-sheets.mjs";
import {hadley} from "./world-hadley.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {starterWeapon} from "./survival.mjs";
import {ENDLESS_MISSION} from "./endless.mjs";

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
    assert.equal(f.visualReview, "not_assessed");
    assert.equal(f.gameplayStatus, "adapted_gameplay");
    if (id.startsWith("place:")) assert.equal(f.layout, "ori", id);
  }
  for (const id of ROSTER_IDS) assert.ok(dossierSheet("enemy:" + id), id);
  for (const id of Object.keys(WEAPON_DEFS)) assert.ok(dossierSheet("weapon:" + id) && dossierSheet("evolution:" + id), id);
  for (const id of Object.keys(MISSION_DEFS)) {
    if (id === ENDLESS_MISSION) continue; // Infini ne décerne que du score, aucun Dossier.
    // v1.42 (BL-LORE-23) : cartes fermées sans fiche pour l'instant ; les décomptes v1.26 à v1.31 sont verrouillés.
    if (id.startsWith("mission_carte_")) { assert.equal(dossierSheet("place:" + id), null, id); continue; }
    assert.ok(dossierSheet("place:" + id), id);
  }
  assert.equal(dossierSheet("place:" + ENDLESS_MISSION), null);
  assert.ok(!ids.includes("place:" + ENDLESS_MISSION));
  assert.equal(dossierSheet("evolution:weapon_m41a").canon, "ori");
  assert.equal(dossierSheet("enemy:fr_big_chap").canon, "canon_film");
});

test("la source du lieu de la Betty reste distincte de la horde et les Archives restent une simulation", () => {
  const betty = dossierSheet("place:mission_betty_route");
  assert.equal(betty.source, "F97");
  assert.equal(betty.encounterSource, "F86");
  assert.match(betty.text, /mélange ne représente pas une scène/);
  const archives = dossierSheet("place:mission_salvage");
  assert.equal(archives.canon, "ori");
  assert.match(archives.text, /mélange de continuités/);
});

test("les sources du registre gardent leur incertitude et les copies originales ne deviennent pas filmiques", () => {
  for (const r of ROSTER) {
    const f = dossierSheet("enemy:" + r.id);
    assert.match(f.text, /ne décrivent pas une scène/);
    if (r.source === "ORI") assert.equal(f.sourceStatus, "original", r.id);
    else assert.equal(f.sourceStatus, r.sourceStatus, r.id);
    if (r.source === "G21") assert.equal(f.sourceLabel, "Aliens: Fireteam Elite (2021)");
  }
  for (const [id, w] of Object.entries(NEW_WEAPON_DEFS)) {
    const f = dossierSheet("weapon:" + id);
    assert.equal(f.sourceStatus, w.sourceStatus, id);
    if (w.sourceStatus === "to_verify") assert.match(f.text, /Attribution à vérifier/, id);
    assert.match(f.text, /adaptations de jeu/, id);
  }
  assert.match(dossierSheet("enemy:fr_praetorian").text, /Attribution à vérifier/);
});

test("la revue documentaire v1.27 trace ses corrections sans certification de références primaires ni d'art", () => {
  const review = JSON.parse(readFileSync(new URL("../data/dossier-review.v127.json", import.meta.url), "utf8"));
  assert.equal(review.status, "partial_documentary_review");
  assert.equal(review.certifiedVisualAssets, 0);
  assert.ok(review.corrections.length >= 5);
  for (const c of review.corrections) {
    assert.ok(c.evidence.length > 0 && c.scope.length > 0 && c.finding);
    for (const id of c.scope) {
      assert.ok(dossierSheet(id), id);
      assert.equal(dossierSheet(id).review, "à revoir", id);
    }
  }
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
