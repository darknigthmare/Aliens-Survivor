// v1.44 — Terrain utilisable (bible 181 §5, décision 59) : porte à sceller, bouche à souder, flaque
// d'acide, jet de vapeur, cuve inflammable, zone éteinte, générateur, point d'appui.
// Ce module est indépendant du plan de carte. Il consomme un descripteur en coordonnées de cases :
//   {quartiers:[{id, grammaire, cases:[x,y,w,h], eteint, ouvert}], portes:[{x,y,axe,quartier}],
//    bouches:[{x,y,quartier}], cuves:[{x,y,quartier}], conduites:[{x,y,dx,dy,quartier}],
//    generateurs:[{x,y,quartier}], appuis:[{id,nom,x,y,w,h,socle:[x,y]|null,quartier}]}
// Conventions : le premier quartier est le noyau (jamais éteint) ; axe "h" = battant horizontal (le
// passage se traverse du nord au sud), axe "v" = battant vertical ; (dx,dy) = sens du jet d'une conduite ;
// portes, cuves, conduites, générateurs et socles sont posés sur des cases de sol et ne sont pas solides
// (seule une porte scellée devient un mur).
// Activation : s.terrain n'existe que si la partie est créée avec l'option `terrain` (true, un
// descripteur, ou le réglage posé par la vue avec activerTerrain). Sans elle, s.terrain vaut null et
// aucun crochet n'agit : les parties de référence ne changent pas.
// Déterminisme : ce module ne tire JAMAIS dans le générateur de la partie. Il porte le sien, dérivé
// de la graine (s.terrain.rng).
// TOUTES LES VALEURS SONT PROVISOIRES (jamais mesurées avec des joueurs). Visuel BLOCKOUT : formes
// géométriques et libellés originaux. Registre : data/level-terrain.v144.json.
import {survie30} from "./survie-purge-v143.mjs";
import {LIEU_DEFS} from "./survie-lieux-v143.mjs";

const TICK = 60, TILE = 32, COLS = 64, ROWS = 44; // identiques à core.mjs (vérifié par le test du module)
export const TERRAIN_GRILLE = Object.freeze({TICK, TILE, COLS, ROWS});
export const GRAMMAIRES = Object.freeze(["bloc", "exterieur", "dedale", "ruche", "epave"]);
const SANS_GENERATEUR = new Set(["ruche", "epave"]);

export const TERRAIN = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  key: "t",                 // geste de terrain : sceller, rouvrir, souder (G est le sas, L le largage)
  gestePortee: 56,          // distance au centre de la case pour le geste, en pixels
  // Porte à sceller
  portePv: 480,             // points de structure ; chaque ennemi qui s'y presse en retire un par pas
  portePressionMax: 3,      // au plus trois ennemis comptés à la fois (8 s seul, 2,7 s à trois)
  portePressionPortee: 14,  // distance au battant, en plus du rayon de l'ennemi
  porteTenueTicks: 1800,    // même sans coups, la porte se déverrouille après 30 s
  porteDelaiTicks: 600,     // délai de 10 s avant de pouvoir la sceller à nouveau
  pocheMin: 40,             // si l'extraction était déjà hors d'atteinte : cases que le joueur doit garder
  // Bouche à souder
  soudureTicks: 2700,       // la soudure tient 45 s
  soudureDelaiTicks: 900,   // puis 15 s avant de pouvoir souder la même bouche
  // Flaque d'acide
  flaqueChance: .25,        // part des xénomorphes tués qui laissent une flaque
  flaqueMax: 14,            // flaques au plus
  flaqueRayon: 26,
  flaqueTicks: 720,         // s'évapore en 12 s
  flaqueIntervalle: 20,     // pas entre deux blessures
  flaqueDegatsJoueur: 3,
  flaqueDegatsEnnemi: 4,
  flaqueExclusion: 72,      // distance minimale au centre de l'extraction, en pixels
  // Jet de vapeur (grammaire « dedale » seulement)
  vapeurTicks: 240,         // le jet dure 4 s
  vapeurDelaiTicks: 600,    // puis 10 s avant de pouvoir percer la même conduite
  vapeurPortee: 112,        // longueur du cône, en pixels
  vapeurDemiAngle: .5,      // demi-ouverture du cône, en radians
  vapeurIntervalle: 15,     // pas entre deux blessures
  vapeurDegatsJoueur: 4,
  vapeurDegatsEnnemi: 6,
  vapeurPoussee: 14,        // recul par blessure, en pixels
  conduiteDemi: 14,         // demi-côté de la zone d'impact d'une conduite
  // Cuve inflammable
  cuveRayon: 120,
  cuveDegatsJoueur: 25,
  cuveDegatsEnnemi: 60,
  cuveDemi: 13,             // demi-côté de la zone d'impact d'une cuve
  cuveEclatTicks: 30,       // durée de l'éclat à l'écran
  // Zone éteinte
  obscurRayon: 150,         // rayon de vue autour du joueur dans un quartier éteint
  // Générateur
  generateurTicks: 180,     // 3 s à côté, sans interruption
  generateurPortee: 56,
  sentinelleTicks: 3600,    // une sentinelle fixe réveillée tient 60 s
  sentinelleMunitions: 45,
  // Point d'appui : une sentinelle sur un socle tire plus loin (300 px sinon)
  soclePortee: 420,
  socleRayon: 22,           // distance au centre du socle pour en profiter
  // Descripteur dérivé d'une carte existante (terrainDepuisGrille)
  derivePortes: 6, deriveCuvesMin: 2, deriveCuvesMax: 3, deriveConduitesMin: 2, deriveConduitesMax: 3,
  deriveEcart: 6,           // écart minimal entre deux éléments de même nature, en cases
  derivePres: 5             // distance de marche minimale au départ, en cases
});
export const TERRAIN_BORNES = Object.freeze({quartiers: 12, portes: 64, bouches: 64, cuves: 32, conduites: 32, generateurs: 12, appuis: 16, sentinelles: 16});

export const terrainAdmis = (missionId, rules) => survie30(missionId) && !rules?.daily;

let parDefaut = null;
// La vue appelle activerTerrain(true), ou activerTerrain(s => descripteur) pour brancher un plan.
// Les tests et les preuves anciennes restent sans (null).
export const activerTerrain = reglage => { parDefaut = reglage === true || typeof reglage === "function" ? reglage : null; };
export const terrainParDefaut = () => parDefaut;

