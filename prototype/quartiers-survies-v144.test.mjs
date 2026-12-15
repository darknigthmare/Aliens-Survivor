// v1.44 — Survies de film et cartes sans fin en quartiers (bible 181, décisions 57, 58 et 60 ; §7 pour les contraintes).
// Valeurs PROVISOIRES ; visuel BLOCKOUT.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, snapshot, TICK, TILE, COLS, ROWS} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {starterWeapon} from "./survival.mjs";
import {FILM_SECTOR_MISSIONS} from "./film-sectors.mjs";
import {GRILLE_BASE, GRILLE_QUARTIERS, GRILLES_CARTES, GRILLES_SURVIES, grilleDe, colonnesDe} from "./grille-v144.mjs";
import {QUARTIERS, grilleDuPlan, validerPlan, quartiersValide, quartiersLignes, quartiersTerrain, dessinerCaseQuartier, dessinerQuartiers, activerQuartiers, ouvertureTick} from "./quartiers-v144.mjs";
import {genererCarte, activerQuartiersCartes} from "./quartiers-cartes-v144.mjs";
import {QUARTIERS_SURVIES, SURVIES_QUARTIERS, quartiersSurviesAdmis, survieFiche, genererSurvie, survieDeRepli, surviePlan, validerSurvie, essaiDeSurvie,
  ouvertureSurvieTick, ouvertureSansFinTick, quartiersSansFin, activerQuartiersSurvies, quartiersSurviesParDefaut, activerQuartiersSurviesVue} from "./quartiers-survies-v144.mjs";
import {CARTES_SANS_FIN, REGLE_SANS_FIN, carteDeMission, ouvrirSansFin, avancerSansFin} from "./cartes-sans-fin-v142.mjs";
import {terrainDescripteurRefus} from "./terrain-v144.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/level-quartiers-survies.v144.json", import.meta.url), "utf8"));
const partie = (m, seed = 7, options = {quartiersSurvies: true}) => create(seed, starterWeapon(m), m, undefined, options);
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const avancer = (s, n) => { for (let i = 0; i < n; i++) { keep(s); step(s, {}); } };
const journal = s => s.events.map(e => e.text).join(" | ");
const toile = () => new Proxy({}, {get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; }});
const copie = plan => ({...plan, base: plan.base.slice(), zone: plan.zone.slice(), salles: [...plan.salles], sas: [...plan.sas], casiers: plan.casiers.map(c => [...c]),
  terrain: Object.fromEntries(Object.entries(plan.terrain).map(([k, v]) => [k, v.map(e => ({...e}))]))});
const murer = (plan, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) plan.base[j * plan.cols + i] = 0; };
const creuser = (plan, k, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { plan.base[j * plan.cols + i] = 1; plan.zone[j * plan.cols + i] = k + 1; } };
const FORME = "quartiers,portes,bouches,cuves,conduites,generateurs,appuis";
const REPRISES = {mission_survival_f79: "mission_carte_navette", mission_survival_f92: "mission_carte_fonderie", mission_survival_f97: "mission_carte_betty"};
const NOMBRE = {mission_survival_f79: 3, mission_survival_f92: 3, mission_survival_f97: 3, mission_survival_p12: 4, mission_survival_c17: 3, mission_survival_f24: 4};
const fermes = m => Array(NOMBRE[m] - 1).fill(false);

