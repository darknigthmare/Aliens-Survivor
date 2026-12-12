// v1.43, second lot — Survie de quinze minutes, lieux nommés, largage de réquisition payant (bible 179 §3).
// Valeurs PROVISOIRES ; visuel BLOCKOUT.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, choose, canExtract, snapshot, fits, TICK, TILE, COLS, ROWS} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {runCredits, runScore, settleRun, newProfile, PROFILE_KEY} from "./meta.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {SURVIVAL, SURVIVAL_ELITE_TIMES, starterWeapon} from "./survival.mjs";
import {PURGE} from "./survie-purge-v143.mjs";
import {COURTE, DUREES, COURTE_CLE, courteActive, courteHorloge, courteTick, courteHeure, courteDuree, courteMeilleurs, courteEnregistrer, dessinerCourte} from "./survie-courte-v143.mjs";
import {LIEUX, LIEUX_GRILLE, LIEU_IDS, LIEU_DEFS, lieuxGraine, dessinerLieux} from "./survie-lieux-v143.mjs";
import {LARGAGE, LARGAGE_ETATS, largageAppeler, largageRefus, largagePaye, creditsPartie, dessinerLargage} from "./survie-largage-v143.mjs";
import {activerGenre2, activerGenre2Vue, genre2ParDefaut, genre2Admis, genre2Lignes, genre2Valide, panneauGenre2, GENRE2_DUREE_CLE} from "./survie-genre2-v143.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/gameplay-genre2.v143.json", import.meta.url), "utf8"));
const quiet = s => { s.nextSpawn = 1e9; return s; };
const survie = (seed = 7, options = {genre2: {duree: 30}}, mission = "mission_survival") => quiet(create(seed, starterWeapon(mission), mission, undefined, options));
const courte = (seed = 7, difficulty) => survie(seed, {genre2: {duree: 15}, ...(difficulty ? {difficulty} : {})});
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const avancer = (s, n) => { for (let i = 0; i < n; i++) { keep(s); step(s, {}); } };
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const journal = s => s.events.map(e => e.text).join(" | ");
const memoire = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, m}; };
const toile = () => new Proxy({}, {get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; }});
// Place le Marine sur une case libre à portée d'appel du relais.
function auRelais(s) {
  for (let r = 0; r <= LARGAGE.callRange - 4; r += 4) for (let a = 0; a < 16; a++) {
    const x = s.terminal.x + Math.cos(a * Math.PI / 8) * r, y = s.terminal.y + Math.sin(a * Math.PI / 8) * r;
    if (fits(s.grid, x, y, s.p.r)) { s.p.x = x; s.p.y = y; return s; }
  }
  throw new Error("aucune case libre près du relais");
}
const crediter = (s, plaques = 4) => { s.butin.casiers.length = Math.min(s.butin.casiers.length, 12 - plaques); s.butin.objets = []; s.butin.credits = plaques * 12; return s; };

test("le registre reprend les valeurs du code ; statuts PROVISOIRE et BLOCKOUT ; grille du moteur", () => {
  for (const [bloc, objet] of [["courte", COURTE], ["lieux", LIEUX], ["largage", LARGAGE]]) {
    assert.equal(objet.status, "PROVISOIRE"); assert.equal(objet.visual, "BLOCKOUT");
    assert.deepEqual(data[bloc].values, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(objet).filter(([k]) => !["status", "visual"].includes(k))))), bloc);
  }
  assert.deepEqual({...LIEUX_GRILLE}, {TILE, COLS, ROWS});
  assert.deepEqual(data.lieux.places.map(p => p.id), [...LIEU_IDS]);
  assert.deepEqual(data.lieux.places.map(p => p.name), LIEU_DEFS.map(d => d.label));
  assert.deepEqual(data.largage.states, [...LARGAGE_ETATS]);
});

