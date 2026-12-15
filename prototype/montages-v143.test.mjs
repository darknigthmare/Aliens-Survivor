// Montages de terrain v1.43 : union de deux armes en une, qui libère un emplacement d'arme.
// Chaque recette du registre data/gameplay-montages.v143.json est exercée par la boucle de ce fichier.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, addEnemy, equipWeapon, openSurvivalChest, eligibleEvolutions, upgradeOffers, WEAPON_DEFS, SLOT_CAP} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {WEAPON_SOURCES} from "./franchise-arsenal.mjs";
import {MONTAGES, MONTAGE_IDS, MONTAGE_BY_ID, MONTAGE_RANK, montagesTenus, montageTient, montagesAdmissibles, appliquerMontage,
  etiquettesMontages, montagesValides, montagesRegistry} from "./montages-v143.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/gameplay-montages.v143.json", import.meta.url), "utf8"));
const MISSION = "mission_salvage";
const quiet = s => { s.nextSpawn = 1e9; return s; };
// Partie où les deux armes de la recette sont tenues ; `primary` choisit laquelle est l'arme principale.
const held = (recipe, primary = 0, rank = MONTAGE_RANK) => {
  const s = quiet(create(5, recipe.parts[primary], MISSION));
  assert.ok(equipWeapon(s, recipe.parts[1 - primary]), "arme secondaire refusée");
  s.p.rank = rank; s.supportWeapons[0].rank = rank;
  return s;
};
const chest = (s, kind = "elite") => { s.chests.push({x: s.p.x + 12, y: s.p.y, kind}); return openSurvivalChest(s, s.chests.length - 1); };

test("registre des montages : identique au code, créations originales provisoires, aucune désignation militaire", () => {
  assert.deepEqual(data, JSON.parse(JSON.stringify(montagesRegistry())));
  assert.ok(MONTAGES.length >= 2 && MONTAGES.length <= 3);
  assert.equal(new Set(MONTAGE_IDS).size, MONTAGES.length);
  assert.equal(MONTAGE_RANK, 8);
  assert.equal(data.productionReady, false); assert.equal(data.provisional, true);
  const used = new Set();
  for (const x of MONTAGES) {
    assert.match(x.id, /^montage_[a-z_]+$/);
    assert.ok(x.name.startsWith("Montage de terrain : "), x.id);
    assert.doesNotMatch(x.name, /\d|\b[A-Z]{2,}\b/, x.id + " : désignation de modèle interdite");
    assert.equal(x.status, "ORI_GAMEPLAY"); assert.equal(x.canon, "ori"); assert.equal(x.provisional, true);
    assert.equal(x.parts.length, 2); assert.notEqual(x.parts[0], x.parts[1]);
    for (const id of x.parts) {
      assert.ok(Object.hasOwn(WEAPON_DEFS, id), id + " absente de WEAPON_DEFS");
      assert.ok(WEAPON_SOURCES[id].includes(x.source), id + " : même œuvre et même sphère attendues");
      assert.ok(!used.has(id), id + " dans deux recettes"); used.add(id);
    }
  }
});

for (const recipe of MONTAGES) for (const primary of [0, 1]) {
  test(recipe.id + " (arme principale : " + recipe.parts[primary] + ") : coffre, emplacement libéré, l'arme montée tire encore, sauvegarde", () => {
    const s = held(recipe, primary);
    assert.deepEqual(eligibleEvolutions(s), [], "aucune évolution admissible dans ce montage d'essai");
    assert.deepEqual(montagesAdmissibles(s), [recipe.id]);
    assert.ok(!Object.hasOwn(s, "montages"), "aucun champ avant le premier montage");
    const rng = s.rng, mounted = recipe.parts[1 - primary];
    assert.equal(chest(s), true);
    assert.equal(s.rng, rng, "aucun tirage aléatoire");
    assert.equal(s.state, "run"); assert.equal(s.chests.length, 0);
    assert.equal(s.supportWeapons.length, 0, "emplacement libéré");
    assert.deepEqual(montagesTenus(s).map(x => [x.weaponId, x.montage, x.rank]), [[mounted, recipe.id, 8]]);
    assert.ok(montageTient(s, mounted)); assert.ok(!montageTient(s, recipe.parts[primary]));
    assert.deepEqual(etiquettesMontages(s), [recipe.name]);
    assert.ok(s.events.some(ev => ev.text.startsWith(recipe.name)));
    assert.deepEqual(montagesAdmissibles(s), [], "un montage ne se refait pas");
    // L'arme montée ne peut plus être équipée ni proposée ; l'emplacement libéré accueille une autre arme.
    assert.equal(equipWeapon(s, mounted), false);
    for (let i = 0; i < 30; i++) assert.ok(!upgradeOffers(s).includes("equip:" + mounted));
    assert.equal(equipWeapon(s, "weapon_flare"), true);
    assert.equal(s.supportWeapons.length, 1);
    // L'arme montée tire encore : une cible immobile à portée perd des points de vie par elle seule.
    s.p.reload = 1e9; s.supportWeapons[0].reload = 1e9;
    const range = Math.min(60, WEAPON_DEFS[mounted].range * .5), e = addEnemy(s, "warrior", s.p.x + range, s.p.y);
    assert.ok(e); e.hp = 1e6; e.speed = 0; e.damage = 0;
    const slot = montagesTenus(s)[0], before = {...slot};
    for (let i = 0; i < 400 && e.hp === 1e6; i++) { step(s); s.p.hp = s.p.maxHp; s.p.reload = 1e9; s.supportWeapons[0].reload = 1e9; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } }
    assert.ok(e.hp < 1e6, mounted + " montée n'a pas touché la cible");
    assert.notDeepEqual({...slot}, before);
    // Sauvegarde : aller et retour exact ; l'arme montée reprise tire toujours.
    const back = restoreRun(serializeRun(s));
    assert.equal(serializeRun(back), serializeRun(s)); assert.deepEqual(back.montages, s.montages);
  });
}