test("le registre reprend les valeurs du code ; statuts PROVISOIRE et BLOCKOUT ; une fiche par Survie de film", () => {
  assert.equal(QUARTIERS_SURVIES.status, "PROVISOIRE"); assert.equal(QUARTIERS_SURVIES.visual, "BLOCKOUT");
  assert.deepEqual(data.values, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(QUARTIERS_SURVIES).filter(([k]) => !["status", "visual"].includes(k))))));
  assert.deepEqual(data.lieux.map(c => c.id), [...SURVIES_QUARTIERS]);
  assert.deepEqual([...SURVIES_QUARTIERS], [...FILM_SECTOR_MISSIONS], "les six Survies de film, et elles seules");
  assert.deepEqual(CARTES_SANS_FIN.map(v => v.mission), [...SURVIES_QUARTIERS], "une carte sans fin par Survie de film : même contrat, même plan");
  for (const c of data.lieux) {
    const {status, visual_status, ...fiche} = c;
    assert.deepEqual(fiche, JSON.parse(JSON.stringify(survieFiche(c.id))), c.id);
    assert.equal(status, "PROVISOIRE"); assert.equal(visual_status, "BLOCKOUT");
  }
  const ordre = m => survieFiche(m).quartiers.map(q => q.id + ":" + q.grammaire);
  assert.deepEqual(ordre("mission_survival_f79"), ["pont_mess:bloc", "coursives:dedale", "machines:exterieur"]);
  assert.deepEqual(ordre("mission_survival_f92"), ["refectoire:bloc", "quartiers:bloc", "fonderie:dedale"]);
  assert.deepEqual(ordre("mission_survival_f97"), ["pont_betty:bloc", "soute:exterieur", "auriga:dedale"]);
  assert.deepEqual(ordre("mission_survival_p12"), ["rampe:exterieur", "galeries:dedale", "dome:exterieur", "crypte:bloc"]);
  assert.deepEqual(ordre("mission_survival_c17"), ["atterrissage:exterieur", "citadelle:bloc", "atelier:dedale"]);
  assert.deepEqual(ordre("mission_survival_f24"), ["quai:exterieur", "controle:bloc", "maintenance:dedale", "laboratoires:bloc"]);
  // Aucun contrat ne se déroule dans le Derelict : la grammaire « epave » n'est pas utilisée.
  for (const m of SURVIES_QUARTIERS) {
    const f = survieFiche(m), n = f.quartiers.length;
    assert.equal(n, NOMBRE[m]); assert.ok(n >= 3 && n <= 5, "trois à cinq quartiers");
    assert.ok(f.quartiers.every(q => ["bloc", "exterieur", "dedale"].includes(q.grammaire)) && !/derelict|épave/i.test(f.lieu));
    assert.equal(f.reprend, REPRISES[m] ?? null);
    f.quartiers.forEach((q, k) => {
      const [x, y, w, h] = q.cases;
      assert.ok(x >= 1 && y >= 1 && x + w <= f.cols - 1 && y + h <= f.rows - 1, m + " " + q.id);
      if (k) assert.equal(x, f.quartiers[k - 1].cases[0] + f.quartiers[k - 1].cases[2] + 3, m + " " + q.id);
    });
    assert.equal(f.sas.length, 2 * (n - 1), "deux sas par quartier fermé : une seconde sortie");
    for (const a of f.sas) { assert.deepEqual(a.cases.slice(2), [3, 3]); assert.deepEqual(a.commande, [a.cases[0] - 2, a.cases[1] + 1]); }
    assert.deepEqual(f.ouvertures.survieMinutes, [4, 10, 16, 22].slice(0, n - 1));
    assert.deepEqual(f.ouvertures.sansFinSecondes, [240, 480, 720, 960].slice(0, n - 1));
    assert.ok(quartiersSurviesAdmis(m));
  }
  assert.deepEqual([...QUARTIERS_SURVIES.minutes], [...QUARTIERS.minutes]);
  assert.equal(QUARTIERS_SURVIES.sansFinPalierSecondes, REGLE_SANS_FIN.palierSecondes, "palier de la règle sans fin");
  for (const m of ["mission_survival", "mission_survival_endless", "mission_survival_apc", "mission_carte_navette", "toString", undefined]) assert.ok(!quartiersSurviesAdmis(m), String(m));
});

test("taille de grille : une taille par lieu ; même taille que la carte fermée quand le plan est repris", () => {
  assert.deepEqual(Object.keys(GRILLES_SURVIES), [...SURVIES_QUARTIERS]);
  for (const [m, c] of Object.entries(REPRISES)) assert.equal(GRILLES_SURVIES[m], GRILLES_CARTES[c]);
  assert.deepEqual({...GRILLES_SURVIES.mission_survival_p12}, {COLS: 112, ROWS: 64});
  assert.deepEqual({...GRILLES_SURVIES.mission_survival_c17}, {COLS: 102, ROWS: 64});
  assert.deepEqual({...GRILLES_SURVIES.mission_survival_f24}, {COLS: 116, ROWS: 64});
  const tailles = new Set([GRILLE_BASE, GRILLE_QUARTIERS, ...Object.values(GRILLES_CARTES), ...Object.values(GRILLES_SURVIES)]);
  assert.equal(new Set([...tailles].map(g => g.COLS * g.ROWS)).size, tailles.size, "longueurs toutes différentes");
  assert.equal(grilleDe({quartiers: {}}), GRILLE_QUARTIERS); assert.equal(grilleDe({quartiers: null, missionId: "mission_survival_p12"}), GRILLE_BASE);
  for (const m of SURVIES_QUARTIERS) {
    const a = partie(m, 7, {}), b = partie(m), g = GRILLES_SURVIES[m];
    assert.equal(a.grid.length, COLS * ROWS); assert.equal(grilleDe(a), GRILLE_BASE);
    assert.equal(grilleDe(b), g); assert.equal(b.grid.length, g.COLS * g.ROWS); assert.equal(colonnesDe(b.grid), g.COLS);
    assert.equal(b.nav.length, b.grid.length); assert.equal(b.navLarge.length, b.grid.length);
  }
});

