// BL-LORE-23 — preuves des cartes sans fin (graines fixes, aucun tirage hors de la partie).
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create, step, choose, TICK, enemyCap, canExtract, snapshot} from "./core.mjs";
import {SURVIVAL, SURVIVAL_ENEMY_CAP, starterWeapon, survivalSpawnInterval} from "./survival.mjs";
import {FILM_MISSIONS, FILM_SURVIVALS, filmTypes} from "./franchise-roster.mjs";
import {FRAMES, missionFrame, frameOfLink} from "./mission-frame.mjs";
import {CARTES_SANS_FIN, REGLE_SANS_FIN, CLE_SANS_FIN, VERSION_SANS_FIN, carteSansFin, carteDeMission, carteDuLien, lienSansFin,
  cadreSansFin, palierDe, plateauSansFin, profilPalier, pressionPalier, intervalleSansFin, scoreSansFin, ouvrirSansFin,
  avancerSansFin, abandonnerSansFin, finSansFin, cloreSansFin, lireScoresSansFin, meilleurSansFin, resultatSansFin,
  bilanSansFin, guideSansFin, etiquetteSansFin, botSansFin} from "./cartes-sans-fin-v142.mjs";

const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const registre = JSON.parse(lire("../data/content-cartes-sans-fin.v142.json"));
const memoire = () => { const m = new Map(); return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }}; };
const GRAINE = 2000;
const neuve = (v, graine = GRAINE) => ouvrirSansFin(create(graine, starterWeapon(v.mission), v.mission), v);
// Avance en maintenant le héros en vie et en choisissant la première offre : test de structure.
function tenir(seance, ticks, input = {}) {
  const run = seance.run, cible = run.tick + ticks;
  while (run.tick < cible && run.state !== "dead" && run.state !== "won") {
    if (run.state === "upgrade") { choose(run, run.offers[0]); continue; }
    run.p.hp = run.p.maxHp;
    avancerSansFin(seance, input, step);
  }
}

test("registre : une variante sans fin par Survie de film, miroir exact du module", () => {
  assert.equal(registre.version, VERSION_SANS_FIN);
  assert.equal(registre.valeurs, "PROVISOIRES");
  assert.equal(registre.victoire, false);
  assert.deepEqual(registre.finDePartie, ["mort", "abandon"]);
  assert.equal(registre.stockage.cle, CLE_SANS_FIN);
  assert.deepEqual(registre.variantes.map(({libelleLieu, ...v}) => v), JSON.parse(JSON.stringify(CARTES_SANS_FIN)));
  assert.deepEqual(CARTES_SANS_FIN.map(v => v.mission), FILM_MISSIONS);
  assert.equal(new Set(CARTES_SANS_FIN.map(v => v.id)).size, CARTES_SANS_FIN.length);
  for (const v of CARTES_SANS_FIN) {
    assert.match(v.id, /^sans_fin_[a-z]\d\d$/);
    assert.equal(v.source, FILM_SURVIVALS[v.mission].film);
    assert.ok(FILM_SURVIVALS[v.mission].label.includes(v.lieu), v.id);
    assert.deepEqual(v.classement, {lieu: "film", scenario: "ORI"});
    assert.equal(v.statutVisuel, "BLOCKOUT");
    assert.ok(["coded", "tested"].includes(v.statutRegles));
    assert.equal(v.valeurs, "PROVISOIRES");
    assert.equal(carteSansFin(v.id), v);
    assert.equal(carteDeMission(v.mission), v);
    assert.equal(v.regle.plafondMoteur, enemyCap(v.mission));
  }
  assert.equal(REGLE_SANS_FIN.plafondMoteur, SURVIVAL_ENEMY_CAP);
  assert.equal(carteSansFin("sans_fin_f86"), null);
});

test("cadre « Simulation » et lancement depuis l'accueil", () => {
  const accueil = lire("./accueil.html"), vue = lire("./view.mjs"), index = lire("./index.html");
  const liste = accueil.slice(accueil.indexOf('id="cartes-sans-fin"'), accueil.indexOf("</ul>", accueil.indexOf('id="cartes-sans-fin"')));
  assert.equal(cadreSansFin(), FRAMES.simulation);
  for (const v of CARTES_SANS_FIN) {
    assert.equal(missionFrame({mission: v.mission}), FRAMES.simulation);
    const lien = lienSansFin(v), requete = lien.slice(lien.indexOf("?"));
    assert.equal(frameOfLink(requete), FRAMES.simulation);
    assert.equal(carteDuLien(requete), v);
    assert.equal(carteDuLien("?contrat=" + v.mission), null, "sans le paramètre, la Survie de film reste ordinaire");
    assert.ok(liste.includes('data-sans-fin="' + v.id + '" href="' + lien.replace("&", "&amp;") + '"'), v.id);
  }
  assert.equal(carteDuLien("?contrat=mission_survival&sansfin=1"), null);
  assert.equal((liste.match(/data-sans-fin=/g) ?? []).length, CARTES_SANS_FIN.length);
  for (const nom of ["carteDuLien", "ouvrirSansFin", "avancerSansFin", "abandonnerSansFin", "cloreSansFin", "bilanSansFin"])
    assert.ok(vue.includes(nom), nom + " branché dans view.mjs");
  assert.ok(index.includes('id="abandon-sans-fin"'));
});

