// v1.43 — événements de vague annoncés : programme dérivé, annonce, déclenchement, plafond, époque, sauvegarde.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create, step, choose, snapshot, enemyCap} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {FILM_MISSIONS, filmTypes} from "./franchise-roster.mjs";
import {F86_TYPES, SURVIVAL_ELITE_TIMES, SURVIVAL} from "./survival.mjs";
import {VAGUES_V143, VAGUE_TYPES, CAPS_V143, capAngle, programmeV143, v143Creer, v143Valide, declencherVague, typeEvenement, effectifVague, vagueAnnoncee} from "./survie-evenements-v143.mjs";
import {ORDRES_V143, ORDRES_REGISTRE} from "./survie-ordres-v143.mjs";

const OPT = {evenementsV143: true};
// Avance sans mourir : le test porte sur le directeur, pas sur l'équilibrage.
function avancer(s, ticks) {
  for (let i = 0; i < ticks; i++) {
    s.p.hp = s.p.maxHp; s.p.invuln = 10;
    if (s.state === "upgrade") choose(s, s.offers[0]);
    if (s.state !== "run" || s.v143?.ordres.offre) return;
    step(s, {});
  }
}
const faux = (plafond = 260) => ({plafond, libre: () => true, addEnemy: (s, type, x, y) => { if (s.enemies.length >= plafond) return null; const e = {type, x, y}; s.enemies.push(e); return e; }});
const partieFactice = (missionId = "mission_survival", tick = 0) => ({missionId, tick, seed: 7, p: {x: 1000, y: 1000}, enemies: [], events: [], v143: null});

test("programme : fonction pure de la graine, minutes paires dans les fenêtres, deux types garantis", () => {
  for (const seed of [1, 12345, 987654321, 4294967295]) {
    const a = programmeV143(seed);
    assert.deepEqual(a, programmeV143(seed));
    assert.equal(a.length, VAGUES_V143.fenetres.length);
    a.forEach((e, i) => {
      const minute = e.at / 3600;
      assert.ok(VAGUES_V143.fenetres[i].includes(minute));
      assert.ok(!SURVIVAL_ELITE_TIMES.includes(minute * 60) && minute * 60 !== SURVIVAL.bossAt, "ni élite ni chef à la même minute");
      assert.ok(VAGUE_TYPES.includes(e.type));
      assert.ok(Number.isInteger(e.cap) && e.cap >= 0 && e.cap < 8 && (e.type !== "ruee" || e.cap % 2 === 0));
    });
    assert.deepEqual(new Set(a.slice(0, 2).map(e => e.type)), new Set(VAGUE_TYPES));
  }
  assert.notDeepEqual(programmeV143(1), programmeV143(2));
});

test("sans l'option, aucun état ; hors Survie de 30 minutes et défi quotidien, aucun état", () => {
  assert.equal(create(5, "weapon_m41a", "mission_survival").v143, null);
  assert.equal(create(5, "weapon_m41a", "mission_extract", undefined, OPT).v143, null);
  assert.equal(create(5, "weapon_m41a", "mission_survival_apc", undefined, OPT).v143, null);
  assert.equal(create(5, "weapon_m41a", "mission_survival", "marine", {...OPT, rules: {directives: [], alert: 0, daily: "2026-01-01"}}).v143, null);
  assert.ok(create(5, "weapon_m41a", "mission_survival", undefined, OPT).v143);
  assert.equal(v143Creer({missionId: FILM_MISSIONS[0], seed: 3}, OPT).vagues.programme.length, 5);
});

test("le générateur du moteur n'est pas décalé avant le premier événement", () => {
  const avec = create(4242, "weapon_m41a", "mission_survival", undefined, OPT), sans = create(4242, "weapon_m41a", "mission_survival");
  const premier = avec.v143.vagues.programme[0].at;
  // Juste avant l'heure du premier événement : annonce faite, rien de posé, simulation identique.
  avancer(avec, premier - 1); avancer(sans, premier - 1);
  assert.equal(avec.tick, premier - 1);
  assert.equal(snapshot(avec), snapshot(sans));
  assert.ok(vagueAnnoncee(avec));
});