// Générateur dérivé : la graine est brassée par une constante propre au module, puis xorshift 32 bits.
export function terrainGraine(seed) {
  let x = (Math.imul((seed >>> 0) ^ 0x7f4a7c15, 0x94d049bb) ^ 0x144b1e55) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 13;
  return (x >>> 0) || 1;
}
function tirer(k) { let x = k.rng >>> 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; k.rng = (x >>> 0) || 1; return k.rng / 4294967296; }

// ---- Géométrie ---------------------------------------------------------------------------------------
const idx = (x, y) => y * COLS + x;
const dansCarte = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < COLS && y < ROWS;
const sol = (grid, x, y) => dansCarte(x, y) && grid[idx(x, y)] === 1;
const milieu = c => ({x: (c.x + .5) * TILE, y: (c.y + .5) * TILE});
const caseDe = o => ({x: Math.floor(o.x / TILE), y: Math.floor(o.y / TILE)});
const ecart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ecartCases = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const VOISINS = Object.freeze([[1, 0], [-1, 0], [0, 1], [0, -1]]);
// Distance d'un point au carré d'une case.
const versCase = (o, c) => Math.hypot(o.x - Math.max(c.x * TILE, Math.min(o.x, (c.x + 1) * TILE)), o.y - Math.max(c.y * TILE, Math.min(o.y, (c.y + 1) * TILE)));
const chevauche = (o, r, c) => o.x + r > c.x * TILE && o.x - r < (c.x + 1) * TILE && o.y + r > c.y * TILE && o.y - r < (c.y + 1) * TILE;
// Un disque de rayon r tient-il en (x,y) ? Même test à quatre coins que le moteur.
function tient(grid, x, y, r) {
  return [[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]].every(([a, b]) => sol(grid, Math.floor((x + a) / TILE), Math.floor((y + b) / TILE)));
}
// Parcours en largeur sur les cases de sol, depuis une ou plusieurs cases. Renvoie les distances (-1 : hors d'atteinte).
export function parcours(grid, origines) {
  const d = new Int16Array(COLS * ROWS).fill(-1), q = [];
  for (const i of origines) if (grid[i] === 1 && d[i] < 0) { d[i] = 0; q.push(i); }
  for (let t = 0; t < q.length; t++) {
    const i = q[t], x = i % COLS, y = (i - x) / COLS;
    for (const [a, b] of VOISINS) {
      const n = idx(x + a, y + b);
      if (dansCarte(x + a, y + b) && grid[n] === 1 && d[n] < 0) { d[n] = d[i] + 1; q.push(n); }
    }
  }
  return d;
}
const quartierDe = (k, c) => k.quartiers.find(q => c.x >= q.cases[0] && c.y >= q.cases[1] && c.x < q.cases[0] + q.cases[2] && c.y < q.cases[1] + q.cases[3]) ?? null;
const quartier = (k, id) => k.quartiers.find(q => q.id === id) ?? null;

// ---- Descripteur -------------------------------------------------------------------------------------
const texte = v => typeof v === "string" && v.length > 0 && v.length <= 40;
const objet = v => v !== null && typeof v === "object" && !Array.isArray(v);
const cles = (v, liste) => objet(v) && Object.keys(v).sort().join() === liste;
const CLES_DESCRIPTEUR = "appuis,bouches,conduites,cuves,generateurs,portes,quartiers";

// Raison du refus d'un descripteur, ou null s'il est conforme. `grid` (facultatif) : les éléments doivent être au sol.
export function terrainDescripteurRefus(t, grid = null) {
  if (!cles(t, CLES_DESCRIPTEUR)) return "champs du descripteur";
  for (const [nom, max] of Object.entries(TERRAIN_BORNES)) if (nom !== "sentinelles" && (!Array.isArray(t[nom]) || t[nom].length > max)) return nom;
  if (!t.quartiers.length) return "aucun quartier";
  const ids = new Set();
  for (const q of t.quartiers) {
    if (!cles(q, "cases,eteint,grammaire,id,ouvert") || !texte(q.id) || ids.has(q.id) || !GRAMMAIRES.includes(q.grammaire) ||
        typeof q.eteint !== "boolean" || typeof q.ouvert !== "boolean" || !Array.isArray(q.cases) || q.cases.length !== 4) return "quartier";
    const [x, y, w, h] = q.cases;
    if (!dansCarte(x, y) || !Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 || x + w > COLS || y + h > ROWS) return "cases du quartier " + q.id;
    ids.add(q.id);
  }
  const pose = (o, liste, nom) => !cles(o, liste) || !dansCarte(o.x, o.y) || !ids.has(o.quartier) ? nom
    : grid && !sol(grid, o.x, o.y) ? nom + " hors sol en " + o.x + "," + o.y : null;
  const vus = new Set();
  for (const [nom, liste] of [["portes", "axe,quartier,x,y"], ["bouches", "quartier,x,y"], ["cuves", "quartier,x,y"], ["conduites", "dx,dy,quartier,x,y"], ["generateurs", "quartier,x,y"]]) {
    for (const o of t[nom]) {
      const refus = pose(o, liste, nom);
      if (refus) return refus;
      if (vus.has(nom + idx(o.x, o.y))) return nom + " en double";
      vus.add(nom + idx(o.x, o.y));
      if (nom === "portes" && !["h", "v"].includes(o.axe)) return "axe de porte";
      if (nom === "conduites" && !([-1, 0, 1].includes(o.dx) && [-1, 0, 1].includes(o.dy) && Math.abs(o.dx) + Math.abs(o.dy) === 1)) return "sens de conduite";
    }
  }
  const appuis = new Set();
  for (const a of t.appuis) {
    if (!cles(a, "h,id,nom,quartier,socle,w,x,y") || !texte(a.id) || appuis.has(a.id) || !texte(a.nom) || !ids.has(a.quartier) || !dansCarte(a.x, a.y) ||
        !Number.isInteger(a.w) || !Number.isInteger(a.h) || a.w < 1 || a.h < 1 || a.x + a.w > COLS || a.y + a.h > ROWS) return "point d'appui";
    if (a.socle !== null && !(Array.isArray(a.socle) && a.socle.length === 2 && dansCarte(a.socle[0], a.socle[1]))) return "socle";
    if (a.socle && grid && !sol(grid, a.socle[0], a.socle[1])) return "socle hors sol en " + a.socle.join();
    appuis.add(a.id);
  }
  return null;
}