test("activation explicite : sans l'option, aucune partie ne change (parties de référence, défi quotidien, convoi, Infini, Hadley)", () => {
  assert.equal(quartiersSurviesParDefaut(), false);
  const quotidien = {directives: [], alert: 0, daily: "2026-12-12"};
  for (const m of SURVIES_QUARTIERS) {
    const a = partie(m, 7, {}), b = partie(m, 7, {quartiersSurvies: false}), c = partie(m);
    assert.equal(a.quartiers, null); assert.equal(b.quartiers, null); assert.ok(c.quartiers);
    assert.equal(snapshot(b), snapshot(a));
    assert.equal(c.rng, a.rng, "le plan ne tire pas dans le générateur de la partie");
    assert.ok(a.sector.revision >= 2 && a.grid.length === COLS * ROWS, "l'ancien plan garde son secteur");
    assert.deepEqual(c.sector, {revision: 2, modules: [], barricades: []});
    assert.equal(partie(m, 7, {quartiers: true}).quartiers, null, "l'option de Hadley n'active pas les Survies de film");
    assert.equal(partie(m, 7, {quartiersCartes: true}).quartiers, null, "l'option des cartes fermées non plus");
    assert.equal(c.terrain, null, "pas de terrain sans son option");
  }
  // L'option n'agit que sur les Survies de film : Hadley, convoi, Infini et opérations gardent l'ancien plan.
  for (const m of ["mission_survival", "mission_survival_apc", "mission_survival_endless", "mission_extract"])
    assert.equal(create(7, starterWeapon(m), m, undefined, {quartiersSurvies: true}).quartiers, null, m);
  assert.equal(create(7, "weapon_m41a", "mission_survival", "marine", {quartiersSurvies: true, rules: quotidien}).quartiers, null, "défi quotidien");
  try { activerQuartiers(true); activerQuartiersCartes(true); assert.equal(partie("mission_survival_f79", 7, {}).quartiers, null); } finally { activerQuartiers(false); activerQuartiersCartes(false); }
  // Activation par la vue, et retour à l'ancien plan par l'adresse (&plan=ancien).
  try {
    assert.equal(activerQuartiersSurviesVue({search: "?contrat=mission_survival_f79"}), true);
    assert.ok(partie("mission_survival_f79", 7, {}).quartiers, "la vue active le nouveau plan");
    assert.equal(partie("mission_survival_f79", 7, {quartiersSurvies: false}).quartiers, null, "l'option explicite l'emporte");
    for (const m of ["mission_survival", "mission_survival_apc", "mission_survival_endless", "mission_carte_sulaco"])
      assert.equal(create(7, starterWeapon(m), m).quartiers, null, m + " garde sa propre activation");
    assert.equal(snapshot(create(7, "weapon_m41a", "mission_survival", "marine", {rules: quotidien})), (activerQuartiersSurvies(false), snapshot(create(7, "weapon_m41a", "mission_survival", "marine", {rules: quotidien}))), "défi quotidien inchangé");
    assert.equal(activerQuartiersSurviesVue({search: "?contrat=mission_survival_f79&sansfin=1&plan=ancien"}), false);
    assert.equal(partie("mission_survival_f79", 7, {}).quartiers, null, "plan=ancien garde l'ancien plan");
  } finally { activerQuartiersSurvies(false); }
});

test("déterminisme : même graine, même plan ; la graine fait varier le plan ; ancres fixes ; plan de la carte fermée repris", () => {
  for (const m of SURVIES_QUARTIERS) {
    const a = genererSurvie(m, 7), b = genererSurvie(m, 7), c = genererSurvie(m, 8), f = survieFiche(m);
    assert.deepEqual(a.base, b.base); assert.deepEqual(a.terrain, b.terrain); assert.deepEqual(a.casiers, b.casiers);
    assert.notDeepEqual(a.base, c.base, "la graine fait varier le plan");
    for (const p of [a, c]) {
      assert.deepEqual(p.depart, f.depart); assert.deepEqual(p.sortie, f.sortie); assert.deepEqual(p.relais, f.relais);
      assert.deepEqual(p.sas.map(s => [s.cases, s.commande]), f.sas.map(s => [s.cases, s.commande]));
      assert.equal(p.missionId, m); assert.equal(p.objectifs, undefined, "pas de balise : la Survie garde ses règles");
    }
    assert.equal(surviePlan(m, 7), surviePlan(m, 7), "plan mis en cache");
    if (REPRISES[m] && a.essais === 1) { const carte = genererCarte(REPRISES[m], 7); if (carte.essais === 1) { assert.deepEqual(a.base, carte.base, "même sol que la carte fermée du lieu"); assert.deepEqual(a.terrain, carte.terrain); } }
  }
  assert.notDeepEqual(genererSurvie("mission_survival_p12", 7).terrain, genererSurvie("mission_survival_f24", 7).terrain);
});

test("descripteur de terrain complet : forme de terrain-v144.mjs, portes de trois cases, bouches, cuves, conduites, générateurs, points d'appui", () => {
  for (const m of SURVIES_QUARTIERS) for (const seed of [1, 7, 99]) {
    const plan = genererSurvie(m, seed), T = plan.terrain, ids = plan.defs.map(q => q.id), grammaire = id => plan.defs[ids.indexOf(id)].grammaire;
    assert.equal(Object.keys(T).join(), FORME);
    assert.equal(terrainDescripteurRefus({...T, quartiers: T.quartiers.map(q => ({...q, ouvert: true}))}, plan.base), null, m);
    assert.equal(terrainDescripteurRefus(T, grilleDuPlan(plan, fermes(m))), null, "quartiers fermés inertes");
    assert.deepEqual(T.quartiers.map(q => q.ouvert), [true, ...fermes(m)]); assert.equal(T.quartiers[0].eteint, false);
    assert.ok(T.portes.length >= 4 && T.portes.every(p => p.largeur === 3 && grammaire(p.quartier) === "bloc"), "portes de largeur 3, en bloc de vie");
    for (const q of ids) assert.ok(T.bouches.filter(b => b.quartier === q).length >= 2, m + " bouches " + q);
    assert.ok(T.cuves.length >= 2, "cuves");
    assert.ok(T.conduites.length >= 1 && T.conduites.every(c => grammaire(c.quartier) === "dedale"), "conduites en dédale");
    const eteints = T.quartiers.filter(q => q.eteint);
    assert.equal(eteints.length, 1); assert.ok(T.generateurs.some(g => g.quartier === eteints[0].id), "générateur du quartier éteint");
    assert.ok(T.appuis.length >= 1 && T.appuis.every(a => a.socle && a.nom), "points d'appui avec socle");
    assert.equal(plan.casiers.length, 12); assert.ok(plan.defs.every((q, k) => plan.casiers.some(c => c[0] === k)), "des casiers dans chaque quartier");
  }
});

