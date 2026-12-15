// v1.44 — Les quatre cartes fermées en quartiers (bible 181, décisions 57, 58 et 60 ; §7 pour les contraintes).
// Valeurs PROVISOIRES ; visuel BLOCKOUT.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, snapshot, canExtract, TICK, TILE, COLS, ROWS} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {GRILLE_BASE, GRILLE_QUARTIERS, GRILLES_CARTES, grilleDe, colonnesDe} from "./grille-v144.mjs";
import {QUARTIERS, grilleDuPlan, validerPlan, quartiersValide, quartiersLignes, quartiersTerrain, dessinerCaseQuartier, dessinerQuartiers, activerQuartiers} from "./quartiers-v144.mjs";
import {QUARTIERS_CARTES, CARTES_QUARTIERS, quartiersCartesAdmis, carteFiche, genererCarte, carteDeRepli, cartePlan, validerCarte, carteJeu, ouvertureCarteTick,
  activerQuartiersCartes, quartiersCartesParDefaut, activerQuartiersCartesVue} from "./quartiers-cartes-v144.mjs";
import {CLOSED_MAPS, CLOSED_MISSIONS_ALL, closedGrid, closedDef, closedObjective} from "./cartes-fermees-v142.mjs";
import {drawClosedMap} from "./cartes-fermees-v142-art.mjs";
import {terrainDescripteurRefus} from "./terrain-v144.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/level-quartiers-cartes.v144.json", import.meta.url), "utf8"));
const partie = (m, seed = 7, options = {quartiersCartes: true}) => create(seed, CLOSED_MAPS[m].starter, m, undefined, options);
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const avancer = (s, n) => { for (let i = 0; i < n; i++) { keep(s); step(s, {}); } };
// Rejoint la balise k, lance le maintien et le tient jusqu'au bout.
const tenir = (s, k) => {
  const o = cartePlan(s.missionId, s.seed).objectifs[k];
  Object.assign(s.p, o.point); keep(s); step(s, {interact: true});
  for (let n = 0; s.closed.step === k && n < 90 * TICK; n++) { keep(s); Object.assign(s.p, o.point); step(s, {}); }
};
const journal = s => s.events.map(e => e.text).join(" | ");
const toile = () => new Proxy({}, {get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; }});
const copie = plan => ({...plan, base: plan.base.slice(), zone: plan.zone.slice(), salles: [...plan.salles], sas: [...plan.sas], objectifs: [...plan.objectifs],
  terrain: Object.fromEntries(Object.entries(plan.terrain).map(([k, v]) => [k, v.map(e => ({...e}))]))});
const murer = (plan, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) plan.base[j * plan.cols + i] = 0; };
const creuser = (plan, k, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { plan.base[j * plan.cols + i] = 1; plan.zone[j * plan.cols + i] = k + 1; } };
const FORME = "quartiers,portes,bouches,cuves,conduites,generateurs,appuis";
const GRANDE_SALLE = {mission_carte_sulaco: "baie_hypersommeil", mission_carte_fonderie: "refectoire", mission_carte_betty: "poste_pilotage", mission_carte_navette: "passerelle"};

