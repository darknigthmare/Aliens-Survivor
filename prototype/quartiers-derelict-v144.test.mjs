// v1.44 — Survie sur le Derelict, en quartiers (bible 181, décisions 57 à 60 ; §7 pour les contraintes).
// Valeurs PROVISOIRES ; visuel BLOCKOUT.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, snapshot, TICK, TILE, COLS, ROWS} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {starterWeapon} from "./survival.mjs";
import {GRILLE_QUARTIERS, grilleDe} from "./grille-v144.mjs";
import {QUARTIERS, grilleDuPlan, quartiersPlan, quartiersValide, quartiersLignes, quartiersTerrain, sortiesDeSalle, dessinerCaseQuartier, dessinerQuartiers, activerQuartiers, ouvertureTick} from "./quartiers-v144.mjs";
import {grammaireArt} from "./quartiers-art-v144.mjs";
import {QUARTIERS_DERELICT, DERELICT_MISSION, DERELICT_LIEU, quartiersDerelictAdmis, derelictFiche, OEUFS_LOIN_DES_PUITS, DERELICT_ARRIVEES_PUITS, genererDerelict, derelictDeRepli, derelictPlan, validerDerelict, essaiDeDerelict,
  activerQuartiersDerelict, quartiersDerelictParDefaut, activerQuartiersDerelictVue, derelictOeufs, DERELICT_CONTRAT_ID} from "./quartiers-derelict-v144.mjs";
import {terrainDescripteurRefus} from "./terrain-v144.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/level-quartiers-derelict.v144.json", import.meta.url), "utf8"));
const M = DERELICT_MISSION, ARME = "weapon_m41a";
const partie = (seed = 7, options = {quartiersDerelict: true}, m = M) => create(seed, ARME, m, undefined, options);
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const avancer = (s, n) => { for (let i = 0; i < n; i++) { keep(s); step(s, {}); } };
const journal = s => s.events.map(e => e.text).join(" | ");
const toile = () => new Proxy({}, {get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; }});
const copie = plan => ({...plan, base: plan.base.slice(), zone: plan.zone.slice(), salles: [...plan.salles], sas: [...plan.sas], casiers: plan.casiers.map(c => [...c]), points: [...plan.points],
  terrain: Object.fromEntries(Object.entries(plan.terrain).map(([k, v]) => [k, v.map(e => ({...e}))]))});
const murer = (plan, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) plan.base[j * plan.cols + i] = 0; };
const creuser = (plan, k, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { plan.base[j * plan.cols + i] = 1; plan.zone[j * plan.cols + i] = k + 1; } };
const FORME = "quartiers,portes,bouches,cuves,conduites,generateurs,appuis";
const FERMES = [false, false, false, false];
const ETAT = {revision: 1, ouverts: FERMES, tenue: [0, 0, 0, 0], lieu: "derelict"};

test("le registre reprend les valeurs du code ; statuts PROVISOIRE et BLOCKOUT ; fiche du lieu ; classement de source", () => {
  assert.equal(QUARTIERS_DERELICT.status, "PROVISOIRE"); assert.equal(QUARTIERS_DERELICT.visual, "BLOCKOUT");
  assert.deepEqual(data.values, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(QUARTIERS_DERELICT).filter(([k]) => !["status", "visual"].includes(k))))));
  // Registre épinglé par empreinte (manifestes v1.63 à v1.69) : ancres corrigées déclarées à part (v1.44p).
  const anc = JSON.parse(fs.readFileSync(new URL("../data/level-quartiers-derelict-ancres.v144p.json", import.meta.url), "utf8"));
  assert.deepEqual(anc.avant, {relais: data.lieu.relais, sortie: data.lieu.sortie});
  const {status, visual_status, ...fiche} = {...data.lieu, ...anc.lieu};
  assert.deepEqual(fiche, JSON.parse(JSON.stringify(derelictFiche())));
  assert.equal(status, "PROVISOIRE"); assert.equal(visual_status, "BLOCKOUT");
  const f = derelictFiche();
  assert.deepEqual(f.quartiers.map(q => q.id + ":" + q.grammaire), ["plateau:exterieur", "abords:exterieur", "galeries:epave", "pilote:epave", "soute:epave"]);
  assert.deepEqual(f.quartiers.map(q => q.eteint), [false, false, true, true, true], "le noyau et l'extérieur sont éclairés, l'épave est éteinte");
  assert.deepEqual([f.cols, f.rows], [GRILLE_QUARTIERS.COLS, GRILLE_QUARTIERS.ROWS]);
  for (const q of f.quartiers) { const [x, y, w, h] = q.cases; assert.ok(x >= 1 && y >= 1 && x + w <= f.cols - 1 && y + h <= f.rows - 1, q.id); }
  assert.deepEqual(f.sas.map(a => a.ouvre), ["abords", "abords", "galeries", "galeries", "pilote", "pilote", "soute", "soute"], "deux sas par quartier fermé");
  for (const a of f.sas) assert.deepEqual(a.cases.slice(2), [3, 3], "sas de trois cases");
  assert.equal(f.sortieQuartier, "plateau"); assert.equal(f.contrat, "mission_survival");
  // Aucun chiffre de règle propre : ceux du plan de Hadley.
  for (const k of ["minutes", "annonceSecondes", "commandeSecondes", "commandePortee", "essais", "casiers", "largeurPorte"]) assert.deepEqual(QUARTIERS_DERELICT[k], QUARTIERS[k], k);
  // Classement de source : le lieu vient des films ; le plan intérieur et la Survie sont des créations du jeu.
  assert.equal(data.source.lieu.classement, "FILM"); assert.equal(data.source.plan_interieur.classement, "ORI"); assert.equal(data.source.survie.classement, "ORI");
});