test("mille graines par plan : chaque plan passe le validateur (bible 181 §7), sans repli", () => {
  for (const m of SURVIES_QUARTIERS) {
    let replis = 0, essais = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const plan = genererSurvie(m, seed), v = validerSurvie(plan);
      assert.ok(v.ok, m + " graine " + seed + " : " + v.raisons.join(" ; "));
      replis += plan.repli ? 1 : 0; essais = Math.max(essais, plan.essais);
    }
    assert.equal(replis, 0, m); assert.ok(essais <= QUARTIERS_SURVIES.essais);
    assert.equal(data.validation.fallbacks_in_1000[m], 0);
  }
});

test("repli déterministe : un plan régulier par lieu, sans tirage, valide", () => {
  for (const m of SURVIES_QUARTIERS) {
    const a = survieDeRepli(m), b = survieDeRepli(m);
    assert.deepEqual(validerSurvie(a), {ok: true, raisons: []}, m);
    assert.deepEqual(a.base, b.base); assert.deepEqual(a.terrain, b.terrain); assert.deepEqual(a.casiers, b.casiers);
  }
});

test("validateur : chaque contrainte est réellement contrôlée (cas négatifs, sur chaque plan)", () => {
  for (const m of SURVIES_QUARTIERS) {
    const plan = genererSurvie(m, 3), C = plan.cols;
    assert.deepEqual(validerSurvie(plan), {ok: true, raisons: []});
    assert.deepEqual(validerSurvie(essaiDeSurvie(m, 3, plan.essais - 1)), {ok: true, raisons: []}, "l'essai retenu");
    const refus = (f, raison) => { const p = copie(plan); f(p); const v = validerSurvie(p); assert.ok(!v.ok && v.raisons.includes(raison), m + " : « " + raison + " » attendu, obtenu " + v.raisons.join(" ; ")); };
    refus(p => creuser(p, 0, 1, 1, 1, 1), "poche isolée");
    refus(p => { for (const a of p.sas.filter(s => s.quartier === 1)) murer(p, ...a.cases); }, "quartier ouvert non relié au noyau");
    refus(p => { const [x, y] = p.sortie; murer(p, x - 2, y - 2, 5, 1); murer(p, x - 2, y + 2, 5, 1); murer(p, x - 2, y - 2, 1, 5); murer(p, x + 2, y - 2, 1, 5); }, "pas de chemin du noyau à l'extraction");
    refus(p => { const [x, y] = p.sortie; murer(p, x, y, 1, 1); }, "extraction hors de son quartier");
    // Salle murée au nord, au sud et à l'est : il ne lui reste au plus qu'une sortie, à l'ouest.
    const bloc = q => plan.defs[typeof q === "number" ? q : plan.defs.findIndex(d => d.id === q)].grammaire === "bloc";
    const enfermer = r => p => { murer(p, r.x - 1, r.y - 1, r.w + 2, 1); murer(p, r.x - 1, r.y + r.h, r.w + 2, 1); murer(p, r.x + r.w, r.y - 1, 1, r.h + 2); };
    const appui = plan.terrain.appuis.find(a => bloc(a.quartier));
    assert.ok(appui, m + " : un point d'appui en bloc de vie");
    refus(enfermer(appui), "point d'appui sans deux sorties");
    // Une salle de plus de 6 × 6 en bloc de vie (la première graine qui en porte une, à partir de 3).
    let grand = null;
    for (let seed = 3; seed < 60 && !grand; seed++) { const g = genererSurvie(m, seed), r = g.salles.find(s => s.w > 6 && s.h > 6 && bloc(s.quartier)); if (r) grand = [g, r]; }
    assert.ok(grand, m + " : une salle de plus de 6 × 6 en bloc de vie");
    { const p = copie(grand[0]); enfermer(grand[1])(p); assert.ok(validerSurvie(p).raisons.includes("salle de plus de 6 × 6 sans deux sorties"), m); }
    // Un couloir de douze cases sans issue, creusé depuis l'anneau ouest du premier bloc de vie.
    const k = plan.defs.findIndex(q => q.grammaire === "bloc"), [rx, ry] = plan.defs[k].cases;
    refus(p => {
      murer(p, rx + 3, ry + 7, 13, 5); creuser(p, k, rx + 3, ry + 8, 12, 3);
      p.salles = p.salles.filter(s => s.x + s.w <= rx + 3 || s.x >= rx + 16 || s.y + s.h <= ry + 7 || s.y >= ry + 12);
    }, "cul-de-sac de plus de huit cases en bloc de vie");
    refus(p => { p.terrain.portes[0].largeur = 1; }, "porte sans la largeur du passage");
    refus(p => { p.terrain.bouches[0].inconnu = 1; }, "descripteur de terrain refusé");
    refus(p => { p.terrain.bouches = p.terrain.bouches.filter(b => b.quartier !== p.defs[1].id).concat(p.terrain.bouches.filter(b => b.quartier === p.defs[1].id).slice(0, 1)); }, "moins de deux bouches dans un quartier");
    refus(p => { p.terrain.quartiers[0].eteint = true; }, "le noyau doit être ouvert et éclairé");
    refus(p => { p.terrain.generateurs = []; }, "quartier éteint sans générateur");
    refus(p => { p.terrain.appuis = []; }, "aucun point d'appui");
    refus(p => { p.terrain.conduites = []; }, "dédale sans conduite");
    refus(p => { p.sas[0] = {...p.sas[0], commande: [p.sas[0].cases[0] + 1, p.sas[0].cases[1] + 1]}; }, "commande de sas mal placée");
    refus(p => { p.sas[p.sas.length - 1] = {...p.sas[p.sas.length - 1], commande: [...p.depart]}; }, "commande de sas hors du quartier précédent");
    refus(p => { p.sas = p.sas.filter((a, n) => n !== 0); }, "moins de deux sas pour un quartier");
    refus(p => { p.casiers.pop(); }, "casiers manquants");
    refus(p => { p.casiers[0] = [p.defs.length - 1, ...p.depart]; }, "casier hors du sol de son quartier");
    refus(p => { p.defs = p.defs.slice(0, 2); p.terrain.quartiers = p.terrain.quartiers.slice(0, 2); }, "trois à cinq quartiers attendus");
    refus(p => { p.zone[p.depart[1] * C + p.depart[0]] = 2; }, "départ ou relais hors du noyau");
    assert.deepEqual(validerSurvie({...plan, base: new Uint8Array(10)}), {ok: false, raisons: ["taille de grille"]});
    assert.deepEqual(validerPlan(plan), {ok: true, raisons: []}, "le validateur de plan de Hadley sert ici");
  }
});

