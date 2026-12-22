// v1.44 — Survies de film et cartes sans fin en quartiers (bible 181, décisions 57, 58 et 60 ; §3 pour les
// grammaires, §4 pour l'ouverture, §7 pour les contraintes).
//
// Les plans sont ORIGINAUX : ils suivent la fonction des lieux telle que les œuvres la montrent (on se pose, on
// traverse, on s'abrite, on cherche ; on amarre, on commande, on entretient), jamais un plan publié, un décor ou
// un site. Toute correspondance précise avec une œuvre reste « à vérifier ».
//
// Six Survies de film (film-sectors.mjs), noyau en tête, quartiers alignés d'ouest en est :
//   Nostromo (F79, 88 × 58)      plan de la carte fermée du Nostromo : pont et mess → coursives et conduits → salle des machines
//   Fiorina 161 (F92, 104 × 70)  plan de la carte fermée de Fiorina : réfectoire → quartiers et infirmerie → fonderie
//   Auriga (F97, 96 × 58)        plan de la carte fermée « Betty et Auriga » : pont de la Betty → soute → coursives de l'Auriga
//   LV-223 (P12, 112 × 64)       rampe d'accès et campement → galeries (dédale) → chambre du dôme → crypte (éteinte)
//   Planète 4 (C17, 102 × 64)    site d'atterrissage → citadelle → atelier et nécropole (dédale, éteint)
//   Renaissance (F24, 116 × 64)  quai d'amarrage → contrôle et médical → coursives de maintenance (dédale) → laboratoires (éteints)
// Aucun contrat ne se déroule dans le Derelict : la grammaire « epave » n'est donc pas utilisée ici, et aucun
// plan d'épave n'est inventé.
// Habillage (`art`, dessin seul) : les quartiers qui sont des structures des Ingénieurs — galeries, chambre du
// dôme et crypte de LV-223 (intérieur du tertre), citadelle, atelier et nécropole de Planète 4 — portent
// l'habillage « ingenieur » (pierre sombre, grandes dalles, piliers et niches, aucun mobilier humain). La
// rampe et le campement, le site d'atterrissage sont dehors et gardent l'habillage par défaut. Les règles et le
// terrain suivent la grammaire, inchangée.
//
// Ouverture (Survie de film) : aux minutes de la Survie de Hadley (4:00, 10:00, 16:00 selon le nombre de
// quartiers ; divisées par deux en Survie de quinze minutes), annoncée 30 s avant, ou plus tôt en restant 3 s
// près d'une commande de sas. Les commandes d'un quartier sont dans le quartier précédent : l'ordre est imposé.
// Ouverture (carte sans fin, même contrat enrobé par cartes-sans-fin-v142.mjs) : par paliers de la règle sans
// fin seulement, aux paliers 2, 4 et 6 (4:00, 8:00, 12:00) ; pas de commande. Aucun quartier ne se referme.
//
// Mécanique reprise de quartiers-v144.mjs (atelier de plan, validateur, grille, terrain, dessin BLOCKOUT) et de
// quartiers-cartes-v144.mjs (formes « ouvert », « bloc », « dedale » ; plans des cartes fermées). Ce module
// s'inscrit par etendreQuartiers.
//
// Déterminisme : générateur dérivé de la graine, propre au plan ; le générateur de la partie n'est ni lu ni
// modifié. Essais bornés, puis repli déterministe. Les ancres ne dépendent pas de la graine.
//
// Activation : option de création `quartiersSurvies` (la vue l'active par activerQuartiersSurviesVue ;
// `&plan=ancien` garde l'ancien plan). Sans elle, s.quartiers vaut null : parties de référence, défi
// quotidien, convoi, mode Infini et registres antérieurs ne changent pas.
//
// TOUTES LES VALEURS SONT PROVISOIRES (jamais jouées, jamais mesurées). Visuel BLOCKOUT.
// Registre : data/level-quartiers-survies.v144.json.
import {GRILLES_SURVIES} from "./grille-v144.mjs";
import {QUARTIERS, atelierDePlan, generateur, quartiersGraine, grilleDuPlan, validerPlan, etendreQuartiers, ouvertureTick} from "./quartiers-v144.mjs";
import {FORMES, carteFiche, essaiDeCarte, carteDeRepli} from "./quartiers-cartes-v144.mjs";
import {terrainOuvrirQuartier} from "./terrain-v144.mjs";
import {remanier, revisionPlan, revisionAdmise} from "./remaniement-v175.mjs"; // v1.75 : plans remaniés (révision 2)

