// v1.44 — Les quatre cartes fermées en quartiers (bible 181, décisions 57, 58 et 60 ; §3 pour les quartiers
// par lieu, §4 pour l'ouverture, §7 pour les contraintes).
//
// Les plans sont ORIGINAUX : ils suivent la fonction des lieux telle que les œuvres la montrent (on amarre, on
// s'arme, on dort ; on mange, on loge, on fond ; on pilote, on charge, on traverse ; on commande, on circule,
// on fait tourner les machines), jamais un plan publié, un décor ou un site. Toute correspondance précise
// avec une œuvre reste « à vérifier ».
//
// Une taille de carte par lieu (grille-v144.mjs) et trois quartiers par carte, alignés d'ouest en est :
//   Sulaco (96 × 64)          hangar (noyau, espace ouvert) → coursives et armurerie (bloc) → baie d'hypersommeil (bloc, éteinte)
//   Fiorina 161 (104 × 70)    réfectoire (noyau, bloc) → quartiers et infirmerie (bloc) → fonderie (dédale, éteinte)
//   Betty et Auriga (96 × 58) pont de la Betty (noyau, bloc) → soute (espace ouvert) → coursives de l'Auriga (dédale, éteintes)
//   Nostromo (88 × 58)        pont et mess (noyau, bloc) → coursives et conduits (dédale) → salle des machines (espace ouvert, éteinte)
// Le hangar, la soute et la salle des machines prennent la grammaire « exterieur » du chapitre 181 (grand
// espace ouvert, peu de murs) : choix du code, à confirmer.
//
// Structure des cartes fermées conservée (cartes-fermees-v142.mjs) : trois balises à tenir, deux élites, un
// chef, une extraction. Chaque balise est dans un quartier et mène au suivant : la balise 1 tenue ouvre les
// deux sas du deuxième quartier, la balise 2 ceux du troisième ; la balise 3 fait venir le chef. Une minute
// limite ouvre aussi chaque quartier (5:00 et 10:00, annoncées 30 s avant). Aucun quartier ne se referme.
//
// Mécanique reprise de quartiers-v144.mjs : atelier de plan (bloc de vie, dédale), validateur de plan,
// grille selon les sas ouverts, descripteur de terrain, dessin BLOCKOUT. Ce module s'y inscrit
// (etendreQuartiers) et s'inscrit auprès des cartes fermées (closedPlanSource).
//
// Déterminisme : générateur dérivé de la graine, propre au plan ; le générateur de la partie n'est ni lu ni
// modifié. Essais bornés, puis repli déterministe. Les ancres (départ, extraction, balises, sas) ne
// dépendent pas de la graine.
//
// Activation : option de création `quartiersCartes` (la vue l'active par activerQuartiersCartesVue ;
// `&plan=ancien` garde l'ancien plan). Sans elle, s.quartiers vaut null : parties de référence, pilote des
// cartes fermées et registres v1.42 ne changent pas.
//
// TOUTES LES VALEURS SONT PROVISOIRES (jamais jouées, jamais mesurées). Visuel BLOCKOUT.
// Registre : data/level-quartiers-cartes.v144.json.
import {GRILLES_CARTES} from "./grille-v144.mjs";
import {QUARTIERS, atelierDePlan, generateur, quartiersGraine, grilleDuPlan, validerPlan, etendreQuartiers} from "./quartiers-v144.mjs";
import {CLOSED_MAPS, closedPlanSource} from "./cartes-fermees-v142.mjs";
import {terrainOuvrirQuartier} from "./terrain-v144.mjs";
import {remanier, revisionPlan, revisionAdmise} from "./remaniement-v175.mjs"; // v1.75 : plans remaniés (révision 2)

const TILE = 32, TICK = 60;
const centre = ([x, y]) => ({x: (x + .5) * TILE, y: (y + .5) * TILE});
const geler = v => { if (v && typeof v === "object" && !Object.isFrozen(v)) { Object.values(v).forEach(geler); Object.freeze(v); } return v; };

export const QUARTIERS_CARTES = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  revision: 1,
  tile: TILE,
  minutes: Object.freeze([5, 10]), // minute limite d'ouverture des quartiers 1 et 2
  annonceSecondes: 30,             // annonce dans le journal avant la minute limite
  essais: 16,                      // tirages avant le repli déterministe
  largeurPorte: QUARTIERS.largeurPorte,
  culDeSac: QUARTIERS.culDeSac
});