test("le registre reprend les valeurs du code ; statuts PROVISOIRE et BLOCKOUT ; quartiers de la bible 181 §3", () => {
  assert.equal(QUARTIERS_CARTES.status, "PROVISOIRE"); assert.equal(QUARTIERS_CARTES.visual, "BLOCKOUT");
  assert.deepEqual(data.values, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(QUARTIERS_CARTES).filter(([k]) => !["status", "visual"].includes(k))))));
  assert.deepEqual(data.cartes.map(c => c.id), [...CARTES_QUARTIERS]);
  assert.deepEqual([...CARTES_QUARTIERS].sort(), [...CLOSED_MISSIONS_ALL].sort(), "les quatre cartes fermées, et elles seules");
  for (const c of data.cartes) {
    const {status, visual_status, ...fiche} = c;
    assert.deepEqual(fiche, JSON.parse(JSON.stringify(carteFiche(c.id))), c.id);
    assert.equal(status, "PROVISOIRE"); assert.equal(visual_status, "BLOCKOUT");
  }
  const ordre = m => carteFiche(m).quartiers.map(q => q.id + ":" + q.grammaire);
  assert.deepEqual(ordre("mission_carte_sulaco"), ["hangar:exterieur", "coursives:bloc", "hypersommeil:bloc"]);
  assert.deepEqual(ordre("mission_carte_fonderie"), ["refectoire:bloc", "quartiers:bloc", "fonderie:dedale"]);
  assert.deepEqual(ordre("mission_carte_betty"), ["pont_betty:bloc", "soute:exterieur", "auriga:dedale"]);
  assert.deepEqual(ordre("mission_carte_navette"), ["pont_mess:bloc", "coursives:dedale", "machines:exterieur"]);
  assert.deepEqual([...QUARTIERS_CARTES.minutes], [5, 10]);
  for (const m of CARTES_QUARTIERS) {
    const f = carteFiche(m);
    // Les rectangles ne se recouvrent pas, laissent une bande de mur de trois cases pour les sas et tiennent dans la carte.
    f.quartiers.forEach((q, k) => {
      const [x, y, w, h] = q.cases;
      assert.ok(x >= 1 && y >= 1 && x + w <= f.cols - 1 && y + h <= f.rows - 1, m + " " + q.id);
      if (k) assert.equal(x, f.quartiers[k - 1].cases[0] + f.quartiers[k - 1].cases[2] + 3, m + " " + q.id);
    });
    assert.equal(f.sas.length, 4, "deux sas par quartier fermé : une seconde sortie");
    assert.equal(f.objectifs.length, 3); assert.equal(CLOSED_MAPS[m].objectives.length, 3);
    assert.deepEqual(f.objectifs.map(o => o.secondes * TICK), CLOSED_MAPS[m].objectives.map(o => o.hold), "durées de maintien de la carte v1.42");
    assert.ok(quartiersCartesAdmis(m));
  }
  assert.ok(!quartiersCartesAdmis("mission_survival") && !quartiersCartesAdmis("toString") && !quartiersCartesAdmis(undefined));
});

test("taille de grille : une taille par lieu, lue sur la partie et sur la longueur du tableau", () => {
  assert.deepEqual(Object.keys(GRILLES_CARTES), [...CARTES_QUARTIERS]);
  assert.deepEqual({...GRILLES_CARTES.mission_carte_sulaco}, {COLS: 96, ROWS: 64});
  assert.deepEqual({...GRILLES_CARTES.mission_carte_fonderie}, {COLS: 104, ROWS: 70});
  assert.deepEqual({...GRILLES_CARTES.mission_carte_betty}, {COLS: 96, ROWS: 58});
  assert.deepEqual({...GRILLES_CARTES.mission_carte_navette}, {COLS: 88, ROWS: 58});
  const longueurs = [GRILLE_BASE, GRILLE_QUARTIERS, ...Object.values(GRILLES_CARTES)].map(g => g.COLS * g.ROWS);
  assert.equal(new Set(longueurs).size, longueurs.length, "longueurs toutes différentes");
  assert.equal(grilleDe({quartiers: {}}), GRILLE_QUARTIERS); assert.equal(grilleDe({quartiers: null, missionId: "mission_carte_betty"}), GRILLE_BASE);
  for (const m of CARTES_QUARTIERS) {
    const a = partie(m, 7, {}), b = partie(m), g = GRILLES_CARTES[m];
    assert.equal(a.grid.length, COLS * ROWS); assert.equal(grilleDe(a), GRILLE_BASE);
    assert.equal(grilleDe(b), g); assert.equal(b.grid.length, g.COLS * g.ROWS); assert.equal(colonnesDe(b.grid), g.COLS);
    assert.equal(b.nav.length, b.grid.length); assert.equal(b.navLarge.length, b.grid.length);
    assert.ok(g.COLS > COLS && g.ROWS > ROWS, "plus grande que 64 × 44");
  }
});

