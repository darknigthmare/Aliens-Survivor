// v1.43 — ordres spéciaux de la Compagnie : registre, offres dérivées, trois régimes, effets, sauvegarde.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, choose, healPlayer, reloadTicks, WEAPON_DEFS} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {runCredits} from "./meta.mjs";
import {DIRECTIVES, damageFactor, reloadFactor, spawnFactor} from "./rules.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {ORDRES_V143, ORDRES_REGISTRE, ORDRE_IDS, REGIMES_V143, regimeOrdre, ordresOffre, ordreChoisir, ordreFacteur, ordreSomme, ordresCredits, ordreEnAttente, ordresValide} from "./survie-ordres-v143.mjs";
import {preavisTicks, effectifVague, VAGUES_V143} from "./survie-evenements-v143.mjs";
import {starterWeapon} from "./survival.mjs";
function avancer(s, ticks) {
  for (let i = 0; i < ticks; i++) {
    s.p.hp = s.p.maxHp; s.p.invuln = 10;
    if (s.state === "upgrade") choose(s, s.offers[0]);
    if (s.state !== "run" || s.v143?.ordres.offre) return;
    step(s, {});
  }
}

const OPT = {evenementsV143: true};
const nouvelle = (seed = 77, options = {}) => create(seed, "weapon_m41a", "mission_survival", undefined, {...OPT, ...options});
const jusquA = (s, rang) => { while (!ordreEnAttente(s) || s.v143.ordres.prochain <= rang) { const t = s.tick; avancer(s, 600); if (s.tick === t && !ordreEnAttente(s)) throw new Error("bloqué"); if (ordreEnAttente(s) && s.v143.ordres.prochain <= rang) ordreChoisir(s, s.v143.ordres.offre.regime === "impose" ? s.v143.ordres.offre.ids[0] : null); } };

test("registre : cinq ou six ordres, chacun à double tranchant, distincts des directives", () => {
  assert.ok(ORDRES_REGISTRE.length >= 5 && ORDRES_REGISTRE.length <= 6);
  assert.equal(new Set(ORDRE_IDS).size, ORDRE_IDS.length);
  const multiplicatifs = {credits: 1, degats: 1, preavis: 0, soinImmediat: 0, apparitions: -1, recharge: -1, renfort: -1, soins: 1};
  for (const o of ORDRES_REGISTRE) {
    assert.ok(o.label && o.avantage && o.cout && o.texte);
    const signes = Object.entries(o.effets).map(([k, v]) => { assert.ok(k in multiplicatifs, k); const neutre = ["preavis", "soinImmediat"].includes(k) ? 0 : 1; return Math.sign((v - neutre) * (multiplicatifs[k] || 1)); });
    assert.ok(signes.some(x => x > 0) && signes.some(x => x < 0), o.id + " : un avantage et un coût");
    assert.ok(!DIRECTIVES.some(d => d.id === o.id || d.label === o.label));
    assert.doesNotMatch(o.label + o.texte + o.avantage + o.cout, /\b\d{3}\b|ordre spécial n|special order/i, "aucun numéro d'ordre");
  }
  assert.equal(ORDRES_V143.moments.length, 3);
});

test("régimes : règle déterministe libre / sanction / imposé", () => {
  assert.equal(regimeOrdre(0, 0, 0), "libre");
  assert.equal(regimeOrdre(1, 1, 0), "libre");
  assert.equal(regimeOrdre(0, 2, 0), "sanction");
  assert.equal(regimeOrdre(1, 0, 1), "sanction");
  assert.equal(regimeOrdre(0, 4, 0), "impose");
  assert.equal(regimeOrdre(1, 5, 1), "impose");
  assert.equal(regimeOrdre(2, 0, 0), "impose");
  for (let rang = 0; rang < 3; rang++) for (let a = 0; a <= 5; a++) for (let r = 0; r < 3; r++) assert.ok(REGIMES_V143.includes(regimeOrdre(rang, a, r)));
});