// Descripteur modeste dérivé d'une carte existante, pour essayer le terrain sans le nouveau plan.
// Trois bandes verticales : celle du joueur est le noyau, la bande voisine un dédale, la dernière un
// bloc éteint avec son générateur. `sources` = {bouches:[points en pixels], sas:[{x,y,w,h} en cases]}.
export function terrainDepuisGrille(s, sources = {}) {
  const k = {rng: terrainGraine(s.seed)}, grid = s.grid, nav = s.nav, depart = caseDe(s.p);
  const largeur = Math.ceil(COLS / 3), bande = c => Math.min(2, Math.floor(c.x / largeur)), noyau = bande(depart);
  const ordre = [noyau, ...[0, 1, 2].filter(b => b !== noyau).sort((a, b) => Math.abs(a - noyau) - Math.abs(b - noyau) || a - b)];
  const fiches = [["noyau", "bloc", false], ["coursives", "dedale", false], ["annexe", "bloc", true]];
  const quartiers = ordre.map((b, i) => ({id: fiches[i][0], grammaire: fiches[i][1], cases: [b * largeur, 0, Math.min(largeur, COLS - b * largeur), ROWS], eteint: fiches[i][2], ouvert: true}));
  const de = c => quartiers[ordre.indexOf(bande(c))].id;
  const sas = sources.sas ?? [], dansSas = c => sas.some(d => c.x >= d.x && c.y >= d.y && c.x < d.x + d.w && c.y < d.y + d.h);
  const reperes = [s.exit, s.terminal, ...(s.cacheTerminals ?? [])].filter(Boolean);
  const loin = (c, px) => reperes.every(r => ecart(r, milieu(c)) >= px);
  const atteint = c => (nav?.[idx(c.x, c.y)] ?? -1);
  const cases = [];
  for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) if (sol(grid, x, y) && atteint({x, y}) >= 0) cases.push({x, y});
  // Tire jusqu'à `nombre` cases parmi `candidats`, écartées les unes des autres.
  const choisir = (candidats, nombre) => {
    const reste = [...candidats], pris = [];
    while (reste.length && pris.length < nombre) {
      const c = reste.splice(Math.floor(tirer(k) * reste.length), 1)[0];
      if (pris.every(o => ecartCases(o, c) >= TERRAIN.deriveEcart)) pris.push(c);
    }
    return pris;
  };
  const entre = (a, b) => a + Math.floor(tirer(k) * (b - a + 1));
  // Portes : passage d'une case de large dont un bout au moins donne sur un espace plus large.
  const large = (x, y, ax) => sol(grid, x, y) && (ax ? sol(grid, x - 1, y) || sol(grid, x + 1, y) : sol(grid, x, y - 1) || sol(grid, x, y + 1));
  const passages = [];
  for (const c of cases) {
    if (atteint(c) < 2 || dansSas(c) || !loin(c, 2 * TILE)) continue;
    const ns = sol(grid, c.x, c.y - 1) && sol(grid, c.x, c.y + 1) && !sol(grid, c.x - 1, c.y) && !sol(grid, c.x + 1, c.y);
    const eo = sol(grid, c.x - 1, c.y) && sol(grid, c.x + 1, c.y) && !sol(grid, c.x, c.y - 1) && !sol(grid, c.x, c.y + 1);
    if (ns && (large(c.x, c.y - 1, true) || large(c.x, c.y + 1, true))) passages.push({...c, axe: "h"});
    else if (eo && (large(c.x - 1, c.y, false) || large(c.x + 1, c.y, false))) passages.push({...c, axe: "v"});
  }
  const portes = choisir(passages, TERRAIN.derivePortes).map(c => ({x: c.x, y: c.y, axe: c.axe, quartier: de(c)}));
  const bouches = [], vues = new Set();
  for (const b of sources.bouches ?? []) {
    const c = caseDe(b);
    if (sol(grid, c.x, c.y) && !vues.has(idx(c.x, c.y))) { vues.add(idx(c.x, c.y)); bouches.push({x: c.x, y: c.y, quartier: de(c)}); }
  }
  const libres = cases.filter(c => atteint(c) >= TERRAIN.derivePres && !dansSas(c) && loin(c, 3 * TILE) && tient(grid, milieu(c).x, milieu(c).y, TERRAIN.cuveDemi + 2) &&
    !portes.some(p => ecartCases(p, c) < 2));
  const cuves = choisir(libres, entre(TERRAIN.deriveCuvesMin, TERRAIN.deriveCuvesMax)).map(c => ({x: c.x, y: c.y, quartier: de(c)}));
  // Conduites : contre un mur du dédale, le jet part du mur vers trois cases libres.
  const tuyaux = [];
  for (const c of libres) {
    if (de(c) !== "coursives" || cuves.some(o => ecartCases(o, c) < 2)) continue;
    const sens = VOISINS.filter(([a, b]) => !sol(grid, c.x - a, c.y - b) && [1, 2, 3].every(n => sol(grid, c.x + a * n, c.y + b * n)));
    if (sens.length === 1) tuyaux.push({...c, dx: sens[0][0], dy: sens[0][1]});
  }
  const conduites = choisir(tuyaux, entre(TERRAIN.deriveConduitesMin, TERRAIN.deriveConduitesMax)).map(c => ({x: c.x, y: c.y, dx: c.dx, dy: c.dy, quartier: de(c)}));
  const pris = c => [...cuves, ...conduites].some(o => ecartCases(o, c) < 2);
  const generateurs = choisir(libres.filter(c => de(c) === "annexe" && !pris(c)), 1).map(c => ({x: c.x, y: c.y, quartier: de(c)}));
  // Points d'appui : les lieux nommés de la v1.43 s'ils existent, sinon un poste tiré par la graine.
  const lieux = s.genre2?.lieux?.length ? s.genre2.lieux.map(l => ({id: l.id, nom: LIEU_DEFS.find(d => d.id === l.id)?.label ?? l.id, c: caseDe(l)}))
    : choisir(libres.filter(c => !pris(c) && !generateurs.some(o => ecartCases(o, c) < 2)), 1).map(c => ({id: "poste", nom: "Poste avancé", c}));
  const appuis = lieux.map(({id, nom, c}) => {
    const x = Math.max(0, Math.min(COLS - 5, c.x - 2)), y = Math.max(0, Math.min(ROWS - 5, c.y - 2));
    const socle = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1]].map(([a, b]) => ({x: c.x + a, y: c.y + b}))
      .find(o => sol(grid, o.x, o.y) && atteint(o) >= 0 && tient(grid, milieu(o).x, milieu(o).y, 12)) ?? null;
    return {id, nom, x, y, w: 5, h: 5, socle: socle ? [socle.x, socle.y] : null, quartier: de(c)};
  });
  return {quartiers, portes, bouches, cuves, conduites, generateurs, appuis};
}