const TILE = 32, TICK = 60;
const centre = ([x, y]) => ({x: (x + .5) * TILE, y: (y + .5) * TILE});
const geler = v => { if (v && typeof v === "object" && !Object.isFrozen(v) && !ArrayBuffer.isView(v)) { Object.values(v).forEach(geler); Object.freeze(v); } return v; };

export const QUARTIERS_SURVIES = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  revision: 1,
  tile: TILE,
  minutes: QUARTIERS.minutes,                       // Survie de film : minutes de Hadley, dans l'ordre des quartiers
  annonceSecondes: QUARTIERS.annonceSecondes,
  commandeSecondes: QUARTIERS.commandeSecondes,     // temps à rester près d'une commande de sas (Survie de film)
  commandePortee: QUARTIERS.commandePortee,
  sansFinPalierSecondes: 120,                       // durée d'un palier de la règle sans fin (cartes-sans-fin-v142.mjs)
  sansFinPaliers: Object.freeze([2, 4, 6, 8]),      // carte sans fin : palier d'ouverture des quartiers 1 à 4
  essais: 16,                                       // tirages avant le repli déterministe
  casiers: 12,                                      // casiers à butin du plan, répartis entre les quartiers
  largeurPorte: QUARTIERS.largeurPorte,
  culDeSac: QUARTIERS.culDeSac
});