test("activation explicite : sans l'option, aucune partie ne change (parties de référence, Hadley en quartiers, défi quotidien, autres contrats)", () => {
  assert.equal(quartiersDerelictParDefaut(), false);
  const a = partie(12345, {}), b = partie(12345, {quartiersDerelict: false});
  assert.equal(a.quartiers, null); assert.equal(a.grid.length, COLS * ROWS);
  assert.equal(snapshot(b), snapshot(a), "parties de référence inchangées");
  avancer(a, 600); avancer(b, 600); assert.equal(snapshot(b), snapshot(a));
  // Hadley en quartiers garde son plan et son état, sans le champ `lieu`.
  const h = partie(12345, {quartiers: true});
  assert.deepEqual(h.quartiers, {revision: 1, ouverts: FERMES, tenue: [0, 0, 0, 0]}); assert.deepEqual(h.grid, grilleDuPlan(quartiersPlan(12345), FERMES));
  // Le Derelict prend le pas sur Hadley quand les deux options sont données (c'est le cas dans la vue).
  assert.deepEqual(partie(12345, {quartiers: true, quartiersDerelict: true}).quartiers, ETAT);
  // Jamais sur un autre contrat, ni au défi quotidien.
  for (const m of ["mission_survival_apc", "mission_survival_endless", "mission_extract", "mission_survival_f79", "mission_carte_sulaco"])
    assert.notEqual(create(12345, starterWeapon(m), m, undefined, {quartiersDerelict: true}).quartiers?.lieu, "derelict", m);
  assert.equal(create(12345, ARME, M, "marine", {quartiersDerelict: true, rules: {directives: [], alert: 0, daily: "2026-12-12"}}).quartiers, null, "défi quotidien");
  assert.equal(quartiersDerelictAdmis(M), true); assert.equal(quartiersDerelictAdmis(M, {daily: "2026-12-12"}), false); assert.equal(quartiersDerelictAdmis("mission_survival_f79"), false);
  // La vue : seulement avec &lieu=derelict ; &plan=ancien garde l'ancien plan.
  try {
    assert.equal(activerQuartiersDerelictVue({search: "?contrat=mission_survival"}), false); assert.equal(partie(7, {}).quartiers, null);
    assert.equal(activerQuartiersDerelictVue({search: "?contrat=mission_survival&lieu=derelict&plan=ancien"}), false);
    assert.equal(activerQuartiersDerelictVue({search: "?contrat=mission_survival&lieu=derelict"}), true);
    assert.deepEqual(partie(7, {}).quartiers, ETAT);
    activerQuartiers(true); assert.deepEqual(partie(7, {}).quartiers, ETAT, "devant le plan de Hadley que la vue active par défaut");
  } finally { activerQuartiersDerelict(false); activerQuartiers(false); }
});