test("montage : il faut les deux armes au rang maximum et un coffre ; sinon le coffre donne des rangs comme avant", () => {
  const recipe = MONTAGES[0], low = held(recipe, 0, 7);
  assert.deepEqual(montagesAdmissibles(low), []); assert.equal(appliquerMontage(low), null);
  assert.equal(chest(low), true);
  assert.ok(!Object.hasOwn(low, "montages")); assert.equal(low.supportWeapons.length, 1);
  assert.ok(low.p.rank + low.supportWeapons[0].rank > 14, "rangs de coffre reçus");
  const half = held(recipe, 0); half.supportWeapons[0].rank = 7;
  assert.deepEqual(montagesAdmissibles(half), []);
  const lone = quiet(create(5, recipe.parts[0], MISSION)); lone.p.rank = 8;
  assert.deepEqual(montagesAdmissibles(lone), [], "une seule des deux armes");
  // Sans coffre, rien ne se monte : cent pas de jeu ne changent pas les emplacements.
  const idle = held(recipe); idle.p.reload = 1e9;
  for (let i = 0; i < 100; i++) step(idle);
  assert.ok(!Object.hasOwn(idle, "montages")); assert.equal(idle.supportWeapons.length, 1);
});

test("montage : une évolution admissible passe avant ; le montage vient au coffre suivant", () => {
  const recipe = MONTAGES[0], s = held(recipe);
  s.p.cadence = 3; // passif de l'arme principale au rang 3 : son évolution devient admissible
  assert.deepEqual(eligibleEvolutions(s), [recipe.parts[0]]);
  assert.equal(chest(s), true);
  assert.equal(s.evolved, true); assert.ok(!Object.hasOwn(s, "montages"));
  assert.equal(chest(s), true);
  assert.deepEqual(montagesTenus(s).map(x => x.montage), [recipe.id]);
});

test("montage : SLOT_CAP inchangé, l'emplacement libéré se remplit jusqu'au plafond", () => {
  const recipe = MONTAGES[0], s = held(recipe);
  for (const id of ["weapon_pistol", "weapon_flare", "weapon_mines", "weapon_grenades"]) assert.ok(equipWeapon(s, id));
  assert.equal(1 + s.supportWeapons.length, SLOT_CAP);
  assert.equal(equipWeapon(s, "weapon_m56"), false, "plein avant le montage");
  assert.equal(chest(s), true);
  assert.equal(1 + s.supportWeapons.length, SLOT_CAP - 1);
  assert.equal(equipWeapon(s, "weapon_m56"), true, "l'emplacement libéré accueille une arme");
  assert.equal(equipWeapon(s, "weapon_sentry"), false, "plafond toujours appliqué");
  assert.equal(serializeRun(restoreRun(serializeRun(s))), serializeRun(s));
});

test("montage, sauvegarde : ancienne sauvegarde sans le champ lisible, document falsifié refusé", () => {
  const recipe = MONTAGES[0], plain = held(recipe);
  const old = restoreRun(serializeRun(plain));
  assert.ok(!Object.hasOwn(old, "montages"), "une partie sans montage n'a pas le champ");
  const s = held(recipe); chest(s);
  const doc = JSON.parse(serializeRun(s));
  assert.ok(montagesValides(doc.run, () => doc.run.montages[0].mag));
  const bad = change => { const d = structuredClone(doc); change(d.run); assert.throws(() => restoreRun(JSON.stringify(d)), /montages de terrain/); };
  bad(r => { r.montages = []; });
  bad(r => { r.montages[0].montage = "montage_inconnu"; });
  bad(r => { r.montages[0].weaponId = "weapon_m56"; });
  bad(r => { r.montages[0].rank = 7; });
  bad(r => { r.montages[0].extra = 1; });
  bad(r => { r.montages[0].aimLock = {id: 1e9, until: 0}; });
  bad(r => { r.montages[0].ammo = r.montages[0].mag + 1; });
  bad(r => { r.montages.push({...r.montages[0]}); });
  bad(r => { r.p.rank = 7; });                                   // hôte redescendue
  bad(r => { r.montages[0].montage = MONTAGE_IDS[1]; });         // recette d'autres armes
  assert.ok(MONTAGE_BY_ID[MONTAGE_IDS[1]]);
});