test("règle : la pression d'un palier n'est jamais inférieure à celle du précédent, jusqu'au palier 400", () => {
  for (const v of CARTES_SANS_FIN) {
    const r = v.regle, plateau = plateauSansFin(r);
    assert.ok(plateau > 0);
    for (let n = 0; n < 400; n++) {
      const a = profilPalier(n, r), b = profilPalier(n + 1, r);
      assert.ok(b.plafond >= a.plafond && b.cadence >= a.cadence && b.robustesse >= a.robustesse, v.id + " palier " + n);
      assert.ok(b.eliteToutesLes <= a.eliteToutesLes && b.eliteGroupe >= a.eliteGroupe && b.elitePv >= a.elitePv, v.id + " palier " + n);
      assert.ok(pressionPalier(n + 1, r) > pressionPalier(n, r), v.id + " : le palier " + (n + 1) + " doit peser plus que le palier " + n);
      assert.ok(b.plafond <= r.plafondMoteur && b.cadence <= r.cadenceMax && b.eliteToutesLes >= r.eliteMin);
    }
    assert.ok(pressionPalier(201, r) > pressionPalier(200, r));
    const fin = profilPalier(plateau, r), loin = profilPalier(200, r);
    assert.equal(fin.plafond, r.plafondMoteur);
    assert.equal(fin.cadence, r.cadenceMax);
    assert.equal(fin.robustesse, 1);
    assert.equal(loin.eliteToutesLes, r.eliteMin);
    assert.ok(loin.robustesse > profilPalier(100, r).robustesse && profilPalier(100, r).robustesse > 1);
    assert.ok(profilPalier(1000, r).robustesse > profilPalier(999, r).robustesse, "aucun plafond dur");
  }
  assert.throws(() => profilPalier(-1), RangeError);
  assert.throws(() => profilPalier(1.5), RangeError);
});

test("règle : l'intervalle d'apparition ne remonte jamais d'un palier au suivant, à phase de respiration égale", () => {
  const r = REGLE_SANS_FIN;
  for (const phase of [0, 60, 129, 131, 170]) {
    let avant = Infinity;
    for (let n = 0; n <= 220; n++) {
      // 360 s : multiple commun du palier (120 s) et du cycle de respiration (180 s).
      const t = n * 360 + phase, i = intervalleSansFin(t, r);
      assert.ok(i <= avant, "phase " + phase + " à " + t + " s");
      assert.ok(i >= r.intervalleMin);
      avant = i;
    }
  }
  assert.equal(palierDe(0), 0);
  assert.equal(palierDe(119.9), 0);
  assert.equal(palierDe(120), 1);
  assert.equal(palierDe(24000), 200);
  // Au palier 0, hors respiration, la rampe est celle de la Survie de film.
  assert.equal(intervalleSansFin(30, r), survivalSpawnInterval(30, SURVIVAL));
  assert.equal(scoreSansFin(125.9, 10, r), 125 * r.pointsParSeconde + 10 * r.pointsParElimination);
});

test("aucune victoire : relais actif, sur le pad, bien après 25:00 puis 30:00, la partie continue", () => {
  for (const v of CARTES_SANS_FIN) {
    // Témoin : la même manœuvre gagne une Survie de film ordinaire.
    const temoin = create(GRAINE, starterWeapon(v.mission), v.mission);
    temoin.terminal.activated = true; temoin.bossSpawned = true; temoin.bossDefeated = true;
    temoin.tick = SURVIVAL.extractAt * TICK;
    for (let i = 0; i < 6000 && temoin.state !== "won"; i++) { temoin.p.hp = temoin.p.maxHp; Object.assign(temoin.p, {x: temoin.exit.x, y: temoin.exit.y}); if (temoin.state === "upgrade") choose(temoin, temoin.offers[0]); else step(temoin, {interact: true}); }
    assert.equal(temoin.state, "won", v.id + " : le témoin doit pouvoir s'extraire");

    const seance = neuve(v), run = seance.run;
    run.terminal.activated = true; run.bossDefeated = true;
    run.tick = SURVIVAL.extractAt * TICK - 30;
    // Ramené sur le pad à chaque pas, comme le témoin.
    for (let i = 0; i < 2400; i++) { Object.assign(run.p, {x: run.exit.x, y: run.exit.y}); tenir(seance, 1, {interact: true}); }
    assert.equal(run.state === "run" || run.state === "upgrade", true, v.id);
    assert.equal(canExtract(run), false);
    assert.equal(run.bossDefeated, false);
    run.tick = SURVIVAL.duration * TICK - 30;
    tenir(seance, 600, {interact: true});
    assert.notEqual(run.state, "won");
    assert.notEqual(run.state, "dead");
    assert.ok(!run.events.some(e => /PURGE|Extraction réussie|fenêtre d’extraction/.test(e.text)), v.id);
    assert.equal(finSansFin(seance), null);
    assert.throws(() => cloreSansFin(seance, memoire()), /pas terminée/);
  }
});

