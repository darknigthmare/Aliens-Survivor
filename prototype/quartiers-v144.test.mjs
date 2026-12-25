// v1.44 — Plan de la Survie de Hadley en cinq quartiers, zones qui s'ouvrent (bible 181, décisions 57 à 60).
// Valeurs PROVISOIRES ; visuel BLOCKOUT.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, snapshot, fits, sceneOf, TICK, TILE, COLS, ROWS} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {survivalGuide} from "./survival-guide.mjs";
import {starterWeapon} from "./survival.mjs";
import {LIEU_IDS} from "./survie-lieux-v143.mjs";
import {BUTIN} from "./survie-butin-v143.mjs";
import {GRILLE_BASE, GRILLE_QUARTIERS, grilleDe, colonnesDe} from "./grille-v144.mjs";
import {QUARTIERS, QUARTIER_DEFS, QUARTIER_IDS, SAS_DEFS, quartiersAdmis, quartiersGraine, genererPlan, planDeRepli, quartiersPlan,
  grilleDuPlan, validerPlan, sortiesDeSalle, culDeSacMax, etatsAtteignables, activerQuartiers, quartiersParDefaut, activerQuartiersVue,
  quartiersTerrain, quartiersApparitions, quartierOuvert, ouvertureTick, quartiersValide, quartiersLignes, dessinerCaseQuartier, dessinerQuartiers} from "./quartiers-v144.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/level-quartiers.v144.json", import.meta.url), "utf8"));
const C = GRILLE_QUARTIERS.COLS, R = GRILLE_QUARTIERS.ROWS;
const quiet = s => { s.nextSpawn = 1e9; return s; };
const hadley = (seed = 7, options = {quartiers: true}) => quiet(create(seed, "weapon_m41a", "mission_survival", undefined, options));
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const avancer = (s, n) => { for (let i = 0; i < n; i++) { keep(s); step(s, {}); } };
const journal = s => s.events.map(e => e.text).join(" | ");
const caseDe = (s, v) => Math.floor(v.y / TILE) * C + Math.floor(v.x / TILE);
const pixel = ([x, y]) => ({x: (x + .5) * TILE, y: (y + .5) * TILE});
const toile = () => new Proxy({}, {get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; }});
const copie = plan => ({...plan, base: plan.base.slice(), zone: plan.zone.slice()});
const murer = (plan, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) plan.base[j * C + i] = 0; };
const creuser = (plan, k, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { plan.base[j * C + i] = 1; plan.zone[j * C + i] = k + 1; } };

test("le registre reprend les valeurs du code ; statuts PROVISOIRE et BLOCKOUT ; carte de 128 × 88 cases", () => {
  assert.equal(QUARTIERS.status, "PROVISOIRE"); assert.equal(QUARTIERS.visual, "BLOCKOUT");
  assert.deepEqual(data.values, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(QUARTIERS).filter(([k]) => !["status", "visual"].includes(k))))));
  assert.deepEqual([QUARTIERS.cols, QUARTIERS.rows, QUARTIERS.tile], [128, 88, TILE]);
  assert.ok(QUARTIERS.cols > COLS && QUARTIERS.rows > ROWS, "plus grande que 64 × 44");
  assert.deepEqual(data.quartiers.map(q => [q.id, q.name, q.grammar, q.cells]), QUARTIER_DEFS.map(q => [q.id, q.nom, q.grammaire, [...q.cases]]));
  assert.deepEqual(data.sas.map(a => [a.opens, a.cells, a.command]), SAS_DEFS.map(a => [QUARTIER_IDS[a.quartier], [...a.cases], [...a.commande]]));
  assert.deepEqual(QUARTIER_DEFS.map(q => q.grammaire), ["bloc", "bloc", "exterieur", "dedale", "ruche"]);
  assert.deepEqual([...QUARTIERS.minutes], [4, 10, 16, 22]);
  // Les rectangles des quartiers ne se recouvrent pas et laissent une bande de mur pour les sas.
  QUARTIER_DEFS.forEach((a, i) => QUARTIER_DEFS.forEach((b, j) => {
    if (i < j) assert.ok(a.cases[0] + a.cases[2] < b.cases[0] || b.cases[0] + b.cases[2] < a.cases[0] || a.cases[1] + a.cases[3] < b.cases[1] || b.cases[1] + b.cases[3] < a.cases[1], a.id + " / " + b.id);
  }));
});