test("offres : dérivées de la graine, deux ordres distincts, jamais un ordre déjà en vigueur", () => {
  for (const seed of [1, 77, 123456]) for (let rang = 0; rang < 3; rang++) {
    const o = ordresOffre(seed, rang);
    assert.deepEqual(o, ordresOffre(seed, rang));
    assert.equal(o.length, 2); assert.notEqual(o[0], o[1]);
    assert.ok(o.every(id => ORDRE_IDS.includes(id)));
    assert.ok(!ordresOffre(seed, rang, [o[0]]).includes(o[0]));
    assert.deepEqual(ordresOffre(seed, rang, [], "impose"), [o[0]]);
  }
});

test("partie : l'ordre arrive à 6:30, fige le moteur, s'accepte ; le générateur du moteur n'est pas consommé", () => {
  const s = nouvelle();
  jusquA(s, 0);
  assert.equal(s.tick, ORDRES_V143.moments[0] * 60);
  assert.equal(s.v143.ordres.offre.regime, "libre");
  assert.deepEqual(s.v143.ordres.offre.ids, ordresOffre(s.seed, 0));
  assert.match(s.events.at(-1).text, /^Relais : ordre de la Compagnie/);
  const {tick, rng} = s;
  for (let i = 0; i < 5; i++) step(s, {x: 1});
  assert.equal(s.tick, tick, "moteur figé tant que l'ordre attend");
  assert.equal(s.rng, rng);
  assert.ok(ordresValide(s));
  assert.equal(restoreRun(serializeRun(s)).v143.ordres.offre.regime, "libre", "offre en attente sauvegardée");
  assert.equal(ordreChoisir(s, "ordre_inconnu"), false);
  const id = s.v143.ordres.offre.ids[1];
  assert.equal(ordreChoisir(s, id), true);
  assert.equal(ordreChoisir(s, id), false, "plus d'offre");
  assert.deepEqual(s.v143.ordres.acceptes, [id]);
  assert.equal(s.rng, rng);
  step(s, {});
  assert.equal(s.tick, tick + 1, "le moteur reprend");
  assert.deepEqual(restoreRun(serializeRun(s)).v143, s.v143);
});

test("partie : refus libre sans coût, puis refus sanctionné, puis ordre imposé non refusable", () => {
  const s = nouvelle(78);
  jusquA(s, 0);
  assert.equal(ordreChoisir(s, null), true);
  assert.deepEqual([s.v143.ordres.refus, s.v143.ordres.sanctions], [1, 0]);
  jusquA(s, 1);
  assert.equal(s.tick, ORDRES_V143.moments[1] * 60);
  assert.equal(s.v143.ordres.offre.regime, "sanction", "après un premier refus");
  assert.equal(ordreChoisir(s, null), true);
  assert.deepEqual([s.v143.ordres.refus, s.v143.ordres.sanctions], [2, 1]);
  assert.equal(ordresCredits(s, 1000), 900);
  jusquA(s, 2);
  assert.equal(s.v143.ordres.offre.regime, "impose", "troisième ordre : imposé");
  assert.equal(s.v143.ordres.offre.ids.length, 1);
  assert.equal(ordreChoisir(s, null), false, "un ordre imposé ne se refuse pas");
  assert.ok(ordreEnAttente(s));
  assert.equal(ordreChoisir(s, s.v143.ordres.offre.ids[0]), true);
  assert.equal(s.v143.ordres.acceptes.length, 1);
  assert.ok(ordresValide(s));
  assert.deepEqual(restoreRun(serializeRun(s)).v143, s.v143);
  avancer(s, 600);
  assert.equal(s.v143.ordres.prochain, 3);
  assert.equal(ordreEnAttente(s), false, "pas de quatrième ordre");
});

test("alerte : sanction dès l'alerte 2, imposé dès l'alerte 4 ; les directives restent en place", () => {
  const moyen = nouvelle(79, {rules: {directives: ["munitions"], alert: 2, daily: ""}});
  jusquA(moyen, 0);
  assert.equal(moyen.v143.ordres.offre.regime, "sanction");
  assert.deepEqual(moyen.rules.directives, ["munitions"]);
  const haut = nouvelle(79, {rules: {directives: [], alert: 4, daily: ""}});
  jusquA(haut, 0);
  assert.equal(haut.v143.ordres.offre.regime, "impose");
});