// ---- Création ----------------------------------------------------------------------------------------
// Crochet de création du moteur, après la navigation. options.terrain : absent, false, true ou un
// descripteur. `sources` : fonction qui renvoie {bouches, sas} de la carte en cours (pour le descripteur dérivé).
export function terrainCreer(s, options = {}, sources = () => ({})) {
  const reglage = options.terrain ?? parDefaut;
  if (!reglage || !terrainAdmis(s.missionId, s.rules)) return null;
  const t = reglage === true ? terrainDepuisGrille(s, sources()) : typeof reglage === "function" ? reglage(s) : reglage;
  if (!t) return null;
  const refus = terrainDescripteurRefus(t, s.grid);
  if (refus) throw new Error("Descripteur de terrain invalide : " + refus);
  const grammaire = id => t.quartiers.find(q => q.id === id).grammaire;
  return {
    rng: terrainGraine(s.seed),
    // Le noyau (premier quartier) est toujours éclairé.
    quartiers: t.quartiers.map((q, i) => ({id: q.id, grammaire: q.grammaire, cases: [...q.cases], eteint: i > 0 && q.eteint, ouvert: q.ouvert})),
    portes: t.portes.map(p => ({x: p.x, y: p.y, axe: p.axe, quartier: p.quartier, pv: TERRAIN.portePv, depuis: 0, pret: 0})),
    bouches: t.bouches.map(b => ({x: b.x, y: b.y, quartier: b.quartier, jusqua: 0, pret: 0})),
    flaques: [],
    // Le jet de vapeur n'existe que dans un dédale ; la ruche et l'épave n'ont pas de générateur.
    conduites: t.conduites.filter(c => grammaire(c.quartier) === "dedale").map(c => ({x: c.x, y: c.y, dx: c.dx, dy: c.dy, quartier: c.quartier, jusqua: 0, pret: 0})),
    cuves: t.cuves.map(c => ({x: c.x, y: c.y, quartier: c.quartier, at: 0})),
    generateurs: t.generateurs.filter(g => !SANS_GENERATEUR.has(grammaire(g.quartier))).map(g => ({x: g.x, y: g.y, quartier: g.quartier, charge: 0, relance: false})),
    appuis: t.appuis.map(a => ({id: a.id, nom: a.nom, x: a.x, y: a.y, w: a.w, h: a.h, socle: a.socle ? [...a.socle] : null, quartier: a.quartier})),
    sentinelles: []
  };
}

// ---- Lectures ----------------------------------------------------------------------------------------
export const porteScellee = p => p.depuis > 0;
export const boucheSoudeeEtat = (s, b) => b.jusqua > s.tick;
// Une bouche du moteur (point en pixels) est-elle sous une soudure qui tient ?
export function boucheSoudee(s, point) {
  const k = s.terrain;
  if (!k) return false;
  const c = caseDe(point);
  return k.bouches.some(b => b.x === c.x && b.y === c.y && b.jusqua > s.tick);
}
// Rayon de vue si le joueur se tient dans un quartier éteint, sinon null. Le détecteur n'est pas concerné.
export function terrainObscurite(s) {
  const k = s.terrain;
  if (!k) return null;
  const q = quartierDe(k, caseDe(s.p));
  return q && q.eteint && q !== k.quartiers[0] ? TERRAIN.obscurRayon : null;
}
// Le plan ouvre un quartier (bible 181 §4). Renvoie true si l'état a changé.
export function terrainOuvrirQuartier(s, id) {
  const q = s.terrain && quartier(s.terrain, id);
  if (!q || q.ouvert) return false;
  q.ouvert = true;
  return true;
}

// ---- Navigation --------------------------------------------------------------------------------------
// Crochet de rebuildNav : une porte scellée est un mur. Le moteur reconstruit parfois sa grille ; on y
// repose alors les murs avant le calcul des distances.
export function terrainMurs(s) {
  for (const p of s.terrain.portes) if (p.depuis > 0 && s.grid[idx(p.x, p.y)] !== 0) s.grid[idx(p.x, p.y)] = 0;
}
// Change une case et impose au moteur de recalculer la navigation au pas suivant. La grille est
// remplacée, pas modifiée en place : les champs dérivés du moteur se repèrent à l'identité de la grille.
function poser(s, c, valeur) {
  s.grid = s.grid.slice();
  s.grid[idx(c.x, c.y)] = valeur;
  s.navOrigin = -1;
}
const approches = new WeakMap();
// Crochet du déplacement : un ennemi coupé du joueur par une porte scellée marche vers la face de
// cette porte. Renvoie un champ de distances, ou null si aucune porte n'est scellée.
export function terrainApproche(s) {
  const k = s.terrain;
  if (!k.portes.some(porteScellee)) return null;
  const cache = approches.get(s);
  if (cache && cache.grid === s.grid && cache.nav === s.nav) return cache.champ;
  const faces = [];
  for (const p of k.portes) if (p.depuis > 0) for (const [a, b] of VOISINS) {
    const x = p.x + a, y = p.y + b;
    if (sol(s.grid, x, y) && s.nav[idx(x, y)] < 0) faces.push(idx(x, y));
  }
  const champ = faces.length ? parcours(s.grid, faces) : null;
  approches.set(s, {grid: s.grid, nav: s.nav, champ});
  return champ;
}