test("activation explicite : sans l'option, aucune partie ne change (parties de référence)", () => {
  assert.equal(genre2ParDefaut(), null);
  const a = survie(7, {}), b = survie(7, {genre2: false}), c = survie(7);
  assert.equal(a.genre2, null); assert.equal(b.genre2, null); assert.ok(c.genre2);
  assert.equal(c.rng, a.rng, "le placement des lieux ne tire pas dans le générateur de la partie");
  // Le lot actif mais non utilisé (lieux hors de portée, aucun appel) laisse la partie identique.
  for (let i = 0; i < 600; i++) { step(a, {}); step(c, {}); }
  assert.equal(snapshot(c), snapshot(a));
  // Contrats exclus : convoi, Infini, Extraction, défi quotidien.
  for (const m of ["mission_survival_apc", "mission_extract"]) assert.equal(create(7, "weapon_m41a", m, undefined, {genre2: {duree: 15}}).genre2, null, m);
  assert.equal(survie(7, {genre2: {duree: 15}, rules: {directives: [], alert: 0, daily: "2026-12-12"}}).genre2, null);
  assert.ok(genre2Admis("mission_survival") && FILM_MISSIONS.every(m => genre2Admis(m)) && !genre2Admis("mission_survival_endless"));
  for (const m of FILM_MISSIONS) assert.ok(courteActive(survie(3, {genre2: {duree: 15}}, m)), m);
});

test("Survie de quinze minutes : chronologie divisée par deux, à la même proportion", () => {
  assert.equal(COURTE.minutes, 15); assert.deepEqual([...DUREES], [30, 15]);
  assert.equal(COURTE.duration * 2, SURVIVAL.duration); assert.equal(COURTE.bossAt * 2, SURVIVAL.bossAt); assert.equal(COURTE.extractAt * 2, SURVIVAL.extractAt);
  assert.deepEqual(COURTE.eliteTimes.map(t => t * 2), [...SURVIVAL_ELITE_TIMES]);
  assert.ok(COURTE.purgeCountdown > 30, "le compte à rebours couvre la tenue du pad");
  const c = courte(), l = survie();
  assert.ok(courteActive(c)); assert.ok(!courteActive(l)); assert.equal(l.genre2.courte, null);
  assert.equal(courteHorloge(c, 90), 180); assert.equal(courteHorloge(l, 90), 90);
  assert.equal(courteTick(c, 1500), 750 * TICK); assert.equal(courteTick(l, 1500), 1500 * TICK);
  assert.equal(courteHeure(c, 1500), "12:30"); assert.equal(courteHeure(c, 1800), "15:00"); assert.equal(courteHeure(l, 1500), "25:00");
  assert.equal(courteDuree(c, 1800) / 60, 15); assert.equal(courteDuree(l, 1800) / 60, 30);
});

test("Survie de quinze minutes : élite à 1:30, chef à 12:00, extraction à 12:30", () => {
  const c = courte(), l = survie();
  for (const s of [c, l]) { s.tick = 90 * TICK - 2; avancer(s, 6); }
  assert.deepEqual(c.eliteMilestones, [180], "premier jalon d'élite de la chronologie, atteint à 1:30");
  assert.ok(c.enemies.some(e => e.type === "elite"));
  assert.deepEqual(l.eliteMilestones, [], "la Survie de 30 minutes n'a pas d'élite à 1:30");
  for (const s of [c, l]) { s.tick = COURTE.bossAt * TICK - 2; quiet(s); avancer(s, 6); }
  assert.equal(c.bossSpawned, true); assert.equal(l.bossSpawned, false);
  assert.ok(c.enemies.some(e => e.finalElite));
  const d = courte(9), m = survie(9);
  for (const s of [d, m]) { s.bossDefeated = true; s.terminal.activated = true; s.tick = COURTE.extractAt * TICK - 1; }
  assert.equal(canExtract(d), false);
  d.tick = m.tick = COURTE.extractAt * TICK;
  assert.equal(canExtract(d), true); assert.equal(canExtract(m), false, "30 minutes : extraction à 25:00 seulement");
  const e = courte(11); e.tick = COURTE.extractAt * TICK - 2; avancer(e, 4);
  assert.match(journal(e), /12:30 — fenêtre d’extraction/);
  const f = courte(11); f.tick = COURTE.duration * TICK - 2; avancer(f, 4);
  assert.match(journal(f), /15:00 — PURGE/);
});