// ---- Les six lieux, en données --------------------------------------------------------------------------
// `reprend` : carte fermée du même lieu, dont le plan est repris tel quel (quartiers, sas, ancres). Sinon le
// plan est décrit ici, avec les formes de quartiers-cartes-v144.mjs. Dans un dédale, les ancres sont des
// nœuds [i, j] : case = [x + 6 i + 1, y + 6 j + 1].
const SITES = geler({
  mission_survival_f79: {lieu: "Nostromo", film: "F79", reprend: "mission_carte_navette"},
  mission_survival_f92: {lieu: "Fiorina 161", film: "F92", reprend: "mission_carte_fonderie"},
  mission_survival_f97: {lieu: "Auriga", film: "F97", reprend: "mission_carte_betty"},
  mission_survival_p12: {
    lieu: "LV-223", film: "P12", reprend: null, sel: 0x9122c3, sasY: [15, 45], depart: [15, 31], relais: [9, 12], sortie: [19, 8], sortieQuartier: 0,
    quartiers: [
      {id: "rampe", nom: "Rampe d’accès et campement", grammaire: "exterieur", cases: [3, 3, 25, 57], forme: "ouvert", obstacles: [6, 4], bouches: 3, cuves: 3},
      {id: "galeries", nom: "Galeries", grammaire: "dedale", art: "ingenieur", cases: [31, 3, 27, 57], forme: "dedale", ni: 5, nj: 10, bouches: 3, conduites: 6,
        ancres: [[0, 2], [0, 7], [4, 2], [4, 7]], appui: ["poste_releve", "Poste de relevé"]},
      {id: "dome", nom: "Chambre du dôme", grammaire: "exterieur", art: "ingenieur", cases: [61, 3, 22, 57], forme: "ouvert", obstacles: [5, 3], bouches: 3, cuves: 3},
      {id: "crypte", nom: "Crypte", grammaire: "bloc", art: "ingenieur", cases: [86, 3, 23, 57], forme: "bloc", vs: [], hs: [[29, 4]], bouches: 2, eteint: true, generateur: true,
        special: {"0,0": {fixe: true, cotes: ["O", "S"], id: "chambre_ampoules", nom: "Chambre des ampoules"}}}
    ]
  },
  mission_survival_c17: {
    lieu: "Planète 4", film: "C17", reprend: null, sel: 0xc1704, sasY: [15, 45], depart: [15, 31], relais: [9, 12], sortie: [20, 8], sortieQuartier: 0,
    quartiers: [
      {id: "atterrissage", nom: "Site d’atterrissage", grammaire: "exterieur", cases: [3, 3, 30, 57], forme: "ouvert", obstacles: [7, 4], bouches: 3, cuves: 3},
      {id: "citadelle", nom: "Citadelle", grammaire: "bloc", art: "ingenieur", cases: [36, 3, 27, 57], forme: "bloc", vs: [[47, 3]], hs: [[20, 3], [39, 3]], bouches: 2,
        special: {"0,0": {id: "grande_salle", nom: "Grande salle"}}},
      {id: "atelier", nom: "Atelier et nécropole", grammaire: "dedale", art: "ingenieur", cases: [66, 3, 33, 57], forme: "dedale", ni: 6, nj: 10, bouches: 3, conduites: 6, eteint: true,
        ancres: [[0, 2], [0, 7], [4, 2]], generateur: [91, 16], appui: ["atelier", "Atelier"]}
    ]
  },
  mission_survival_f24: {
    lieu: "Renaissance", film: "F24", reprend: null, sel: 0xf2409, sasY: [15, 45], depart: [14, 31], relais: [8, 12], sortie: [18, 8], sortieQuartier: 0,
    quartiers: [
      {id: "quai", nom: "Quai d’amarrage", grammaire: "exterieur", cases: [3, 3, 24, 57], forme: "ouvert", obstacles: [6, 4], bouches: 3, cuves: 3},
      {id: "controle", nom: "Contrôle et médical", grammaire: "bloc", cases: [30, 3, 27, 57], forme: "bloc", vs: [[41, 3]], hs: [[20, 3], [39, 3]], bouches: 2,
        special: {"0,0": {id: "infirmerie", nom: "Infirmerie"}}},
      {id: "maintenance", nom: "Coursives de maintenance", grammaire: "dedale", cases: [60, 3, 27, 57], forme: "dedale", ni: 5, nj: 10, bouches: 3, conduites: 6,
        ancres: [[0, 2], [0, 7], [4, 2], [4, 7]], appui: ["local_technique", "Local technique"]},
      {id: "laboratoires", nom: "Laboratoires", grammaire: "bloc", cases: [90, 3, 23, 57], forme: "bloc", vs: [], hs: [[29, 4]], bouches: 2, eteint: true, generateur: true,
        special: {"0,0": {fixe: true, cotes: ["O", "S"], id: "laboratoire", nom: "Laboratoire"}}}
    ]
  }
});
export const SURVIES_QUARTIERS = Object.freeze(Object.keys(SITES));
export const quartiersSurviesAdmis = missionId => typeof missionId === "string" && Object.hasOwn(SITES, missionId);

// Sas : deux par quartier fermé, trois cases de large, dans la bande de mur à l'ouest du quartier qu'ils
// ouvrent. La commande est deux cases à l'ouest du sas, dans le quartier précédent.
const commandeDe = cases => [cases[0] - 2, cases[1] + 1];
const sasDe = c => c.quartiers.slice(1).flatMap((q, k) => c.sasY.map(y => { const cases = [q.cases[0] - 3, y, 3, 3]; return {quartier: k + 1, cases, commande: commandeDe(cases)}; }));