// ---- Geste de terrain --------------------------------------------------------------------------------
// Raison du refus d'un scellement, ou null. Garde-fou (bible 181 §5 et §7) : parcours en largeur depuis
// le joueur, porte supposée scellée ; l'extraction doit rester atteignable si elle l'était, sinon le
// joueur doit garder une poche d'au moins TERRAIN.pocheMin cases.
export function scellementRefus(s, porte) {
  if (porte.depuis > 0) return "déjà scellée";
  if (s.tick < porte.pret) return "le mécanisme se réarme (" + Math.ceil((porte.pret - s.tick) / TICK) + " s)";
  const corps = [[s.p, s.p.r], ...s.enemies.filter(e => !e.dead).map(e => [e, e.r]), ...s.sentries.map(t => [t, 12]), ...s.terrain.sentinelles.map(t => [t, 12])];
  if (corps.some(([o, r]) => chevauche(o, r, porte))) return "passage occupé";
  const moi = caseDe(s.p), origine = idx(moi.x, moi.y), issue = caseDe(s.exit), cible = dansCarte(issue.x, issue.y) ? idx(issue.x, issue.y) : -1;
  const avant = parcours(s.grid, [origine]), essai = s.grid.slice();
  essai[idx(porte.x, porte.y)] = 0;
  const apres = parcours(essai, [origine]);
  if (cible >= 0 && avant[cible] >= 0) return apres[cible] >= 0 ? null : "aucune issue ne resterait";
  let poche = 0;
  for (let i = 0; i < apres.length; i++) if (apres[i] >= 0) poche++;
  return poche >= TERRAIN.pocheMin ? null : "aucune issue ne resterait";
}
// Raison du refus d'une soudure, ou null. Une bouche au moins reste ouverte par quartier ouvert.
export function soudureRefus(s, bouche) {
  const k = s.terrain;
  if (bouche.jusqua > s.tick) return "déjà soudée";
  if (s.tick < bouche.pret) return "le métal est encore chaud (" + Math.ceil((bouche.pret - s.tick) / TICK) + " s)";
  if (quartier(k, bouche.quartier).ouvert && !k.bouches.some(b => b !== bouche && b.quartier === bouche.quartier && b.jusqua <= s.tick)) return "une bouche doit rester ouverte dans ce quartier";
  return null;
}
// Cible du geste : la porte ou la bouche la plus proche, à portée et en vue.
export function terrainCible(s, clearLine = null) {
  const k = s.terrain;
  if (!k) return null;
  let cible = null, mieux = TERRAIN.gestePortee;
  for (const [genre, liste] of [["porte", k.portes], ["bouche", k.bouches]]) for (const o of liste) {
    const c = milieu(o), d = ecart(s.p, c);
    if (d > mieux) continue;
    // Une porte scellée est un mur : on ne teste la vue que pour ce qui reste au sol.
    if (clearLine && !(genre === "porte" && o.depuis > 0) && !clearLine(s.grid, s.p, c)) continue;
    cible = {genre, objet: o}; mieux = d;
  }
  return cible;
}
// Le geste : sceller une porte ouverte, rouvrir une porte scellée, souder une bouche. Renvoie true s'il a agi.
export function terrainGeste(s, api) {
  const k = s.terrain;
  if (!k || s.state !== "run") return false;
  const cible = terrainCible(s, api.clearLine);
  if (!cible) return false;
  const o = cible.objet;
  if (cible.genre === "porte") {
    if (o.depuis > 0) { ouvrirPorte(s, o); api.event(s, "Porte déverrouillée."); return true; }
    const refus = scellementRefus(s, o);
    if (refus) { api.event(s, "Scellement refusé : " + refus + "."); return false; }
    o.depuis = s.tick; o.pv = TERRAIN.portePv;
    poser(s, o, 0);
    api.event(s, "Porte scellée : elle tiendra tant que rien ne la force.");
    return true;
  }
  const refus = soudureRefus(s, o);
  if (refus) { api.event(s, "Soudure refusée : " + refus + "."); return false; }
  o.jusqua = s.tick + TERRAIN.soudureTicks; o.pret = o.jusqua + TERRAIN.soudureDelaiTicks;
  api.event(s, "Bouche soudée pour " + TERRAIN.soudureTicks / TICK + " s.");
  return true;
}
function ouvrirPorte(s, porte) {
  porte.depuis = 0; porte.pv = TERRAIN.portePv; porte.pret = s.tick + TERRAIN.porteDelaiTicks;
  poser(s, porte, 1);
}

// ---- Crochets du combat ------------------------------------------------------------------------------
// Crochet de la mort d'un xénomorphe (le moteur ne l'appelle que pour le sang acide). `sas` : sas de la
// carte, en cases. Une part des morts laisse une flaque ; jamais sur un sas, une porte ou l'extraction.
let muet = false; // vrai le temps des blessures de flaque : une mort par flaque n'en laisse pas une autre
export function terrainMort(s, e, sas = []) {
  const k = s.terrain;
  if (muet || tirer(k) >= TERRAIN.flaqueChance || k.flaques.length >= TERRAIN.flaqueMax) return false;
  const c = caseDe(e);
  if (ecart(e, s.exit) < TERRAIN.flaqueExclusion || k.portes.some(p => p.x === c.x && p.y === c.y) ||
      sas.some(d => c.x >= d.x && c.y >= d.y && c.x < d.x + d.w && c.y < d.y + d.h)) return false;
  k.flaques.push({x: e.x, y: e.y, until: s.tick + TERRAIN.flaqueTicks});
  return true;
}
// Crochet de la boucle des projectiles : un projectile qui ENTRE dans une conduite la perce, dans une
// cuve l'allume. Il n'est pas arrêté. L'effet est résolu à la fin du même pas (terrainStep).
export function terrainImpact(s, b) {
  const k = s.terrain;
  if (!k.conduites.length && !k.cuves.length) return;
  const px = b.x - b.vx / TICK, py = b.y - b.vy / TICK, mx = (b.x + px) / 2, my = (b.y + py) / 2;
  const entre = (o, h) => {
    const c = milieu(o), dans = (x, y) => Math.abs(x - c.x) < h && Math.abs(y - c.y) < h;
    return !dans(px, py) && (dans(b.x, b.y) || dans(mx, my));
  };
  for (const c of k.conduites) if (c.jusqua <= s.tick && s.tick >= c.pret && entre(c, TERRAIN.conduiteDemi)) {
    c.jusqua = s.tick + TERRAIN.vapeurTicks; c.pret = c.jusqua + TERRAIN.vapeurDelaiTicks;
  }
  for (const c of k.cuves) if (!c.at && entre(c, TERRAIN.cuveDemi + 2)) c.at = s.tick;
}