test("taille de grille : 64 × 44 sans les quartiers, 128 × 88 avec", () => {
  assert.deepEqual({...GRILLE_BASE}, {COLS, ROWS});
  assert.equal(grilleDe(null), GRILLE_BASE); assert.equal(grilleDe({quartiers: null}), GRILLE_BASE); assert.equal(grilleDe({quartiers: {}}), GRILLE_QUARTIERS);
  const a = hadley(7, {}), b = hadley(7);
  assert.equal(a.grid.length, COLS * ROWS); assert.equal(colonnesDe(a.grid), COLS); assert.equal(a.nav.length, COLS * ROWS);
  assert.equal(b.grid.length, C * R); assert.equal(colonnesDe(b.grid), C); assert.equal(b.nav.length, C * R); assert.equal(b.navLarge.length, C * R);
  // Collisions hors de l'ancienne grille : le pad d'extraction est au-delà de la ligne 44.
  assert.ok(b.exit.y > ROWS * TILE);
  const tout = grilleDuPlan(quartiersPlan(7), [true, true, true, true]);
  assert.ok(fits(tout, b.exit.x, b.exit.y, 17)); assert.ok(!fits(tout, 16, 16, 9)); assert.ok(!fits(tout, C * TILE + 16, 100, 9));
});

test("activation explicite : sans l'option, aucune partie ne change (parties de référence)", () => {
  assert.equal(quartiersParDefaut(), false);
  const a = hadley(7, {}), b = hadley(7, {quartiers: false}), c = hadley(7);
  assert.equal(a.quartiers, null); assert.equal(b.quartiers, null); assert.ok(c.quartiers);
  assert.equal(snapshot(b), snapshot(a));
  assert.equal(c.rng, a.rng, "le plan ne tire pas dans le générateur de la partie");
  assert.ok(a.sector.modules.length > 0, "l'ancien plan garde ses modules");
  assert.deepEqual(c.sector, {revision: 2, modules: [], barricades: []});
  // Tous les contrats portent le champ, à null ; seul Hadley, hors défi quotidien, accepte l'option.
  for (const m of ["mission_extract", "mission_survival_apc", "mission_survival_endless", "mission_survival_f79", "mission_queen_operation"])
    assert.equal(create(7, starterWeapon(m), m, undefined, {quartiers: true}).quartiers, null, m);
  assert.equal(hadley(7, {quartiers: true, rules: {directives: [], alert: 0, daily: "2026-12-12"}}).quartiers, null);
  assert.ok(quartiersAdmis("mission_survival") && !quartiersAdmis("mission_survival", {daily: "2026-12-12"}) && !quartiersAdmis("mission_survival_f79"));
  // Activation par la vue, et retour à l'ancien plan par l'adresse.
  try {
    assert.equal(activerQuartiersVue({search: "?contrat=mission_survival"}), true);
    assert.ok(hadley(7, {}).quartiers, "la vue active le nouveau plan");
    assert.equal(hadley(7, {quartiers: false}).quartiers, null, "l'option explicite l'emporte");
    assert.equal(activerQuartiersVue({search: "?contrat=mission_survival&plan=ancien"}), false);
    assert.equal(snapshot(hadley(7, {})), snapshot(a), "&plan=ancien garde l'ancien plan");
  } finally { activerQuartiers(false); }
});

