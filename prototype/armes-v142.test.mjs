// Lot « Armes » v1.42 (BL-LORE-22) : registre, tir, rangs, règle d'époque, sauvegarde et tracé BLOCKOUT.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, addEnemy, equipWeapon, upgradeOffers, WEAPON_DEFS} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {weaponAllowedIn, ARCHIVE_ONLY_WEAPONS} from "./survival.mjs";
import {WEAPON_SOURCES, INCENDIARY_WEAPONS, NEW_WEAPON_DEFS} from "./franchise-arsenal.mjs";
import {PATTERN_CUES} from "./pattern-audio.mjs";
import {missionFrame} from "./mission-frame.mjs";
import {FILM_SURVIVALS} from "./franchise-roster.mjs";
import {dossierSheet, reachableDossiers} from "./dossier-sheets.mjs";
import {ARMES_V142_DEFS, ARMES_V142_IDS, ARMES_V142_SOURCES, ARMES_V142_INCENDIARY, ARMES_V142_BLOCKOUT, CODES_SOURCE_V142,
  ANNEE_MARINES, SOURCES_HADLEY, armeAdmiseParEpoque, armesV142MenuOptions, drawArmeBlockout} from "./armes-v142.mjs";

// Liste explicite : le validateur exige qu'une arme au statut « tested » figure ici.
const TESTED_IDS = [
  "weapon_combat_knife", "weapon_backup_pistol", "weapon_hand_welder", "weapon_harpoon_gun",
  "weapon_fiorina_torch", "weapon_fiorina_axe",
  "weapon_christie_sleeve_guns", "weapon_auriga_rifle", "weapon_auriga_flamethrower",
  "weapon_prometheus_carbine",
  "weapon_sevastopol_shotgun", "weapon_sevastopol_flamethrower", "weapon_maintenance_jack",
  "weapon_m39_smg", "weapon_mk221", "weapon_nsg23",
  "weapon_ocap91_volcan", "weapon_dt57_medved", "weapon_xm99a", "weapon_ak4047"
];
const data = JSON.parse(fs.readFileSync(new URL("../data/content-armes.v142.json", import.meta.url), "utf8"));
const VERIF = "à vérifier sur l'œuvre";
const STAT_KEYS = ["mag", "interval", "reload", "range", "damage", "bonus", "pellets", "arc", "pierce", "burst", "half", "stun"];
const quiet = s => { s.nextSpawn = 1e9; s.p.reload = 0; return s; };
const archive = (seed, weapon) => quiet(create(seed, weapon, "mission_salvage"));
const near = (s, dx = 100, dy = 0) => addEnemy(s, "warrior", s.p.x + dx, s.p.y + dy);
const run = (s, ticks, each) => { for (let i = 0; i < ticks; i++) { step(s); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run"; each?.(i); } };
const filmMission = code => Object.keys(FILM_SURVIVALS).find(m => FILM_SURVIVALS[m].film === code);

test("registre v1.42 : identique au code, une seule source, deux statuts séparés, faits à vérifier", () => {
  assert.deepEqual(data.weapons.map(w => w.id), ARMES_V142_IDS);
  assert.deepEqual([...TESTED_IDS].sort(), [...ARMES_V142_IDS].sort());
  assert.ok(ARMES_V142_IDS.length >= 12 && ARMES_V142_IDS.length <= 20);
  assert.equal(new Set(ARMES_V142_IDS).size, ARMES_V142_IDS.length);
  for (const w of data.weapons) {
    const d = ARMES_V142_DEFS[w.id];
    assert.ok(!Object.hasOwn(NEW_WEAPON_DEFS, w.id), w.id + " déjà présent en v1.25");
    assert.equal(WEAPON_DEFS[w.id], d, w.id);
    assert.equal(d.label, w.name, w.id);
    assert.equal(typeof w.source, "string", w.id);
    assert.equal(d.source, w.source, w.id);
    assert.deepEqual(WEAPON_SOURCES[w.id], [w.source], w.id);
    assert.ok(Object.hasOwn(data.codesSource, w.source), w.id);
    assert.equal(d.canon, w.canon, w.id);
    assert.equal(w.classement, {canon_film: "film", licensed_game: "jeu sous licence", extended: "étendu", ori: "ORI"}[w.canon], w.id);
    assert.equal(w.canon, /^[FPC]\d\d$/.test(w.source) ? "canon_film" : /^G\d\d$/.test(w.source) ? "licensed_game" : w.source === "EXT" ? "extended" : "ori", w.id);
    assert.equal(d.era, w.epoque.annee, w.id);
    assert.equal(w.epoque.verification, VERIF, w.id);
    assert.equal(d.pattern, w.pattern, w.id);
    assert.ok(PATTERN_CUES.includes(w.pattern), w.id + " : motif sans repère sonore");
    for (const k of STAT_KEYS) assert.equal(d[k], w.stats[k], w.id + "." + k);
    assert.deepEqual(w.rangs, Array.from({length: 8}, (_, r) => d.damage + r * d.bonus), w.id);
    assert.equal(w.maxRank, 8);
    assert.deepEqual(w.statut, {regles: "tested", visuel: "BLOCKOUT"}, w.id);
    assert.equal(d.visual, "BLOCKOUT", w.id);
    assert.equal(w.productionReady, false, w.id);
    assert.ok(w.faits.length > 0 && w.faits.every(f => f.verification === VERIF && f.texte.length > 10), w.id);
    assert.ok(w.faits.every(f => !/[«»"]/.test(f.texte)), w.id + " : aucune citation");
    assert.equal(w.evolution.name, d.evolution, w.id);
    assert.equal(w.evolution.canonStatus, "gameplay_adaptation_not_canon", w.id);
    assert.equal(Boolean(d.incendiary), w.incendiaire, w.id);
    assert.deepEqual(ARMES_V142_BLOCKOUT[w.id], w.blockout, w.id);
  }
  assert.deepEqual(data.motifsNouveaux, []);
  assert.deepEqual(data.nouveauxCodes, Object.keys(CODES_SOURCE_V142));
  assert.equal(data.balance_status, "not_measured_with_players");
});

test("chaque arme v1.42 tire aux Archives, blesse, et ses dégâts suivent la table de rangs", () => {
  for (const id of ARMES_V142_IDS) {
    const w = ARMES_V142_DEFS[id];
    assert.ok(w.damage > 0, id + " : une arme de départ doit pouvoir tuer");
    const s = archive(9, id);
    assert.equal(s.p.mag, w.mag, id);
    const e = near(s, Math.min(90, w.range * .6)); e.hp = 5000;
    run(s, 240);
    assert.ok(e.hp < 5000, id + " n'a pas blessé");
    // Rang 5 : un coup isolé retire au moins damage + 4 × bonus (les passifs ne peuvent que l'augmenter).
    const r = archive(9, id); r.p.rank = 5;
    const t = near(r, Math.min(60, w.range * .5)); t.hp = 5000;
    let first = 0;
    run(r, 240, () => { if (!first && t.hp < 5000) first = 5000 - t.hp; });
    assert.ok(first >= w.damage + 4 * w.bonus, `${id} : ${first} < ${w.damage + 4 * w.bonus}`);
  }
});

test("motifs existants : gerbe, rafale, perforation, cône et contact se comportent comme déclaré", () => {
  const firstVolley = id => {
    const s = archive(4, id); const e = near(s, 80); e.hp = 5000;
    for (let i = 0; i < 240 && !s.bullets.length; i++) step(s);
    return s.bullets.filter(b => b.sourceWeapon === id);
  };
  for (const id of ARMES_V142_IDS) {
    const w = ARMES_V142_DEFS[id];
    if (w.pattern === "spread") assert.equal(firstVolley(id).length, w.pellets, id);
    if (w.pattern === "burst") assert.equal(firstVolley(id).length, w.burst, id);
    if (w.pattern === "pierce") {
      const shots = firstVolley(id);
      assert.equal(shots.length, 1, id);
      assert.ok((shots[0].pierce ?? 0) >= w.pierce, id);
    }
    if (w.pattern === "cone" || w.pattern === "melee") {
      const s = archive(4, id); const e = near(s, Math.min(40, w.range * .6)); e.hp = 5000;
      run(s, 120);
      assert.equal(s.bullets.filter(b => b.sourceWeapon === id).length, 0, id + " ne tire aucun projectile");
      assert.ok(e.hp < 5000, id);
    }
  }
  // Le harpon traverse : trois cibles alignées sont touchées par un seul tir.
  const s = archive(6, "weapon_harpoon_gun");
  const row = [70, 110, 150].map(dx => { const e = near(s, dx); e.hp = 5000; e.speed = 0; return e; });
  for (let i = 0; i < 400 && s.shot < 1; i++) step(s);
  for (let i = 0; i < 60; i++) { s.p.reload = 999; step(s); }
  assert.ok(row.filter(e => e.hp < 5000).length >= 2, "harpon : " + row.map(e => e.hp).join());
});

test("armes de contact : aucun mur traversé, recul bref sur la cible", () => {
  for (const id of ARMES_V142_IDS.filter(i => ARMES_V142_DEFS[i].pattern === "melee")) {
    const w = ARMES_V142_DEFS[id];
    const s = archive(2, id); const e = near(s, 30); e.hp = 5000;
    let stunned = false;
    run(s, 120, () => { stunned ||= (e.stunUntil ?? 0) > s.tick; });
    assert.ok(e.hp < 5000 && stunned, id);
    assert.ok(w.range <= 64 && w.stun > 0 && w.stun <= 30, id);
    // Hors de portée : rien.
    const far = archive(2, id); const f = near(far, w.range + 60); f.hp = 5000; f.speed = 0; f.stunUntil = 1e9;
    run(far, 120);
    assert.equal(f.hp, 5000, id + " touche hors de portée");
  }
});

test("règle d'époque : matériel de 2179 à Hadley, le reste dans son film ou en Simulation", () => {
  assert.equal(ANNEE_MARINES, 2179);
  const hadley = ["mission_survival", "mission_survival_apc", "mission_extract", "mission_hunt_lv426", "mission_hangar_patrol", "mission_queen_operation"];
  for (const id of ARMES_V142_IDS) {
    const w = ARMES_V142_DEFS[id], marines = w.era === 2179 && SOURCES_HADLEY.includes(w.source);
    for (const m of hadley) {
      assert.ok(["film", "before"].includes(missionFrame({mission: m}).id));
      assert.equal(armeAdmiseParEpoque(m, id), marines, id + " @ " + m);
      assert.equal(weaponAllowedIn(m, id), marines, id + " @ " + m);
      // Les contrats à arme imposée (Chasse, Opération, exercices) remplacent l'arme demandée au lieu de la refuser.
      if (!marines && ["mission_survival", "mission_survival_apc", "mission_extract"].includes(m)) assert.throws(() => create(1, id, m), /continuité/, id + " @ " + m);
    }
    // Archives : cadre « Simulation », tout est admis.
    assert.equal(missionFrame({mission: "mission_salvage"}).id, "simulation");
    assert.ok(weaponAllowedIn("mission_salvage", id), id);
    assert.equal(ARCHIVE_ONLY_WEAPONS.has(id), !["F86", "G13", "G21", "EXT"].includes(w.source), id);
    // Survie de film : seulement le film de l'arme.
    for (const [m, f] of Object.entries(FILM_SURVIVALS)) assert.equal(weaponAllowedIn(m, id), f.film === w.source, id + " @ " + m);
  }
  // Une arme antérieure au lot n'est pas concernée par la règle nouvelle.
  assert.ok(armeAdmiseParEpoque("mission_survival", "weapon_m41a") && armeAdmiseParEpoque("mission_survival", "weapon_m41ae2"));
  // Parties réelles : couteau des Marines en Survie de Hadley, harpon sur le Nostromo, torche sur Fiorina.
  for (const [id, m] of [["weapon_combat_knife", "mission_survival"], ["weapon_m39_smg", "mission_extract"],
    ["weapon_harpoon_gun", filmMission("F79")], ["weapon_fiorina_torch", filmMission("F92")], ["weapon_auriga_rifle", filmMission("F97")],
    ["weapon_prometheus_carbine", filmMission("P12")]]) {
    const s = create(3, id, m);
    assert.equal(s.weaponId, id, m);
    for (let i = 0; i < 300; i++) { step(s); if (s.state === "upgrade") s.state = "run"; }
    assert.ok(["run", "dead"].includes(s.state), id + " @ " + m);
  }
});

test("offres de montée de niveau : une arme hors d'époque n'est jamais proposée à Hadley", () => {
  const horsEpoque = new Set(ARMES_V142_IDS.filter(id => !armeAdmiseParEpoque("mission_survival", id)));
  assert.ok(horsEpoque.size > 0 && horsEpoque.size < ARMES_V142_IDS.length);
  let seenNew = false;
  for (let seed = 1; seed <= 12; seed++) {
    const s = create(seed, "weapon_m41a", "mission_survival");
    for (let level = 2; level < 40; level++) {
      s.p.level = level;
      for (const o of upgradeOffers(s)) {
        const id = o.startsWith("equip:") ? o.slice(6) : null;
        if (!id) continue;
        assert.ok(!horsEpoque.has(id), o);
        seenNew ||= Object.hasOwn(ARMES_V142_DEFS, id);
      }
    }
  }
  assert.ok(seenNew, "aucune arme v1.42 de 2179 proposée en Survie de Hadley");
  // En arme secondaire aux Archives, une arme d'une autre époque s'équipe et tire.
  const s = archive(5, "weapon_m41a");
  assert.ok(equipWeapon(s, "weapon_xm99a"));
  const e = near(s, 80); e.hp = 5000;
  run(s, 300);
  assert.ok(s.supportWeapons.some(w => w.weaponId === "weapon_xm99a") && e.hp < 5000);
});

test("armes incendiaires : torche et lance-flammes classés, chalumeau (outil) non classé", () => {
  assert.deepEqual([...ARMES_V142_INCENDIARY].sort(), ["weapon_auriga_flamethrower", "weapon_fiorina_torch", "weapon_ocap91_volcan", "weapon_sevastopol_flamethrower"]);
  for (const id of ARMES_V142_INCENDIARY) assert.ok(INCENDIARY_WEAPONS.includes(id), id);
  assert.ok(!INCENDIARY_WEAPONS.includes("weapon_hand_welder"));
  // Aucune arme incendiaire de ce lot n'entre à Hadley : la directive « Lance-flammes seul » y reste celle du M240.
  for (const id of ARMES_V142_INCENDIARY) assert.ok(!weaponAllowedIn("mission_survival", id), id);
});

test("sauvegarde en plein tir : chaque arme v1.42 se restaure à l'identique", () => {
  for (const id of ARMES_V142_IDS) {
    const s = archive(4, id);
    for (let k = 0; k < 4; k++) { const e = near(s, 60 + k * 20, -30 + k * 20); if (e) e.hp = 400; }
    for (let i = 0; i < 120; i++) {
      step(s); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run";
      if (i % 7 === 0) { const t = serializeRun(s); assert.equal(serializeRun(restoreRun(t)), t, id + " @" + i); }
    }
  }
});

test("menu et tracé BLOCKOUT : libellé marqué, formes simples, rien pour une arme antérieure", () => {
  const options = armesV142MenuOptions();
  assert.deepEqual(options.map(o => o.id), ARMES_V142_IDS);
  for (const o of options) assert.ok(o.label.endsWith(" · " + ARMES_V142_DEFS[o.id].source + " · BLOCKOUT"), o.label);
  const calls = [];
  const ctx = new Proxy({}, {get: (t, k) => k in t ? t[k] : (...a) => calls.push([k, ...a]), set: (t, k, v) => { t[k] = v; return true; }});
  for (const id of ARMES_V142_IDS) {
    calls.length = 0;
    const b = ARMES_V142_BLOCKOUT[id];
    assert.ok(["lame", "barre", "tube", "bloc"].includes(b.forme) && b.longueur <= 20 && b.epaisseur <= 6 && /^#[0-9a-f]{6}$/.test(b.teinte), id);
    assert.equal(drawArmeBlockout(ctx, {weaponId: id, p: {x: 50, y: 60, r: 8, marineHeading: 1}}), true, id);
    assert.deepEqual(calls[0], ["save"]);
    assert.deepEqual(calls.at(-1), ["restore"]);
    assert.ok(calls.some(c => c[0] === "translate" && c[1] === 50 && c[2] === 60) && calls.some(c => c[0] === "rotate" && c[1] === 1));
    assert.ok(calls.filter(c => c[0] === "fillRect").length <= 2 && !calls.some(c => c[0] === "drawImage"), id);
  }
  calls.length = 0;
  assert.equal(drawArmeBlockout(ctx, {weaponId: "weapon_m41a", p: {x: 0, y: 0}}), false);
  assert.equal(calls.length, 0);
  // Fiche Dossier présente, source du registre, mais hors du décompte figé par les registres antérieurs.
  const comptees = new Set(reachableDossiers());
  for (const id of ARMES_V142_IDS) {
    const f = dossierSheet("weapon:" + id);
    assert.equal(f.source, ARMES_V142_DEFS[id].source, id);
    assert.equal(f.visualReview, "not_assessed", id);
    assert.ok(dossierSheet("evolution:" + id) && !comptees.has("weapon:" + id) && !comptees.has("evolution:" + id), id);
  }
  assert.ok(comptees.has("weapon:weapon_m41a"));
});