test("annonce trente secondes avant, puis déclenchement à la minute prévue, sous le plafond", () => {
  const s = create(4242, "weapon_m41a", "mission_survival", undefined, OPT), e = s.v143.vagues.programme[0];
  avancer(s, e.at - VAGUES_V143.preavis * 60 - 1);
  assert.equal(vagueAnnoncee(s), null);
  avancer(s, 1);
  assert.equal(vagueAnnoncee(s), e);
  assert.match(s.events.at(-1).text, e.type === "encerclement" ? /^Détecteur : .*Encerclement dans 30 s\. Brèche prévue : / : /^Détecteur : essaim rapide.*Contact dans 30 s\./);
  assert.equal(s.events.at(-1).tick, e.at - 1800);
  avancer(s, 1799);
  const avant = s.enemies.length;
  avancer(s, 1);
  assert.equal(s.tick, e.at);
  assert.equal(s.v143.vagues.prochain, 1);
  assert.equal(vagueAnnoncee(s), null);
  const bilan = s.events.map(x => x.text).find(t => /^(Encerclement|Ruée) : \d+ /.test(t));
  assert.ok(bilan, "bilan au journal");
  const poses = Number(bilan.match(/: (\d+) /)[1]);
  assert.ok(poses > 0, "des contacts sont posés sur la carte réelle");
  assert.ok(s.enemies.length >= avant + poses - 2 && s.enemies.length <= enemyCap(s.missionId));
  assert.ok(v143Valide(s));
});

test("encerclement : anneau avec brèche ; ruée : un seul côté", () => {
  for (let cap = 0; cap < 8; cap++) {
    const s = partieFactice(), n = declencherVague(s, {type: "encerclement", at: 0, cap}, faux());
    assert.equal(n, VAGUES_V143.encerclement.base);
    const demi = VAGUES_V143.encerclement.breche * Math.PI / 360;
    for (const e of s.enemies) {
      assert.ok(Math.abs(Math.hypot(e.x - 1000, e.y - 1000) - VAGUES_V143.encerclement.rayons[0]) < 1e-6);
      let ecart = Math.atan2(e.y - 1000, e.x - 1000) - capAngle(cap);
      ecart = Math.abs(Math.atan2(Math.sin(ecart), Math.cos(ecart)));
      assert.ok(ecart > demi, "aucun contact dans la brèche");
      assert.equal(e.type, "warrior");
    }
  }
  for (const cap of [0, 2, 4, 6]) {
    const s = partieFactice(), n = declencherVague(s, {type: "ruee", at: 0, cap}, faux());
    assert.equal(n, VAGUES_V143.ruee.base);
    for (const e of s.enemies) {
      assert.ok((e.x - 1000) * Math.cos(capAngle(cap)) + (e.y - 1000) * Math.sin(capAngle(cap)) > 200, "tous du même côté");
      assert.equal(e.type, "hugger");
    }
  }
  assert.equal(CAPS_V143[6], "nord");
});

test("plafond d'ennemis respecté, effectif croissant, case impraticable ignorée", () => {
  const s = partieFactice();
  s.enemies = Array.from({length: 255}, () => ({type: "warrior", x: 0, y: 0}));
  assert.equal(declencherVague(s, {type: "encerclement", at: 0, cap: 0}, faux(260)), 4);
  assert.equal(s.enemies.length, 260 - VAGUES_V143.reserve);
  assert.equal(declencherVague(s, {type: "ruee", at: 0, cap: 0}, faux(260)), 0);
  assert.ok(effectifVague(partieFactice("mission_survival", 1500 * 60), "encerclement") > effectifVague(partieFactice(), "encerclement"));
  const mur = partieFactice();
  assert.equal(declencherVague(mur, {type: "ruee", at: 0, cap: 0}, {...faux(), libre: () => false}), 0);
});

test("règle d'époque : seuls les types admis par le contrat", () => {
  for (const type of VAGUE_TYPES) assert.ok(F86_TYPES.has(typeEvenement("mission_survival", type)));
  for (const m of FILM_MISSIONS) for (const type of VAGUE_TYPES) assert.ok(filmTypes(m).has(typeEvenement(m, type)), m + " " + type);
});