// Fiche d'un lieu pour le registre et les tests : taille, quartiers, sas, ancres, ouvertures.
export function survieFiche(missionId) {
  const c = SITES[missionId], {COLS, ROWS} = GRILLES_SURVIES[missionId], f = c.reprend ? carteFiche(c.reprend) : null;
  const quartiers = f ? f.quartiers : c.quartiers.map(q => ({id: q.id, nom: q.nom, grammaire: q.grammaire, ...(q.art ? {art: q.art} : {}), cases: [...q.cases], forme: q.forme, eteint: !!q.eteint}));
  const sas = f ? f.sas.map(a => ({ouvre: a.ouvre, cases: a.cases, commande: commandeDe(a.cases)})) : sasDe(c).map(a => ({ouvre: c.quartiers[a.quartier].id, cases: a.cases, commande: a.commande}));
  const n = quartiers.length - 1;
  return {id: missionId, lieu: c.lieu, film: c.film, reprend: c.reprend, cols: COLS, rows: ROWS,
    depart: f ? f.depart : [...c.depart], relais: f ? f.objectifs[0].en : [...c.relais], sortie: f ? f.sortie : [...c.sortie],
    sortieQuartier: f ? f.sortieQuartier : c.quartiers[c.sortieQuartier].id, quartiers, sas,
    ouvertures: {survieMinutes: QUARTIERS_SURVIES.minutes.slice(0, n), sansFinSecondes: QUARTIERS_SURVIES.sansFinPaliers.slice(0, n).map(p => p * QUARTIERS_SURVIES.sansFinPalierSecondes)}};
}

// ---- Construction d'un plan -----------------------------------------------------------------------------
// Plan propre au lieu (LV-223, Planète 4, Renaissance).
function construire(missionId, tirer) {
  const c = SITES[missionId], {COLS, ROWS} = GRILLES_SURVIES[missionId], Q = c.quartiers, lesSas = sasDe(c);
  const prises = [c.depart, c.relais, c.sortie, ...Q.filter(q => Array.isArray(q.generateur)).map(q => q.generateur),
    ...lesSas.flatMap(a => [a.commande, [a.cases[0] - 1, a.cases[1] + 1], [a.cases[0] + 3, a.cases[1] + 1]])].map(t => [...t]);
  const A = atelierDePlan(tirer, COLS, ROWS, Q, prises);
  Q.forEach((q, k) => FORMES[q.forme](A, k, q));
  const sasCases = new Uint8Array(COLS * ROWS);
  lesSas.forEach((a, n) => {
    A.creuser(a.quartier, ...a.cases);
    const [x, y, w, h] = a.cases;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) sasCases[j * COLS + i] = n + 1;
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
  return {cols: COLS, rows: ROWS, defs: Q, sortieQuartier: c.sortieQuartier, base: A.G, zone: A.Z, sasCases, salles: A.salles, sas: lesSas, points, terrain, scene,
    depart: [...c.depart], relais: [...c.relais], sortie: [...c.sortie],
    site: Object.freeze({start: centre(c.depart), exit: centre(c.sortie), terminal: centre(c.relais), doors: scene.doors, caches: scene.caches})};
}

// Casiers à butin, répartis entre les quartiers : sol dégagé, loin des ancres et des éléments de terrain.
function poserCasiers(plan, tirer) {
  const {base, zone, sasCases, cols: C} = plan, T = plan.terrain, parQuartier = Math.ceil(QUARTIERS_SURVIES.casiers / plan.defs.length), casiers = [];
  const pris = [plan.depart, plan.relais, plan.sortie, ...plan.sas.map(a => a.commande), ...[...T.bouches, ...T.cuves, ...T.generateurs, ...T.portes].map(e => [e.x, e.y]),
    ...T.appuis.flatMap(a => a.socle ? [a.socle] : [])].map(t => [...t]);
  const loin = t => pris.every(o => Math.max(Math.abs(o[0] - t[0]), Math.abs(o[1] - t[1])) >= 5);
  const degage = (x, y) => { for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (!base[j * C + i] || sasCases[j * C + i]) return false; return true; };
  plan.defs.forEach((q, k) => {
    const [rx, ry, rw, rh] = q.cases, libres = [];
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) if (zone[y * C + x] === k + 1 && degage(x, y)) libres.push([x, y]);
    let n = 0;
    const prendre = t => { if (n < parQuartier && loin(t)) { casiers.push([k, t[0], t[1]]); pris.push(t); n++; } };
    for (let e = 0; e < 80 && n < parQuartier && libres.length; e++) prendre(libres.splice(Math.floor(tirer() * libres.length), 1)[0]);
    for (const t of libres) prendre(t); // balayage régulier si le tirage n'a pas suffi (repli sans tirage)
  });
  return casiers;
}