test("Survie de quinze minutes : purge létale à 15:45 en Vétéran, comportement antérieur en dessous", () => {
  const v = courte(7, "veteran");
  v.tick = COURTE.duration * TICK - 2; avancer(v, 4);
  assert.equal(v.genre2.courte.purge.etat, "compte");
  assert.equal(v.genre2.courte.purge.at, (COURTE.duration + PURGE.countdownSeconds) * TICK);
  assert.deepEqual(restoreRun(serializeRun(v)).genre2, v.genre2);
  v.tick = v.genre2.courte.purge.at - 2; avancer(v, 2);
  const score = runScore(v);
  for (let i = 0; i < 3 && v.state === "run"; i++) step(v, {});
  assert.equal(v.state, "dead"); assert.equal(v.genre2.courte.purge.etat, "faite");
  assert.ok(runScore(v) >= score, "score conservé");
  assert.match(journal(v), /Onde de purge/);
  assert.deepEqual(restoreRun(serializeRun(v)).genre2, v.genre2);
  const r = courte(7);
  r.tick = (COURTE.duration + PURGE.countdownSeconds) * TICK - 2; avancer(r, 6);
  assert.equal(r.state, "run"); assert.equal(r.genre2.courte.purge.etat, "veille");
  // La Survie de 30 minutes garde sa purge à 30:00 : rien à 15:45.
  const l = survie(7, {genre2: {duree: 30}, difficulty: "veteran"});
  l.tick = (COURTE.duration + PURGE.countdownSeconds) * TICK - 2; avancer(l, 6);
  assert.equal(l.state, "run"); assert.equal(l.purge.etat, "veille");
});

test("Survie de quinze minutes : bilan et meilleurs résultats à part de la Survie de 30 minutes", () => {
  const s = courte(7); s.tick = 400 * TICK; s.kills = 120; s.state = "dead";
  const profil = newProfile(), credits = runCredits(s);
  const bilan = settleRun(profil, s);
  assert.equal(bilan.courte, true); assert.deepEqual(bilan.unlocked, []); assert.equal(bilan.credits, credits);
  assert.equal(profil.bestScore, 0, "le meilleur score du profil reste celui de la Survie de 30 minutes");
  assert.equal(profil.credits, credits); assert.equal(profil.runs, 1);
  assert.equal(settleRun(profil, s), null, "une partie n'est soldée qu'une fois");
  const l = survie(7); l.tick = 400 * TICK; l.kills = 120; l.state = "dead";
  const p2 = newProfile(); assert.ok(!settleRun(p2, l).courte); assert.ok(p2.bestScore > 0);
  const st = memoire();
  assert.notEqual(COURTE_CLE, PROFILE_KEY);
  assert.equal(courteEnregistrer(st, l, 999), null, "une Survie de 30 minutes n'entre pas dans ce tableau");
  assert.equal(courteEnregistrer(st, s, 5000).score, 5000);
  assert.equal(courteEnregistrer(st, s, 4000).score, 5000, "un score inférieur ne remplace pas le meilleur");
  assert.deepEqual(Object.keys(courteMeilleurs(st)), ["mission_survival"]);
  assert.deepEqual(courteMeilleurs(st).mission_survival, {score: 5000, temps: 400, issue: "dead", difficulte: s.difficulty});
  st.setItem(COURTE_CLE, "{abîmé"); assert.deepEqual(courteMeilleurs(st), {});
  assert.match(genre2Lignes(s, memoire())[0][1], /15 minutes/);
  assert.match(genre2Lignes(l, memoire())[0][1], /30 minutes/);
});

test("réglage de durée : paramètre d'adresse, réglage du menu, option de création", () => {
  const st = memoire(), select = {value: "30", onchange: null};
  const doc = {getElementById: id => id === "duree-survie" ? select : null};
  try {
    assert.equal(activerGenre2Vue(doc, {search: "?contrat=mission_survival&duree=15"}, st), 15);
    assert.equal(select.value, "15");
    assert.ok(courteActive(survie(7, {})), "la création suit le réglage actif");
    assert.ok(!courteActive(survie(7, {genre2: {duree: 30}})), "l'option de création prime");
    select.value = "30"; select.onchange();
    assert.equal(st.getItem(GENRE2_DUREE_CLE), "30"); assert.ok(survie(7, {}).genre2); assert.ok(!courteActive(survie(7, {})));
    assert.equal(activerGenre2Vue(doc, {search: "?duree=7"}, st), 30, "valeur inconnue : 30 minutes");
    st.setItem(GENRE2_DUREE_CLE, "15");
    assert.equal(activerGenre2Vue(doc, {search: ""}, st), 15);
    // Une sauvegarde reprise garde sa propre durée, quel que soit le réglage actif.
    const longue = survie(7, {genre2: {duree: 30}});
    assert.equal(restoreRun(serializeRun(longue)).genre2.courte, null);
  } finally { activerGenre2(null); }
  assert.equal(survie(7, {}).genre2, null);
});