test("activation explicite : sans l'option, aucune partie ne change (parties de référence, pilote des cartes fermées)", () => {
  assert.equal(quartiersCartesParDefaut(), false);
  for (const m of CARTES_QUARTIERS) {
    const a = partie(m, 7, {}), b = partie(m, 7, {quartiersCartes: false}), c = partie(m);
    assert.equal(a.quartiers, null); assert.equal(b.quartiers, null); assert.ok(c.quartiers);
    assert.equal(snapshot(b), snapshot(a));
    assert.equal(c.rng, a.rng, "le plan ne tire pas dans le générateur de la partie");
    assert.equal(closedDef(a), CLOSED_MAPS[m], "l'ancienne carte est lue telle quelle"); assert.equal(carteJeu(a), null);
    assert.deepEqual(a.grid, closedGrid(m, 0)); assert.deepEqual(closedGrid(m, 0, a), closedGrid(m, 0));
    assert.deepEqual({x: a.p.x, y: a.p.y}, {...CLOSED_MAPS[m].start}); assert.deepEqual(a.exit, {...CLOSED_MAPS[m].exit});
    assert.equal(partie(m, 7, {quartiers: true}).quartiers, null, "l'option de Hadley n'active pas les cartes fermées");
    assert.deepEqual(c.doors, a.doors); assert.equal(c.terrain, null, "pas de terrain sans son option");
  }
  // L'option n'agit que sur les cartes fermées ; l'activation de Hadley ne les touche pas.
  for (const m of ["mission_survival", "mission_extract"])
    assert.equal(create(7, "weapon_m41a", m, undefined, {quartiersCartes: true}).quartiers, null, m);
  try { activerQuartiers(true); assert.equal(partie("mission_carte_sulaco", 7, {}).quartiers, null); } finally { activerQuartiers(false); }
  // Activation par la vue, et retour à l'ancien plan par l'adresse (&plan=ancien).
  try {
    assert.equal(activerQuartiersCartesVue({search: "?contrat=mission_carte_sulaco"}), true);
    assert.ok(partie("mission_carte_sulaco", 7, {}).quartiers, "la vue active le nouveau plan");
    assert.equal(partie("mission_carte_sulaco", 7, {quartiersCartes: false}).quartiers, null, "l'option explicite l'emporte");
    assert.equal(create(7, "weapon_m41a", "mission_survival").quartiers, null, "Hadley garde sa propre activation");
    assert.equal(activerQuartiersCartesVue({search: "?contrat=mission_carte_sulaco&plan=ancien"}), false);
    assert.equal(partie("mission_carte_sulaco", 7, {}).quartiers, null, "plan=ancien garde l'ancien plan");
  } finally { activerQuartiersCartes(false); }
});

test("déterminisme : même graine, même plan ; la graine fait varier le plan ; ancres fixes ; un plan par lieu", () => {
  for (const m of CARTES_QUARTIERS) {
    const a = genererCarte(m, 7), b = genererCarte(m, 7), c = genererCarte(m, 8), f = carteFiche(m);
    assert.deepEqual(a.base, b.base); assert.deepEqual(a.terrain, b.terrain);
    assert.notDeepEqual(a.base, c.base, "la graine fait varier le plan");
    for (const p of [a, c]) {
      assert.deepEqual(p.depart, f.depart); assert.deepEqual(p.sortie, f.sortie);
      assert.deepEqual(p.objectifs.map(o => o.case), f.objectifs.map(o => o.en));
      assert.deepEqual(p.sas.map(s => s.cases), f.sas.map(s => s.cases));
    }
    assert.equal(cartePlan(m, 7), cartePlan(m, 7), "plan mis en cache");
  }
  assert.notDeepEqual(genererCarte("mission_carte_betty", 7).terrain, genererCarte("mission_carte_navette", 7).terrain);
});