test("création : noyau seul ouvert, quartiers et sas murés, ancres du plan, casiers", () => {
  for (const m of SURVIES_QUARTIERS) {
    const s = partie(m), plan = surviePlan(m, 7), C = plan.cols;
    assert.deepEqual(s.quartiers, {revision: 1, ouverts: fermes(m), tenue: fermes(m).map(() => 0)});
    assert.deepEqual(s.grid, grilleDuPlan(plan, fermes(m)));
    for (let i = 0; i < s.grid.length; i++) if (s.grid[i]) assert.equal(plan.zone[i], 1, "seul le noyau est du sol");
    for (const a of plan.sas) assert.equal(s.grid[a.cases[1] * C + a.cases[0]], 0, "sas muré");
    assert.deepEqual({x: s.p.x, y: s.p.y}, plan.site.start); assert.deepEqual(s.exit, plan.site.exit);
    assert.deepEqual({x: s.terminal.x, y: s.terminal.y}, {...plan.site.terminal});
    assert.deepEqual(quartiersLignes(s), [["Quartiers ouverts", "1/" + NOMBRE[m]]]);
    assert.deepEqual(s.cacheTerminals, []);
    assert.deepEqual(s.butin.casiers.map(c => [c.x, c.y]), plan.casiers.map(([, x, y]) => [(x + .5) * TILE, (y + .5) * TILE]), "les douze casiers du plan");
    const lieux = partie(m, 7, {quartiersSurvies: true, genre2: true}).genre2.lieux.map(l => l.id);
    assert.deepEqual(lieux, plan.terrain.appuis.map(a => a.id).filter(id => ["armurerie", "infirmerie", "atelier"].includes(id)), "lieux nommés : les salles d'appui du plan");
  }
});

test("Survie de film : ouverture à 4:00, 10:00, 16:00 annoncée 30 s avant ; moitié en Survie de quinze minutes ; aucun quartier ne se referme", () => {
  const m = "mission_survival_p12", s = partie(m, 9), plan = surviePlan(m, 9);
  s.nextSpawn = 1e9;
  assert.deepEqual([0, 1, 2].map(k => ouvertureSurvieTick(s, k)), [4, 10, 16].map(v => v * 60 * TICK));
  assert.deepEqual([0, 1, 2].map(k => ouvertureSurvieTick({...s, genre2: {courte: {}}}, k)), [2, 5, 8].map(v => v * 60 * TICK), "Survie de quinze minutes");
  assert.equal(ouvertureSurvieTick(s, 0), ouvertureTick(s, 0));
  avancer(s, 4 * 60 * TICK - 30 * TICK);
  assert.deepEqual(s.quartiers.ouverts, [false, false, false]);
  avancer(s, 1);
  assert.ok(journal(s).includes("Galeries : ouverture des sas dans 30 s"), journal(s));
  avancer(s, 30 * TICK);
  assert.deepEqual(s.quartiers.ouverts, [true, false, false]); assert.ok(journal(s).includes("Sas ouverts : Galeries"));
  assert.deepEqual(s.grid, grilleDuPlan(plan, [true, false, false]));
  avancer(s, 120); assert.deepEqual(s.quartiers.ouverts, [true, false, false]);
  for (const a of plan.sas.filter(v => v.quartier === 1)) assert.equal(s.grid[a.cases[1] * plan.cols + a.cases[0]], 1, "sas ouvert");
});