test("lieux nommés : deux ou trois par carte, posés par la graine, atteignables, espacés", () => {
  const nombres = new Set();
  for (let seed = 1; seed <= 16; seed++) {
    const s = survie(seed), lieux = s.genre2.lieux;
    nombres.add(lieux.length);
    assert.ok(lieux.length >= LIEUX.min && lieux.length <= LIEUX.max, "graine " + seed);
    assert.equal(new Set(lieux.map(l => l.id)).size, lieux.length);
    for (const l of lieux) {
      assert.ok(LIEU_IDS.includes(l.id) && l.pris === false);
      assert.ok(s.nav[Math.floor(l.y / TILE) * COLS + Math.floor(l.x / TILE)] >= LIEUX.nearCells, "atteignable et loin du départ");
      assert.ok(fits(s.grid, l.x, l.y, LIEUX.half));
      for (const r of [s.exit, s.terminal, ...s.butin.casiers]) assert.ok(far(l, r) >= LIEUX.clearance);
      for (const o of lieux) if (o !== l) assert.ok(far(l, o) >= LIEUX.spacing);
    }
    assert.deepEqual(survie(seed).genre2.lieux, lieux, "déterministe");
  }
  assert.deepEqual([...nombres].sort(), [2, 3]);
  assert.notEqual(lieuxGraine(1), lieuxGraine(2));
  for (const m of FILM_MISSIONS) assert.ok(survie(5, undefined, m).genre2.lieux.length >= LIEUX.min, m);
});

test("lieux nommés : un objet réel, pris une seule fois", () => {
  const poser = (s, id) => { s.genre2.lieux = [{id, x: s.p.x, y: s.p.y, pris: false}]; return s.genre2.lieux[0]; };
  const a = survie(), la = poser(a, "armurerie"), rang = a.p.rank;
  step(a, {});
  assert.equal(a.p.rank, rang + 1); assert.equal(la.pris, true); assert.match(journal(a), /Armurerie/);
  step(a, {}); assert.equal(a.p.rank, rang + 1, "une seule fois");
  const plein = survie(), lp = poser(plein, "armurerie"); plein.p.rank = LIEUX.rankCap;
  step(plein, {}); assert.equal(lp.pris, false, "arme au plafond : l'objet reste");
  const i = survie(), li = poser(i, "infirmerie");
  step(i, {}); assert.equal(li.pris, false, "vie pleine : l'objet reste");
  i.p.hp = 12; step(i, {});
  assert.equal(i.p.hp, i.p.maxHp); assert.equal(li.pris, true);
  i.p.hp = 12; step(i, {}); assert.ok(i.p.hp < i.p.maxHp, "une seule fois");
  const t = survie(), lt = poser(t, "atelier"), avant = JSON.stringify([t.passives, t.p.cadence, t.p.armor, t.specialization]);
  step(t, {});
  assert.equal(lt.pris, true); assert.match(journal(t), /Atelier/);
  assert.notEqual(JSON.stringify([t.passives, t.p.cadence, t.p.armor, t.specialization]), avant, "un rang de passif réellement gagné");
  assert.deepEqual(restoreRun(serializeRun(t)).genre2, t.genre2);
  assert.match(genre2Lignes(t).find(l => l[0] === "Lieux fouillés")[1], /^1\/1/);
});