test("loin dans la partie : élites de la règle, robustesse appliquée, plafond du moteur respecté, horde du film seule", () => {
  for (const v of CARTES_SANS_FIN) {
    const r = v.regle, base = neuve(v), socle = new Map();
    // Valeurs de naissance au palier 0, relevées au premier pas où le contact existe.
    for (let i = 0; i < 40 * TICK; i++) {
      tenir(base, 1);
      for (const e of base.run.enemies) if (!socle.has(e.type)) socle.set(e.type, {hp: e.hp, damage: e.damage});
    }
    assert.ok(socle.size > 0, v.id);
    assert.equal(base.run.enemies.some(e => e.type === "elite"), false, "aucune élite du film avant la première de la règle");

    const seance = neuve(v), run = seance.run, palier = 60, profil = profilPalier(palier, r);
    assert.ok(profil.robustesse > 1);
    run.tick = palier * r.palierSecondes * TICK;
    seance.prochaineElite = run.tick / TICK + 1;
    let pic = 0, elites = 0, verifies = 0;
    const vus = new Set();
    for (let i = 0; i < 20 * TICK; i++) {
      tenir(seance, 1);
      pic = Math.max(pic, run.enemies.length);
      for (const e of run.enemies) {
        assert.ok(filmTypes(v.mission).has(e.type), v.id + " : " + e.type + " hors du film");
        if (vus.has(e.id)) continue;
        vus.add(e.id);
        if (e.type === "elite") { elites++; assert.equal(e.finalElite, false); assert.ok(e.hp <= Math.round(profil.elitePv * profil.robustesse)); continue; }
        const s = socle.get(e.type);
        if (!s) continue;
        assert.equal(e.hp, Math.round(s.hp * profil.robustesse), v.id + " : points de vie de " + e.type);
        assert.equal(e.damage, Math.round(s.damage * profil.robustesse), v.id + " : dégâts de " + e.type);
        verifies++;
      }
    }
    assert.ok(verifies > 0, v.id + " : au moins un contact robuste vérifié");
    assert.ok(elites >= 1 && elites <= r.eliteGroupeMax + 1, v.id + " : " + elites + " élite(s)");
    assert.ok(pic <= r.plafondMoteur);
    assert.equal(run.bossDefeated, false);
    assert.match(etiquetteSansFin(seance), /^SANS FIN · palier 60 · /);
    assert.match(guideSansFin(seance).signal, /^\[Simulation\] Sans fin : /);
  }
});

test("bot scripté par lieu : tient quatre minutes, meurt ou abandonne, meilleur score enregistré puis relu, même graine même résultat", () => {
  for (const v of CARTES_SANS_FIN) {
    const stockage = memoire(), options = {create, step, choose, soutienJusqua: 240, abandonA: 420, storage: stockage};
    assert.equal(meilleurSansFin(stockage, v.id), null);
    const a = botSansFin(v, GRAINE, options);
    assert.ok(a.secondes >= 240, v.id + " : " + a.secondes + " s tenues");
    assert.ok(["mort", "abandon"].includes(a.fin), v.id);
    assert.equal(a.victoire, false);
    assert.ok(a.secondes <= 420);
    assert.ok(a.eliminations > 0 && a.score === scoreSansFin(a.secondes, a.eliminations, v.regle));
    assert.equal(a.record, true);
    assert.equal(a.enregistre, true);
    const {score, secondes, eliminations, palier} = a;
    assert.deepEqual(meilleurSansFin(stockage, v.id), {score, secondes, eliminations, palier});
    assert.deepEqual(Object.keys(lireScoresSansFin(stockage).meilleurs), [v.id], "un meilleur score par lieu");
    // Même graine : même résultat, et le meilleur score égalé n'est pas réécrit.
    const b = botSansFin(v, GRAINE, options);
    assert.deepEqual({...b, record: true}, a);
    assert.equal(b.record, false);
    assert.deepEqual(meilleurSansFin(stockage, v.id), {score, secondes, eliminations, palier});
  }
});