// ---- Les quatre cartes, en données ----------------------------------------------------------------------
// Formes : `ouvert` (grand espace, obstacles posés par la graine), `bloc` (treillis de couloirs et îlots de
// pièces ; vs et hs = [base, variation] des couloirs intérieurs), `dedale` (treillis de nœuds). `en` : case
// fixe d'une balise. Dans un dédale, les ancres sont des nœuds [i, j] : case = [x + 6 i + 1, y + 6 j + 1].
const balise = (id, label, en, secondes, done) => ({id, label, en, hold: TICK * secondes, done});
const CARTES = geler({
  mission_carte_sulaco: {
    lieu: "Sulaco", sel: 0x51ac0, sasY: [15, 45], depart: [8, 31], sortie: [20, 10], sortieQuartier: 0,
    quartiers: [
      {id: "hangar", nom: "Hangar", grammaire: "exterieur", cases: [3, 3, 34, 57], forme: "ouvert", obstacles: [7, 4], bouches: 3, cuves: 3},
      {id: "coursives", nom: "Coursives et armurerie", grammaire: "bloc", cases: [40, 3, 27, 57], forme: "bloc", vs: [[51, 3]], hs: [[20, 3], [39, 3]], bouches: 2,
        special: {"0,0": {id: "armurerie", nom: "Armurerie"}}},
      {id: "hypersommeil", nom: "Baie d’hypersommeil", grammaire: "bloc", cases: [70, 3, 23, 57], forme: "bloc", vs: [], hs: [[29, 4]], bouches: 2, eteint: true, generateur: true,
        special: {"0,0": {fixe: true, cotes: ["O", "S"], id: "baie_hypersommeil", nom: "Baie d’hypersommeil"}}}
    ],
    objectifs: [
      balise("elevateur", "Pupitre de l’élévateur", [28, 31], 40, "Élévateur verrouillé : sas des coursives ouverts."),
      balise("ratelier", "Râtelier de l’armurerie", [48, 9], 50, "Armurerie tenue : sas de la baie d’hypersommeil ouverts."),
      balise("caissons", "Console des caissons", [83, 15], 60, "Caissons sécurisés : regagnez la navette du hangar.")
    ]
  },
  mission_carte_fonderie: {
    lieu: "Fiorina 161", sel: 0xf1061, sasY: [15, 45], depart: [16, 31], sortie: [99, 10], sortieQuartier: 2,
    quartiers: [
      {id: "refectoire", nom: "Réfectoire", grammaire: "bloc", cases: [3, 3, 30, 63], forme: "bloc", vs: [], hs: [[30, 0]], bouches: 2,
        special: {"0,0": {fixe: true, cotes: ["E", "S"], id: "refectoire", nom: "Réfectoire"}}},
      {id: "quartiers", nom: "Quartiers et infirmerie", grammaire: "bloc", cases: [36, 3, 29, 63], forme: "bloc", vs: [[47, 3]], hs: [[22, 3], [43, 3]], bouches: 2,
        special: {"0,0": {id: "infirmerie", nom: "Infirmerie"}}},
      {id: "fonderie", nom: "Fonderie", grammaire: "dedale", cases: [68, 3, 33, 63], forme: "dedale", ni: 6, nj: 11, bouches: 3, conduites: 6, eteint: true,
        ancres: [[0, 2], [0, 7], [4, 8], [5, 1], [4, 2]], generateur: [93, 16], appui: ["poste_coulee", "Poste de coulée"]}
    ],
    objectifs: [
      balise("alarme", "Tableau d’alarme du réfectoire", [20, 16], 40, "Alarme lancée : sas des quartiers ouverts."),
      balise("infirmerie", "Armoire de l’infirmerie", [44, 9], 50, "Infirmerie tenue : sas de la fonderie ouverts."),
      balise("coulee", "Commande de coulée", [93, 52], 60, "Plomb coulé : rejoignez le monte-charge.")
    ]
  },
  mission_carte_betty: {
    lieu: "Betty et Auriga", sel: 0xbe771, sasY: [15, 39], depart: [14, 25], sortie: [14, 4], sortieQuartier: 0,
    quartiers: [
      {id: "pont_betty", nom: "Pont de la Betty", grammaire: "bloc", cases: [3, 3, 24, 51], forme: "bloc", vs: [], hs: [[24, 0]], bouches: 2,
        special: {"0,0": {fixe: true, cotes: ["E", "S"], id: "poste_pilotage", nom: "Poste de pilotage"}}},
      {id: "soute", nom: "Soute", grammaire: "exterieur", cases: [30, 3, 27, 51], forme: "ouvert", obstacles: [7, 4], bouches: 3, cuves: 3},
      {id: "auriga", nom: "Coursives de l’Auriga", grammaire: "dedale", cases: [60, 3, 33, 51], forme: "dedale", ni: 6, nj: 9, bouches: 3, conduites: 6, eteint: true,
        ancres: [[0, 2], [0, 6], [4, 7], [4, 1]], generateur: [85, 10], appui: ["poste_garde", "Poste de garde"]}
    ],
    objectifs: [
      balise("verrous", "Console des verrous d’amarrage", [17, 13], 40, "Verrous levés : sas de la soute ouverts."),
      balise("treuil", "Treuil des attaches", [43, 28], 50, "Attaches rétractées : sas de l’Auriga ouverts."),
      balise("derivation", "Dérivation d’énergie", [85, 46], 60, "Énergie détournée : regagnez le pont de la Betty.")
    ]
  },
  mission_carte_navette: {
    lieu: "Nostromo", sel: 0x7057, sasY: [15, 39], depart: [15, 18], sortie: [14, 4], sortieQuartier: 0,
    quartiers: [
      {id: "pont_mess", nom: "Pont et mess", grammaire: "bloc", cases: [3, 3, 25, 51], forme: "bloc", vs: [], hs: [[17, 0], [34, 0]], bouches: 2,
        special: {"0,0": {fixe: true, cotes: ["E", "S"], id: "passerelle", nom: "Passerelle"}, "0,1": {fixe: true, cotes: ["E", "N"], id: "mess", nom: "Mess"}}},
      {id: "coursives", nom: "Coursives et conduits", grammaire: "dedale", cases: [31, 3, 27, 51], forme: "dedale", ni: 5, nj: 9, bouches: 4, conduites: 6,
        ancres: [[0, 2], [0, 6], [4, 2], [4, 6], [2, 1]], appui: ["local_technique", "Local technique"]},
      {id: "machines", nom: "Salle des machines", grammaire: "exterieur", cases: [61, 3, 24, 51], forme: "ouvert", obstacles: [6, 4], bouches: 3, cuves: 4, eteint: true, generateur: true}
    ],
    objectifs: [
      balise("alimentation", "Tableau d’alimentation", [17, 25], 40, "Alimentation rétablie : sas des coursives ouverts."),
      balise("purge", "Vanne de purge des conduits", [44, 10], 50, "Conduits purgés : sas de la salle des machines ouverts."),
      balise("refroidissement", "Vanne de refroidissement", [73, 28], 60, "Circuit stabilisé : regagnez la navette par le pont.")
    ]
  }
});
export const CARTES_QUARTIERS = Object.freeze(Object.keys(CARTES));
export const quartiersCartesAdmis = missionId => typeof missionId === "string" && Object.hasOwn(CARTES, missionId);
// Fiche d'une carte pour le registre et les tests : taille, quartiers, sas, ancres, balises.
export function carteFiche(missionId) {
  const c = CARTES[missionId], {COLS, ROWS} = GRILLES_CARTES[missionId];
  return {id: missionId, lieu: c.lieu, cols: COLS, rows: ROWS, depart: [...c.depart], sortie: [...c.sortie], sortieQuartier: c.quartiers[c.sortieQuartier].id,
    quartiers: c.quartiers.map(q => ({id: q.id, nom: q.nom, grammaire: q.grammaire, cases: [...q.cases], forme: q.forme, eteint: !!q.eteint})),
    sas: sasDe(c).map(a => ({ouvre: c.quartiers[a.quartier].id, cases: a.cases, commande: a.commande})),
    objectifs: c.objectifs.map((o, k) => ({id: o.id, label: o.label, quartier: c.quartiers[k].id, en: [...o.en], secondes: o.hold / TICK}))};
}