test("descripteur de terrain complet : forme de terrain-v144.mjs, portes de trois cases, bouches, cuves, conduites, générateurs, points d'appui", () => {
  for (const m of CARTES_QUARTIERS) for (const seed of [1, 7, 99]) {
    const plan = genererCarte(m, seed), T = plan.terrain, ids = plan.defs.map(q => q.id), grammaire = id => plan.defs[ids.indexOf(id)].grammaire;
    assert.equal(Object.keys(T).join(), FORME);
    assert.equal(terrainDescripteurRefus({...T, quartiers: T.quartiers.map(q => ({...q, ouvert: true}))}, plan.base), null, m);
    assert.equal(terrainDescripteurRefus(T, grilleDuPlan(plan, [false, false])), null, "quartiers fermés inertes");
    assert.deepEqual(T.quartiers.map(q => q.ouvert), [true, false, false]); assert.equal(T.quartiers[0].eteint, false);
    assert.ok(T.portes.length >= 4 && T.portes.every(p => p.largeur === 3 && grammaire(p.quartier) === "bloc"), "portes de largeur 3, en bloc de vie");
    for (const q of ids) assert.ok(T.bouches.filter(b => b.quartier === q).length >= 2, m + " bouches " + q);
    assert.ok(T.cuves.length >= 2, "cuves");
    if (ids.some(q => grammaire(q) === "dedale")) assert.ok(T.conduites.length >= 1 && T.conduites.every(c => grammaire(c.quartier) === "dedale"), "conduites en dédale");
    else assert.equal(T.conduites.length, 0);
    const eteints = T.quartiers.filter(q => q.eteint);
    assert.equal(eteints.length, 1); assert.ok(T.generateurs.some(g => g.quartier === eteints[0].id), "générateur du quartier éteint");
    assert.ok(T.appuis.length >= 2 && T.appuis.every(a => a.socle && a.nom), "points d'appui avec socle");
  }
});

test("mille graines par carte : chaque plan passe le validateur (bible 181 §7), sans repli", () => {
  for (const m of CARTES_QUARTIERS) {
    let replis = 0, essais = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const plan = genererCarte(m, seed), v = validerCarte(plan);
      assert.ok(v.ok, m + " graine " + seed + " : " + v.raisons.join(" ; "));
      replis += plan.repli ? 1 : 0; essais = Math.max(essais, plan.essais);
    }
    assert.equal(replis, 0, m); assert.ok(essais <= QUARTIERS_CARTES.essais);
    assert.equal(data.validation.fallbacks_in_1000[m], 0);
  }
});

test("repli déterministe : un plan régulier par carte, sans tirage, valide", () => {
  for (const m of CARTES_QUARTIERS) {
    const a = carteDeRepli(m), b = carteDeRepli(m);
    assert.deepEqual(validerCarte(a), {ok: true, raisons: []}, m);
    assert.deepEqual(a.base, b.base); assert.deepEqual(a.terrain, b.terrain);
  }
});