test("déterminisme : même graine, même plan ; la graine fait varier le plan ; ancres fixes", () => {
  const a = genererPlan(7), b = genererPlan(7), c = genererPlan(8);
  assert.deepEqual(a.base, b.base); assert.deepEqual(a.terrain, b.terrain);
  assert.notDeepEqual(a.base, c.base);
  assert.equal(quartiersPlan(7), quartiersPlan(7), "plan gardé en mémoire");
  assert.notEqual(quartiersGraine(7, 0), quartiersGraine(7, 1)); assert.notEqual(quartiersGraine(7), quartiersGraine(8));
  for (const k of ["depart", "relais", "sortie"]) assert.deepEqual(a[k], c[k], k);
  assert.deepEqual(a.site, c.site, "départ, relais, pad et archives ne dépendent pas de la graine");
  const dehors = new Set();
  for (let seed = 1; seed <= 40; seed++) dehors.add(Buffer.from(genererPlan(seed).base).toString("latin1"));
  assert.equal(dehors.size, 40, "quarante graines, quarante plans");
  const source = fs.readFileSync(new URL("./quartiers-v144.mjs", import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
  assert.ok(!/\bs\.rng\b|Math\.random|Date\.now|from "\.\/core\.mjs"/.test(source), "ni générateur de la partie, ni hasard, ni dépendance au moteur");
});

test("descripteur de terrain : forme fixée avec terrain-v144.mjs", () => {
  const s = hadley(11), t = quartiersTerrain(s), plan = quartiersPlan(11);
  assert.equal(quartiersTerrain(hadley(11, {})), null);
  assert.deepEqual(Object.keys(t), ["quartiers", "portes", "bouches", "cuves", "conduites", "generateurs", "appuis"]);
  assert.deepEqual(t.quartiers.map(q => Object.keys(q)), QUARTIER_IDS.map(() => ["id", "grammaire", "cases", "eteint", "ouvert"]));
  assert.deepEqual(t.quartiers.map(q => q.id), [...QUARTIER_IDS]);
  for (const q of t.quartiers) {
    assert.ok(["bloc", "exterieur", "dedale", "ruche", "epave"].includes(q.grammaire));
    assert.ok(q.cases.length === 4 && q.cases.every(Number.isInteger) && typeof q.eteint === "boolean" && typeof q.ouvert === "boolean");
  }
  assert.deepEqual(t.quartiers.map(q => q.ouvert), [true, false, false, false, false]);
  assert.equal(t.quartiers[0].eteint, false, "le noyau est toujours éclairé");
  assert.ok(t.quartiers[3].eteint && t.quartiers[4].eteint);
  const dans = (e, x = e.x, y = e.y) => { const [a, b, w, h] = QUARTIER_DEFS[QUARTIER_IDS.indexOf(e.quartier)].cases; return x >= a - 1 && x <= a + w && y >= b - 1 && y <= b + h; };
  for (const p of t.portes) { assert.deepEqual(Object.keys(p), ["x", "y", "axe", "quartier", "largeur"]); assert.ok(["h", "v"].includes(p.axe) && dans(p)); assert.equal(p.largeur, QUARTIERS.largeurPorte); }
  for (const nom of ["bouches", "cuves", "generateurs"]) for (const e of t[nom]) { assert.deepEqual(Object.keys(e), ["x", "y", "quartier"], nom); assert.ok(dans(e) && plan.base[e.y * C + e.x] === 1, nom); }
  for (const c of t.conduites) { assert.deepEqual(Object.keys(c), ["x", "y", "dx", "dy", "quartier"]); assert.equal(c.quartier, "processeur"); assert.equal(Math.abs(c.dx) + Math.abs(c.dy), 1); assert.equal(plan.base[(c.y + c.dy) * C + c.x + c.dx], 1, "le jet part dans la coursive"); }
  for (const a of t.appuis) {
    assert.deepEqual(Object.keys(a), ["id", "nom", "x", "y", "w", "h", "socle", "quartier"]);
    assert.ok(a.w >= 9 && a.h >= 7 && sortiesDeSalle(plan.base, a) >= 2, a.id + " : vraie salle à deux sorties");
    assert.ok(a.socle[0] > a.x && a.socle[0] < a.x + a.w - 1 && a.socle[1] > a.y && a.socle[1] < a.y + a.h - 1, "socle dans la salle, hors des murs");
  }
  assert.deepEqual(t.appuis.map(a => [a.id, a.quartier]), [["poste_controle", "operations"], ["infirmerie", "habitation"], ["atelier", "exterieur"], ["armurerie", "processeur"]]);
  // Chaque porte est le milieu d'une ouverture de trois cases, alignée sur son axe.
  for (const p of t.portes) for (const d of [-1, 0, 1]) assert.equal(plan.base[(p.y + (p.axe === "v" ? d : 0)) * C + p.x + (p.axe === "h" ? d : 0)], 1);
  for (const q of QUARTIER_IDS) assert.ok(t.bouches.filter(b => b.quartier === q).length >= 2, q);
  assert.ok(t.bouches.filter(b => b.quartier === "ruche").length >= 6, "bouches nombreuses dans la ruche");
  assert.ok(!t.portes.some(p => p.quartier === "ruche") && !t.generateurs.some(g => g.quartier === "ruche"));
  // Bible 181 §3 : la ruche n'a ni porte ni générateur et reste éteinte, quelle que soit la graine.
  for (let seed = 1; seed <= 200; seed++) {
    const r = quartiersPlan(seed).terrain;
    assert.deepEqual(r.quartiers[4], {id: "ruche", grammaire: "ruche", cases: [84, 54, 41, 31], eteint: true, ouvert: false}, "graine " + seed);
    assert.ok(!r.portes.some(p => p.quartier === "ruche") && !r.generateurs.some(g => g.quartier === "ruche") && !r.appuis.some(a => a.quartier === "ruche"), "graine " + seed);
    assert.ok(r.portes.every(p => p.largeur === 3), "graine " + seed);
  }
  assert.deepEqual(t.generateurs.map(g => g.quartier).sort(), ["habitation", "processeur"]);
  assert.ok(t.cuves.length >= 4 && t.cuves.every(c => c.quartier === "exterieur"));
  // Après ouverture, le descripteur suit l'état de la partie.
  s.quartiers.ouverts[1] = true;
  assert.deepEqual(quartiersTerrain(s).quartiers.map(q => q.ouvert), [true, false, true, false, false]);
});

test("mille graines : chaque plan passe le validateur (bible 181 §7), sans repli", () => {
  let replis = 0, essais = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    const plan = genererPlan(seed), v = validerPlan(plan);
    assert.ok(v.ok, "graine " + seed + " : " + v.raisons.join(", "));
    replis += plan.repli; essais = Math.max(essais, plan.essais);
    assert.ok(plan.essais <= QUARTIERS.essais);
  }
  assert.equal(replis, 0, "aucune des mille graines n'a besoin du repli");
  assert.ok(essais <= QUARTIERS.essais);
  for (const seed of [0, 0xffffffff, 2 ** 31]) assert.ok(validerPlan(genererPlan(seed)).ok, "graine " + seed);
});

test("repli déterministe : un plan régulier, sans tirage, valide", () => {
  const a = planDeRepli(), b = planDeRepli();
  assert.deepEqual(a.base, b.base); assert.deepEqual(a.terrain, b.terrain);
  assert.deepEqual(validerPlan(a), {ok: true, raisons: []});
  assert.equal(etatsAtteignables(a).size, etatsAtteignables(genererPlan(3)).size);
});

test("validateur de plan : chaque contrainte est réellement contrôlée", () => {
  const plan = genererPlan(5), raisons = f => { const p = copie(plan); f(p); return validerPlan(p).raisons.join(" | "); };
  assert.deepEqual(validerPlan(plan), {ok: true, raisons: []});
  // Poche isolée : une alcôve creusée dans la bande de mur entre deux quartiers.
  assert.match(raisons(p => creuser(p, 0, 82, 30, 1, 1)), /poche isolée/);
  // Poche pour un grand corps : une pièce reliée par un passage d'une seule case.
  assert.match(raisons(p => { const a = p.terrain.appuis[1]; for (const d of p.terrain.portes) if (d.quartier === "habitation") { /* portes de l'infirmerie réduites à une case */
    const bord = d.axe === "h" ? (d.y === a.y - 1 || d.y === a.y + a.h) && d.x >= a.x && d.x < a.x + a.w : (d.x === a.x - 1 || d.x === a.x + a.w) && d.y >= a.y && d.y < a.y + a.h;
    if (bord) { murer(p, d.x - (d.axe === "h"), d.y - (d.axe === "v"), 1, 1); murer(p, d.x + (d.axe === "h"), d.y + (d.axe === "v"), 1, 1); } } }), /grand corps/);
  // Salle de plus de 6 × 6 : le poste de contrôle perd sa porte est.
  assert.match(raisons(p => murer(p, 61, 12, 1, 3)), /salle de plus de 6 × 6 sans deux sorties.*|point d'appui sans deux sorties/);
  assert.equal(sortiesDeSalle(plan.base, plan.terrain.appuis[0]), 2);
  // Cul-de-sac : l'anneau nord du noyau est coupé, le couloir ouest devient une impasse.
  assert.ok(culDeSacMax(plan, 0) <= QUARTIERS.culDeSac && culDeSacMax(plan, 1) <= QUARTIERS.culDeSac);
  assert.match(raisons(p => murer(p, 55, 3, 1, 3)), /cul-de-sac de plus de huit cases/);
  // Quartier non relié : les deux sas de l'extérieur sont murés.
  assert.match(raisons(p => { murer(p, 62, 44, 3, 3); murer(p, 20, 44, 3, 3); }), /poche isolée/);
  // Extraction : toutes portes scellées, le pad doit rester joignable ; ici il est emmuré.
  assert.match(raisons(p => { murer(p, 31, 63, 7, 1); murer(p, 31, 69, 7, 1); murer(p, 31, 63, 1, 7); murer(p, 37, 63, 1, 7); }), /pas de chemin du noyau à l'extraction/);
  // Terrain : une bouche dans un mur, une commande de sas du mauvais côté.
  assert.match(raisons(p => { p.terrain = {...p.terrain, bouches: [...p.terrain.bouches, {x: 1, y: 1, quartier: "ruche"}]}; }), /bouches hors du sol/);
  assert.match(raisons(p => { p.sas = p.sas.map((a, n) => n ? a : {...a, commande: [42, 22]}); }), /commande de sas mal placée/);
  assert.match(raisons(p => creuser(p, 0, 0, 10, 1, 1)), /sol au bord de la carte/);
  // Ruche éteinte ; portes à la largeur des passages ; descripteur accepté par le terrain utilisable.
  const terrain = f => p => { p.terrain = {...p.terrain, ...f(p.terrain)}; };
  assert.match(raisons(terrain(t => ({quartiers: t.quartiers.map(q => q.id === "ruche" ? {...q, eteint: false} : q)}))), /la ruche est toujours éteinte/);
  assert.match(raisons(terrain(t => ({generateurs: [...t.generateurs, {x: t.bouches.at(-1).x, y: t.bouches.at(-1).y, quartier: "ruche"}]}))), /la ruche n'a ni porte ni générateur/);
  assert.match(raisons(terrain(t => ({portes: t.portes.map((d, n) => n ? d : {...d, largeur: 1})}))), /porte sans la largeur du passage/);
  assert.match(raisons(p => { const d = p.terrain.portes[0]; murer(p, d.x - (d.axe === "h"), d.y - (d.axe === "v"), 1, 1); }), /passage de porte hors du sol/);
  assert.match(raisons(terrain(t => ({cuves: [...t.cuves, {...t.cuves[0]}]}))), /descripteur de terrain refusé/);
});

test("états d'ouverture : connexité quartier par quartier, quel que soit l'ordre atteignable", () => {
  for (const seed of [1, 2, 3]) {
    const plan = genererPlan(seed), etats = etatsAtteignables(plan);
    assert.ok(etats.has(0) && etats.has(15));
    for (const m of [1, 3, 7, 15]) assert.ok(etats.has(m), "ouverture à l'heure, dans l'ordre : " + m);
    assert.ok(etats.has(2), "l'extérieur peut s'ouvrir avant l'habitation : sa commande est dans le noyau");
    assert.ok(!etats.has(8), "la ruche ne s'ouvre pas depuis le noyau");
    for (const [m, {grille, petit}] of etats) {
      for (let i = 0; i < grille.length; i++) {
        const z = plan.zone[i], ouvert = z === 1 || (z > 1 && (m & (1 << (z - 2))));
        assert.equal(grille[i], plan.base[i] && ouvert ? 1 : 0);
        if (grille[i]) assert.ok(petit[i], "seed " + seed + " état " + m + " : case " + i + " reliée au départ");
      }
    }
  }
});

test("création : noyau seul ouvert, quartiers et sas murés, ancres du plan", () => {
  const s = hadley(7), plan = quartiersPlan(7);
  assert.deepEqual(s.quartiers, {revision: 1, ouverts: [false, false, false, false], tenue: [0, 0, 0, 0]});
  for (let i = 0; i < s.grid.length; i++) assert.equal(s.grid[i], plan.base[i] && plan.zone[i] === 1 ? 1 : 0);
  for (const a of SAS_DEFS) { const [x, y, w, h] = a.cases; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) assert.equal(s.grid[j * C + i], 0, "sas muré"); }
  assert.deepEqual([s.p.x, s.p.y], [pixel(plan.depart).x, pixel(plan.depart).y]);
  assert.deepEqual({x: s.terminal.x, y: s.terminal.y}, pixel(plan.relais)); assert.deepEqual(s.exit, pixel(plan.sortie));
  assert.ok(s.nav[caseDe(s, s.terminal)] > 0, "relais joignable dans le noyau");
  assert.equal(s.nav[caseDe(s, s.exit)], -1, "pad hors d'atteinte tant que l'extérieur est fermé");
  assert.deepEqual(s.cacheTerminals.map(c => c.id), ["cache_infirmary", "cache_workshop", "cache_technical"]);
  assert.deepEqual(sceneOf(s).doors, []); assert.deepEqual(s.doors, {hangar_bulkhead: true, operations_bulkhead: true}); assert.deepEqual(s.doorPressure, {});
  assert.equal(sceneOf(s).vents.length, plan.terrain.bouches.length);
  // Casiers à butin répartis par quartier ; les lieux nommés sont les salles d'appui.
  assert.ok(s.butin.casiers.length >= 10 && s.butin.casiers.length <= BUTIN.lockers);
  const parQuartier = [0, 0, 0, 0, 0];
  for (const c of s.butin.casiers) { assert.equal(plan.base[caseDe(s, c)], 1); parQuartier[plan.zone[caseDe(s, c)] - 1]++; }
  assert.ok(parQuartier.every(n => n >= 1), "au moins un casier par quartier : " + parQuartier);
  assert.ok(s.butin.casiers.filter(c => s.nav[caseDe(s, c)] >= 0).length === parQuartier[0], "seuls ceux du noyau sont joignables");
  assert.equal(s.genre2, null);
  const g = hadley(7, {quartiers: true, genre2: {duree: 30}});
  assert.deepEqual(g.genre2.lieux.map(l => l.id), ["infirmerie", "atelier", "armurerie"]);
  assert.ok(g.genre2.lieux.every(l => LIEU_IDS.includes(l.id) && !l.pris && g.nav[caseDe(g, l)] === -1), "lieux fermés avec leur quartier");
  for (const l of g.genre2.lieux) { const a = plan.terrain.appuis.find(v => v.id === l.id); assert.deepEqual({x: l.x, y: l.y}, pixel([a.x + (a.w >> 1), a.y + (a.h >> 1)])); }
});

test("ouverture à l'heure : annonce 30 s avant, grille et navigation recalculées, bouches et lieux disponibles", () => {
  const s = hadley(7, {quartiers: true, genre2: {duree: 30}}), plan = quartiersPlan(7);
  assert.deepEqual([0, 1, 2, 3].map(k => ouvertureTick(s, k) / TICK), [240, 600, 960, 1320]);
  const bouche = sceneOf(s).vents.find((v, n) => plan.terrain.bouches[n].quartier === "habitation"), lieu = s.genre2.lieux[0];
  s.tick = 240 * TICK - 30 * TICK - 2; avancer(s, 1);
  assert.doesNotMatch(journal(s), /ouverture du sas/);
  avancer(s, 1);
  assert.match(journal(s), /Blocs d’habitation et infirmerie : ouverture du sas dans 30 s\./);
  avancer(s, 30 * TICK - 1);
  assert.deepEqual(s.quartiers.ouverts, [false, false, false, false]);
  assert.equal(s.nav[caseDe(s, bouche)], -1); assert.equal(s.nav[caseDe(s, lieu)], -1);
  const avant = s.grid;
  avancer(s, 1);
  assert.equal(s.tick, 240 * TICK);
  assert.deepEqual(s.quartiers.ouverts, [true, false, false, false]);
  assert.match(journal(s), /Sas ouvert : Blocs d’habitation et infirmerie/);
  assert.notEqual(s.grid, avant, "grille recalculée");
  assert.deepEqual(s.grid, grilleDuPlan(plan, [true, false, false, false]));
  assert.ok(s.nav[caseDe(s, bouche)] > 0, "bouche du quartier active : joignable pour une embuscade");
  assert.ok(s.navLarge[caseDe(s, bouche)] >= 0, "navigation des grands corps recalculée");
  assert.ok(s.nav[caseDe(s, lieu)] > 0, "lieu nommé disponible");
  assert.ok(s.butin.casiers.some(c => plan.zone[caseDe(s, c)] === 2 && s.nav[caseDe(s, c)] > 0), "butin du quartier disponible");
  assert.ok(quartierOuvert(s, 1) && !quartierOuvert(s, 2));
  // Les trois autres s'ouvrent à 10:00, 16:00 et 22:00 ; aucun ne se referme ; le pad devient joignable.
  for (const [k, sec] of [[1, 600], [2, 960], [3, 1320]]) {
    s.tick = sec * TICK - 2; avancer(s, 1); assert.equal(s.quartiers.ouverts[k], false);
    avancer(s, 1); assert.equal(s.quartiers.ouverts[k], true, "quartier " + k);
  }
  assert.ok(s.nav[caseDe(s, s.exit)] > 0, "chemin du noyau à l'extraction");
  assert.deepEqual(s.grid, grilleDuPlan(plan, [true, true, true, true]));
  avancer(s, 600);
  assert.deepEqual(s.quartiers.ouverts, [true, true, true, true]);
  assert.deepEqual(quartiersLignes(s), [["Quartiers ouverts", "5/5"]]); assert.deepEqual(quartiersLignes(hadley(7, {})), []);
});

test("Survie de quinze minutes : les heures d'ouverture sont divisées par deux", () => {
  const s = hadley(7, {quartiers: true, genre2: {duree: 15}});
  assert.deepEqual([0, 1, 2, 3].map(k => ouvertureTick(s, k) / TICK), [120, 300, 480, 660]);
  s.tick = 120 * TICK - 30 * TICK - 1; avancer(s, 1);
  assert.match(journal(s), /ouverture du sas dans 30 s/);
  s.tick = 120 * TICK - 1; avancer(s, 1);
  assert.deepEqual(s.quartiers.ouverts, [true, false, false, false]);
});

test("commande de sas : rester trois secondes à côté ouvre le quartier plus tôt", () => {
  const s = hadley(7), plan = quartiersPlan(7), commande = plan.sas[1].point; // extérieur, depuis le noyau
  Object.assign(s.p, commande);
  avancer(s, 3 * TICK - 1);
  assert.equal(s.quartiers.tenue[1], 3 * TICK - 1); assert.equal(s.quartiers.ouverts[1], false);
  // S'éloigner remet le compte à zéro.
  Object.assign(s.p, pixel(plan.depart)); avancer(s, 1);
  assert.equal(s.quartiers.tenue[1], 0);
  Object.assign(s.p, commande); avancer(s, 3 * TICK);
  assert.deepEqual(s.quartiers.ouverts, [false, true, false, false], "l'extérieur avant l'habitation");
  assert.deepEqual(s.quartiers.tenue, [0, 0, 0, 0]);
  assert.ok(s.tick < ouvertureTick(s, 0));
  assert.match(journal(s), /Sas ouvert : Extérieur et garage/);
  assert.ok(s.nav[caseDe(s, s.exit)] > 0);
  // Une commande derrière un mur n'agit pas : celle de la ruche est dans le processeur, encore fermé.
  const ruche = plan.sas[5].point;
  assert.equal(s.grid[caseDe(s, ruche)], 0);
  // L'habitation s'ouvre ensuite à son heure, sans refermer l'extérieur.
  s.tick = ouvertureTick(s, 0) - 1; avancer(s, 1);
  assert.deepEqual(s.quartiers.ouverts, [true, true, false, false]);
});

test("apparitions : dans les quartiers ouverts seulement, et à portée du joueur", () => {
  const s = hadley(9), plan = quartiersPlan(9);
  const points = quartiersApparitions(s);
  assert.ok(points.length >= 6 && points.every(v => v.q === 0 && s.grid[caseDe(s, v)] === 1));
  s.nextSpawn = 60;
  for (let i = 0; i < 40 * TICK; i++) { keep(s); step(s, {}); }
  assert.ok(s.enemies.length + s.kills > 0, "la horde apparaît");
  for (const e of s.enemies) assert.equal(plan.zone[caseDe(s, e)], 1, "ennemi dans le noyau");
  // Tous les quartiers ouverts : les points restent proches du joueur.
  s.quartiers.ouverts = [true, true, true, true];
  const loin = quartiersApparitions(s);
  assert.ok(loin.length >= 6 && loin.every(v => Math.hypot(v.x - s.p.x, v.y - s.p.y) <= QUARTIERS.apparitionMax));
  for (const v of plan.points) assert.ok(fits(plan.base, v.x, v.y, 17), "un grand corps tient sur chaque point");
});

test("une partie jouée sur le nouveau plan : horde, guide, ouverture, sans erreur", () => {
  const s = create(21, "weapon_m41a", "mission_survival", undefined, {quartiers: true, genre2: {duree: 15}});
  const guide = survivalGuide(s);
  assert.equal(guide.stage, "relay"); assert.ok(guide.waypoint && guide.distance > 0, "le guide mène au relais sur la grande grille");
  for (let i = 0; i < 130 * TICK && s.state !== "dead"; i++) { keep(s); step(s, {x: i % 240 < 120 ? 1 : -1, y: 0}); }
  assert.notEqual(s.state, "dead");
  assert.deepEqual(s.quartiers.ouverts, [true, false, false, false]);
  assert.ok(s.kills > 0, "le Marine tire et la horde arrive");
  for (const e of s.enemies) assert.ok(fits(s.grid, e.x, e.y, 5), "ennemi sur du sol");
  assert.ok(fits(s.grid, s.p.x, s.p.y, s.p.r));
});

test("sauvegarde : état validé, reprise, ancienne sauvegarde lisible, état falsifié refusé", () => {
  const s = hadley(7, {quartiers: true, genre2: {duree: 30}}), plan = quartiersPlan(7);
  Object.assign(s.p, plan.sas[1].point); avancer(s, 3 * TICK);
  assert.deepEqual(s.quartiers.ouverts, [false, true, false, false]);
  Object.assign(s.p, s.exit); avancer(s, 30); // au-delà de l'ancienne grille de 64 × 44
  s.quartiers.tenue[0] = 0;
  const texte = serializeRun(s), repris = restoreRun(texte);
  assert.deepEqual(repris.quartiers, s.quartiers); assert.deepEqual(repris.grid, s.grid); assert.equal(repris.grid.length, C * R);
  assert.equal(snapshot(repris), snapshot(s));
  avancer(repris, 60); avancer(s, 60);
  assert.equal(snapshot(repris), snapshot(s), "la reprise rejoue à l'identique");
  // Ancienne sauvegarde : sans le champ, elle reprend sur l'ancien plan.
  const ancienne = JSON.parse(serializeRun(hadley(7, {}))); delete ancienne.run.quartiers;
  const vieux = restoreRun(JSON.stringify(ancienne));
  assert.equal(vieux.quartiers, null); assert.equal(vieux.grid.length, COLS * ROWS);
  // Une partie sur l'ancien plan se reprend à l'identique même quand la vue a activé le nouveau.
  try { activerQuartiers(true); assert.equal(restoreRun(serializeRun(hadley(7, {quartiers: false}))).quartiers, null); assert.deepEqual(restoreRun(texte).quartiers, s.quartiers); }
  finally { activerQuartiers(false); }
  const falsifier = f => { const d = JSON.parse(texte); f(d.run.quartiers, d.run); return JSON.stringify(d); };
  for (const f of [
    q => { q.revision = 3; },
    q => { q.ouverts = [true, true]; },
    q => { q.ouverts[0] = 1; },
    q => { q.ouverts = [false, false, false, true]; },      // la ruche seule : état inatteignable
    q => { q.tenue[0] = 3 * TICK; },
    q => { q.tenue[1] = 5; },                               // compte sur un quartier déjà ouvert
    q => { q.tenue = [0, 0, 0]; },
    q => { q.extra = 1; },
    (q, run) => { run.tick = 300 * TICK; },                 // 4:00 passées, habitation encore fermée
    (q, run) => { run.quartiers = 3; },
    (q, run) => { run.quartiers = null; }                   // le Marine serait dans un mur de l'ancien plan
  ]) assert.throws(() => restoreRun(falsifier(f)));
  // L'état n'est accepté que sur la Survie de Hadley, hors défi quotidien.
  assert.ok(quartiersValide({quartiers: null}));
  assert.equal(quartiersValide({quartiers: s.quartiers, missionId: "mission_survival_f79", tick: 10, seed: 7}), false);
  assert.equal(quartiersValide({quartiers: s.quartiers, missionId: "mission_survival", rules: {daily: "2026-12-12"}, tick: 10, seed: 7}), false);
  const film = JSON.parse(serializeRun(create(7, "weapon_m41a", "mission_extract"))); film.run.quartiers = s.quartiers;
  assert.throws(() => restoreRun(JSON.stringify(film)));
});

test("vue BLOCKOUT : sols par grammaire, sas, commande, libellés ; rien sans les quartiers", () => {
  const s = hadley(7), plan = quartiersPlan(7), couleurs = new Set(), textes = [];
  const ctx = {fillRect() { couleurs.add(this.fillStyle); }, fillText(t) { textes.push(t); }, strokeRect() {}, save() {}, restore() {}, setLineDash() {}, beginPath() {}, arc() {}, stroke() {}};
  s.quartiers.ouverts = [true, true, true, true]; s.grid = grilleDuPlan(plan, s.quartiers.ouverts);
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) dessinerCaseQuartier(ctx, s, x, y);
  for (const teinte of ["#27313a", "#3a342a", "#302a23", "#1b2622", "#0c1114"]) assert.ok(couleurs.has(teinte), "sol " + teinte);
  dessinerQuartiers(ctx, s);
  for (const q of QUARTIER_DEFS) assert.ok(textes.includes(q.nom.toUpperCase()), q.nom);
  assert.ok(textes.includes("POSTE DE CONTRÔLE") && textes.includes("ARMURERIE"));
  assert.ok(!textes.includes("SAS"), "plus de commande une fois tout ouvert");
  const f = hadley(7), fermes = [];
  dessinerCaseQuartier({fillRect() { fermes.push(this.fillStyle); }}, f, 45, 22);
  assert.ok(fermes.includes("#ffbf43"), "sas fermé hachuré");
  const t2 = [];
  dessinerQuartiers({...ctx, fillText(t) { t2.push(t); }}, f);
  assert.ok(t2.includes("SAS") && t2.some(t => /FERMÉ, OUVERTURE À 4:00/.test(t)) && t2.some(t => /RESTER 3 S · 10:00/.test(t)));
  f.quartiers.tenue[0] = 60; dessinerQuartiers(toile(), f);
  const rien = [];
  dessinerQuartiers({fillRect() { rien.push(1); }, fillText() { rien.push(1); }}, hadley(7, {}));
  assert.equal(rien.length, 0);
  const source = fs.readFileSync(new URL("./quartiers-v144.mjs", import.meta.url), "utf8");
  assert.ok(!source.includes("drawImage") && source.includes("PROVISOIRE") && source.includes("BLOCKOUT"));
});