// Sas : deux par quartier fermé, trois cases de large, dans la bande de mur à l'ouest du quartier qu'ils
// ouvrent. La commande d'un sas est la balise du quartier précédent.
function sasDe(c) {
  return c.quartiers.slice(1).flatMap((q, k) => c.sasY.map(y => ({quartier: k + 1, cases: [q.cases[0] - 3, y, 3, 3], commande: [...c.objectifs[k].en]})));
}

// ---- Construction d'un plan -----------------------------------------------------------------------------
export const FORMES = {
  // Grand espace ouvert : obstacles (caisses, engins, machines) posés par la graine, loin des ancres.
  ouvert(A, k, q) {
    const [rx, ry, rw, rh] = q.cases, dedans = [rx + 3, ry + 3, rw - 6, rh - 6];
    A.creuser(k, ...q.cases);
    const blocs = [], voulu = q.obstacles[0] + A.ent(q.obstacles[1]);
    const hors = (a, b, m) => a[0] + a[2] + m <= b[0] || b[0] + b[2] + m <= a[0] || a[1] + a[3] + m <= b[1] || b[1] + b[3] + m <= a[1];
    for (let e = 0; e < 120 && blocs.length < voulu; e++) {
      const w = 2 + A.ent(3), h = 2 + A.ent(3), r = [rx + 4 + A.ent(rw - 8 - w + 1), ry + 4 + A.ent(rh - 8 - h + 1), w, h];
      if (blocs.some(o => !hors(r, o, 3))) continue;
      if (A.occupe.some(o => o[0] >= r[0] - 4 && o[0] < r[0] + w + 4 && o[1] >= r[1] - 4 && o[1] < r[1] + h + 4)) continue;
      blocs.push(r);
    }
    for (const r of blocs) A.murer(...r);
    // Sites tirés par la graine ; s'il en manque (repli sans tirage, espace encombré), un balayage régulier complète.
    const poser = (c, n, ecart) => {
      const pris = A.sites(dedans, c, n, ecart);
      for (let y = dedans[1]; y < dedans[1] + dedans[3] && pris.length < n; y++) for (let x = dedans[0]; x < dedans[0] + dedans[2] && pris.length < n; x++)
        if (A.degage(x, y, c) && A.occupe.every(o => Math.max(Math.abs(o[0] - x), Math.abs(o[1] - y)) >= ecart)) { pris.push([x, y]); A.occupe.push([x, y]); }
      return pris;
    };
    for (const t of poser(2, q.bouches, 10)) A.bouches.push({x: t[0], y: t[1], quartier: q.id});
    for (const t of poser(3, q.cuves, 8)) A.cuves.push({x: t[0], y: t[1], quartier: q.id});
    if (q.generateur) for (const t of poser(2, 1, 8)) A.generateurs.push({x: t[0], y: t[1], quartier: q.id});
    for (let y = ry + 4; y < ry + rh - 3; y += 7) for (let x = rx + 4; x < rx + rw - 3; x += 7) A.semis.push([k, x, y]);
  },
  // Bloc de vie : anneau et couloirs de trois cases, îlots de pièces ; les salles nommées sont des points d'appui.
  bloc(A, k, q) {
    const tire = ([base, variation]) => base + A.ent(variation);
    const vs = q.vs.map(tire), hs = q.hs.map(tire);
    const pieces = A.bloc(k, q.cases, vs, hs, (a, b) => q.special[a + "," + b] ?? null);
    A.bouchesDe(k, pieces, q.bouches);
    if (q.generateur) {
      const g = pieces.filter(p => !A.bouches.some(b => b.x === p.x + p.w - 2 && b.y === p.y + 1)).sort((a, b) => b.w * b.h - a.w * a.h)[0] ?? pieces[0];
      if (g) { const t = [g.x + (g.w >> 1), g.y + (g.h >> 1)]; A.generateurs.push({x: t[0], y: t[1], quartier: q.id}); A.occupe.push(t); }
    }
  },
  // Dédale : coursives de trois cases ; le premier hall est un point d'appui, le second porte deux cuves.
  dedale(A, k, q) {
    const [x0, y0] = q.cases;
    A.dedale(k, {x0, y0, ni: q.ni, nj: q.nj, ancres: q.ancres, bouches: q.bouches, conduites: q.conduites, hall: (x, y, n) => {
      if (n === 0) { A.appuis.push({id: q.appui[0], nom: q.appui[1], x, y, w: 9, h: 9, socle: [x + 2, y + 4], quartier: q.id}); A.occupe.push([x + 4, y + 4], [x + 2, y + 4]); }
      else for (const t of [[x + 2, y + 2], [x + 6, y + 6]]) { A.cuves.push({x: t[0], y: t[1], quartier: q.id}); A.occupe.push(t); }
    }});
    if (q.generateur) A.generateurs.push({x: q.generateur[0], y: q.generateur[1], quartier: q.id});
  }
};