test("commande de sas : rester trois secondes à côté ouvre le quartier suivant plus tôt, dans l'ordre", () => {
  for (const m of SURVIES_QUARTIERS) {
    const s = partie(m), plan = surviePlan(m, 7), C = plan.cols, caseDe = v => Math.floor(v.y / TILE) * C + Math.floor(v.x / TILE);
    s.nextSpawn = 1e9;
    let sol = s.grid.reduce((a, b) => a + b, 0);
    for (let k = 0; k < NOMBRE[m] - 1; k++) {
      const a = plan.sas.filter(v => v.quartier === k + 1)[k % 2];
      assert.ok(s.grid[caseDe(a.point)], m + " : commande " + (k + 1) + " accessible");
      if (k + 2 < NOMBRE[m]) assert.equal(s.grid[caseDe(plan.sas.find(v => v.quartier === k + 2).point)], 0, "commande suivante encore murée");
      Object.assign(s.p, a.point); avancer(s, 2 * TICK);
      assert.equal(s.quartiers.ouverts[k], false); assert.ok(s.quartiers.tenue[k] > 0);
      s.p.x -= 400; avancer(s, 1); assert.equal(s.quartiers.tenue[k], 0, "s'éloigner remet le compte à zéro");
      Object.assign(s.p, a.point); avancer(s, 3 * TICK);
      assert.equal(s.quartiers.ouverts[k], true, m + " quartier " + (k + 1)); assert.equal(s.quartiers.tenue[k], 0);
      assert.deepEqual(s.grid, grilleDuPlan(plan, s.quartiers.ouverts));
      const apres = s.grid.reduce((x, y) => x + y, 0); assert.ok(apres > sol, "la carte grandit"); sol = apres;
      const b = plan.terrain.bouches.find(v => v.quartier === plan.defs[k + 1].id);
      assert.ok(s.nav[b.y * C + b.x] >= 0, "navigation recalculée jusqu'au nouveau quartier");
    }
    assert.ok(s.tick < 60 * TICK); assert.deepEqual(quartiersLignes(s), [["Quartiers ouverts", NOMBRE[m] + "/" + NOMBRE[m]]]);
    assert.ok(s.grid[caseDe(s.exit)] && s.nav[caseDe(s.exit)] >= 0, "extraction joignable");
    avancer(s, 600); assert.equal(s.state, "run"); assert.ok(s.quartiers.ouverts.every(Boolean));
  }
});

test("carte sans fin : même plan que la Survie du lieu ; ouverture par paliers (4:00, 8:00, 12:00), sans commande", () => {
  for (const m of SURVIES_QUARTIERS) {
    const v = carteDeMission(m), s = partie(m), plan = surviePlan(m, 7), n = NOMBRE[m] - 1;
    const seance = ouvrirSansFin(s, v);
    assert.deepEqual(s.quartiers, {revision: 1, ouverts: fermes(m), sansFin: true});
    assert.deepEqual(s.grid, grilleDuPlan(plan, fermes(m)), "même plan, noyau seul");
    assert.equal(quartiersSansFin(partie(m, 7, {})), false, "sans effet sur l'ancien plan");
    assert.deepEqual(Array.from({length: n}, (_, k) => ouvertureSurvieTick(s, k)), [240, 480, 720].slice(0, n).map(x => x * TICK));
    assert.equal(ouvertureSansFinTick(0), 2 * REGLE_SANS_FIN.palierSecondes * TICK);
    // La commande n'agit pas : trois secondes à côté n'ouvrent rien.
    const a = plan.sas.find(x => x.quartier === 1);
    s.nextSpawn = 1e9; Object.assign(s.p, a.point);
    for (let i = 0; i < 4 * TICK; i++) { keep(s); avancerSansFin(seance, {}, step); }
    assert.deepEqual(s.quartiers.ouverts, fermes(m));
    for (let i = s.tick; i < 240 * TICK - 30 * TICK; i++) { keep(s); s.enemies.length = 0; avancerSansFin(seance, {}, step); }
    assert.deepEqual(s.quartiers.ouverts, fermes(m));
    keep(s); avancerSansFin(seance, {}, step);
    assert.ok(journal(s).includes(plan.defs[1].nom + " : ouverture des sas dans 30 s"), journal(s));
    for (let i = 0; i < 30 * TICK; i++) { keep(s); s.enemies.length = 0; avancerSansFin(seance, {}, step); }
    assert.deepEqual(s.quartiers.ouverts, [true, ...fermes(m).slice(1)]);
    assert.deepEqual(s.grid, grilleDuPlan(plan, s.quartiers.ouverts)); assert.notEqual(s.state, "won");
    // L'ancien plan d'une carte sans fin ne change pas.
    const ancien = partie(m, 7, {}); ouvrirSansFin(ancien, v);
    assert.equal(ancien.quartiers, null); assert.equal(ancien.grid.length, COLS * ROWS);
  }
  // Deuxième palier d'ouverture, sur un lieu : 8:00.
  const m = "mission_survival_c17", s = partie(m), seance = ouvrirSansFin(s, carteDeMission(m));
  s.nextSpawn = 1e9;
  for (let i = 0; i < 480 * TICK; i++) { keep(s); s.enemies.length = 0; avancerSansFin(seance, {}, step); }
  assert.deepEqual(s.quartiers.ouverts, [true, true]); assert.ok(s.state === "run" || s.state === "upgrade");
});