// Plan complet : le plan propre au lieu, ou celui de la carte fermée du même lieu ; sas avec commande ; casiers.
function assembler(missionId, brut, tirer) {
  const {objectifs, casiers: _, ...plan} = brut;
  plan.revision = QUARTIERS_SURVIES.revision; plan.missionId = missionId;
  plan.sas = brut.sas.map(a => { const commande = commandeDe(a.cases); return geler({quartier: a.quartier, cases: [...a.cases], commande, point: centre(commande)}); });
  plan.casiers = poserCasiers(plan, tirer);
  return plan;
}

// ---- Validation : bible 181 §7 (validateur de plan de quartiers-v144.mjs) et règles propres aux Survies ----
export function validerSurvie(plan) {
  const v = validerPlan(plan), raisons = [...v.raisons], dire = t => { if (!raisons.includes(t)) raisons.push(t); };
  if (!v.ok && v.raisons[0] === "taille de grille") return v;
  const {base, zone, cols: C} = plan, T = plan.terrain, n = plan.defs.length;
  if (n < 3 || n > 5) dire("trois à cinq quartiers attendus");
  const pris = new Set([...T.bouches, ...T.cuves, ...T.generateurs].map(e => e.y * C + e.x));
  for (let k = 1; k < n; k++) {
    const a = plan.sas.filter(s => s.quartier === k);
    if (a.length < 2) dire("moins de deux sas pour un quartier");
    // La commande est sur le sol du quartier précédent, hors de tout élément de terrain.
    for (const s of a) { const i = s.commande[1] * C + s.commande[0]; if (!base[i] || zone[i] !== k || pris.has(i)) dire("commande de sas hors du quartier précédent"); }
  }
  for (const q of T.quartiers) if (q.eteint && !T.generateurs.some(g => g.quartier === q.id)) dire("quartier éteint sans générateur");
  if (!T.appuis.length) dire("aucun point d'appui");
  if (plan.defs.some(q => q.grammaire === "dedale") && !T.conduites.length) dire("dédale sans conduite");
  if (plan.defs.some(q => q.grammaire === "exterieur") && !T.cuves.length) dire("espace ouvert sans cuve");
  if (plan.casiers.length !== Math.ceil(QUARTIERS_SURVIES.casiers / n) * n) dire("casiers manquants");
  for (const [k, x, y] of plan.casiers) if (!base[y * C + x] || zone[y * C + x] !== k + 1 || pris.has(y * C + x)) dire("casier hors du sol de son quartier");
  return {ok: raisons.length === 0, raisons};
}