const dansCone = (c, o, r) => {
  const origine = milieu(c), vx = o.x - origine.x, vy = o.y - origine.y, d = Math.hypot(vx, vy);
  if (d > TERRAIN.vapeurPortee + r) return false;
  if (d < r + 8) return true;
  return Math.acos(Math.max(-1, Math.min(1, (vx * c.dx + vy * c.dy) / d))) <= TERRAIN.vapeurDemiAngle;
};
const vivant = e => !e.dead && e.hp > 0;
const mobile = e => vivant(e) && e.type !== "egg" && !(e.type === "hugger" && e.motion?.phase === "attached");

// Un pas de terrain. `input.terrain` : geste demandé. api = {event, hurt(s,e,n,source), blesser(n,source),
// acide(n), pousser(e,dx,dy), clearLine, sync, tirer(s,sentinelle)} de core.mjs.
export function terrainStep(s, input, api) {
  const k = s.terrain, p = s.p;
  if (s.state !== "run") return;
  if (input?.terrain) terrainGeste(s, api);
  const morts = s.kills;
  // Portes : les ennemis coupés du joueur qui se pressent contre le battant l'entament.
  for (const porte of k.portes) {
    if (!porte.depuis) continue;
    let presse = 0;
    for (const e of s.enemies) {
      if (presse >= TERRAIN.portePressionMax) break;
      if (!mobile(e) || (e.stunUntil ?? 0) > s.tick || versCase(e, porte) > e.r + TERRAIN.portePressionPortee) continue;
      const c = caseDe(e);
      if ((e.r > 16 ? s.navLarge : s.nav)[idx(c.x, c.y)] < 0) presse++;
    }
    porte.pv -= presse;
    if (porte.pv <= 0) { ouvrirPorte(s, porte); api.event(s, "Une porte scellée a cédé."); }
    else if (s.tick - porte.depuis >= TERRAIN.porteTenueTicks) { ouvrirPorte(s, porte); api.event(s, "Une porte scellée s’est déverrouillée."); }
  }
  // Flaques : s'évaporent ; blessent quiconque s'y tient, joueur compris.
  if (k.flaques.length) {
    k.flaques = k.flaques.filter(f => f.until > s.tick);
    if (s.tick % TERRAIN.flaqueIntervalle === 0 && k.flaques.length) {
      muet = true;
      for (const e of s.enemies) if (mobile(e) && k.flaques.some(f => ecart(f, e) < TERRAIN.flaqueRayon + e.r)) api.hurt(s, e, TERRAIN.flaqueDegatsEnnemi, null);
      muet = false;
      if (k.flaques.some(f => ecart(f, p) < TERRAIN.flaqueRayon + p.r && api.clearLine(s.grid, f, p))) api.acide(TERRAIN.flaqueDegatsJoueur);
    }
  }
  // Vapeur : cône court qui blesse et repousse, ennemis et joueur.
  for (const c of k.conduites) {
    if (c.jusqua === s.tick + TERRAIN.vapeurTicks) api.event(s, "Conduite percée : jet de vapeur.");
    if (c.jusqua <= s.tick || (c.jusqua - s.tick) % TERRAIN.vapeurIntervalle) continue;
    const origine = milieu(c), recul = TERRAIN.vapeurPoussee;
    for (const e of s.enemies) if (mobile(e) && dansCone(c, e, e.r) && api.clearLine(s.grid, origine, e)) {
      api.hurt(s, e, TERRAIN.vapeurDegatsEnnemi, origine);
      if (!e.dead) api.pousser(e, c.dx * recul, c.dy * recul);
    }
    if (dansCone(c, p, p.r) && api.clearLine(s.grid, origine, p)) { api.blesser(TERRAIN.vapeurDegatsJoueur, "contact"); api.pousser(p, c.dx * recul, c.dy * recul); }
  }
  // Cuves : une zone de feu les allume aussi ; une seule explosion, souffle sur tout le monde.
  for (const c of k.cuves) {
    const centre = milieu(c);
    if (!c.at && s.zones.some(z => z.kind === "fire" && z.until > s.tick && ecart(z, centre) <= z.r + TERRAIN.cuveDemi)) c.at = s.tick;
    if (c.at !== s.tick) continue;
    for (const e of s.enemies) if (vivant(e) && ecart(centre, e) <= TERRAIN.cuveRayon + e.r && api.clearLine(s.grid, centre, e)) api.hurt(s, e, TERRAIN.cuveDegatsEnnemi, centre);
    if (ecart(centre, p) <= TERRAIN.cuveRayon + p.r && api.clearLine(s.grid, centre, p)) api.blesser(TERRAIN.cuveDegatsJoueur, "contact");
    api.event(s, "Une cuve explose.");
  }
  // Générateurs : rester à côté le relance, rallume le quartier et réveille ses sentinelles fixes.
  for (const g of k.generateurs) {
    if (g.relance) continue;
    const centre = milieu(g);
    if (ecart(centre, p) > TERRAIN.generateurPortee || !api.clearLine(s.grid, centre, p)) { g.charge = 0; continue; }
    if (++g.charge < TERRAIN.generateurTicks) continue;
    g.relance = true;
    const q = quartier(k, g.quartier);
    q.eteint = false;
    let reveil = 0;
    for (const a of k.appuis) if (a.quartier === g.quartier && a.socle && k.sentinelles.length < TERRAIN_BORNES.sentinelles) {
      const c = milieu({x: a.socle[0], y: a.socle[1]});
      k.sentinelles.push({x: c.x, y: c.y, heading: 0, ammo: TERRAIN.sentinelleMunitions, nextShot: s.tick, lastShot: -1, range: TERRAIN.soclePortee, expires: s.tick + TERRAIN.sentinelleTicks});
      reveil++;
    }
    api.event(s, "Générateur relancé : le quartier est rallumé" + (reveil ? ", " + reveil + " sentinelle(s) fixe(s) réveillée(s)." : "."));
  }
  // Sentinelles fixes : mêmes règles de tir que la sentinelle du moteur.
  if (k.sentinelles.length) {
    k.sentinelles = k.sentinelles.filter(t => t.ammo > 0 && t.expires > s.tick);
    for (const t of k.sentinelles) api.tirer(s, t);
  }
  // Point d'appui : une sentinelle posée sur un socle tire plus loin.
  for (const t of s.sentries) if (t.range === undefined && k.appuis.some(a => a.socle && ecart(t, milieu({x: a.socle[0], y: a.socle[1]})) <= TERRAIN.socleRayon)) {
    t.range = TERRAIN.soclePortee;
    api.event(s, "Sentinelle sur socle : portée étendue.");
  }
  // Le moteur a déjà retiré ses morts à ce point du pas : on retire ceux du terrain.
  if (s.kills !== morts) { s.enemies = s.enemies.filter(e => !e.dead); api.sync?.(s); }
}