test("effets : facteurs cumulés avec les directives, soins, crédits, préavis, renfort", () => {
  const s = nouvelle(80, {rules: {directives: ["munitions"], alert: 1, daily: ""}});
  const base = {degats: damageFactor(s), recharge: reloadFactor(s), apparitions: spawnFactor(s), credits: runCredits(s), preavis: preavisTicks(s), effectif: effectifVague(s, "ruee"), rechargeTicks: reloadTicks(s, WEAPON_DEFS.weapon_m41a)};
  assert.equal(base.degats, 1.3); assert.equal(base.recharge, 2);
  s.v143.ordres.acceptes = ["ordre_dotation_renforcee", "ordre_prime_risque", "ordre_ecoute_prolongee"];
  assert.ok(Math.abs(damageFactor(s) - 1.3 * 1.15 * .92) < 1e-9);
  assert.equal(reloadFactor(s), 2.5);
  assert.ok(reloadTicks(s, WEAPON_DEFS.weapon_m41a) > base.rechargeTicks);
  assert.ok(Math.abs(spawnFactor(s) - base.apparitions * 1.15) < 1e-9);
  assert.equal(preavisTicks(s), (VAGUES_V143.preavis + 15) * 60);
  assert.equal(ordreSomme(s, "preavis"), 15);
  s.v143.ordres.acceptes = ["ordre_rendement_prioritaire", "ordre_secteur_concede"];
  assert.equal(effectifVague(s, "ruee"), Math.round(base.effectif * 1.4));
  s.p.hp = 10;
  const sansOrdre = nouvelle(80, {rules: {directives: ["munitions"], alert: 1, daily: ""}}); sansOrdre.p.hp = 10;
  const recu = healPlayer(s, 20), temoin = healPlayer(sansOrdre, 20);
  assert.ok(Math.abs(recu - temoin * .7) < 1e-9, "soins reçus −30 %");
  s.tick = 7200; s.kills = 500; if (s.stats) s.stats.tier = 500;
  const sansCredit = {...s, v143: null};
  assert.equal(runCredits(s), Math.floor(runCredits(sansCredit) * 1.15));
  assert.ok(runCredits(sansCredit) > 0);
  assert.equal(ordreFacteur({v143: null}, "degats"), 1);
  assert.equal(ordresCredits({}, 123), 123);
});

test("soin immédiat à l'acceptation, borné par les PV max", () => {
  const s = nouvelle(81);
  s.v143.ordres.offre = {regime: "libre", ids: ["ordre_ravitaillement_conditionnel", "ordre_prime_risque"]};
  s.p.hp = 30;
  assert.ok(ordreChoisir(s, "ordre_ravitaillement_conditionnel"));
  assert.equal(s.p.hp, 70);
  assert.ok(Math.abs(spawnFactor(s) - 1.1) < 1e-9);
});

test("Survie de film : ordres actifs aussi, sans alerte dynamique", () => {
  const s = create(9, starterWeapon(FILM_MISSIONS[0]), FILM_MISSIONS[0], undefined, OPT);
  assert.ok(s.v143);
  assert.equal(regimeOrdre(0, 0, s.v143.ordres.refus), "libre");
});

test("sauvegarde : états d'ordres incohérents refusés", () => {
  const s = nouvelle(82);
  jusquA(s, 0);
  const raw = serializeRun(s);
  for (const falsifier of [o => { o.offre.regime = "impose"; }, o => { o.offre.ids = ["ordre_prime_risque", "ordre_prime_risque"]; }, o => { o.offre = null; },
    o => { o.prochain = 2; }, o => { o.acceptes = ["ordre_x"]; }, o => { o.refus = 1; }, o => { o.offre.extra = 1; }]) {
    const d = JSON.parse(raw); falsifier(d.run.v143.ordres);
    assert.throws(() => restoreRun(JSON.stringify(d)));
  }
});