// ---- Plan d'une graine : essais bornés, puis repli déterministe ----------------------------------------
const figer = (plan, graine, essais, repli) => Object.freeze({...plan, graine, essais, repli});
const tirage = (missionId, graine, essai, sel) => generateur(quartiersGraine((graine ^ sel) >>> 0, essai));
// Un essai précis d'une graine (tests et sonde) : le plan tel que construit, validé ou non.
export function essaiDeSurvie(missionId, seed, essai) {
  const c = SITES[missionId], graine = seed >>> 0;
  const brut = c.reprend ? essaiDeCarte(c.reprend, graine, essai) : construire(missionId, tirage(missionId, graine, essai, c.sel));
  return assembler(missionId, brut, tirage(missionId, graine, essai, 0xca51e5));
}
export function survieDeRepli(missionId) {
  const c = SITES[missionId];
  return assembler(missionId, c.reprend ? carteDeRepli(c.reprend) : construire(missionId, () => .5), () => .5);
}
export function genererSurvie(missionId, seed) {
  const graine = seed >>> 0;
  for (let essai = 0; essai < QUARTIERS_SURVIES.essais; essai++) {
    const plan = essaiDeSurvie(missionId, graine, essai);
    if (validerSurvie(plan).ok) return figer(plan, graine, essai + 1, false);
  }
  return figer(survieDeRepli(missionId), graine, QUARTIERS_SURVIES.essais, true);
}
const plans = new Map();
export function surviePlan(missionId, seed) {
  const cle = missionId + ":" + (seed >>> 0);
  let plan = plans.get(cle);
  if (!plan) {
    plan = genererSurvie(missionId, seed);
    if (plans.size >= 12) plans.delete(plans.keys().next().value);
    plans.set(cle, plan);
  }
  return plan;
}

// ---- État d'une partie ----------------------------------------------------------------------------------
// Survie de film : {revision, ouverts, tenue}. Carte sans fin : {revision, ouverts, sansFin: true}.
let parDefaut = false;
// La vue appelle activerQuartiersSurvies(true). Les tests et les preuves anciennes restent sans (null).
export const activerQuartiersSurvies = v => { parDefaut = !!v; };
export const quartiersSurviesParDefaut = () => parDefaut;
const porte = s => !!s?.quartiers && quartiersSurviesAdmis(s.missionId);
const planDe = s => s.quartiers.revision === 1 ? surviePlan(s.missionId, s.seed) : remanier(surviePlan(s.missionId, s.seed), validerSurvie);
const nombre = missionId => survieFiche(missionId).quartiers.length - 1;
export const ouvertureSansFinTick = k => QUARTIERS_SURVIES.sansFinPaliers[k] * QUARTIERS_SURVIES.sansFinPalierSecondes * TICK;
// Tick d'ouverture du quartier k + 1 : palier de la carte sans fin, ou minute de la Survie (moitié en Survie courte).
export const ouvertureSurvieTick = (s, k) => s.quartiers?.sansFin ? ouvertureSansFinTick(k) : ouvertureTick(s, k);
const horloge = tick => { const sec = Math.ceil(tick / TICK); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); };

// Création (appelée par quartiersCreer) : null (ancien plan) ou {etat, grille, site}.
function creer(seed, missionId, options = {}) {
  if (!quartiersSurviesAdmis(missionId) || !(options.quartiersSurvies ?? parDefaut) || options.rules?.daily) return null;
  const n = nombre(missionId), etat = {revision: revisionPlan(options), ouverts: Array(n).fill(false), tenue: Array(n).fill(0)}, plan = planDe({missionId, seed, quartiers: etat});
  return {etat, grille: grilleDuPlan(plan, etat.ouverts), site: plan.site};
}

// Carte sans fin (appelée par ouvrirSansFin sur une partie neuve) : ouverture par paliers, sans commande.
export function quartiersSansFin(s) {
  if (!porte(s) || s.tick !== 0) return false;
  s.quartiers = {revision: s.quartiers.revision, ouverts: s.quartiers.ouverts.map(() => false), sansFin: true};
  return true;
}