test("largage de réquisition : payant, au relais, annoncé, avec délai, une fois par partie", () => {
  const s = survie(); 
  assert.match(largageRefus(s), /relais/);
  auRelais(s);
  assert.match(largageRefus(s), /insuffisants/); assert.equal(largageAppeler(s), false);
  crediter(s, 4);
  assert.equal(creditsPartie(s), 48); assert.equal(largageRefus(s), null);
  const avant = runCredits(s);
  assert.equal(largageAppeler(s), true);
  const k = s.genre2.largage;
  assert.equal(k.etat, "appel"); assert.equal(largagePaye(s), LARGAGE.cost); assert.equal(creditsPartie(s), 48 - LARGAGE.cost);
  assert.equal(runCredits(s), avant - LARGAGE.cost, "le coût sort des crédits de la partie");
  assert.match(journal(s), /Largage de réquisition confirmé/);
  assert.equal(largageAppeler(s), false, "une fois par partie");
  assert.deepEqual(restoreRun(serializeRun(s)).genre2, s.genre2);
  // Le Marine s'écarte : la caisse attend au point d'appel.
  const point = {x: k.x, y: k.y}, ailleurs = {x: s.p.x, y: s.p.y};
  s.p.x = s.genre2.lieux[0].x; s.p.y = s.genre2.lieux[0].y; s.genre2.lieux.forEach(l => { l.pris = true; });
  avancer(s, LARGAGE.delaySeconds * TICK - 1);
  assert.equal(k.etat, "appel", "pas avant le délai");
  avancer(s, 2);
  assert.equal(k.etat, "sol"); assert.match(journal(s), /au sol/);
  assert.deepEqual(restoreRun(serializeRun(s)).genre2, s.genre2);
  avancer(s, 30); assert.equal(k.etat, "sol");
  keep(s); s.p.x = point.x; s.p.y = point.y; s.p.xp = 0; step(s, {});
  assert.equal(k.etat, "fait"); assert.equal(s.state, "upgrade");
  assert.equal(s.offers.length, LARGAGE.choices, "choix de trois améliorations");
  assert.deepEqual(restoreRun(serializeRun(s)).genre2, s.genre2);
  const niveau = s.p.level;
  assert.equal(choose(s, s.offers[0]), true);
  assert.equal(s.state, "run"); assert.equal(s.p.level, niveau, "ce n'est pas une montée de niveau");
  assert.equal(largageAppeler(auRelais(s)), false, "une fois par partie");
  assert.match(genre2Lignes(s).find(l => l[0] === "Largage de réquisition")[1], /utilisé/);
  assert.ok(ailleurs);
  // Les crédits de coffre comptent aussi.
  const c = auRelais(survie(9)); c.chestRewards.credits = 50;
  assert.equal(largageAppeler(c), true);
});

test("sauvegarde : état validé, ancienne sauvegarde lisible, état falsifié refusé", () => {
  const s = courte(7, "veteran"); avancer(s, 30);
  const texte = serializeRun(s), repris = restoreRun(texte);
  assert.deepEqual(repris.genre2, s.genre2); assert.ok(courteActive(repris));
  const ancienne = JSON.parse(serializeRun(survie(7, {}))); delete ancienne.run.genre2;
  assert.equal(restoreRun(JSON.stringify(ancienne)).genre2, null, "ancienne sauvegarde : sans le lot");
  const falsifier = f => { const d = JSON.parse(texte); f(d.run.genre2, d.run); return JSON.stringify(d); };
  for (const f of [
    g => { g.lieux.push({...g.lieux[0]}); },
    g => { g.lieux[0].id = "cantine"; },
    g => { g.lieux[0].x = -5; },
    g => { g.largage.paye = 5; },
    g => { g.largage.etat = "fait"; },
    g => { g.largage = {...g.largage, etat: "appel", at: 10, x: 100, y: 100, paye: LARGAGE.cost}; }, // payé sans crédits de partie
    g => { g.courte.purge.etat = "compte"; },
    g => { g.courte.extra = 1; },
    g => { g.autre = 1; },
    (g, run) => { run.genre2 = 3; }
  ]) assert.throws(() => restoreRun(falsifier(f)));
  const apc = create(7, "weapon_m41a", "mission_survival_apc"); apc.genre2 = s.genre2;
  assert.equal(genre2Valide(apc), false, "contrat non admis");
});

test("vue BLOCKOUT : les dessins et le panneau s'exécutent sans image ni document", () => {
  const s = courte(7, "veteran"), ctx = toile();
  dessinerLieux(ctx, s); dessinerLargage(ctx, s); dessinerCourte(ctx, s, 960);
  crediter(auRelais(s)); largageAppeler(s); dessinerLargage(ctx, s);
  s.genre2.largage.etat = "sol"; dessinerLargage(ctx, s);
  s.genre2.courte.purge = {etat: "compte", at: s.tick + 600}; dessinerCourte(ctx, s, 960);
  panneauGenre2(s, runScore, null);
});