test("deux exécutions à même graine : états de partie identiques pas à pas", () => {
  const v = CARTES_SANS_FIN[0], etats = [];
  for (let k = 0; k < 2; k++) {
    const seance = neuve(v, 4242);
    tenir(seance, 150 * TICK, {x: .6, y: -.8});
    etats.push(snapshot(seance.run) + JSON.stringify({alea: seance.alea, elite: seance.prochaineElite, attente: seance.elitesEnAttente, id: seance.dernierId}));
  }
  assert.equal(etats[0], etats[1]);
  const autre = neuve(v, 4243);
  tenir(autre, 150 * TICK, {x: .6, y: -.8});
  assert.notEqual(snapshot(autre.run), etats[0].slice(0, snapshot(autre.run).length));
});

test("abandon, bilan et stockage : meilleur score par lieu, jamais abaissé, lecture tolérante", () => {
  const [v, w] = CARTES_SANS_FIN, stockage = memoire();
  const seance = neuve(v);
  tenir(seance, 30 * TICK);
  seance.run.kills = 40;
  assert.equal(abandonnerSansFin(seance), true);
  assert.equal(abandonnerSansFin(seance), false);
  assert.equal(finSansFin(seance), "abandon");
  assert.equal(seance.run.state, "dead");
  const cloture = cloreSansFin(seance, stockage), bilan = bilanSansFin(cloture, v);
  assert.deepEqual(cloture.resultat, resultatSansFin(seance));
  assert.equal(cloture.resultat.score, 30 * v.regle.pointsParSeconde + 40 * v.regle.pointsParElimination);
  assert.equal(cloture.record, true);
  assert.match(bilan.titre, /Abandon/);
  assert.match(bilan.entete, /^\[Simulation\] /);
  assert.ok(bilan.lignes.some(([nom]) => nom === "Meilleur score du lieu"));
  assert.doesNotMatch(JSON.stringify(bilan), /Extraction réussie|Mission accomplie|victoire/i);
  // Une partie plus faible ne remplace pas le meilleur score ; une autre carte a le sien.
  const faible = neuve(v);
  tenir(faible, 5 * TICK);
  abandonnerSansFin(faible);
  const second = cloreSansFin(faible, stockage);
  assert.equal(second.record, false);
  assert.deepEqual(second.meilleur, cloture.resultat);
  const ailleurs = neuve(w);
  tenir(ailleurs, 5 * TICK);
  abandonnerSansFin(ailleurs);
  assert.equal(cloreSansFin(ailleurs, stockage).record, true);
  assert.deepEqual(Object.keys(lireScoresSansFin(stockage).meilleurs).sort(), [v.id, w.id]);
  assert.deepEqual(meilleurSansFin(stockage, v.id), cloture.resultat);
  // Mort : cause distincte de l'abandon.
  const morte = neuve(v);
  tenir(morte, 5 * TICK);
  morte.run.state = "dead";
  assert.equal(finSansFin(morte), "mort");
  assert.match(bilanSansFin(cloreSansFin(morte, stockage), v).titre, /Signal perdu/);
  // Stockage illisible, étranger ou refusant l'écriture.
  for (const brut of ["{", "null", '{"version":2,"meilleurs":{}}', '{"version":1,"meilleurs":{"sans_fin_f79":{"score":-1,"secondes":1,"eliminations":0,"palier":0},"inconnu":{"score":1,"secondes":1,"eliminations":0,"palier":0}}}'])
    assert.deepEqual(lireScoresSansFin({getItem: () => brut}), {version: 1, meilleurs: {}});
  assert.deepEqual(lireScoresSansFin(null), {version: 1, meilleurs: {}});
  const refus = cloreSansFin(seance, {getItem: () => null, setItem() { throw new Error("plein"); }});
  assert.equal(refus.record, true);
  assert.equal(refus.enregistre, false);
});

test("ouverture : variante et partie doivent correspondre, la Survie de film d'origine n'est pas modifiée", () => {
  const [v, w] = CARTES_SANS_FIN;
  assert.throws(() => ouvrirSansFin(create(GRAINE, starterWeapon(w.mission), w.mission), v), /incompatible/);
  assert.throws(() => ouvrirSansFin(create(GRAINE, "weapon_m41a", "mission_survival"), v), /incompatible/);
  const entamee = create(GRAINE, starterWeapon(v.mission), v.mission);
  step(entamee, {});
  assert.throws(() => ouvrirSansFin(entamee, v), /neuve/);
  // Une Survie de film ordinaire garde son chef final et ses jalons.
  const film = create(GRAINE, starterWeapon(v.mission), v.mission);
  assert.equal(film.bossSpawned, false);
  assert.deepEqual(film.eliteMilestones, []);
});