// Un pas (appelé par quartiersStep). Aucun quartier ne se referme.
function pas(s, api) {
  if (!porte(s)) return false;
  const q = s.quartiers, plan = planDe(s), seuil = QUARTIERS_SURVIES.commandeSecondes * TICK;
  let change = false;
  for (let k = 0; k < q.ouverts.length; k++) {
    if (q.ouverts[k]) continue;
    const at = ouvertureSurvieTick(s, k), nom = plan.defs[k + 1].nom;
    if (s.tick === at - QUARTIERS_SURVIES.annonceSecondes * TICK) api.event(s, nom + " : ouverture des sas dans " + QUARTIERS_SURVIES.annonceSecondes + " s.");
    if (q.tenue) {
      const pres = plan.sas.some(a => a.quartier === k + 1 && Math.hypot(a.point.x - s.p.x, a.point.y - s.p.y) <= QUARTIERS_SURVIES.commandePortee && api.clearLine(s.grid, s.p, a.point));
      q.tenue[k] = pres ? q.tenue[k] + 1 : 0;
    }
    if (s.tick < at && !(q.tenue && q.tenue[k] >= seuil)) continue;
    q.ouverts[k] = true; change = true;
    if (q.tenue) q.tenue[k] = 0;
    terrainOuvrirQuartier(s, plan.defs[k + 1].id); // sans effet si la partie n'a pas le terrain utilisable
    api.event(s, "Sas ouverts : " + nom + ". Nouvelles bouches de conduit actives.");
  }
  if (change) api.restoreGrid(s);
  return true;
}

// Sauvegarde (appelée par quartiersValide quand l'état n'est pas null) : forme stricte.
function valide(d) {
  const q = d.quartiers;
  if (!q || typeof q !== "object" || Array.isArray(q)) return false;
  const cles = Object.keys(q).sort().join(), sansFin = cles === "ouverts,revision,sansFin";
  if (!sansFin && cles !== "ouverts,revision,tenue") return false;
  if (sansFin && q.sansFin !== true) return false;
  if (!revisionAdmise(q.revision) || !quartiersSurviesAdmis(d.missionId) || d.rules?.daily || !Number.isSafeInteger(d.tick) || d.tick < 0) return false;
  const n = nombre(d.missionId), seuil = QUARTIERS_SURVIES.commandeSecondes * TICK;
  if (!Array.isArray(q.ouverts) || q.ouverts.length !== n || !q.ouverts.every(v => typeof v === "boolean")) return false;
  if (!sansFin && (!Array.isArray(q.tenue) || q.tenue.length !== n)) return false;
  for (let k = 0; k < n; k++) {
    const at = ouvertureSurvieTick(d, k);
    if (!q.ouverts[k] && d.tick > at) return false;               // l'heure est passée : le quartier est ouvert
    if (q.ouverts[k] && k > 0 && !q.ouverts[k - 1]) return false;  // la commande d'un quartier est dans le précédent
    if (sansFin) { if (q.ouverts[k] && d.tick < at) return false; continue; } // pas de commande : jamais avant le palier
    const t = q.tenue[k];
    if (!Number.isSafeInteger(t) || t < 0 || t >= seuil || (q.ouverts[k] && t !== 0)) return false;
    if (t > 0 && k > 0 && !q.ouverts[k - 1]) return false;
  }
  // Terrain utilisable présent : ses quartiers portent la même ouverture que la partie.
  const ids = survieFiche(d.missionId).quartiers.map(v => v.id);
  if (d.terrain && Array.isArray(d.terrain.quartiers) && d.terrain.quartiers.some(t => { const k = ids.indexOf(t?.id); return k >= 0 && t.ouvert !== (k === 0 || q.ouverts[k - 1]); })) return false;
  return true;
}

// Libellé d'un quartier fermé : palier en carte sans fin ; en Survie, celui de quartiers-v144.mjs (minute d'ouverture).
const libelle = (s, k) => porte(s) && s.quartiers.sansFin
  ? " — FERMÉ, PALIER " + QUARTIERS_SURVIES.sansFinPaliers[k - 1] + " (" + horloge(ouvertureSansFinTick(k - 1)) + ")" : undefined;

etendreQuartiers({admet: quartiersSurviesAdmis, creer, plan: s => porte(s) ? planDe(s) : null, pas, valide, libelle});

// Activation par la vue : le nouveau plan par défaut, l'ancien avec &plan=ancien dans l'adresse.
export function activerQuartiersSurviesVue(loc = globalThis.location) {
  const ancien = new URLSearchParams(loc?.search ?? "").get("plan") === "ancien";
  activerQuartiersSurvies(!ancien);
  return !ancien;
}