test("terrain utilisable branché : descripteur du plan, quartier fermé inerte, ouvert avec son sas", () => {
  for (const m of SURVIES_QUARTIERS) {
    const s = partie(m, 7, {quartiersSurvies: true, terrain: true}), plan = surviePlan(m, 7);
    assert.ok(s.terrain, m); assert.equal(Object.keys(quartiersTerrain(s)).join(), FORME);
    assert.deepEqual(s.terrain.quartiers.map(q => [q.id, q.ouvert]), plan.defs.map((q, k) => [q.id, k === 0]));
    assert.equal(s.terrain.portes.length, plan.terrain.portes.length); assert.equal(s.terrain.bouches.length, plan.terrain.bouches.length);
    s.nextSpawn = 1e9; Object.assign(s.p, plan.sas[0].point); avancer(s, 3 * TICK);
    assert.deepEqual(s.terrain.quartiers.map(q => q.ouvert), [true, true, ...fermes(m).slice(1)]);
    assert.deepEqual(quartiersTerrain(s).quartiers.map(q => q.ouvert), [true, true, ...fermes(m).slice(1)]);
    avancer(s, 120); assert.equal(s.state, "run");
  }
});

test("sauvegarde : état validé, reprise, ancienne sauvegarde lisible, état falsifié refusé", () => {
  for (const m of SURVIES_QUARTIERS) {
    const s = partie(m, 7, {quartiersSurvies: true, terrain: true}), plan = surviePlan(m, 7);
    assert.deepEqual(restoreRun(serializeRun(s)).quartiers, s.quartiers);
    s.nextSpawn = 1e9; Object.assign(s.p, plan.sas[0].point); avancer(s, 3 * TICK); avancer(s, 30);
    const texte = serializeRun(s), repris = restoreRun(texte), attendu = {revision: 1, ouverts: [true, ...fermes(m).slice(1)], tenue: fermes(m).map(() => 0)};
    assert.deepEqual(repris.quartiers, attendu); assert.deepEqual(repris.grid, s.grid);
    assert.equal(repris.grid.length, GRILLES_SURVIES[m].COLS * GRILLES_SURVIES[m].ROWS);
    assert.equal(snapshot(repris), snapshot(s));
    avancer(repris, 60); avancer(s, 60);
    assert.equal(snapshot(repris), snapshot(s), "la reprise rejoue à l'identique");
    // Ancienne sauvegarde : sans le champ, elle reprend sur l'ancien plan.
    const ancienne = JSON.parse(serializeRun(partie(m, 7, {}))); delete ancienne.run.quartiers;
    const vieux = restoreRun(JSON.stringify(ancienne));
    assert.equal(vieux.quartiers, null); assert.equal(vieux.grid.length, COLS * ROWS);
    // Une partie sur l'ancien plan se reprend à l'identique même quand la vue a activé le nouveau, et inversement.
    try { activerQuartiersSurvies(true); assert.equal(restoreRun(serializeRun(partie(m, 7, {quartiersSurvies: false}))).quartiers, null); assert.deepEqual(restoreRun(texte).quartiers, attendu); }
    finally { activerQuartiersSurvies(false); }
    // Carte sans fin : l'état par paliers se sérialise et se relit.
    const f = partie(m); ouvrirSansFin(f, carteDeMission(m));
    assert.deepEqual(restoreRun(serializeRun(f)).quartiers, {revision: 1, ouverts: fermes(m), sansFin: true});
  }
  const s = partie("mission_survival_f24"), plan = surviePlan("mission_survival_f24", 7);
  s.nextSpawn = 1e9; Object.assign(s.p, plan.sas[0].point); avancer(s, 3 * TICK);
  const texte = serializeRun(s);
  const falsifier = f => { const d = JSON.parse(texte); f(d.run.quartiers, d.run); return JSON.stringify(d); };
  assert.ok(restoreRun(falsifier(() => {})));
  for (const f of [
    q => { q.revision = 2; },
    q => { q.ouverts = [true]; },
    q => { q.ouverts[0] = 1; },
    q => { q.ouverts = [false, true, false]; },    // un quartier ouvert sans le précédent
    q => { q.tenue = [0, 0]; },
    q => { q.tenue[1] = 180; },
    q => { q.tenue[0] = 5; },                       // quartier ouvert : compte à zéro
    q => { q.tenue[2] = 5; },                       // commande dans un quartier encore fermé
    q => { delete q.tenue; },                       // forme des cartes fermées
    q => { delete q.tenue; q.sansFin = true; },     // carte sans fin : rien ne s'ouvre avant le palier
    q => { q.sansFin = true; },
    q => { q.extra = 1; },
    (q, run) => { run.tick = 11 * 60 * TICK; },    // 10:00 passées, deuxième quartier encore fermé
    (q, run) => { run.quartiers = 3; }
  ]) assert.throws(() => restoreRun(falsifier(f)));
  // L'état n'est accepté que sur une Survie de film, hors défi quotidien ; celui de Hadley n'y est pas accepté.
  assert.equal(quartiersValide({quartiers: s.quartiers, missionId: "mission_survival", tick: 10, seed: 7}), false);
  assert.equal(quartiersValide({quartiers: s.quartiers, missionId: "mission_survival_f24", rules: {daily: "2026-12-12"}, tick: 10, seed: 7}), false);
  assert.equal(quartiersValide({quartiers: {revision: 1, ouverts: [false, false, false, false], tenue: [0, 0, 0, 0]}, missionId: "mission_survival_f24", tick: 10, seed: 7}), false);
  assert.ok(quartiersValide({quartiers: {revision: 1, ouverts: [true, false, false], sansFin: true}, missionId: "mission_survival_f24", tick: 240 * TICK, seed: 7}));
  assert.equal(quartiersValide({quartiers: {revision: 1, ouverts: [false, false, false], sansFin: true}, missionId: "mission_survival_f24", tick: 240 * TICK + 1, seed: 7}), false);
  assert.ok(quartiersValide({quartiers: null, missionId: "mission_survival_f24"}));
  const autre = JSON.parse(serializeRun(create(7, "weapon_m41a", "mission_extract"))); autre.run.quartiers = s.quartiers;
  assert.throws(() => restoreRun(JSON.stringify(autre)));
});