function construire(missionId, tirer) {
  const c = CARTES[missionId], {COLS, ROWS} = GRILLES_CARTES[missionId], Q = c.quartiers, lesSas = sasDe(c);
  const prises = [c.depart, c.sortie, ...c.objectifs.map(o => o.en), ...Q.filter(q => Array.isArray(q.generateur)).map(q => q.generateur),
    ...lesSas.flatMap(a => [[a.cases[0] - 1, a.cases[1] + 1], [a.cases[0] + 3, a.cases[1] + 1]])].map(t => [...t]);
  const A = atelierDePlan(tirer, COLS, ROWS, Q, prises);
  Q.forEach((q, k) => FORMES[q.forme](A, k, q));
  // Sas : sol du quartier qu'ils ouvrent (murés tant qu'il est fermé).
  const sasCases = new Uint8Array(COLS * ROWS);
  const sas = lesSas.map((a, n) => {
    A.creuser(a.quartier, ...a.cases);
    const [x, y, w, h] = a.cases;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) sasCases[j * COLS + i] = n + 1;
    return geler({quartier: a.quartier, cases: a.cases, commande: a.commande, point: centre(a.commande)});
  });
  // Points d'apparition : salles, semis des espaces ouverts, nœuds du dédale. Un grand corps doit y tenir.
  for (const s of A.salles) A.semis.push([s.quartier, s.x + (s.w >> 1), s.y + (s.h >> 1)], [s.quartier, s.x + 1, s.y + 1], [s.quartier, s.x + s.w - 2, s.y + s.h - 2]);
  const points = A.semis.filter(([, x, y]) => A.degage(x, y, 1)).map(([q, x, y]) => Object.freeze({q, ...centre([x, y])}));
  const terrain = {quartiers: Q.map((q, k) => ({id: q.id, grammaire: q.grammaire, cases: [...q.cases], eteint: !!q.eteint, ouvert: k === 0})),
    portes: A.portes, bouches: A.bouches, cuves: A.cuves, conduites: A.conduites, generateurs: A.generateurs, appuis: A.appuis};
  const noeud = (nom, t) => Object.freeze({id: nom, ...centre(t)});
  const scene = Object.freeze({
    rooms: A.salles.map(s => [s.x, s.y, s.w, s.h]), doors: Object.freeze([]),
    vents: A.bouches.map((b, n) => noeud("bouche_" + n, [b.x, b.y])),
    tunnels: [noeud("tunnel_noyau", c.depart)], scaffolds: [noeud("scaffold_noyau", c.depart)],
    rails: [Object.freeze({id: "rail_noyau", from: centre(c.depart), to: centre(c.depart)})],
    hatch: noeud("hull_service_hatch", c.depart), caches: Object.freeze([]), flood: [], coolant: [], heat: [], freight: []
  });
  const objectifs = c.objectifs.map((o, k) => Object.freeze({id: o.id, label: o.label, quartier: k, case: [...o.en], point: Object.freeze(centre(o.en)), hold: o.hold, done: o.done}));
  return {
    revision: QUARTIERS_CARTES.revision, missionId, cols: COLS, rows: ROWS, defs: Q, sortieQuartier: c.sortieQuartier,
    base: A.G, zone: A.Z, sasCases, salles: A.salles, sas, points, casiers: [], terrain, scene, objectifs,
    depart: [...c.depart], relais: [...c.objectifs[0].en], sortie: [...c.sortie],
    site: Object.freeze({start: centre(c.depart), exit: centre(c.sortie), terminal: centre(c.objectifs[0].en), doors: scene.doors, caches: scene.caches})
  };
}

