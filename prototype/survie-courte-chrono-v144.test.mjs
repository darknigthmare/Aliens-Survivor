// v1.44 (bible 180 §6 point 5) — Survie de quinze minutes : toute la chronologie de 30 minutes tient en
// 15 minutes. Partie simulée tick par tick hors navigateur : élites, chef, ordres, événements de vague,
// extraction et purge arrivent avant la fin. Valeurs PROVISOIRES ; le test porte sur le calendrier.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, choose, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {SURVIVAL, SURVIVAL_ELITE_TIMES, starterWeapon, breathPhase} from "./survival.mjs";
import {COURTE} from "./survie-courte-v143.mjs";
import {PURGE} from "./survie-purge-v143.mjs";
import {programmeV143, effectifVague} from "./survie-evenements-v143.mjs";
import {ORDRES_V143, ordreChoisir} from "./survie-ordres-v143.mjs";
import {survivalGuide} from "./survival-guide.mjs";

const M = "mission_survival";
const partie = (duree, difficulty, seed = 7) =>
  create(seed, starterWeapon(M), M, undefined, {genre2: {duree}, evenementsV143: true, ...(difficulty ? {difficulty} : {})});

// Avance jusqu'à la fin de la partie ou jusqu'à `jusqua`. Le Marine ne meurt pas de la horde (le test porte
// sur le directeur) ; la horde est vidée après chaque tick pour garder la simulation rapide ; chaque élite et
// le chef sont relevés à leur apparition, puis le chef est compté neutralisé.
function simuler(s, jusqua = Infinity) {
  const vu = new Set(), r = {elites: [], chef: null, ordres: [], vagues: [], journal: [], sauvegardes: 0};
  while (s.state !== "dead" && s.state !== "won" && s.tick < jusqua) {
    s.p.hp = s.p.maxHp; s.p.invuln = 10;
    if (s.state === "upgrade") { choose(s, s.offers[0]); continue; }
    const o = s.v143?.ordres.offre;
    if (o) {
      r.ordres.push(s.tick);
      if (r.sauvegardes++ < 1) assert.ok(restoreRun(serializeRun(s)), "sauvegarde avec offre ouverte valide");
      ordreChoisir(s, o.ids[0]);
    }
    const avant = new Set(s.events);
    step(s, {});
    for (const e of s.events) if (!avant.has(e)) {
      r.journal.push(s.tick + " " + e.text);
      if (/^(Encerclement|Ruée) :/.test(e.text)) r.vagues.push(s.tick);
    }
    for (const e of s.enemies) if (e.type === "elite" && !vu.has(e)) {
      vu.add(e);
      if (e.finalElite) r.chef = {tick: s.tick, hp: e.hp};
      else r.elites.push({tick: s.tick, hp: e.hp, jalon: s.eliteMilestones.at(-1)});
    }
    if (s.bossSpawned) s.bossDefeated = true;
    s.terminal.activated = true;
    s.enemies.length = 0;
  }
  return r;
}

test("Survie de quinze minutes : partie entière, toute la chronologie avant 15:45", () => {
  const s = partie(15, "veteran"), prog = programmeV143(s.seed);
  const r = simuler(s);
  const journal = r.journal.join(" | ");
  // Chef à 12:00 réelles avec les PV de 24:00 (900, constante de la chronologie, pas fonction du temps).
  assert.equal(r.chef.tick, COURTE.bossAt * TICK); assert.equal(r.chef.hp, SURVIVAL.bossHp);
  // Élites : chaque jalon de 30 minutes tombe à sa moitié, avec les PV de la règle lue au jalon de direction.
  const jalons = r.elites.map(e => e.jalon).filter((v, i, a) => a.indexOf(v) === i);
  assert.deepEqual(jalons, [...s.eliteMilestones]);
  for (const t of SURVIVAL_ELITE_TIMES.filter(t => t < SURVIVAL.bossAt)) assert.ok(jalons.includes(t), "jalon " + t);
  for (const e of r.elites) { assert.equal(e.tick, e.jalon / 2 * TICK); assert.equal(e.hp, Math.round(100 + e.jalon / 3)); }
  // Ordres de la Compagnie : 3:15, 6:45, 10:15 réelles (6:30, 13:30, 20:30 de direction).
  assert.deepEqual(r.ordres, ORDRES_V143.moments.map(t => t / 2 * TICK));
  // Événements de vague : chacun à la moitié de sa minute, tous avant 15:00.
  assert.deepEqual(r.vagues, prog.map(e => e.at / 2));
  assert.ok(r.vagues.every(t => t < COURTE.duration * TICK));
  assert.match(journal, new RegExp(COURTE.extractAt * TICK + " 12:30 — fenêtre d’extraction"));
  assert.match(journal, new RegExp(COURTE.duration * TICK + " 15:00 — PURGE"));
  // Purge (Vétéran) : annonce à 15:00, onde à 15:45.
  assert.equal(s.state, "dead"); assert.equal(s.tick, (COURTE.duration + PURGE.countdownSeconds) * TICK);
  assert.equal(s.genre2.courte.purge.etat, "faite");
});

test("Survie de quinze minutes : effectif des vagues, guide et phase lus à l'horloge de direction", () => {
  const c = partie(15), l = partie(30);
  c.tick = l.tick = 600 * TICK; // 10:00 réelles = 20:00 de direction
  assert.equal(effectifVague(c, "encerclement"), effectifVague({...l, tick: 1200 * TICK}, "encerclement"));
  const g = survivalGuide(c);
  assert.equal(g.phase, breathPhase(1200, SURVIVAL));
  c.terminal.activated = true; const g2 = survivalGuide(c);
  assert.equal(g2.objective, "Survivre · Chef à 12:00");
  l.terminal.activated = true; assert.equal(survivalGuide(l).objective, "Survivre · Chef à 24:00");
  assert.equal(survivalGuide(l).phase, breathPhase(600, SURVIVAL));
  c.tick = (COURTE.bossAt - 5) * TICK; assert.equal(survivalGuide(c).signal, "Pic · Chef dans 5 s");
});

test("Survie de 30 minutes : calendrier inchangé (événements, ordres)", () => {
  const s = partie(30), prog = programmeV143(s.seed);
  const r = simuler(s, prog[0].at + 1);
  assert.deepEqual(r.vagues, [prog[0].at]);
  assert.deepEqual(r.ordres, ORDRES_V143.moments.filter(t => t * TICK <= prog[0].at).map(t => t * TICK));
});

test("Survie courte : le titre de la partie annonce 15 minutes", async () => {
  const {courteLibelle} = await import("./survie-courte-v143.mjs");
  assert.equal(courteLibelle({genre2:{courte:true}}, "Survie (30 min)"), "Survie (15 min)");
  assert.equal(courteLibelle({genre2:{}}, "Survie (30 min)"), "Survie (30 min)");
});