// ---- Sauvegarde --------------------------------------------------------------------------------------
const entier = v => Number.isSafeInteger(v) && v >= 0;
const pixel = v => objet(v) && Number.isFinite(v.x) && Number.isFinite(v.y) && v.x >= 0 && v.x < COLS * TILE && v.y >= 0 && v.y < ROWS * TILE;
// null (partie sans terrain, ou sauvegarde antérieure) ou forme stricte et bornée.
export function terrainValide(d) {
  const k = d.terrain;
  if (k === null) return true;
  if (!cles(k, "appuis,bouches,conduites,cuves,flaques,generateurs,portes,quartiers,rng,sentinelles")) return false;
  if (!terrainAdmis(d.missionId, d.rules) || !entier(d.tick) || !entier(k.rng) || k.rng < 1 || k.rng > 0xffffffff) return false;
  const nu = (liste, champs) => Array.isArray(liste) && liste.map(o => objet(o) ? Object.fromEntries(champs.map(c => [c, o[c]])) : null);
  const statique = {quartiers: k.quartiers, portes: nu(k.portes, ["x", "y", "axe", "quartier"]), bouches: nu(k.bouches, ["x", "y", "quartier"]),
    cuves: nu(k.cuves, ["x", "y", "quartier"]), conduites: nu(k.conduites, ["x", "y", "dx", "dy", "quartier"]),
    generateurs: nu(k.generateurs, ["x", "y", "quartier"]), appuis: k.appuis};
  if (Object.values(statique).some(v => !Array.isArray(v) || v.includes(null)) || terrainDescripteurRefus(statique)) return false;
  const T = TERRAIN, t = d.tick, grammaire = id => quartier(k, id).grammaire;
  if (k.quartiers[0].eteint) return false;
  if (!k.portes.every(p => Object.keys(p).length === 7 && entier(p.pv) && entier(p.depuis) && entier(p.pret) && p.pv >= 1 && p.pv <= T.portePv && p.depuis <= t &&
      p.pret <= t + T.porteDelaiTicks && (p.depuis > 0 ? t - p.depuis < T.porteTenueTicks : p.pv === T.portePv))) return false;
  if (!k.bouches.every(b => Object.keys(b).length === 5 && entier(b.jusqua) && entier(b.pret) && b.jusqua <= t + T.soudureTicks &&
      (b.jusqua === 0 ? b.pret === 0 : b.pret === b.jusqua + T.soudureDelaiTicks))) return false;
  if (!k.conduites.every(c => Object.keys(c).length === 7 && grammaire(c.quartier) === "dedale" && entier(c.jusqua) && entier(c.pret) && c.jusqua <= t + T.vapeurTicks &&
      (c.jusqua === 0 ? c.pret === 0 : c.pret === c.jusqua + T.vapeurDelaiTicks))) return false;
  if (!k.cuves.every(c => Object.keys(c).length === 4 && entier(c.at) && c.at <= t)) return false;
  if (!k.generateurs.every(g => Object.keys(g).length === 5 && !SANS_GENERATEUR.has(grammaire(g.quartier)) && typeof g.relance === "boolean" && entier(g.charge) &&
      g.charge <= T.generateurTicks && (!g.relance || (g.charge === T.generateurTicks && !quartier(k, g.quartier).eteint)))) return false;
  if (!Array.isArray(k.flaques) || k.flaques.length > T.flaqueMax || !k.flaques.every(f => pixel(f) && Object.keys(f).length === 3 && entier(f.until) && f.until <= t + T.flaqueTicks)) return false;
  return Array.isArray(k.sentinelles) && k.sentinelles.length <= TERRAIN_BORNES.sentinelles && k.sentinelles.every(v => pixel(v) &&
    Object.keys(v).sort().join() === "ammo,expires,heading,lastShot,nextShot,range,x,y" && Number.isFinite(v.heading) && Math.abs(v.heading) <= Math.PI &&
    entier(v.ammo) && v.ammo <= T.sentinelleMunitions && entier(v.nextShot) && entier(v.expires) && v.expires <= t + T.sentinelleTicks &&
    (v.lastShot === -1 || (entier(v.lastShot) && v.lastShot <= t)) && v.range === T.soclePortee);
}

// ---- Vue (BLOCKOUT) ----------------------------------------------------------------------------------
let courante = null, geste = false;
// Activation par la vue : terrain actif sauf paramètre d'adresse &terrain=0 ; touche du geste.
export function activerTerrainVue(doc = globalThis.document, loc = globalThis.location) {
  const actif = new URLSearchParams(loc?.search ?? "").get("terrain") !== "0";
  activerTerrain(actif ? true : null);
  doc?.addEventListener?.("keydown", e => {
    if (e.key?.toLowerCase() === TERRAIN.key && !e.repeat && !e.ctrlKey && !e.metaKey && courante?.terrain && courante.state === "run" && !courante.paused) geste = true;
  });
  return actif;
}
// Lu par la vue à chaque pas simulé : le geste demandé depuis le dernier pas.
export function terrainEntree() { const v = geste; geste = false; return v; }