test("validateur : chaque contrainte est réellement contrôlée (cas négatifs, sur chaque carte)", () => {
  for (const m of CARTES_QUARTIERS) {
    const plan = genererCarte(m, 3), C = plan.cols;
    assert.deepEqual(validerCarte(plan), {ok: true, raisons: []});
    const refus = (f, raison) => { const p = copie(plan); f(p); const v = validerCarte(p); assert.ok(!v.ok && v.raisons.includes(raison), m + " : « " + raison + " » attendu, obtenu " + v.raisons.join(" ; ")); };
    refus(p => creuser(p, 0, 1, 1, 1, 1), "poche isolée");
    refus(p => { for (const a of p.sas.filter(s => s.quartier === 1)) murer(p, ...a.cases); }, "quartier ouvert non relié au noyau");
    refus(p => { const [x, y] = p.sortie; murer(p, x - 2, y - 2, 5, 1); murer(p, x - 2, y + 2, 5, 1); murer(p, x - 2, y - 2, 1, 5); murer(p, x + 2, y - 2, 1, 5); }, "pas de chemin du noyau à l'extraction");
    refus(p => { const [x, y] = p.sortie; murer(p, x, y, 1, 1); }, "extraction hors de son quartier");
    const grande = plan.terrain.appuis.find(a => a.id === GRANDE_SALLE[m]), k = plan.defs.findIndex(q => q.id === grande.quartier);
    assert.ok(grande.w > 6 && grande.h > 6 && plan.defs[k].grammaire === "bloc");
    refus(p => murer(p, grande.x - 1, grande.y + grande.h, grande.w + 2, 1), "salle de plus de 6 × 6 sans deux sorties");
    refus(p => murer(p, grande.x - 1, grande.y + grande.h, grande.w + 2, 1), "point d'appui sans deux sorties");
    // La grande salle murée, un couloir de douze cases sans issue à sa place.
    refus(p => {
      murer(p, grande.x - 1, grande.y - 1, grande.w + 2, grande.h + 2);
      p.salles = p.salles.filter(s => !(s.x === grande.x && s.y === grande.y)); p.terrain.appuis = p.terrain.appuis.filter(a => a.id !== grande.id);
      creuser(p, k, grande.x - 1, grande.y + 2, 12, 3);
    }, "cul-de-sac de plus de huit cases en bloc de vie");
    refus(p => { p.terrain.portes[0].largeur = 1; }, "porte sans la largeur du passage");
    refus(p => { p.terrain.bouches[0].inconnu = 1; }, "descripteur de terrain refusé");
    refus(p => { p.terrain.bouches = p.terrain.bouches.filter(b => b.quartier !== p.defs[1].id).concat(p.terrain.bouches.filter(b => b.quartier === p.defs[1].id).slice(0, 1)); }, "moins de deux bouches dans un quartier");
    refus(p => { p.terrain.quartiers[0].eteint = true; }, "le noyau doit être ouvert et éclairé");
    refus(p => { p.terrain.generateurs = []; }, "quartier éteint sans générateur");
    refus(p => { p.terrain.appuis = []; }, "aucun point d'appui");
    refus(p => { p.objectifs[1] = {...p.objectifs[1], case: [...p.depart]}; }, "balise hors de son quartier");
    refus(p => { const b = p.terrain.bouches.find(v => v.quartier === p.defs[2].id); p.objectifs[2] = {...p.objectifs[2], case: [b.x, b.y]}; }, "balise sur un élément de terrain");
    refus(p => { p.sas[0] = {...p.sas[0], commande: [...p.depart]}; }, "sas sans la balise du quartier précédent");
    refus(p => { const a = p.sas[0]; p.sas[0] = {...a, commande: [a.cases[0] + 1, a.cases[1] + 1]}; }, "commande de sas mal placée");
    refus(p => { p.zone[p.depart[1] * C + p.depart[0]] = 2; }, "départ ou relais hors du noyau");
    assert.deepEqual(validerCarte({...plan, base: new Uint8Array(10)}), {ok: false, raisons: ["taille de grille"]});
    // Le validateur de plan de Hadley est bien celui qui sert ici : mêmes raisons sur le même plan.
    assert.deepEqual(validerPlan(plan), {ok: true, raisons: []});
  }
});