// ---- Validation : bible 181 §7 (validateur de plan de quartiers-v144.mjs) et règles propres aux cartes ----
export function validerCarte(plan) {
  const v = validerPlan(plan), raisons = [...v.raisons], dire = t => { if (!raisons.includes(t)) raisons.push(t); };
  if (!v.ok && v.raisons[0] === "taille de grille") return v;
  const {base, zone, cols: C} = plan, T = plan.terrain, n = plan.defs.length;
  if (plan.objectifs.length !== n) dire("une balise par quartier");
  const pris = new Set([...T.bouches, ...T.cuves, ...T.generateurs].map(e => e.y * C + e.x));
  plan.objectifs.forEach((o, k) => {
    const i = o.case[1] * C + o.case[0];
    if (!base[i] || zone[i] !== k + 1) dire("balise hors de son quartier");
    if (pris.has(i) || T.appuis.some(a => a.socle && a.socle[0] === o.case[0] && a.socle[1] === o.case[1])) dire("balise sur un élément de terrain");
  });
  // Chaque balise mène au quartier suivant : elle commande ses sas.
  for (let k = 1; k < n; k++) {
    const a = plan.sas.filter(s => s.quartier === k), o = plan.objectifs[k - 1];
    if (!a.length || !o || a.some(s => s.commande[0] !== o.case[0] || s.commande[1] !== o.case[1])) dire("sas sans la balise du quartier précédent");
  }
  for (const q of T.quartiers) if (q.eteint && !T.generateurs.some(g => g.quartier === q.id)) dire("quartier éteint sans générateur");
  if (!T.appuis.length) dire("aucun point d'appui");
  if (plan.defs.some(q => q.grammaire === "dedale") && !T.conduites.length) dire("dédale sans conduite");
  if (plan.defs.some(q => q.grammaire === "exterieur") && !T.cuves.length) dire("espace ouvert sans cuve");
  return {ok: raisons.length === 0, raisons};
}