// En coordonnées du monde : portes, bouches, flaques, conduites, cuves, générateurs, points d'appui.
export function dessinerTerrain(ctx, s) {
  courante = s;
  const k = s.terrain;
  if (!k) return;
  const T = TERRAIN;
  ctx.save();
  ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
  for (const a of k.appuis) {
    ctx.strokeStyle = "#7fb8e0"; ctx.lineWidth = 1; ctx.setLineDash([6, 6]);
    ctx.strokeRect(a.x * TILE, a.y * TILE, a.w * TILE, a.h * TILE); ctx.setLineDash([]);
    ctx.fillStyle = "#7fb8e0"; ctx.fillText(a.nom.toUpperCase(), (a.x + a.w / 2) * TILE, a.y * TILE + 12);
    if (a.socle) { const c = milieu({x: a.socle[0], y: a.socle[1]}); ctx.strokeRect(c.x - 12, c.y - 12, 24, 24); ctx.fillText("SOCLE", c.x, c.y + 24); }
  }
  for (const f of k.flaques) {
    const reste = Math.min(1, (f.until - s.tick) / 120);
    ctx.fillStyle = "rgba(168,214,62," + (.15 + .3 * reste).toFixed(3) + ")";
    ctx.beginPath(); ctx.arc(f.x, f.y, T.flaqueRayon, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(214,240,120," + (.3 + .5 * reste).toFixed(3) + ")"; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const b of k.bouches) {
    const c = milieu(b);
    ctx.strokeStyle = "#8a959b"; ctx.lineWidth = 2; ctx.strokeRect(c.x - 11, c.y - 11, 22, 22);
    if (b.jusqua > s.tick) {
      ctx.strokeStyle = "#ffbf43"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(c.x - 11, c.y - 11); ctx.lineTo(c.x + 11, c.y + 11); ctx.moveTo(c.x + 11, c.y - 11); ctx.lineTo(c.x - 11, c.y + 11); ctx.stroke();
      ctx.fillStyle = "#ffbf43"; ctx.fillRect(c.x - 14, c.y + 15, 28 * (b.jusqua - s.tick) / T.soudureTicks, 3);
    }
  }
  for (const p of k.portes) {
    const x = p.x * TILE, y = p.y * TILE, h = p.axe === "h";
    if (p.depuis > 0) {
      ctx.fillStyle = "#3d4a52"; ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#c9a646"; ctx.fillRect(h ? x : x + 12, h ? y + 12 : y, h ? TILE : 8, h ? 8 : TILE);
      ctx.fillStyle = "#10161a"; ctx.fillRect(x + 2, y - 7, TILE - 4, 4);
      ctx.fillStyle = p.pv < T.portePv / 3 ? "#ff8a5c" : "#7fe0a0"; ctx.fillRect(x + 2, y - 7, (TILE - 4) * p.pv / T.portePv, 4); // jauge de structure
    } else {
      ctx.strokeStyle = s.tick < p.pret ? "#7a6a3a" : "#c9a646"; ctx.lineWidth = 2;
      ctx.strokeRect(h ? x : x + 12, h ? y + 12 : y, h ? TILE : 8, h ? 8 : TILE);
    }
  }
  for (const c of k.conduites) {
    const o = milieu(c);
    ctx.fillStyle = "#6f7d85"; ctx.fillRect(o.x - (c.dx ? 4 : 14), o.y - (c.dy ? 4 : 14), c.dx ? 8 : 28, c.dy ? 8 : 28);
    if (c.jusqua > s.tick) {
      const q = Math.atan2(c.dy, c.dx);
      ctx.fillStyle = "rgba(230,238,242," + (.25 + .1 * (s.tick % 6 < 3)).toFixed(2) + ")";
      ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, T.vapeurPortee, q - T.vapeurDemiAngle, q + T.vapeurDemiAngle); ctx.closePath(); ctx.fill();
    }
  }
  for (const c of k.cuves) {
    const o = milieu(c);
    if (!c.at) {
      ctx.fillStyle = "#b5532a"; ctx.beginPath(); ctx.arc(o.x, o.y, T.cuveDemi, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd9c4"; ctx.fillRect(o.x - 2, o.y - 7, 4, 9); ctx.fillRect(o.x - 2, o.y + 4, 4, 3);
    } else {
      ctx.fillStyle = "#1a1512"; ctx.beginPath(); ctx.arc(o.x, o.y, T.cuveDemi + 4, 0, Math.PI * 2); ctx.fill();
      const age = s.tick - c.at;
      if (age < T.cuveEclatTicks) {
        ctx.strokeStyle = "rgba(255,170,90," + (1 - age / T.cuveEclatTicks).toFixed(3) + ")"; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(o.x, o.y, T.cuveRayon * (age + 1) / T.cuveEclatTicks, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
  for (const g of k.generateurs) {
    const o = milieu(g);
    ctx.fillStyle = "#2c363c"; ctx.fillRect(o.x - 13, o.y - 13, 26, 26);
    ctx.fillStyle = g.relance ? "#7fe0a0" : "#ff8a5c"; ctx.fillRect(o.x - 4, o.y - 4, 8, 8);
    if (!g.relance && g.charge) { ctx.strokeStyle = "#ffbf43"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(o.x, o.y, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.charge / T.generateurTicks); ctx.stroke(); }
    if (!g.relance) { ctx.fillStyle = "#ffd9c4"; ctx.fillText("GÉNÉRATEUR", o.x, o.y - 20); }
  }
  for (const t of k.sentinelles) {
    ctx.fillStyle = "#10161a"; ctx.beginPath(); ctx.arc(t.x, t.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7fe0a0"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + Math.cos(t.heading) * 16, t.y + Math.sin(t.heading) * 16); ctx.stroke();
  }
  const cible = s.state === "run" ? terrainCible(s) : null;
  if (cible) {
    const o = cible.objet, c = milieu(o), refus = cible.genre === "bouche" ? soudureRefus(s, o) : o.depuis > 0 ? null : scellementRefus(s, o);
    ctx.fillStyle = refus ? "#ff8a5c" : "#fff0c8";
    ctx.fillText(T.key.toUpperCase() + " · " + (refus ?? (cible.genre === "bouche" ? "souder" : o.depuis > 0 ? "rouvrir" : "sceller")), c.x, c.y - 24);
  }
  ctx.restore();
}
// En coordonnées de l'écran : voile d'obscurité percé d'un disque autour du joueur. Le détecteur a son
// propre affichage et garde sa portée.
export function dessinerTerrainEcran(ctx, s, ox, oy, W, H) {
  const rayon = terrainObscurite(s);
  if (rayon === null) return;
  const x = s.p.x - ox, y = s.p.y - oy;
  ctx.save();
  ctx.fillStyle = "rgba(4,6,8,.9)";
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(x, y, rayon, 0, Math.PI * 2, true); ctx.fill("evenodd");
  ctx.strokeStyle = "rgba(4,6,8,.45)"; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(x, y, rayon - 9, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