test("création : noyau seul ouvert, quartiers et sas murés, ancres du plan, carte lue par le directeur", () => {
  for (const m of CARTES_QUARTIERS) {
    const s = partie(m), plan = cartePlan(m, 7), C = plan.cols, def = closedDef(s), ancien = CLOSED_MAPS[m];
    assert.deepEqual(s.quartiers, {revision: 1, ouverts: [false, false]});
    assert.deepEqual(s.grid, grilleDuPlan(plan, [false, false]));
    for (let i = 0; i < s.grid.length; i++) if (s.grid[i]) assert.equal(plan.zone[i], 1, "seul le noyau est du sol");
    for (const a of plan.sas) assert.equal(s.grid[a.cases[1] * C + a.cases[0]], 0, "sas muré");
    assert.deepEqual({x: s.p.x, y: s.p.y}, plan.site.start); assert.deepEqual(s.exit, plan.site.exit);
    assert.deepEqual({x: s.terminal.x, y: s.terminal.y}, {...plan.objectifs[0].point}); assert.equal(s.terminal.activated, false);
    assert.equal(def, carteJeu(s)); assert.notEqual(def, ancien);
    assert.deepEqual([def.id, def.label, def.starter, def.exitLabel, def.horde, def.palette], [ancien.id, ancien.label, ancien.starter, ancien.exitLabel, ancien.horde, ancien.palette]);
    assert.deepEqual(def.objectives.map(o => [o.point, o.hold]), plan.objectifs.map(o => [{...o.point}, o.hold]));
    assert.equal(closedObjective(s), plan.objectifs[0].label);
    assert.deepEqual(quartiersLignes(s), [["Quartiers ouverts", "1/3"]]);
    assert.deepEqual(s.cacheTerminals, []); assert.equal(s.closed.step, 0);
  }
});

test("chaque balise tenue ouvre les sas du quartier suivant ; la dernière fait venir le chef ; l'extraction s'ouvre", () => {
  for (const m of CARTES_QUARTIERS) {
    const s = partie(m), plan = cartePlan(m, 7), C = plan.cols, sol = () => s.grid.reduce((a, b) => a + b, 0);
    const caseDe = v => Math.floor(v.y / TILE) * C + Math.floor(v.x / TILE);
    let avant = sol();
    for (let k = 0; k < 3; k++) {
      assert.ok(s.grid[caseDe(plan.objectifs[k].point)], "balise " + (k + 1) + " accessible");
      if (k < 2) assert.equal(s.grid[caseDe(plan.objectifs[k + 1].point)], 0, "balise suivante encore murée");
      tenir(s, k);
      assert.equal(s.closed.step, k + 1, m + " balise " + (k + 1));
      assert.deepEqual(s.quartiers.ouverts, [true, k >= 1]);
      if (k < 2) {
        assert.ok(sol() > avant, "la carte grandit"); avant = sol();
        assert.deepEqual(s.grid, grilleDuPlan(plan, s.quartiers.ouverts));
        for (const a of plan.sas.filter(v => v.quartier === k + 1)) assert.equal(s.grid[a.cases[1] * C + a.cases[0]], 1, "sas ouvert");
        assert.ok(s.nav[caseDe(plan.objectifs[k + 1].point)] >= 0, "navigation recalculée jusqu'à la balise suivante");
      }
    }
    assert.ok(s.bossSpawned, "le chef arrive au dernier maintien");
    assert.deepEqual(quartiersLignes(s), [["Quartiers ouverts", "3/3"]]);
    s.bossDefeated = true;
    assert.ok(canExtract(s)); assert.ok(s.grid[caseDe(s.exit)] && s.nav[caseDe(s.exit)] >= 0, "extraction joignable");
  }
});

test("minute limite : annonce 30 s avant, puis les sas s'ouvrent sans la balise ; aucun quartier ne se referme", () => {
  const s = partie("mission_carte_betty", 9), plan = cartePlan("mission_carte_betty", 9);
  s.nextSpawn = 1e9;
  assert.deepEqual([ouvertureCarteTick(0), ouvertureCarteTick(1)], [5 * 60 * TICK, 10 * 60 * TICK]);
  avancer(s, ouvertureCarteTick(0) - 30 * TICK);
  assert.deepEqual(s.quartiers.ouverts, [false, false]);
  avancer(s, 1);
  assert.ok(journal(s).includes("Soute : ouverture des sas dans 30 s"), journal(s));
  avancer(s, 30 * TICK);
  assert.deepEqual(s.quartiers.ouverts, [true, false]); assert.ok(journal(s).includes("Sas ouverts : Soute"));
  assert.equal(s.closed.step, 0, "la balise reste à tenir");
  assert.deepEqual(s.grid, grilleDuPlan(plan, [true, false]));
  avancer(s, ouvertureCarteTick(1) - s.tick + 1);
  assert.deepEqual(s.quartiers.ouverts, [true, true]);
  avancer(s, 120); assert.deepEqual(s.quartiers.ouverts, [true, true]);
});