// ---- Plan d'une graine : essais bornés, puis repli déterministe ----------------------------------------
const figer = (plan, graine, essais, repli) => Object.freeze({...plan, graine, essais, repli});
export const carteDeRepli = missionId => construire(missionId, () => .5);
export function genererCarte(missionId, seed) {
  const graine = seed >>> 0, sel = CARTES[missionId].sel;
  for (let essai = 0; essai < QUARTIERS_CARTES.essais; essai++) {
    const plan = construire(missionId, generateur(quartiersGraine((graine ^ sel) >>> 0, essai)));
    if (validerCarte(plan).ok) return figer(plan, graine, essai + 1, false);
  }
  return figer(carteDeRepli(missionId), graine, QUARTIERS_CARTES.essais, true);
}
// Un essai précis d'une graine (tests et sonde) : le plan tel que construit, validé ou non.
export const essaiDeCarte = (missionId, seed, essai) => construire(missionId, generateur(quartiersGraine(((seed >>> 0) ^ CARTES[missionId].sel) >>> 0, essai)));
const plans = new Map();
export function cartePlan(missionId, seed) {
  const cle = missionId + ":" + (seed >>> 0);
  let plan = plans.get(cle);
  if (!plan) {
    plan = genererCarte(missionId, seed);
    if (plans.size >= 12) plans.delete(plans.keys().next().value);
    plans.set(cle, plan);
  }
  return plan;
}

// ---- État d'une partie ----------------------------------------------------------------------------------
let parDefaut = false;
// La vue appelle activerQuartiersCartes(true). Les tests, le pilote et les preuves anciennes restent sans (null).
export const activerQuartiersCartes = v => { parDefaut = !!v; };
export const quartiersCartesParDefaut = () => parDefaut;
const porte = s => !!s?.quartiers && quartiersCartesAdmis(s.missionId);
const planDe = s => s.quartiers.revision === 1 ? cartePlan(s.missionId, s.seed) : remanier(cartePlan(s.missionId, s.seed), validerCarte);
export const ouvertureCarteTick = k => QUARTIERS_CARTES.minutes[k] * 60 * TICK;
const horloge = tick => { const sec = Math.ceil(tick / TICK); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); };

// Création (appelée par quartiersCreer) : null (ancien plan) ou {etat, grille, site}.
function creer(seed, missionId, options = {}) {
  if (!quartiersCartesAdmis(missionId) || !(options.quartiersCartes ?? parDefaut) || options.rules?.daily) return null;
  const etat = {revision: revisionPlan(options), ouverts: CARTES[missionId].quartiers.slice(1).map(() => false)}, plan = planDe({missionId, seed, quartiers: etat});
  return {etat, grille: grilleDuPlan(plan, etat.ouverts), site: plan.site};
}