test("vue BLOCKOUT : sols par grammaire, sas hachurés, commandes de sas, libellés ; paliers en carte sans fin ; rien sans les quartiers", () => {
  const TEINTES = {bloc: "#27313a", exterieur: "#3a342a", dedale: "#302a23", ingenieur: "#1c1b20"}; // ingenieur : habillage des structures des Ingénieurs
  for (const m of SURVIES_QUARTIERS) {
    const s = partie(m), plan = surviePlan(m, 7), couleurs = new Set(), textes = [];
    const ctx = toile(); ctx.fillRect = function () { couleurs.add(this.fillStyle); }; ctx.fillText = t => { textes.push(t); };
    const sas = plan.sas[0].cases;
    dessinerCaseQuartier(ctx, s, sas[0], sas[1]);
    assert.ok(couleurs.has("#ffbf43"), "sas fermé hachuré");
    dessinerQuartiers(ctx, s);
    assert.ok(textes.some(t => /FERMÉ, OUVERTURE À 4:00/.test(t)) && textes.some(t => /FERMÉ, OUVERTURE À 10:00/.test(t)), textes.join(" | "));
    assert.ok(textes.includes("SAS") && textes.some(t => /RESTER 3 S · 4:00/.test(t)), "commandes de sas dessinées");
    const f = partie(m), sansFin = []; ouvrirSansFin(f, carteDeMission(m));
    const ctx2 = toile(); ctx2.fillText = t => { sansFin.push(t); };
    dessinerQuartiers(ctx2, f);
    assert.ok(sansFin.some(t => /FERMÉ, PALIER 2 \(4:00\)/.test(t)) && sansFin.some(t => /FERMÉ, PALIER 4 \(8:00\)/.test(t)), sansFin.join(" | "));
    assert.ok(!sansFin.includes("SAS"), "pas de commande en carte sans fin");
    s.quartiers.ouverts = s.quartiers.ouverts.map(() => true); s.grid = grilleDuPlan(plan, s.quartiers.ouverts); textes.length = 0;
    for (let y = 0; y < plan.rows; y++) for (let x = 0; x < plan.cols; x++) dessinerCaseQuartier(ctx, s, x, y);
    for (const q of plan.defs) assert.ok(couleurs.has(TEINTES[q.art ?? q.grammaire]), m + " sol " + (q.art ?? q.grammaire));
    dessinerQuartiers(ctx, s);
    for (const q of plan.defs) assert.ok(textes.includes(q.nom.toUpperCase()), q.nom);
    for (const a of plan.terrain.appuis) assert.ok(textes.includes(a.nom.toUpperCase()), a.nom);
    const rien = [];
    dessinerQuartiers({fillRect() { rien.push(1); }, fillText() { rien.push(1); }}, partie(m, 7, {}));
    assert.equal(rien.length, 0);
  }
  const source = fs.readFileSync(new URL("./quartiers-survies-v144.mjs", import.meta.url), "utf8");
  assert.ok(!source.includes("drawImage") && source.includes("PROVISOIRE") && source.includes("BLOCKOUT") && source.includes("ORIGINAUX"));
  const vue = fs.readFileSync(new URL("./view.mjs", import.meta.url), "utf8");
  assert.ok(vue.includes("activerQuartiersSurviesVue()") && vue.includes("const filmDef=ancienPlan&&s.sector"), "la vue active le plan et ne dessine pas l'ancien décor du film dessus");
});

test("partie jouée : deux minutes de Survie par lieu sur le nouveau plan, terrain compris, sans erreur", () => {
  for (const m of SURVIES_QUARTIERS) {
    const s = partie(m, 11, {quartiersSurvies: true, terrain: true});
    avancer(s, 120 * TICK);
    assert.equal(s.state, "run", m); assert.ok(s.kills >= 0 && s.enemies.every(e => Number.isFinite(e.x) && Number.isFinite(e.y)));
    assert.ok(restoreRun(serializeRun(s)), m + " : reprise en cours de partie");
  }
});