test("terrain utilisable branché : descripteur du plan, quartier fermé inerte, ouvert avec son sas", () => {
  for (const m of CARTES_QUARTIERS) {
    const s = partie(m, 7, {quartiersCartes: true, terrain: true}), plan = cartePlan(m, 7);
    assert.ok(s.terrain, m); assert.equal(Object.keys(quartiersTerrain(s)).join(), FORME);
    assert.deepEqual(s.terrain.quartiers.map(q => [q.id, q.ouvert]), plan.defs.map((q, k) => [q.id, k === 0]));
    assert.equal(s.terrain.portes.length, plan.terrain.portes.length); assert.equal(s.terrain.bouches.length, plan.terrain.bouches.length);
    tenir(s, 0);
    assert.deepEqual(s.terrain.quartiers.map(q => q.ouvert), [true, true, false]);
    assert.deepEqual(quartiersTerrain(s).quartiers.map(q => q.ouvert), [true, true, false]);
    avancer(s, 120); assert.equal(s.state, "run");
    assert.equal(partie(m, 7, {terrain: true}).terrain, null, "pas de terrain sur l'ancien plan des cartes fermées");
  }
});

test("sauvegarde : état validé, reprise, ancienne sauvegarde lisible, état falsifié refusé", () => {
  for (const m of CARTES_QUARTIERS) {
    const s = partie(m, 7, {quartiersCartes: true, terrain: true});
    assert.deepEqual(restoreRun(serializeRun(s)).quartiers, s.quartiers);
    tenir(s, 0); avancer(s, 30);
    const texte = serializeRun(s), repris = restoreRun(texte);
    assert.deepEqual(repris.quartiers, {revision: 1, ouverts: [true, false]}); assert.deepEqual(repris.grid, s.grid);
    assert.equal(repris.grid.length, GRILLES_CARTES[m].COLS * GRILLES_CARTES[m].ROWS);
    assert.equal(snapshot(repris), snapshot(s));
    avancer(repris, 60); avancer(s, 60);
    assert.equal(snapshot(repris), snapshot(s), "la reprise rejoue à l'identique");
    // Ancienne sauvegarde : sans le champ, elle reprend sur l'ancien plan.
    const ancienne = JSON.parse(serializeRun(partie(m, 7, {}))); delete ancienne.run.quartiers;
    const vieux = restoreRun(JSON.stringify(ancienne));
    assert.equal(vieux.quartiers, null); assert.equal(vieux.grid.length, COLS * ROWS);
    // Une partie sur l'ancien plan se reprend à l'identique même quand la vue a activé le nouveau.
    try { activerQuartiersCartes(true); assert.equal(restoreRun(serializeRun(partie(m, 7, {quartiersCartes: false}))).quartiers, null); assert.deepEqual(restoreRun(texte).quartiers, repris.quartiers ? {revision: 1, ouverts: [true, false]} : null); }
    finally { activerQuartiersCartes(false); }
  }
  const s = partie("mission_carte_fonderie"); tenir(s, 0);
  const texte = serializeRun(s);
  const falsifier = f => { const d = JSON.parse(texte); f(d.run.quartiers, d.run); return JSON.stringify(d); };
  assert.ok(restoreRun(falsifier(() => {})));
  for (const f of [
    q => { q.revision = 2; },
    q => { q.ouverts = [true]; },
    q => { q.ouverts[0] = 1; },
    q => { q.ouverts = [false, false]; },          // balise 1 tenue, quartier encore fermé
    q => { q.ouverts = [true, true]; },            // balise 2 non tenue, 10:00 non passées
    q => { q.tenue = [0, 0]; },                    // forme de Hadley
    q => { q.extra = 1; },
    (q, run) => { run.tick = 11 * 60 * TICK; },    // 10:00 passées, dernier quartier encore fermé
    (q, run) => { run.quartiers = 3; }
  ]) assert.throws(() => restoreRun(falsifier(f)));
  // L'état n'est accepté que sur une carte fermée ; celui de Hadley n'y est pas accepté, et inversement.
  assert.equal(quartiersValide({quartiers: s.quartiers, missionId: "mission_survival", tick: 10, seed: 7}), false);
  assert.equal(quartiersValide({quartiers: {revision: 1, ouverts: [false, false, false, false], tenue: [0, 0, 0, 0]}, missionId: "mission_carte_fonderie", tick: 10, seed: 7, closed: {step: 0, holdUntil: 0}}), false);
  assert.ok(quartiersValide({quartiers: null, missionId: "mission_carte_fonderie"}));
  const autre = JSON.parse(serializeRun(create(7, "weapon_m41a", "mission_extract"))); autre.run.quartiers = s.quartiers;
  assert.throws(() => restoreRun(JSON.stringify(autre)));
});