// Carte lue par le directeur des cartes fermées : celle du registre v1.42, avec les ancres, balises et
// bouches du plan. Horde, arme de départ, libellé d'extraction et cadre restent ceux de la carte.
const cartes = new WeakMap();
export function carteJeu(s) {
  if (!porte(s)) return null;
  const plan = planDe(s);
  let def = cartes.get(plan);
  if (!def) {
    def = geler({...CLOSED_MAPS[s.missionId], start: {...plan.site.start}, exit: {...plan.site.exit},
      zones: [{label: "", rect: [...plan.defs[0].cases]}], corridors: [], seals: [], cargo: [],
      mouths: plan.points.map(p => ({x: p.x, y: p.y})),
      objectives: plan.objectifs.map(o => ({id: o.id, label: o.label, point: {...o.point}, hold: o.hold, done: o.done}))});
    cartes.set(plan, def);
  }
  return def;
}

// Un pas (appelé par quartiersStep). Un quartier s'ouvre quand la balise du quartier précédent a été tenue,
// ou à sa minute limite. Aucun quartier ne se referme.
function pas(s, api) {
  if (!porte(s)) return false;
  const q = s.quartiers, plan = planDe(s);
  let change = false;
  for (let k = 0; k < q.ouverts.length; k++) {
    if (q.ouverts[k]) continue;
    const at = ouvertureCarteTick(k), nom = plan.defs[k + 1].nom;
    if (s.tick === at - QUARTIERS_CARTES.annonceSecondes * TICK) api.event(s, nom + " : ouverture des sas dans " + QUARTIERS_CARTES.annonceSecondes + " s.");
    if (s.closed.step <= k && s.tick < at) continue;
    q.ouverts[k] = true; change = true;
    terrainOuvrirQuartier(s, plan.defs[k + 1].id); // sans effet si la partie n'a pas le terrain utilisable
    api.event(s, "Sas ouverts : " + nom + ". Nouvelles bouches de conduit actives.");
  }
  if (change) api.restoreGrid(s);
  return true;
}

// Sauvegarde (appelée par quartiersValide quand l'état n'est pas null) : forme stricte.
function valide(d) {
  const q = d.quartiers, c = d.closed;
  if (!q || typeof q !== "object" || Array.isArray(q) || Object.keys(q).sort().join() !== "ouverts,revision") return false;
  if (!revisionAdmise(q.revision) || !quartiersCartesAdmis(d.missionId) || d.rules?.daily || !Number.isSafeInteger(d.tick) || d.tick < 0) return false;
  const n = CARTES[d.missionId].quartiers.length - 1;
  if (!Array.isArray(q.ouverts) || q.ouverts.length !== n || !q.ouverts.every(v => typeof v === "boolean")) return false;
  if (!c || !Number.isInteger(c.step)) return false;
  for (let k = 0; k < n; k++) {
    const at = ouvertureCarteTick(k);
    if (q.ouverts[k] ? !(c.step > k || d.tick >= at) : (c.step > k || d.tick > at)) return false; // balise tenue ou minute limite passée : ouvert
    if (q.ouverts[k] && k > 0 && !q.ouverts[k - 1]) return false;
  }
  // Terrain utilisable présent : ses quartiers portent la même ouverture que la partie.
  const ids = CARTES[d.missionId].quartiers.map(v => v.id);
  if (d.terrain && Array.isArray(d.terrain.quartiers) && d.terrain.quartiers.some(t => { const k = ids.indexOf(t?.id); return k >= 0 && t.ouvert !== (k === 0 || q.ouverts[k - 1]); })) return false;
  return true;
}

const libelle = (s, k) => porte(s) ? " — FERMÉ, BALISE " + k + " OU " + horloge(ouvertureCarteTick(k - 1)) : undefined;

etendreQuartiers({admet: quartiersCartesAdmis, creer, plan: s => porte(s) ? planDe(s) : null, pas, valide, libelle});
closedPlanSource({def: carteJeu, grid: s => porte(s) ? grilleDuPlan(planDe(s), s.quartiers.ouverts) : null});

// Activation par la vue : le nouveau plan par défaut, l'ancien avec &plan=ancien dans l'adresse.
export function activerQuartiersCartesVue(loc = globalThis.location) {
  const ancien = new URLSearchParams(loc?.search ?? "").get("plan") === "ancien";
  activerQuartiersCartes(!ancien);
  return !ancien;
}