test("déterminisme : même graine, même plan ; la graine fait varier le plan ; ancres fixes ; le générateur de la partie n'est pas lu", () => {
  const a = genererDerelict(42), b = genererDerelict(42), c = genererDerelict(43);
  assert.deepEqual(a.base, b.base); assert.deepEqual(a.terrain, b.terrain); assert.deepEqual(a.casiers, b.casiers);
  assert.notDeepEqual(a.base, c.base);
  for (const p of [a, c, derelictDeRepli()]) { assert.deepEqual([p.depart, p.relais, p.sortie], [[15, 43], [26, 46], [17, 45]]); assert.deepEqual(p.sas.map(s => s.cases), derelictFiche().sas.map(s => s.cases)); }
  assert.equal(derelictPlan(42), derelictPlan(42), "plan mis en cache");
  const source = fs.readFileSync(new URL("./quartiers-derelict-v144.mjs", import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
  assert.ok(!/\bs\.rng\b|Math\.random|Date\.now|from "\.\/core\.mjs"/.test(source));
  const s = partie(5), t = partie(5, {});
  assert.deepEqual(s.rng, t.rng, "le plan ne tire pas dans le générateur de la partie");
});

test("descripteur de terrain : ni porte, ni générateur, ni conduite ; épave éteinte ; cuves et point d'appui au point de pose seulement", () => {
  for (const seed of [1, 7, 99, 2026]) {
    const plan = genererDerelict(seed), T = plan.terrain;
    assert.equal(Object.keys(T).join(), FORME);
    assert.equal(terrainDescripteurRefus({...T, quartiers: T.quartiers.map(q => ({...q, ouvert: true}))}, plan.base), null);
    assert.deepEqual([T.portes.length, T.generateurs.length, T.conduites.length], [0, 0, 0]);
    assert.deepEqual(T.quartiers.map(q => q.eteint), [false, false, true, true, true]);
    assert.deepEqual(T.cuves.map(c => c.quartier), ["plateau", "plateau"]);
    assert.deepEqual(T.appuis.map(a => [a.id, a.quartier]), [["point_de_pose", "plateau"]]);
    assert.deepEqual(plan.defs.map(q => T.bouches.filter(b => b.quartier === q.id).length), [3, 3, 3, 2, 4]);
    assert.equal(plan.casiers.length, 12);
    // Salle du pilote : passage unique (bible 181 §7), siège plein au centre.
    assert.equal(sortiesDeSalle(plan.base, plan.pilote, plan.cols, plan.rows), 1);
    assert.equal(plan.base[25 * plan.cols + 114], 0, "siège du pilote : bloc plein");
    assert.ok(!plan.salles.includes(plan.pilote) && plan.salles.every(s => s.quartier !== 3));
  }
});

test("mille graines : chaque plan passe le validateur (bible 181 §7 et règles de l'épave), sans repli", () => {
  let replis = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    const plan = genererDerelict(seed), v = validerDerelict(plan);
    assert.ok(v.ok, "graine " + seed + " : " + v.raisons.join(", "));
    replis += plan.repli ? 1 : 0; assert.ok(plan.essais <= QUARTIERS_DERELICT.essais);
  }
  assert.equal(replis, data.validation.fallbacks_in_1000);
});

test("repli déterministe : un plan régulier, sans tirage, valide", () => {
  const a = derelictDeRepli(), b = derelictDeRepli();
  assert.deepEqual(validerDerelict(a), {ok: true, raisons: []});
  assert.deepEqual(a.base, b.base); assert.deepEqual(a.terrain, b.terrain);
});

test("validateur : chaque contrainte est réellement contrôlée (cas négatifs)", () => {
  const plan = essaiDeDerelict(7, 0), C = plan.cols;
  assert.deepEqual(validerDerelict(plan), {ok: true, raisons: []});
  const refus = (f, raison) => { const p = copie(plan); f(p); const v = validerDerelict(p); assert.ok(!v.ok && v.raisons.includes(raison), raison + " ; obtenu : " + v.raisons.join(", ")); };
  refus(p => { p.base = p.base.slice(1); }, "taille de grille");
  refus(p => creuser(p, 3, 121, 24, 1, 3), "la salle du pilote garde un passage unique");            // seconde issue vers le couloir annulaire
  refus(p => murer(p, 105, 24, 3, 3), "la salle du pilote garde un passage unique");                  // plus d'issue
  refus(p => murer(p, 105, 24, 3, 3), "poche isolée");
  refus(p => { p.terrain.portes.push({x: 66, y: 13, axe: "v", quartier: "galeries", largeur: 3}); }, "ni porte, ni générateur, ni conduite sur le Derelict");
  refus(p => { const b = p.terrain.bouches.find(v => v.quartier === "soute"); p.terrain.generateurs.push({x: b.x + 1, y: b.y, quartier: "soute"}); }, "ni porte, ni générateur, ni conduite sur le Derelict");
  refus(p => { p.terrain.quartiers[2].eteint = false; }, "l'épave est éteinte, l'extérieur éclairé");
  refus(p => { p.terrain.quartiers[1].eteint = true; }, "l'épave est éteinte, l'extérieur éclairé");
  refus(p => { p.terrain.quartiers[0].eteint = true; }, "le noyau doit être ouvert et éclairé");
  refus(p => { const b = p.terrain.bouches.find(v => v.quartier === "abords"); p.terrain.cuves.push({x: b.x + 1, y: b.y, quartier: "abords"}); }, "cuve hors du point de pose");
  refus(p => { p.terrain.appuis = []; }, "un seul point d'appui : le point de pose");
  refus(p => { p.sas = p.sas.filter((a, n) => n !== 2); }, "moins de deux sas pour un quartier");
  refus(p => { p.sas = p.sas.map((a, n) => n === 2 ? {...a, commande: [103, 25]} : a); }, "commande de sas hors d'un quartier précédent"); // commande des galeries dans le quartier du pilote, qui s'ouvre après
  refus(p => { p.sas = p.sas.map((a, n) => n === 0 ? {...a, commande: [29, 21]} : a); }, "commande de sas mal placée");
  refus(p => { p.casiers.pop(); }, "casiers manquants");
  refus(p => { p.casiers[0] = [0, 0, 0]; }, "casier hors du sol de son quartier");
  refus(p => { p.points = p.points.filter(v => v.q !== 3); }, "trop peu de points d'apparition dans un quartier");
  refus(p => { p.defs = p.defs.slice(0, 4); }, "cinq quartiers attendus : deux à l'extérieur, trois dans l'épave");
  refus(p => { p.terrain.bouches = p.terrain.bouches.filter(b => b.quartier !== "pilote"); }, "moins de deux bouches dans un quartier");
  refus(p => { p.terrain.bouches[0] = {...p.terrain.bouches[0], x: 0, y: 0}; }, "descripteur de terrain refusé");
  refus(p => { murer(p, 62, 12, 3, 3); murer(p, 62, 36, 3, 3); }, "poche isolée");                    // galeries coupées des abords
  refus(p => { murer(p, 62, 12, 3, 3); murer(p, 62, 36, 3, 3); }, "quartier ouvert non relié au noyau");
  refus(p => { const [x, y] = p.sortie; murer(p, x - 2, y - 2, 5, 1); murer(p, x - 2, y + 2, 5, 1); murer(p, x - 2, y - 2, 1, 5); murer(p, x + 2, y - 2, 1, 5); }, "pas de chemin du noyau à l'extraction");
  refus(p => { const s = p.salles.find(v => v.quartier === 4 && v.w === 9 && v.h === 9); murer(p, s.x - 1, s.y - 1, s.w + 2, 1); murer(p, s.x - 1, s.y + s.h, s.w + 2, 1); murer(p, s.x + s.w, s.y, 1, s.h); }, "salle de plus de 6 × 6 sans deux sorties");
  refus(p => { p.base[C + 1] = 1; p.zone[C + 1] = 1; }, "poche isolée");
  refus(p => { p.base[0] = 1; p.zone[0] = 1; }, "sol au bord de la carte");
});

test("création : noyau seul ouvert, quartiers et sas murés, ancres du plan, casiers, grille de 128 × 88", () => {
  const s = partie(), plan = derelictPlan(7), C = plan.cols;
  assert.deepEqual(s.quartiers, ETAT);
  assert.deepEqual(s.grid, grilleDuPlan(plan, FERMES)); assert.equal(s.grid.length, 128 * 88); assert.equal(grilleDe(s), GRILLE_QUARTIERS);
  for (let i = 0; i < s.grid.length; i++) if (s.grid[i]) assert.equal(plan.zone[i], 1, "seul le noyau est du sol");
  for (const a of plan.sas) assert.equal(s.grid[a.cases[1] * C + a.cases[0]], 0, "sas muré");
  assert.deepEqual({x: s.p.x, y: s.p.y}, plan.site.start); assert.deepEqual(s.exit, plan.site.exit);
  assert.deepEqual({x: s.terminal.x, y: s.terminal.y}, {...plan.site.terminal});
  assert.deepEqual(quartiersLignes(s), [["Quartiers ouverts", "1/5"]]);
  assert.deepEqual(s.butin.casiers.map(c => [c.x, c.y]), plan.casiers.map(([, x, y]) => [(x + .5) * TILE, (y + .5) * TILE]));
  assert.notDeepEqual(s.grid, partie(7, {quartiers: true}).grid, "ce n'est pas le plan de Hadley");
});

test("ouverture à 4:00, 10:00, 16:00, 22:00 annoncée 30 s avant ; moitié en Survie de quinze minutes ; aucun quartier ne se referme", () => {
  const s = partie(9), plan = derelictPlan(9);
  s.nextSpawn = 1e9;
  assert.deepEqual([0, 1, 2, 3].map(k => ouvertureTick(s, k)), [4, 10, 16, 22].map(v => v * 60 * TICK));
  assert.deepEqual([0, 1, 2, 3].map(k => ouvertureTick({...s, genre2: {courte: {}}}, k)), [2, 5, 8, 11].map(v => v * 60 * TICK), "Survie de quinze minutes");
  avancer(s, 4 * 60 * TICK - 30 * TICK);
  assert.deepEqual(s.quartiers.ouverts, FERMES);
  avancer(s, 1);
  assert.ok(journal(s).includes("Abords de l’épave : ouverture des sas dans 30 s"), journal(s));
  avancer(s, 30 * TICK);
  assert.deepEqual(s.quartiers.ouverts, [true, false, false, false]); assert.ok(journal(s).includes("Sas ouverts : Abords de l’épave"));
  assert.deepEqual(s.grid, grilleDuPlan(plan, [true, false, false, false]));
  avancer(s, 120); assert.deepEqual(s.quartiers.ouverts, [true, false, false, false]);
  for (const a of plan.sas.filter(v => v.quartier === 1)) assert.equal(s.grid[a.cases[1] * plan.cols + a.cases[0]], 1, "sas ouvert");
});

test("commande de sas : rester trois secondes à côté ouvre un quartier plus tôt ; la soute s'ouvre depuis la galerie, avant la salle du pilote", () => {
  const s = partie(), plan = derelictPlan(7), C = plan.cols, caseDe = v => Math.floor(v.y / TILE) * C + Math.floor(v.x / TILE);
  s.nextSpawn = 1e9;
  let sol = s.grid.reduce((a, b) => a + b, 0);
  for (const k of [0, 1, 3, 2]) { // abords, galeries, soute (par un puits de la galerie), salle du pilote
    const a = plan.sas.filter(v => v.quartier === k + 1)[k % 2];
    assert.ok(s.grid[caseDe(a.point)], "commande " + (k + 1) + " accessible");
    Object.assign(s.p, a.point); avancer(s, 2 * TICK);
    assert.equal(s.quartiers.ouverts[k], false); assert.ok(s.quartiers.tenue[k] > 0);
    s.p.x -= 400; avancer(s, 1); assert.equal(s.quartiers.tenue[k], 0, "s'éloigner remet le compte à zéro");
    Object.assign(s.p, a.point); avancer(s, 3 * TICK);
    assert.equal(s.quartiers.ouverts[k], true, "quartier " + (k + 1)); assert.equal(s.quartiers.tenue[k], 0);
    assert.deepEqual(s.grid, grilleDuPlan(plan, s.quartiers.ouverts));
    const apres = s.grid.reduce((x, y) => x + y, 0); assert.ok(apres > sol, "la carte grandit"); sol = apres;
    const b = plan.terrain.bouches.find(v => v.quartier === plan.defs[k + 1].id);
    assert.ok(s.nav[b.y * C + b.x] >= 0, "navigation recalculée jusqu'au nouveau quartier");
    if (k === 1) for (const v of plan.sas.filter(x => x.quartier >= 3)) assert.ok(s.grid[caseDe(v.point)], "commandes du pilote et de la soute dans la galerie");
  }
  assert.ok(s.tick < 60 * TICK); assert.deepEqual(quartiersLignes(s), [["Quartiers ouverts", "5/5"]]);
  assert.ok(s.grid[caseDe(s.exit)] && s.nav[caseDe(s.exit)] >= 0, "extraction joignable");
  avancer(s, 600); assert.equal(s.state, "run"); assert.ok(s.quartiers.ouverts.every(Boolean));
});

test("terrain utilisable branché : descripteur du plan, quartier fermé inerte, ouvert avec son sas ; l'épave reste éteinte", () => {
  const s = partie(7, {quartiersDerelict: true, terrain: true}), plan = derelictPlan(7);
  assert.ok(s.terrain); assert.equal(Object.keys(quartiersTerrain(s)).join(), FORME);
  assert.deepEqual(s.terrain.quartiers.map(q => [q.id, q.ouvert]), plan.defs.map((q, k) => [q.id, k === 0]));
  assert.equal(s.terrain.portes.length, 0); assert.equal(s.terrain.generateurs.length, 0); assert.equal(s.terrain.bouches.length, plan.terrain.bouches.length);
  s.nextSpawn = 1e9; Object.assign(s.p, plan.sas[0].point); avancer(s, 3 * TICK);
  assert.deepEqual(s.terrain.quartiers.map(q => q.ouvert), [true, true, false, false, false]);
  Object.assign(s.p, plan.sas[2].point); avancer(s, 3 * TICK + 1);
  assert.deepEqual(quartiersTerrain(s).quartiers.map(q => q.ouvert), [true, true, true, false, false]);
  assert.deepEqual(s.terrain.quartiers.map(q => q.eteint), [false, false, true, true, true], "aucun générateur : l'épave reste éteinte");
  avancer(s, 120); assert.equal(s.state, "run");
});

test("sauvegarde : état validé, reprise, ancienne sauvegarde lisible, état falsifié refusé, Hadley distinct", () => {
  const s = partie(7, {quartiersDerelict: true, terrain: true}), plan = derelictPlan(7);
  assert.deepEqual(restoreRun(serializeRun(s)).quartiers, s.quartiers);
  s.nextSpawn = 1e9; Object.assign(s.p, plan.sas[0].point); avancer(s, 3 * TICK); avancer(s, 30);
  const texte = serializeRun(s), repris = restoreRun(texte), attendu = {revision: 1, ouverts: [true, false, false, false], tenue: [0, 0, 0, 0], lieu: "derelict"};
  assert.deepEqual(repris.quartiers, attendu); assert.deepEqual(repris.grid, s.grid); assert.equal(repris.grid.length, 128 * 88);
  assert.equal(snapshot(repris), snapshot(s));
  avancer(repris, 60); avancer(s, 60);
  assert.equal(snapshot(repris), snapshot(s), "la reprise rejoue à l'identique");
  // Ancienne sauvegarde : sans le champ, elle reprend sur l'ancien plan.
  const ancienne = JSON.parse(serializeRun(partie(7, {}))); delete ancienne.run.quartiers;
  const vieux = restoreRun(JSON.stringify(ancienne));
  assert.equal(vieux.quartiers, null); assert.equal(vieux.grid.length, COLS * ROWS);
  // Une sauvegarde de Hadley reste une sauvegarde de Hadley, même quand la vue a activé le Derelict, et inversement.
  const hadley = serializeRun(partie(7, {quartiers: true}));
  try {
    activerQuartiersDerelict(true);
    assert.deepEqual(restoreRun(hadley).quartiers, {revision: 1, ouverts: FERMES, tenue: [0, 0, 0, 0]});
    assert.equal(restoreRun(serializeRun(partie(7, {quartiersDerelict: false}))).quartiers, null);
  } finally { activerQuartiersDerelict(false); }
  assert.deepEqual(restoreRun(texte).quartiers, attendu);
  const falsifier = f => { const d = JSON.parse(texte); f(d.run.quartiers, d.run); return JSON.stringify(d); };
  assert.ok(restoreRun(falsifier(() => {})));
  for (const f of [
    q => { q.revision = 2; },
    q => { q.ouverts = [true]; },
    q => { q.ouverts[0] = 1; },
    q => { q.ouverts = [true, false, true, false]; },  // salle du pilote ouverte sans la galerie qui porte ses commandes
    q => { q.ouverts = [true, false, false, true]; },  // soute ouverte sans la galerie
    q => { q.tenue = [0, 0]; },
    q => { q.tenue[1] = 180; },
    q => { q.tenue[0] = 5; },                           // quartier ouvert : compte à zéro
    q => { delete q.tenue; },
    q => { q.lieu = "hadley"; },
    q => { delete q.lieu; },                            // état de Hadley sur une grille du Derelict
    q => { q.extra = 1; },
    (q, run) => { run.tick = 11 * 60 * TICK; },        // 10:00 passées, galeries encore fermées
    (q, run) => { run.quartiers = 3; }
  ]) assert.throws(() => restoreRun(falsifier(f)));
  assert.ok(quartiersValide({quartiers: {...attendu, ouverts: [true, true, false, true]}, missionId: M, tick: 10, seed: 7}), "soute avant la salle du pilote : atteignable");
  assert.equal(quartiersValide({quartiers: attendu, missionId: "mission_survival_f24", tick: 10, seed: 7}), false);
  assert.equal(quartiersValide({quartiers: attendu, missionId: M, rules: {daily: "2026-12-12"}, tick: 10, seed: 7}), false);
  assert.ok(quartiersValide({quartiers: null, missionId: M}));
  const autre = JSON.parse(serializeRun(create(7, ARME, "mission_extract"))); autre.run.quartiers = s.quartiers;
  assert.throws(() => restoreRun(JSON.stringify(autre)));
});

test("vue BLOCKOUT : sols par grammaire empruntée, sas hachurés, commandes de sas, libellés ; rien sans les quartiers", () => {
  const s = partie(), plan = derelictPlan(7), couleurs = new Set(), textes = [];
  assert.deepEqual(plan.defs.map(q => grammaireArt(q, true)), ["roche", "roche", "coque", "coque", "coque"], "roche à nu dehors, coque dedans : ni colonie, ni ruche");
  assert.equal(grammaireArt({grammaire: "exterieur"}, true), "hall"); assert.equal(grammaireArt({grammaire: "epave"}, true), "dedale"); assert.equal(grammaireArt({grammaire: "bloc", art: "inconnu"}, false), "bloc");
  const ctx = toile(); ctx.fillRect = function () { couleurs.add(this.fillStyle); }; ctx.fillText = t => { textes.push(t); };
  const sas = plan.sas[0].cases;
  dessinerCaseQuartier(ctx, s, sas[0], sas[1]);
  assert.ok(couleurs.has("#ffbf43"), "sas fermé hachuré");
  dessinerQuartiers(ctx, s);
  for (const h of ["4:00", "10:00", "16:00", "22:00"]) assert.ok(textes.some(t => t.includes("FERMÉ, OUVERTURE À " + h)), h + " : " + textes.join(" | "));
  assert.ok(textes.includes("SAS") && textes.some(t => /RESTER 3 S · 4:00/.test(t)), "commandes de sas dessinées");
  s.quartiers.ouverts = [true, true, true, true]; s.grid = grilleDuPlan(plan, s.quartiers.ouverts); textes.length = 0;
  for (let y = 0; y < plan.rows; y++) for (let x = 0; x < plan.cols; x++) dessinerCaseQuartier(ctx, s, x, y);
  dessinerQuartiers(ctx, s);
  for (const q of plan.defs) assert.ok(textes.includes(q.nom.toUpperCase()), q.nom);
  assert.ok(textes.includes("POINT DE POSE"));
  const rien = [];
  dessinerQuartiers({fillRect() { rien.push(1); }, fillText() { rien.push(1); }}, partie(7, {}));
  assert.equal(rien.length, 0);
  const source = fs.readFileSync(new URL("./quartiers-derelict-v144.mjs", import.meta.url), "utf8");
  assert.ok(!source.includes("drawImage") && source.includes("PROVISOIRE") && source.includes("BLOCKOUT") && source.includes("ORIGINAUX"));
  const vue = fs.readFileSync(new URL("./view.mjs", import.meta.url), "utf8");
  assert.ok(vue.includes("activerQuartiersDerelictVue()"));
  const accueil = fs.readFileSync(new URL("./accueil.html", import.meta.url), "utf8");
  assert.ok(accueil.includes('href="./index.html?contrat=mission_survival&amp;lieu=derelict"'), "entrée de menu");
});

test("partie jouée : deux minutes de Survie sur le Derelict, terrain compris, sans erreur ; horde du contrat de LV-426", () => {
  const s = partie(11, {quartiersDerelict: true, terrain: true}), h = partie(11, {quartiers: true, terrain: true});
  assert.equal(s.missionId, "mission_survival"); assert.equal(s.weaponId, h.weaponId);
  avancer(s, 120 * TICK);
  assert.equal(s.state, "run"); assert.ok(s.kills >= 0 && s.enemies.every(e => Number.isFinite(e.x) && Number.isFinite(e.y)));
  assert.ok(restoreRun(serializeRun(s)), "reprise en cours de partie");
});

test("bandeau : la Survie du Derelict nomme le lieu ; Hadley et les autres plans gardent le leur", async () => {
  const {quartiersCanal} = await import("./quartiers-v144.mjs");
  const {DERELICT_CANAL} = await import("./quartiers-derelict-v144.mjs");
  assert.equal(DERELICT_CANAL, "LV-426 / Derelict · Survie");
  assert.equal(quartiersCanal(partie()), DERELICT_CANAL + " · Création du jeu"); // lieu, puis cadre de mission
  assert.doesNotMatch(DERELICT_CANAL, /Avant-poste|Réseau tactique/);
  assert.equal(quartiersCanal({missionId: "mission_survival", quartiers: {ouverts: []}}), null, "Hadley : pas de lieu déclaré");
  assert.equal(quartiersCanal({missionId: "mission_survival"}), null); assert.equal(quartiersCanal(null), null);
  const vue = fs.readFileSync(new URL("./view.mjs", import.meta.url), "utf8");
  assert.match(vue, /const lieu=quartiersCanal\(s\);if\(lieu\)return lieu;/);
});

// ---- Décision 64 : œufs de la soute ---------------------------------------------------------------------
test("œufs de la soute : nombre du registre, sur le sol de la soute, positions dérivées de la graine", () => {
  const n = data.oeufs.nombre;
  assert.equal(n, 15, "décision 66 : une quinzaine d'œufs");
  assert.equal(data.oeufs.nombre_statut, "provisoire, jamais joué");
  assert.equal(data.oeufs.loin_des_puits, OEUFS_LOIN_DES_PUITS);
  assert.deepEqual(DERELICT_ARRIVEES_PUITS.map(a => [...a]), [[73, 52], [91, 52]]);
  assert.deepEqual(derelictFiche().oeufs, data.lieu.oeufs);
  for (let seed = 1; seed <= 120; seed++) {
    const plan = genererDerelict(seed), o = derelictOeufs(plan);
    assert.equal(o.length, n, "graine " + seed);
    for (const e of o) { const i = Math.floor(e.y / TILE) * plan.cols + Math.floor(e.x / TILE); assert.ok(plan.base[i] && plan.zone[i] === 5, "œuf hors du sol de la soute, graine " + seed); }
    for (const a of o) for (const b of o) if (a !== b) assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= 2 * TILE);
    for (const e of o) for (const [px, py] of DERELICT_ARRIVEES_PUITS) assert.ok(Math.hypot((e.x - (px + .5) * TILE) / TILE, (e.y - (py + .5) * TILE) / TILE) >= OEUFS_LOIN_DES_PUITS, "œuf trop près d'un puits, graine " + seed);
    assert.deepEqual(derelictOeufs(genererDerelict(seed)), o, "même graine, mêmes œufs");
  }
  assert.notDeepEqual(derelictOeufs(genererDerelict(3)), derelictOeufs(genererDerelict(4)));
});