test("vue BLOCKOUT : sols par grammaire, sas hachurés, libellés des quartiers, balises ; rien sans les quartiers", () => {
  const TEINTES = {bloc: "#27313a", exterieur: "#3a342a", dedale: "#302a23"};
  for (const m of CARTES_QUARTIERS) {
    const s = partie(m), plan = cartePlan(m, 7), couleurs = new Set(), textes = [];
    const ctx = toile(); ctx.fillRect = function () { couleurs.add(this.fillStyle); }; ctx.fillText = t => { textes.push(t); };
    const sas = plan.sas[0].cases;
    dessinerCaseQuartier(ctx, s, sas[0], sas[1]);
    assert.ok(couleurs.has("#ffbf43"), "sas fermé hachuré");
    dessinerQuartiers(ctx, s);
    assert.ok(textes.some(t => /FERMÉ, BALISE 1 OU 5:00/.test(t)) && textes.some(t => /FERMÉ, BALISE 2 OU 10:00/.test(t)), textes.join(" | "));
    assert.ok(!textes.includes("SAS"), "pas de commande de sas : la balise en tient lieu");
    s.quartiers.ouverts = [true, true]; s.grid = grilleDuPlan(plan, s.quartiers.ouverts); textes.length = 0;
    for (let y = 0; y < plan.rows; y++) for (let x = 0; x < plan.cols; x++) dessinerCaseQuartier(ctx, s, x, y);
    for (const q of plan.defs) assert.ok(couleurs.has(TEINTES[q.grammaire]), m + " sol " + q.grammaire);
    assert.ok(couleurs.has("#0c1114"), "murs");
    dessinerQuartiers(ctx, s);
    for (const q of plan.defs) assert.ok(textes.includes(q.nom.toUpperCase()), q.nom);
    for (const a of plan.terrain.appuis) assert.ok(textes.includes(a.nom.toUpperCase()), a.nom);
    drawClosedMap(ctx, s);
    assert.ok(textes.includes(CLOSED_MAPS[m].exitLabel) && textes.includes("BLOCKOUT · plan original, non fidèle") && textes.includes("1") && textes.includes("3"));
    const rien = [];
    dessinerQuartiers({fillRect() { rien.push(1); }, fillText() { rien.push(1); }}, partie(m, 7, {}));
    assert.equal(rien.length, 0);
  }
  const source = fs.readFileSync(new URL("./quartiers-cartes-v144.mjs", import.meta.url), "utf8");
  assert.ok(!source.includes("drawImage") && source.includes("PROVISOIRE") && source.includes("BLOCKOUT") && source.includes("ORIGINAUX"));
  assert.equal(QUARTIERS_CARTES.largeurPorte, QUARTIERS.largeurPorte);
});