test("Silence radio : annonce sans type ni direction", () => {
  const s = create(4242, "weapon_m41a", "mission_survival", undefined, {...OPT, rules: {directives: ["silence"], alert: 0, daily: ""}});
  avancer(s, s.v143.vagues.programme[0].at - 1800);
  assert.equal(s.events.at(-1).text, "Vibrations dans la structure. Origine non localisée.");
});

test("sauvegarde : état sérialisé et validé ; ancienne sauvegarde lisible ; état falsifié refusé", () => {
  const s = create(4242, "weapon_m41a", "mission_survival", undefined, OPT);
  avancer(s, s.v143.vagues.programme[0].at - 600);
  const raw = serializeRun(s), repris = restoreRun(raw);
  assert.deepEqual(repris.v143, s.v143);
  assert.equal(repris.v143.vagues.annoncee, true);
  const doc = JSON.parse(raw);
  delete doc.run.v143;
  assert.equal(restoreRun(JSON.stringify(doc)).v143, null, "sauvegarde antérieure : reprise sans événements");
  for (const falsifier of [d => { d.v143.vagues.prochain = 2; }, d => { d.v143.vagues.programme[0].at += 60; }, d => { d.v143.vagues.programme[0].type = "mur"; },
    d => { d.v143.vagues.annoncee = 1; }, d => { d.v143.ordres.acceptes = ["ordre_prime_risque"]; }, d => { d.v143.inconnu = 1; }, d => { d.v143 = {}; }, d => { d.v143.ordres.sanctions = 1; }]) {
    const d = JSON.parse(raw); falsifier(d.run);
    assert.throws(() => restoreRun(JSON.stringify(d)));
  }
  const sans = create(4242, "weapon_m41a", "mission_survival");
  assert.equal(restoreRun(serializeRun(sans)).v143, null);
  const extraction = JSON.parse(serializeRun(create(4242, "weapon_m41a", "mission_extract")));
  extraction.run.v143 = JSON.parse(raw).run.v143;
  assert.throws(() => restoreRun(JSON.stringify(extraction)), "état refusé hors Survie de 30 minutes");
});

test("registre data/gameplay-evenements.v143.json : identique aux constantes du code", () => {
  const r = JSON.parse(readFileSync(new URL("../data/gameplay-evenements.v143.json", import.meta.url), "utf8"));
  assert.equal(r.statut_valeurs, "PROVISOIRE");
  assert.deepEqual(r.evenements.fenetres_minutes, VAGUES_V143.fenetres.map(f => [...f]));
  assert.equal(r.evenements.preavis_secondes, VAGUES_V143.preavis);
  assert.equal(r.evenements.reserve_sous_plafond, VAGUES_V143.reserve);
  assert.deepEqual(r.evenements.types.map(t => t.id), [...VAGUE_TYPES]);
  assert.deepEqual(r.evenements.types[0].valeurs, {base: 12, parPalier: 2, rayons: [...VAGUES_V143.encerclement.rayons], breche: VAGUES_V143.encerclement.breche});
  assert.deepEqual(r.evenements.types[1].valeurs, {base: 10, parPalier: 1, distances: [...VAGUES_V143.ruee.distances], largeur: VAGUES_V143.ruee.largeur});
  assert.deepEqual(r.ordres.moments_secondes, [...ORDRES_V143.moments]);
  assert.deepEqual(r.ordres.regimes.seuils, {alerteSanction: ORDRES_V143.alerteSanction, refusSanction: ORDRES_V143.refusSanction, alerteImpose: ORDRES_V143.alerteImpose, rangImpose: ORDRES_V143.rangImpose, sanctionCredits: ORDRES_V143.sanctionCredits});
  assert.deepEqual(r.ordres.registre.map(({id, label, avantage, cout, texte, effets}) => ({id, label, avantage, cout, texte, effets})), ORDRES_REGISTRE.map(o => ({...o, effets: {...o.effets}})));
});