test("œufs de la soute : posés quand la soute s'ouvre, type et chiffres du moteur, sans toucher au générateur de la partie", () => {
  const s = partie(7), temoin = create(7, ARME, M, undefined, {quartiersDerelict: true});
  assert.equal(s.enemies.filter(e => e.type === "egg").length, 0, "aucun œuf tant que la soute est fermée");
  for (const r of [s, temoin]) { r.tick = ouvertureTick(r, 3) - 1; keep(r); step(r, {}); }
  assert.ok(s.quartiers.ouverts[3]);
  assert.match(journal(s), new RegExp("Soute : " + data.oeufs.nombre + " œufs repérés"));
  const oeufs = derelictOeufs(derelictPlan(7));
  for (const o of oeufs) {
    const e = s.enemies.find(v => v.type === "egg" && v.x === o.x && v.y === o.y);
    assert.ok(e, "œuf absent de sa case");
    assert.equal(e.speed, 0); assert.equal(e.hatch, 0);
  }
  assert.equal(snapshot(s), snapshot(temoin), "deux parties de même graine restent identiques");
  avancer(s, 30); avancer(temoin, 30);
  assert.equal(snapshot(s), snapshot(temoin));
});

test("contrat distinct : l'adresse ?contrat=mission_survival_derelict allume le plan du Derelict, jamais avec plan=ancien", () => {
  assert.equal(DERELICT_CONTRAT_ID, "mission_survival_derelict");
  assert.equal(activerQuartiersDerelictVue({search: "?contrat=" + DERELICT_CONTRAT_ID}), true);
  assert.equal(activerQuartiersDerelictVue({search: "?contrat=" + DERELICT_CONTRAT_ID + "&plan=ancien"}), false);
  assert.equal(activerQuartiersDerelictVue({search: "?contrat=mission_survival"}), false);
  activerQuartiersDerelict(false);
});
