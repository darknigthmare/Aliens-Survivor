// v1.44 — Plan de la Survie de Hadley en cinq quartiers, et zones qui s'ouvrent
// (bible 181, décisions 57 à 60 ; prolonge la bible 18, mode HYBRID).
//
// Le plan est ORIGINAL : il suit la fonction des lieux (on commande, on vit, on répare, on produit de
// l'air, la ruche est dessous), pas un plan publié ni un décor. Toute correspondance précise avec une
// œuvre reste « à vérifier ».
//
// Carte : 128 × 88 cases de 32 px. Cinq quartiers, chacun avec sa grammaire :
//   operations (noyau, bloc de vie) · habitation (bloc de vie) · exterieur (grand espace ouvert et
//   garage) · processeur (dédale de coursives) · ruche (galeries irrégulières, colonnes).
// Ancres fixes (elles ne dépendent pas de la graine) : départ, relais, pad d'extraction, archives, sas
// de quartier et leurs commandes, garage. Tout le reste varie avec la graine : cloisons, portes,
// épaves, dédale, galeries, colonnes, bouches, cuves, conduites.
//
// Déterminisme : le plan vient d'un générateur dérivé de la graine, propre au module. Le générateur de
// la partie n'est ni lu ni modifié. Essais bornés, puis repli déterministe (un plan régulier, sans tirage).
//
// Activation : s.quartiers n'existe que si la partie est créée avec l'option `quartiers` (la vue
// l'active par activerQuartiersVue ; `&plan=ancien` dans l'adresse garde l'ancien plan). Sans elle,
// s.quartiers vaut null et aucun crochet n'agit : les parties de référence ne changent pas.
//
// TOUTES LES VALEURS SONT PROVISOIRES (jamais jouées, jamais mesurées). Visuel BLOCKOUT : aplats, cadres
// et libellés. Registre : data/level-quartiers.v144.json.
import {dessinerGarniture} from "./garniture-v181.mjs";
import {GRILLE_QUARTIERS} from "./grille-v144.mjs";
import {courteTick} from "./survie-courte-v143.mjs";
import {BUTIN} from "./survie-butin-v143.mjs";
import {LIEU_IDS} from "./survie-lieux-v143.mjs";
import {dessinerCaseArt, dessinerFacadesArt, dessinerAppuis, libelleMonde, noterQuartiers} from "./quartiers-art-v144.mjs"; // habillage et libellés (dessin seul)
import {terrainOuvrirQuartier, terrainDescripteurRefus} from "./terrain-v144.mjs"; // un quartier qui s'ouvre rend son terrain utilisable
import {remanier, revisionPlan, revisionAdmise, activerRemaniement, dessinerGuide} from "./remaniement-v175.mjs"; // v1.75 : plans remaniés (révision 2)

const TILE = 32, TICK = 60, {COLS, ROWS} = GRILLE_QUARTIERS, N = COLS * ROWS;

export const QUARTIERS = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  revision: 1,
  cols: COLS, rows: ROWS, tile: TILE,
  minutes: Object.freeze([4, 10, 16, 22]), // ouverture des quartiers 1 à 4 (Survie de 30 minutes)
  annonceSecondes: 30,   // annonce dans le journal avant l'ouverture
  commandeSecondes: 3,   // temps à rester près de la commande pour ouvrir plus tôt
  commandePortee: 56,    // portée de la commande, en pixels
  essais: 16,            // tirages avant le repli déterministe
  largeurPorte: 3,       // toute ouverture (porte, sas) fait trois cases
  culDeSac: 8,           // longueur maximale d'un cul-de-sac en bloc de vie
  apparitionMax: 960,    // éloignement maximal d'un point d'apparition, en pixels
  casiers: Object.freeze([2, 3, 3, 2, 2]) // casiers à butin par quartier
});

export const QUARTIER_DEFS = Object.freeze([
  Object.freeze({id: "operations", nom: "Bloc des opérations", grammaire: "bloc", cases: Object.freeze([47, 3, 34, 41])}),
  Object.freeze({id: "habitation", nom: "Blocs d’habitation et infirmerie", grammaire: "bloc", cases: Object.freeze([3, 3, 41, 41])}),
  Object.freeze({id: "exterieur", nom: "Extérieur et garage", grammaire: "exterieur", cases: Object.freeze([3, 47, 78, 38])}),
  Object.freeze({id: "processeur", nom: "Processeur atmosphérique", grammaire: "dedale", cases: Object.freeze([84, 3, 41, 48])}),
  Object.freeze({id: "ruche", nom: "Ruche", grammaire: "ruche", cases: Object.freeze([84, 54, 41, 31])})
]);
export const QUARTIER_IDS = Object.freeze(QUARTIER_DEFS.map(q => q.id));

// Sas de quartier : trois cases de large dans la bande de mur entre deux quartiers. `quartier` est
// l'indice du quartier que le sas ouvre ; la commande est du côté déjà accessible.
export const SAS_DEFS = Object.freeze([
  {quartier: 1, cases: [44, 21, 3, 3], commande: [48, 22]},
  {quartier: 2, cases: [62, 44, 3, 3], commande: [63, 42]},
  {quartier: 2, cases: [20, 44, 3, 3], commande: [21, 42]},
  {quartier: 3, cases: [81, 23, 3, 3], commande: [79, 24]},
  {quartier: 3, cases: [81, 47, 3, 3], commande: [79, 48]},
  {quartier: 4, cases: [102, 51, 3, 3], commande: [103, 49]},
  {quartier: 4, cases: [81, 68, 3, 3], commande: [79, 69]}
].map(a => Object.freeze({...a, cases: Object.freeze(a.cases), commande: Object.freeze(a.commande)})));

// Ancres fixes, en cases.
const DEPART = [63, 28], RELAIS = [56, 13], SORTIE = [34, 66];
const ARCHIVES = [["cache_infirmary", 4, 4], ["cache_workshop", 8, 80], ["cache_technical", 121, 6]];
const centre = ([x, y]) => ({x: (x + .5) * TILE, y: (y + .5) * TILE});

export const quartiersAdmis = (missionId, rules) => missionId === "mission_survival" && !rules?.daily;

// ---- Générateur dérivé ----------------------------------------------------------------------------------
export function quartiersGraine(seed, essai = 0) {
  let x = (Math.imul((seed >>> 0) ^ 0x71a44e55, 0x9e3779b1) ^ Math.imul(essai + 1, 0x85ebca6b)) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0; x ^= x >>> 15;
  return (x >>> 0) || 1;
}
export const generateur = g => () => { let x = g >>> 0; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; g = (x >>> 0) || 1; return g / 4294967296; };

// ---- Construction d'un plan -----------------------------------------------------------------------------
// Atelier de plan : grille, listes du descripteur de terrain et outils de construction (bloc de vie, dédale,
// sites). Il sert au plan de Hadley et aux plans des cartes fermées (quartiers-cartes-v144.mjs) ; l'ordre des
// tirages du plan de Hadley est inchangé. `DEFS` : quartiers du plan ; `occupe` : cases déjà prises (ancres).
export function atelierDePlan(tirer, COLS, ROWS, DEFS, occupe) {
  const N = COLS * ROWS, G = new Uint8Array(N), Z = new Uint8Array(N);
  const salles = [], portes = [], bouches = [], cuves = [], conduites = [], generateurs = [], appuis = [], semis = [], casiers = [];
  // Toute porte du plan ferme un passage de `largeur` cases, centré sur (x,y) le long de son axe.
  const largeur = QUARTIERS.largeurPorte;
  const ent = n => Math.floor(tirer() * n);
  const melanger = a => { for (let i = a.length - 1; i > 0; i--) { const j = ent(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const creuser = (k, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { G[j * COLS + i] = 1; Z[j * COLS + i] = k + 1; } };
  const murer = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { G[j * COLS + i] = 0; Z[j * COLS + i] = 0; } };
  const degage = (x, y, c) => {
    for (let j = y - c; j <= y + c; j++) for (let i = x - c; i <= x + c; i++)
      if (i < 0 || j < 0 || i >= COLS || j >= ROWS || !G[j * COLS + i]) return false;
    return true;
  };
  // Cases libres d'un rectangle, avec `c` cases de sol autour, à `ecart` cases au moins des cases prises.
  const sites = ([rx, ry, rw, rh], c, n, ecart) => {
    const libres = [], pris = [];
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) if (degage(x, y, c)) libres.push([x, y]);
    for (let e = 0; e < n * 40 && pris.length < n && libres.length; e++) {
      const t = libres.splice(ent(libres.length), 1)[0];
      if ([...pris, ...occupe].every(o => Math.max(Math.abs(o[0] - t[0]), Math.abs(o[1] - t[1])) >= ecart)) pris.push(t);
    }
    occupe.push(...pris);
    return pris;
  };
  const id = k => DEFS[k].id;

  // -- Bloc de vie : un treillis de couloirs de trois cases (anneau compris) dessert des îlots de pièces.
  const coupe1 = (debut, longueur) => { // découpe une longueur en tronçons de 4 à 9 cases, cloisons d'une case
    if (longueur <= 9) return [[debut, longueur]];
    const c = 4 + ent(longueur - 8);
    return [...coupe1(debut, c), ...coupe1(debut + c + 1, longueur - c - 1)];
  };
  const decouper = ([x, y, w, h]) => {
    const pieces = [];
    if (w >= h) for (const [a, l] of coupe1(x, w)) {
      if (h > 9) { const c = 4 + ent(h - 8); pieces.push([a, y, l, c], [a, y + c + 1, l, h - c - 1]); } else pieces.push([a, y, l, h]);
    } else for (const [b, l] of coupe1(y, h)) {
      if (w > 9) { const c = 4 + ent(w - 8); pieces.push([x, b, c, l], [x + c + 1, b, w - c - 1, l]); } else pieces.push([x, b, w, l]);
    }
    return pieces;
  };
  function bloc(k, [rx, ry, rw, rh], vs, hs, special) {
    const xs = [rx, ...vs, rx + rw - 3], ys = [ry, ...hs, ry + rh - 3], pieces = [];
    for (const x of xs) creuser(k, x, ry, 3, rh);
    for (const y of ys) creuser(k, rx, y, rw, 3);
    for (let a = 0; a < xs.length - 1; a++) for (let b = 0; b < ys.length - 1; b++) {
      const ix = xs[a] + 4, iy = ys[b] + 4, iw = xs[a + 1] - xs[a] - 5, ih = ys[b + 1] - ys[b] - 5;
      if (iw < 4 || ih < 4) continue;
      const sp = special?.(a, b) ?? null;
      let parts;
      if (sp?.fixe || (sp && ih < 12)) parts = [[ix, iy, iw, ih]];
      else if (sp) { const ha = 7 + ent(Math.min(3, ih - 11)); parts = [[ix, iy, iw, ha], ...decouper([ix, iy + ha + 1, iw, ih - ha - 1])]; }
      else parts = decouper([ix, iy, iw, ih]);
      parts.forEach(([x, y, w, h], n) => {
        creuser(k, x, y, w, h);
        const appui = sp && n === 0;
        const porte = (c, place) => {
          if (c === "N" || c === "S") {
            const cx = place === "a" ? x + 1 : place === "b" ? x + w - 2 : place === "m" ? x + (w >> 1) : x + 1 + ent(w - 2), py = c === "N" ? y - 1 : y + h;
            creuser(k, cx - 1, py, 3, 1); portes.push({x: cx, y: py, axe: "h", quartier: id(k), largeur});
          } else {
            const cy = place === "a" ? y + 1 : place === "b" ? y + h - 2 : place === "m" ? y + (h >> 1) : y + 1 + ent(h - 2), px = c === "O" ? x - 1 : x + w;
            creuser(k, px, cy - 1, 1, 3); portes.push({x: px, y: cy, axe: "v", quartier: id(k), largeur});
          }
        };
        const cotes = [];
        if (y === iy) cotes.push("N");
        if (y + h === iy + ih) cotes.push("S");
        if (x === ix) cotes.push("O");
        if (x + w === ix + iw) cotes.push("E");
        melanger(cotes);
        const deux = appui || (w > 6 && h > 6), voulu = deux || tirer() < .4 ? 2 : 1;
        if (sp?.fixe) for (const c of sp.cotes) porte(c, "m");
        else if (cotes.length === 1 && deux) { porte(cotes[0], "a"); porte(cotes[0], "b"); }
        else for (const c of cotes.slice(0, voulu)) porte(c, null);
        const salle = {quartier: k, x, y, w, h};
        salles.push(salle);
        if (appui) {
          const cx = x + (w >> 1), cy = y + (h >> 1);
          appuis.push({id: sp.id, nom: sp.nom, x, y, w, h, socle: [cx - 2, cy], quartier: id(k)});
          occupe.push([cx, cy], [cx - 2, cy]);
        } else pieces.push(salle);
      });
    }
    return pieces;
  }
  const bouchesDe = (k, pieces, n) => {
    for (const p of melanger([...pieces]).slice(0, n)) { const t = [p.x + p.w - 2, p.y + 1]; bouches.push({x: t[0], y: t[1], quartier: id(k)}); occupe.push(t); }
  };

  // -- Dédale industriel : coursives de trois cases sur un treillis de ni × nj nœuds espacés de six cases.
  // `ancres` : nœuds [i, j] qu'aucun hall ne recouvre et qui ne reçoivent pas de bouche. `hall(x, y, n)` est
  // appelé pour chaque hall de 9 × 9 cases, déjà creusé et inscrit comme salle.
  function dedale(k, {x0, y0, ni: NI, nj: NJ, ancres: fixes, halls: voulus = 2, bouches: nb = 3, conduites: nc = 6, hall}) {
    const nx = i => x0 + 6 * i, ny = j => y0 + 6 * j, cle = (i, j) => j * NI + i;
    const ancres = new Set(fixes.map(([i, j]) => cle(i, j)));
    const halls = [];
    for (let e = 0; e < 60 && halls.length < voulus; e++) {
      const i = ent(NI - 1), j = ent(NJ - 1), coins = [cle(i, j), cle(i + 1, j), cle(i, j + 1), cle(i + 1, j + 1)];
      if (coins.some(c => ancres.has(c)) || halls.some(h => Math.abs(h.i - i) < 3 && Math.abs(h.j - j) < 3)) continue;
      halls.push({i, j, coins});
    }
    const groupe = Array.from({length: NI * NJ}, (_, n) => n), racine = n => { while (groupe[n] !== n) n = groupe[n] = groupe[groupe[n]]; return n; };
    const hallDe = new Map();
    halls.forEach((h, n) => { for (const c of h.coins) { hallDe.set(c, n); groupe[racine(c)] = racine(h.coins[0]); } });
    const aretes = [];
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
      if (i + 1 < NI) aretes.push([cle(i, j), cle(i + 1, j)]);
      if (j + 1 < NJ) aretes.push([cle(i, j), cle(i, j + 1)]);
    }
    const interne = ([a, b]) => hallDe.has(a) && hallDe.get(a) === hallDe.get(b);
    const libres = melanger(aretes.filter(a => !interne(a))), choisies = [], reste = [];
    for (const a of libres) { const ra = racine(a[0]), rb = racine(a[1]); if (ra !== rb) { groupe[ra] = rb; choisies.push(a); } else reste.push(a); }
    for (let n = reste.length - 1; n >= 0; n--) if (tirer() < .25) choisies.push(reste.splice(n, 1)[0]);
    // Aucune impasse : tout nœud isolé au bout d'une coursive, et tout hall à une seule issue, reçoit une arête de plus.
    const unite = c => hallDe.has(c) ? "h" + hallDe.get(c) : c;
    for (let tour = 0; tour < 8; tour++) {
      const degre = new Map();
      for (const [a, b] of choisies) for (const u of [unite(a), unite(b)]) degre.set(u, (degre.get(u) ?? 0) + 1);
      const pauvres = new Set([...degre].filter(([, d]) => d < 2).map(([u]) => u));
      if (!pauvres.size) break;
      for (const u of pauvres) {
        const n = reste.findIndex(([a, b]) => unite(a) === u || unite(b) === u);
        if (n >= 0) choisies.push(reste.splice(n, 1)[0]);
      }
    }
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) creuser(k, nx(i), ny(j), 3, 3);
    for (const [a, b] of choisies) {
      const i = a % NI, j = Math.floor(a / NI);
      if (b === a + 1) creuser(k, nx(i) + 3, ny(j), 3, 3); else creuser(k, nx(i), ny(j) + 3, 3, 3);
    }
    halls.forEach((h, n) => { const x = nx(h.i), y = ny(h.j); creuser(k, x, y, 9, 9); salles.push({quartier: k, x, y, w: 9, h: 9}); hall(x, y, n); });
    const noeuds = [];
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { semis.push([k, nx(i) + 1, ny(j) + 1]); if (!ancres.has(cle(i, j)) && !hallDe.has(cle(i, j))) noeuds.push([nx(i) + 1, ny(j) + 1]); }
    for (const t of melanger(noeuds).slice(0, nb)) { bouches.push({x: t[0], y: t[1], quartier: id(k)}); occupe.push(t); }
    for (const [a, b] of melanger(choisies.filter(([a, b]) => !hallDe.has(a) && !hallDe.has(b))).slice(0, nc)) {
      const i = a % NI, j = Math.floor(a / NI);
      conduites.push(b === a + 1 ? {x: nx(i) + 4, y: ny(j), dx: 0, dy: 1, quartier: id(k)} : {x: nx(i), y: ny(j) + 4, dx: 1, dy: 0, quartier: id(k)});
    }
  }
  return {G, Z, salles, portes, bouches, cuves, conduites, generateurs, appuis, semis, casiers, occupe, largeur, ent, melanger, creuser, murer, degage, sites, id, bloc, bouchesDe, dedale};
}

// ---- Plan de Hadley --------------------------------------------------------------------------------------
function construire(tirer) {
  const {G, Z, salles, portes, bouches, cuves, conduites, generateurs, appuis, semis, casiers, occupe, largeur, ent, melanger, creuser, murer, degage, sites, id, bloc, bouchesDe, dedale} =
    atelierDePlan(tirer, COLS, ROWS, QUARTIER_DEFS, [DEPART, RELAIS, SORTIE, ...ARCHIVES.map(a => [a[1], a[2]]), ...SAS_DEFS.map(a => a.commande)]);

  // 0. Bloc des opérations (noyau) : anneau, croix centrale, quatre îlots. Le poste de contrôle est fixe.
  const noyau = bloc(0, QUARTIER_DEFS[0].cases, [62], [21], (a, b) => a === 0 && b === 0 ? {fixe: true, cotes: ["E", "S"], id: "poste_controle", nom: "Poste de contrôle"} : null);
  bouchesDe(0, noyau, 2);

  // 1. Blocs d'habitation et infirmerie : deux couloirs verticaux et un horizontal, placés par la graine.
  const eteintHabitation = tirer() < .34;
  const habitation = bloc(1, QUARTIER_DEFS[1].cases, [12 + ent(3), 29 + ent(3)], [19 + ent(4)], (a, b) => a === 1 && b === 0 ? {id: "infirmerie", nom: "Infirmerie"} : null);
  bouchesDe(1, habitation, 2);
  {
    const g = habitation.filter(p => !bouches.some(b => b.x === p.x + p.w - 2 && b.y === p.y + 1)).sort((a, b) => b.w * b.h - a.w * a.h)[0] ?? habitation[0];
    const t = [g.x + (g.w >> 1), g.y + (g.h >> 1)];
    generateurs.push({x: t[0], y: t[1], quartier: id(1)}); occupe.push(t);
  }

  // 2. Extérieur et garage : sol ouvert, épaves et réservoirs posés par la graine, garage fixe.
  creuser(2, ...QUARTIER_DEFS[2].cases);
  murer(50, 62, 26, 16);
  creuser(2, 51, 63, 14, 14); creuser(2, 66, 63, 9, 14);       // hall du garage, atelier
  creuser(2, 50, 67, 1, 6); creuser(2, 55, 77, 6, 1);           // deux baies ouvertes
  creuser(2, 65, 68, 1, 3); portes.push({x: 65, y: 69, axe: "v", quartier: id(2), largeur});
  creuser(2, 69, 62, 3, 1); portes.push({x: 70, y: 62, axe: "h", quartier: id(2), largeur});
  salles.push({quartier: 2, x: 51, y: 63, w: 14, h: 14}, {quartier: 2, x: 66, y: 63, w: 9, h: 14});
  appuis.push({id: "atelier", nom: "Atelier du garage", x: 66, y: 63, w: 9, h: 14, socle: [68, 70], quartier: id(2)});
  occupe.push([70, 70], [68, 70]);
  murer(54 + ent(6), 66 + ent(7), 3, 2);                         // un véhicule à l'arrêt dans le hall
  {
    const epaves = [], voulu = 9 + ent(5), hors = (a, b, m) => a[0] + a[2] + m <= b[0] || b[0] + b[2] + m <= a[0] || a[1] + a[3] + m <= b[1] || b[1] + b[3] + m <= a[1];
    for (let e = 0; e < 120 && epaves.length < voulu; e++) {
      const w = 2 + ent(3), h = 2 + ent(3), r = [7 + ent(71 - w + 1), 51 + ent(31 - h + 1), w, h];
      if (!hors(r, [50, 62, 26, 16], 3) || epaves.some(o => !hors(r, o, 3))) continue;
      if (occupe.some(o => o[0] >= r[0] - 4 && o[0] < r[0] + w + 4 && o[1] >= r[1] - 4 && o[1] < r[1] + h + 4)) continue;
      epaves.push(r);
    }
    for (const r of epaves) murer(...r);
  }
  for (const t of sites([6, 50, 72, 32], 2, 3, 12)) bouches.push({x: t[0], y: t[1], quartier: id(2)});
  for (const t of sites([6, 50, 72, 32], 3, 4 + ent(2), 8)) cuves.push({x: t[0], y: t[1], quartier: id(2)});
  for (let y = 51; y < 84; y += 7) for (let x = 7; x < 80; x += 7) semis.push([2, x, y]);

  // 3. Processeur atmosphérique : dédale de coursives de trois cases sur un treillis de 7 × 8 nœuds.
  dedale(3, {x0: 84, y0: 5, ni: 7, nj: 8, ancres: [[0, 3], [0, 7], [3, 7], [6, 0]], hall: (x, y, n) => {
    if (n === 0) { appuis.push({id: "armurerie", nom: "Armurerie", x, y, w: 9, h: 9, socle: [x + 2, y + 4], quartier: id(3)}); occupe.push([x + 4, y + 4], [x + 2, y + 4]); }
    else { generateurs.push({x: x + 4, y: y + 4, quartier: id(3)}); occupe.push([x + 4, y + 4]); }
  }});
  creuser(3, 102, 50, 3, 1); // la coursive rejoint le sas de la ruche

  // 4. Ruche : chambres irrégulières reliées par des galeries, colonnes de résine. Ni porte ni générateur.
  {
    const borne = (v, a, b) => Math.max(a, Math.min(b, v)), tampon = (x, y, r) => creuser(4, x - r, y - r, 2 * r + 1, 2 * r + 1);
    const CX = [88, 98, 109, 119], CY = [59, 69, 79], centres = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) centres.push([borne(CX[i] + ent(3) - 1, 87, 121), borne(CY[j] + ent(3) - 1, 57, 81)]);
    for (const [cx, cy] of centres) {
      let x = cx, y = cy;
      for (let n = 14 + ent(9); n > 0; n--) {
        tampon(x, y, 2);
        const d = ent(4);
        x = borne(x + (d === 0 ? 1 : d === 1 ? -1 : 0), Math.max(87, cx - 3), Math.min(121, cx + 3));
        y = borne(y + (d === 2 ? 1 : d === 3 ? -1 : 0), Math.max(57, cy - 3), Math.min(81, cy + 3));
      }
    }
    const galerie = ([ax, ay], [bx, by], k) => {
      let x = ax, y = ay;
      for (let n = 0; n < 200 && (x !== bx || y !== by); n++) {
        tampon(x, y, 1);
        if (n % 6 === 3) semis.push([4, x, y]);
        const dx = Math.abs(bx - x), dy = Math.abs(by - y);
        if (n < 150 && tirer() < .2) { if (dx >= dy) y = borne(y + (tirer() < .5 ? 1 : -1), 56, 82); else x = borne(x + (tirer() < .5 ? 1 : -1), 86, 122); }
        else if (tirer() * (dx + dy) < dx) x += Math.sign(bx - x); else y += Math.sign(by - y);
      }
      tampon(x, y, 1);
    };
    const groupe = centres.map((_, n) => n), racine = n => { while (groupe[n] !== n) n = groupe[n] = groupe[groupe[n]]; return n; };
    const aretes = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { if (i < 3) aretes.push([j * 4 + i, j * 4 + i + 1]); if (j < 2) aretes.push([j * 4 + i, j * 4 + i + 4]); }
    const choisies = [], reste = [];
    for (const a of melanger(aretes)) { const ra = racine(a[0]), rb = racine(a[1]); if (ra !== rb) { groupe[ra] = rb; choisies.push(a); } else reste.push(a); }
    for (let n = reste.length - 1; n >= 0; n--) if (tirer() < .35) choisies.push(reste.splice(n, 1)[0]);
    for (let c = 0; c < centres.length; c++) if (choisies.filter(a => a.includes(c)).length < 2) { const n = reste.findIndex(a => a.includes(c)); if (n >= 0) choisies.push(reste.splice(n, 1)[0]); }
    for (const [a, b] of choisies) galerie(centres[a], centres[b]);
    galerie([103, 55], centres[1 + ent(2)]);   // sas depuis le processeur
    galerie([85, 69], centres[4]);             // sas depuis l'extérieur
    for (const c of centres) semis.push([4, c[0], c[1]]);
    // Lissage : une case de sol dont les quatre diagonales sont du sol ne garde pas de mur sur un côté
    // (sinon un grand corps y tiendrait sans pouvoir en sortir).
    for (let tour = 0, change = true; change && tour < 12; tour++) {
      change = false;
      for (let y = 56; y <= 82; y++) for (let x = 86; x <= 122; x++) {
        if (!G[y * COLS + x] || !G[(y - 1) * COLS + x - 1] || !G[(y - 1) * COLS + x + 1] || !G[(y + 1) * COLS + x - 1] || !G[(y + 1) * COLS + x + 1]) continue;
        for (const [i, j] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (!G[j * COLS + i]) { creuser(4, i, j, 1, 1); change = true; }
      }
    }
    for (const t of sites(QUARTIER_DEFS[4].cases, 3, 5 + ent(4), 5)) murer(t[0], t[1], 1, 1); // colonnes de résine
    for (const t of sites(QUARTIER_DEFS[4].cases, 1, 6, 6)) bouches.push({x: t[0], y: t[1], quartier: id(4)});
  }

  // Sas : sol du quartier qu'ils ouvrent (murés tant qu'il est fermé).
  const sasCases = new Uint8Array(N);
  SAS_DEFS.forEach((a, n) => { creuser(a.quartier, ...a.cases); const [x, y, w, h] = a.cases; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) sasCases[j * COLS + i] = n + 1; });

  // Casiers à butin, par quartier.
  QUARTIERS.casiers.forEach((n, k) => { for (const t of sites(QUARTIER_DEFS[k].cases, 1, n, 6)) casiers.push([k, t[0], t[1]]); });

  // Points d'apparition : salles, semis de l'extérieur, nœuds du dédale, galeries. Un grand corps doit y tenir.
  for (const s of salles) semis.push([s.quartier, s.x + (s.w >> 1), s.y + (s.h >> 1)], [s.quartier, s.x + 1, s.y + 1], [s.quartier, s.x + s.w - 2, s.y + s.h - 2]);
  const points = semis.filter(([, x, y]) => degage(x, y, 1)).map(([q, x, y]) => Object.freeze({q, ...centre([x, y])}));

  const sas = SAS_DEFS.map(a => Object.freeze({quartier: a.quartier, cases: a.cases, commande: a.commande, point: Object.freeze(centre(a.commande))}));
  // Éclairage : noyau toujours éclairé ; habitation selon la graine ; processeur éteint jusqu'à son
  // générateur ; ruche toujours éteinte (bible 181 §3 : ni lumière, ni porte, ni générateur).
  const quartiers = QUARTIER_DEFS.map((q, k) => ({id: q.id, grammaire: q.grammaire, cases: [...q.cases], eteint: k === 1 ? eteintHabitation : k >= 3, ouvert: k === 0}));
  const terrain = {quartiers, portes, bouches, cuves, conduites, generateurs, appuis};
  const noeud = (nom, t) => Object.freeze({id: nom, ...centre(t)});
  const scene = Object.freeze({
    rooms: salles.map(s => [s.x, s.y, s.w, s.h]), doors: Object.freeze([]),
    vents: bouches.map((b, n) => noeud("bouche_" + n, [b.x, b.y])),
    tunnels: [noeud("tunnel_operations", [48, 40])], scaffolds: [noeud("scaffold_operations", [79, 4])],
    rails: [Object.freeze({id: "rail_operations", from: centre([50, 4]), to: centre([76, 4])})],
    hatch: noeud("hull_service_hatch", [79, 40]), caches: ARCHIVES.map(([nom, x, y]) => noeud(nom, [x, y])),
    flood: [], coolant: [], heat: [], freight: []
  });
  return {
    revision: QUARTIERS.revision, cols: COLS, rows: ROWS, base: G, zone: Z, sasCases, salles, sas, points, casiers, terrain, scene,
    depart: DEPART, relais: RELAIS, sortie: SORTIE,
    site: Object.freeze({start: centre(DEPART), exit: centre(SORTIE), terminal: centre(RELAIS), doors: scene.doors, caches: scene.caches})
  };
}

// ---- Grille selon les sas ouverts -----------------------------------------------------------------------
// `ouverts` : un booléen par quartier hors noyau (quatre à Hadley). Un quartier fermé est entièrement muré, sas compris.
export function grilleDuPlan(plan, ouverts) {
  const {base, zone} = plan, g = new Uint8Array(base.length);
  for (let i = 0; i < base.length; i++) if (base[i] && (zone[i] === 1 || ouverts[zone[i] - 2])) g[i] = 1;
  return g;
}
// Quartiers d'un plan : ceux de Hadley, ou ceux que le plan porte (cartes fermées : plan.defs, plan.sortieQuartier).
const defsDe = plan => plan.defs ?? QUARTIER_DEFS;

// ---- Validation (bible 181 §7) --------------------------------------------------------------------------
// La taille de grille est celle du plan (plan.cols, plan.rows) ; par défaut, celle de Hadley.
const grand = (g, x, y, C = COLS, R = ROWS) => x > 0 && y > 0 && x < C - 1 && y < R - 1 && g[y * C + x] && g[(y - 1) * C + x - 1] &&
  g[(y - 1) * C + x + 1] && g[(y + 1) * C + x - 1] && g[(y + 1) * C + x + 1];
const plein = (g, x, y, C = COLS, R = ROWS) => { for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (i < 0 || j < 0 || i >= C || j >= R || !g[j * C + i]) return false; return true; };
function atteint(g, [sx, sy], large, C = COLS, R = ROWS) {
  const N = C * R, vu = new Uint8Array(N), ok = (x, y) => large ? grand(g, x, y, C, R) : g[y * C + x] === 1;
  if (!ok(sx, sy)) return vu;
  const file = new Int32Array(N); let fin = 0;
  file[fin++] = sy * C + sx; vu[sy * C + sx] = 1;
  for (let tete = 0; tete < fin; tete++) {
    const i = file[tete], x = i % C, y = (i - x) / C;
    if (x > 0 && !vu[i - 1] && ok(x - 1, y)) { vu[i - 1] = 1; file[fin++] = i - 1; }
    if (x < C - 1 && !vu[i + 1] && ok(x + 1, y)) { vu[i + 1] = 1; file[fin++] = i + 1; }
    if (y > 0 && !vu[i - C] && ok(x, y - 1)) { vu[i - C] = 1; file[fin++] = i - C; }
    if (y < R - 1 && !vu[i + C] && ok(x, y + 1)) { vu[i + C] = 1; file[fin++] = i + C; }
  }
  return vu;
}
// Sorties d'une salle : suites de cases de sol sur l'anneau qui l'entoure. Un anneau tout en sol vaut un espace ouvert.
export function sortiesDeSalle(g, {x, y, w, h}, C = COLS, R = ROWS) {
  const anneau = [];
  for (let i = x - 1; i <= x + w; i++) anneau.push([i, y - 1]);
  for (let j = y; j < y + h; j++) anneau.push([x + w, j]);
  for (let i = x + w; i >= x - 1; i--) anneau.push([i, y + h]);
  for (let j = y + h - 1; j >= y; j--) anneau.push([x - 1, j]);
  const sol = anneau.map(([i, j]) => i >= 0 && j >= 0 && i < C && j < R && g[j * C + i] === 1);
  if (sol.every(Boolean)) return Infinity;
  return sol.filter((v, n) => v && !sol[(n + sol.length - 1) % sol.length]).length;
}
// Plus long cul-de-sac d'un bloc de vie, en cases : on élague l'axe des couloirs (cases entourées de sol,
// hors des salles) depuis ses extrémités ; les seuils de salle et de sas ne s'élaguent pas.
export function culDeSacMax(plan, k) {
  const C = plan.cols, R = plan.rows, N = C * R;
  const g = plan.base, [rx, ry, rw, rh] = defsDe(plan)[k].cases, salles = plan.salles.filter(s => s.quartier === k);
  const dansSalle = (x, y) => salles.some(s => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h);
  const dedans = (x, y) => x >= rx && x < rx + rw && y >= ry && y < ry + rh;
  const axe = new Uint8Array(N), degre = new Uint8Array(N), ancre = new Uint8Array(N), longueur = new Uint16Array(N), voisins = i => [i - 1, i + 1, i - C, i + C];
  for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) if (plein(g, x, y, C, R) && !dansSalle(x, y)) axe[y * C + x] = 1;
  const file = [];
  for (let i = 0; i < N; i++) if (axe[i]) {
    for (const j of voisins(i)) {
      const x = j % C, y = Math.floor(j / C);
      if (axe[j]) degre[i]++;
      else if (plein(g, x, y, C, R) && (dansSalle(x, y) || !dedans(x, y))) ancre[i] = 1;
    }
    if (degre[i] <= 1 && !ancre[i]) { longueur[i] = 1; file.push(i); }
  }
  let max = 0;
  for (let tete = 0; tete < file.length; tete++) {
    const i = file[tete]; axe[i] = 0; max = Math.max(max, longueur[i]);
    for (const j of voisins(i)) if (axe[j]) {
      longueur[j] = Math.max(longueur[j], longueur[i] + 1);
      if (--degre[j] <= 1 && !ancre[j] && !file.includes(j)) file.push(j);
    }
  }
  return max;
}
// États d'ouverture atteignables : un quartier s'ouvre à son heure (tous les précédents sont alors
// ouverts) ou plus tôt, si le joueur peut rejoindre l'une de ses commandes.
export function etatsAtteignables(plan) {
  const n = defsDe(plan).length - 1, C = plan.cols, R = plan.rows, vus = new Map(), file = [0];
  const ouvertsDe = m => Array.from({length: n}, (_, k) => !!(m & (1 << k)));
  vus.set(0, null);
  for (let tete = 0; tete < file.length; tete++) {
    const m = file[tete], g = grilleDuPlan(plan, ouvertsDe(m)), petit = atteint(g, plan.depart, false, C, R);
    vus.set(m, {grille: g, petit});
    for (let k = 0; k < n; k++) {
      if (m & (1 << k)) continue;
      const heure = (m & ((1 << k) - 1)) === (1 << k) - 1;
      const commande = plan.sas.some(a => a.quartier === k + 1 && petit[a.commande[1] * C + a.commande[0]]);
      const suite = m | (1 << k);
      if ((heure || commande) && !vus.has(suite)) { vus.set(suite, null); file.push(suite); }
    }
  }
  return vus;
}
export function validerPlan(plan) {
  const raisons = [], dire = t => { if (!raisons.includes(t)) raisons.push(t); };
  const {base, zone} = plan, C = plan.cols, R = plan.rows, N = C * R, defs = defsDe(plan), ids = defs.map(q => q.id), n = defs.length - 1;
  const ks = plan.sortieQuartier ?? 2, sol = (x, y) => base[y * C + x] === 1; // quartier de l'extraction : l'extérieur à Hadley
  if (base.length !== N || zone.length !== N) return {ok: false, raisons: ["taille de grille"]};
  for (let i = 0; i < N; i++) {
    if (base[i] && !zone[i]) dire("sol hors de tout quartier");
    const x = i % C, y = Math.floor(i / C);
    if (base[i] && (x < 1 || y < 1 || x >= C - 1 || y >= R - 1)) dire("sol au bord de la carte");
  }
  // Ancres et éléments de terrain sur du sol, dans leur quartier.
  const dans = (k, x, y) => sol(x, y) && zone[y * C + x] === k + 1;
  if (!dans(0, ...plan.depart) || !dans(0, ...plan.relais) || !grand(base, plan.depart[0], plan.depart[1], C, R)) dire("départ ou relais hors du noyau");
  if (!dans(ks, ...plan.sortie) || !plein(base, plan.sortie[0], plan.sortie[1], C, R)) dire(plan.defs ? "extraction hors de son quartier" : "extraction hors de l'extérieur");
  const T = plan.terrain, indice = q => ids.indexOf(q);
  for (const nom of ["portes", "bouches", "cuves", "conduites", "generateurs"]) for (const e of T[nom]) if (indice(e.quartier) < 0 || !dans(indice(e.quartier), e.x, e.y)) dire(nom + " hors du sol de leur quartier");
  for (const a of T.appuis) {
    if (indice(a.quartier) < 0 || !dans(indice(a.quartier), a.x + (a.w >> 1), a.y + (a.h >> 1)) || (a.socle && !dans(indice(a.quartier), ...a.socle))) dire("point d'appui hors du sol");
    if (sortiesDeSalle(base, a, C, R) < 2) dire("point d'appui sans deux sorties");
  }
  // Le descripteur doit être accepté par le terrain utilisable (forme, bornes, tout au sol une fois tout ouvert) :
  // sinon la création d'une partie avec terrain échouerait sur cette graine.
  if (terrainDescripteurRefus({...T, quartiers: T.quartiers.map(q => ({...q, ouvert: true}))}, base)) dire("descripteur de terrain refusé");
  if (T.quartiers[0].eteint || !T.quartiers[0].ouvert) dire("le noyau doit être ouvert et éclairé");
  ids.forEach(q => { if (T.bouches.filter(b => b.quartier === q).length < 2) dire("moins de deux bouches dans un quartier"); });
  if (T.generateurs.some(g => g.quartier === "ruche") || T.portes.some(p => p.quartier === "ruche")) dire("la ruche n'a ni porte ni générateur");
  if (T.quartiers.some(q => q.grammaire === "ruche" && !q.eteint)) dire("la ruche est toujours éteinte");
  // Chaque porte a la largeur des passages du plan, et tout son passage est du sol de son quartier.
  for (const p of T.portes) {
    const demi = (p.largeur - 1) / 2;
    if (p.largeur !== QUARTIERS.largeurPorte) { dire("porte sans la largeur du passage"); continue; }
    for (let d = -demi; d <= demi; d++) if (!dans(indice(p.quartier), p.x + (p.axe === "h" ? d : 0), p.y + (p.axe === "v" ? d : 0))) dire("passage de porte hors du sol");
  }
  if (T.conduites.some(c => defs[indice(c.quartier)]?.grammaire !== "dedale")) dire("conduite hors du dédale");
  for (const a of plan.sas) if (!sol(...a.commande) || zone[a.commande[1] * C + a.commande[0]] === a.quartier + 1) dire("commande de sas mal placée");
  // Salles de plus de 6 × 6 : deux sorties.
  for (const s of plan.salles) if (s.w > 6 && s.h > 6 && sortiesDeSalle(base, s, C, R) < 2) dire("salle de plus de 6 × 6 sans deux sorties");
  // Culs-de-sac des blocs de vie.
  defs.forEach((q, k) => { if (q.grammaire === "bloc" && culDeSacMax(plan, k) > QUARTIERS.culDeSac) dire("cul-de-sac de plus de huit cases en bloc de vie"); });
  // Connexité, quartier par quartier, pour chaque état d'ouverture atteignable.
  const etats = etatsAtteignables(plan);
  if (!etats.has((1 << n) - 1)) dire("tous les quartiers ne peuvent pas s'ouvrir");
  const scelle = new Uint8Array(N);
  for (const p of T.portes) for (let d = -(p.largeur - 1) / 2; d <= (p.largeur - 1) / 2; d++) scelle[(p.y + (p.axe === "v" ? d : 0)) * C + p.x + (p.axe === "h" ? d : 0)] = 1;
  for (const [m, e] of etats) {
    const {grille, petit} = e, large = atteint(grille, plan.depart, true, C, R);
    for (let i = 0; i < N; i++) {
      if (grille[i] && !petit[i]) { dire("poche isolée"); break; }
    }
    for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) if (grand(grille, x, y, C, R) && !large[y * C + x]) { dire("poche isolée pour un grand corps"); y = R; break; }
    for (let k = 0; k < n; k++) if (m & (1 << k)) {
      const b = T.bouches.find(v => v.quartier === ids[k + 1]);
      if (b && !petit[b.y * C + b.x]) dire("quartier ouvert non relié au noyau");
    }
    // Chemin du noyau à l'extraction, toutes portes scellées, dès que le quartier de l'extraction est ouvert.
    if (ks === 0 || m & (1 << (ks - 1))) {
      const ferme = grille.slice();
      for (let i = 0; i < N; i++) if (scelle[i]) ferme[i] = 0;
      const [x, y] = plan.sortie;
      if (!atteint(ferme, plan.depart, false, C, R)[y * C + x] || !large[y * C + x]) dire("pas de chemin du noyau à l'extraction");
    }
  }
  if (plan.points.filter(p => p.q === 0).length < 6) dire("trop peu de points d'apparition dans le noyau");
  return {ok: raisons.length === 0, raisons};
}

// ---- Plan d'une graine : essais bornés, puis repli déterministe ----------------------------------------
const figer = (plan, graine, essais, repli) => Object.freeze({...plan, graine, essais, repli});
export const planDeRepli = () => construire(() => .5);
export function genererPlan(seed) {
  const graine = seed >>> 0;
  for (let essai = 0; essai < QUARTIERS.essais; essai++) {
    const plan = construire(generateur(quartiersGraine(graine, essai)));
    if (validerPlan(plan).ok) return figer(plan, graine, essai + 1, false);
  }
  return figer(planDeRepli(), graine, QUARTIERS.essais, true);
}
const plans = new Map();
export function quartiersPlan(seed) {
  const graine = seed >>> 0;
  let plan = plans.get(graine);
  if (!plan) {
    plan = genererPlan(graine);
    if (plans.size >= 12) plans.delete(plans.keys().next().value);
    plans.set(graine, plan);
  }
  return plan;
}

// ---- État d'une partie ----------------------------------------------------------------------------------
let parDefaut = false;
// Autres cartes en quartiers (quartiers-cartes-v144.mjs s'inscrit ici) : {admet, creer, plan, pas, valide, libelle}.
// Sans inscription, ou pour un contrat que l'extension n'admet pas, tout ce qui suit vaut pour Hadley seul.
let extension = null;
// Plusieurs inscriptions se chaînent (cartes fermées, puis Survies de film) : la première qui admet le contrat répond.
export const etendreQuartiers = e => { const p = extension; extension = !p ? e : {admet: (m, d) => p.admet(m, d) || e.admet(m, d), creer: (...a) => p.creer(...a) ?? e.creer(...a), plan: s => p.plan(s) ?? e.plan(s),
  pas: (s, api) => p.pas(s, api) || e.pas(s, api), valide: d => (p.admet(d.missionId, d) ? p : e).valide(d), libelle: (s, k) => p.libelle(s, k) ?? e.libelle(s, k), canal: s => p.canal?.(s) ?? e.canal?.(s),
  dessus: (...a) => { p.dessus?.(...a); e.dessus?.(...a); }}; }; // dessus : dessin propre au lieu après l'aplat d'un quartier (silhouette du Derelict)
// Bandeau du lieu d'un plan en quartiers qui en déclare un (le Derelict) ; null sinon : la vue garde le sien.
export const quartiersCanal = s => s?.quartiers ? extension?.canal?.(s) ?? null : null;
const planHadley = d => d.quartiers.revision === 1 ? quartiersPlan(d.seed) : remanier(quartiersPlan(d.seed), validerPlan);
const planDe = s => extension?.plan(s) ?? planHadley(s);
// La vue appelle activerQuartiers(true). Les tests et les preuves anciennes restent sans (null).
export const activerQuartiers = v => { parDefaut = !!v; };
export const quartiersParDefaut = () => parDefaut;

// Crochet de création du moteur, avant la grille. Renvoie null (ancien plan) ou {etat, grille, site}.
export function quartiersCreer(seed, missionId, options = {}) {
  const autre = extension?.creer(seed, missionId, options);
  if (autre) return autre;
  if (!(options.quartiers ?? parDefaut) || !quartiersAdmis(missionId, options.rules)) return null;
  const etat = {revision: revisionPlan(options), ouverts: [false, false, false, false], tenue: [0, 0, 0, 0]}, plan = planHadley({seed, quartiers: etat});
  return {etat, grille: grilleDuPlan(plan, etat.ouverts), site: plan.site};
}
export const quartiersGrille = s => grilleDuPlan(planDe(s), s.quartiers.ouverts);
export const quartiersScene = s => s?.quartiers ? planDe(s).scene : null;
export const ouvertureTick = (s, k) => courteTick(s, QUARTIERS.minutes[k] * 60);
export const quartierOuvert = (s, k) => k === 0 || !!s.quartiers?.ouverts[k - 1];

// Descripteur de terrain de la partie (forme fixée avec prototype/terrain-v144.mjs), avec l'ouverture réelle.
// Le moteur le passe à terrainCreer quand la partie est créée avec l'option terrain.
export function quartiersTerrain(s) {
  if (!s?.quartiers) return null;
  const t = planDe(s).terrain;
  return {...t, quartiers: t.quartiers.map((q, k) => ({...q, ouvert: quartierOuvert(s, k)}))};
}

// Crochet de création du moteur, après les casiers et les lieux : les lieux nommés deviennent les salles
// d'appui, les casiers sont répartis par quartier. Rien n'est tiré dans le générateur de la partie.
export function quartiersInstaller(s) {
  if (!s.quartiers) return;
  const plan = planDe(s);
  // Le plan n'a pas les deux cloisons de l'avant-poste ; la sauvegarde garde leurs deux clés, ouvertes.
  s.doors = {hangar_bulkhead: true, operations_bulkhead: true};
  if (s.genre2) s.genre2.lieux = plan.terrain.appuis.filter(a => LIEU_IDS.includes(a.id))
    .map(a => ({id: a.id, ...centre([a.x + (a.w >> 1), a.y + (a.h >> 1)]), pris: false}));
  if (s.butin) s.butin.casiers = plan.casiers.slice(0, BUTIN.lockers).map(([, x, y]) => ({...centre([x, y]), hp: BUTIN.lockerHits}));
}

// Points d'apparition : ceux des quartiers ouverts, pas trop loin du joueur (la carte est grande).
export function quartiersApparitions(s) {
  const ouverts = planDe(s).points.filter(v => quartierOuvert(s, v.q));
  const proches = ouverts.filter(v => Math.hypot(v.x - s.p.x, v.y - s.p.y) <= QUARTIERS.apparitionMax);
  return proches.length >= 6 ? proches : ouverts;
}

const horloge = tick => { const sec = Math.max(0, Math.ceil(tick / TICK)); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); };

// Un pas. api = {event, clearLine, restoreGrid}. Un quartier s'ouvre à son heure, ou plus tôt si le joueur
// reste près de l'une de ses commandes. Aucun quartier ne se referme.
export function quartiersStep(s, api) {
  const q = s.quartiers;
  if (!q || s.state !== "run") return;
  if (extension?.pas(s, api)) return; // cartes fermées : l'objectif ouvre le sas
  const plan = planHadley(s);
  let change = false, nid = false;
  for (let k = 0; k < 4; k++) {
    if (q.ouverts[k]) continue;
    const at = ouvertureTick(s, k), nom = QUARTIER_DEFS[k + 1].nom;
    if (s.tick === at - QUARTIERS.annonceSecondes * TICK) api.event(s, nom + " : ouverture du sas dans " + QUARTIERS.annonceSecondes + " s.");
    const pres = plan.sas.some(a => a.quartier === k + 1 && Math.hypot(a.point.x - s.p.x, a.point.y - s.p.y) <= QUARTIERS.commandePortee && api.clearLine(s.grid, s.p, a.point));
    q.tenue[k] = pres ? q.tenue[k] + 1 : 0;
    if (s.tick < at && q.tenue[k] < QUARTIERS.commandeSecondes * TICK) continue;
    q.ouverts[k] = true; q.tenue[k] = 0; change = true;
    terrainOuvrirQuartier(s, QUARTIER_IDS[k + 1]); // sans effet si la partie n'a pas le terrain utilisable
    api.event(s, "Sas ouvert : " + nom + ". Nouvelles bouches de conduit actives.");
    nid ||= plan.nid?.quartier === k + 1;
  }
  if (change) api.restoreGrid(s);
  if (nid && api.addEnemy) { // v1.75 : la ruche s'ouvre, sa grille est rétablie, son nid est déjà garni
    const n = plan.nid.oeufs.filter(o => api.addEnemy(s, "egg", o.x, o.y)).length;
    if (n) api.event(s, "Nid repéré au fond de la ruche : " + n + " œufs autour des casiers.");
  }
}

// Sauvegarde : null (partie sans quartiers, ou sauvegarde antérieure) ou forme stricte.
export function quartiersValide(d) {
  const q = d.quartiers;
  if (q === null) return true;
  if (extension?.admet(d.missionId, d)) return extension.valide(d); // l'état est passé : une inscription peut partager un contrat (Derelict)
  if (!q || typeof q !== "object" || Array.isArray(q) || Object.keys(q).sort().join() !== "ouverts,revision,tenue") return false;
  if (!revisionAdmise(q.revision) || !quartiersAdmis(d.missionId, d.rules) || !Number.isSafeInteger(d.tick) || d.tick < 0) return false;
  if (!Array.isArray(q.ouverts) || q.ouverts.length !== 4 || !q.ouverts.every(v => typeof v === "boolean")) return false;
  if (!Array.isArray(q.tenue) || q.tenue.length !== 4) return false;
  let masque = 0;
  for (let k = 0; k < 4; k++) {
    const t = q.tenue[k];
    if (!Number.isSafeInteger(t) || t < 0 || t >= QUARTIERS.commandeSecondes * TICK || (q.ouverts[k] && t !== 0)) return false;
    if (!q.ouverts[k] && d.tick > ouvertureTick(d, k)) return false; // l'heure est passée : le quartier est ouvert
    if (q.ouverts[k]) masque |= 1 << k;
  }
  // Terrain utilisable présent : ses quartiers du plan portent la même ouverture que la partie.
  if (d.terrain && Array.isArray(d.terrain.quartiers) && d.terrain.quartiers.some(t => { const k = QUARTIER_IDS.indexOf(t?.id); return k >= 0 && t.ouvert !== (k === 0 || q.ouverts[k - 1]); })) return false;
  return etatsAtteignables(planHadley(d)).has(masque);
}

// Lignes de bilan pour la vue.
export const quartiersLignes = s => s.quartiers
  ? [["Quartiers ouverts", (1 + s.quartiers.ouverts.filter(Boolean).length) + "/" + (1 + s.quartiers.ouverts.length)]] : [];

// ---- Vue (BLOCKOUT) -------------------------------------------------------------------------------------
// Une case du terrain : sol, murs et décor par grammaire (prototype/quartiers-art-v144.mjs), sas fermé hachuré.
export function dessinerCaseQuartier(ctx, s, x, y) {
  const plan = planDe(s);
  dessinerCaseArt(ctx, s, plan, defsDe(plan), x, y);
  if (s.grid[y * plan.cols + x]) dessinerGuide(ctx, plan, x, y);
}
// v1.81 : engins, mobilier et traces, cuits dans le cache de terrain après les murs en volume.
export function dessinerGarnitureQuartiers(ctx, s, bornes) { const plan = planDe(s); return dessinerGarniture(ctx, s, plan, defsDe(plan), bornes); }
// Elevated faces join the actor queue instead of the floor's 32px tile clip.
export function dessinerArchitectureQuartiers(ctx,s,paintActor,view){
  if(!s?.quartiers)return 0;
  const plan=planDe(s);return dessinerFacadesArt(ctx,s,plan,defsDe(plan),paintActor,view);
}
// Par-dessus le terrain, en coordonnées du monde : voile des quartiers fermés, libellés, commandes de sas,
// cadres des points d'appui.
export function dessinerQuartiers(ctx, s) {
  const q = s.quartiers;
  if (!q) return;
  const plan = planDe(s), defs = defsDe(plan);
  noterQuartiers(s, defs); // la plaque de quartier se dessine dans la passe d'écran, au-dessus du voile
  ctx.save();
  ctx.textAlign = "left";
  defs.forEach((def, k) => {
    const [x, y, w, h] = def.cases, ouvert = quartierOuvert(s, k);
    if (!ouvert) { ctx.fillStyle = "#0c1114"; ctx.fillRect(x * TILE, y * TILE, w * TILE, h * TILE); }
    extension?.dessus?.(ctx, s, plan, k, ouvert);
    ctx.fillStyle = ouvert ? "#93aaa6" : "#ffbf43";
    libelleMonde(ctx, s, def.nom.toUpperCase() + (ouvert ? "" : extension?.libelle(s, k) ?? " — FERMÉ, OUVERTURE À " + horloge(ouvertureTick(s, k - 1))), x * TILE + 10, y * TILE + 20, 13);
  });
  // Points d'appui : le terrain utilisable les dessine (un cadre, un nom, un socle) ; sans lui, le plan s'en charge.
  if (!s.terrain) dessinerAppuis(ctx, s, plan.terrain.appuis, a => quartierOuvert(s, defs.findIndex(d => d.id === a.quartier)));
  for (const a of q.tenue ? plan.sas : []) { // les cartes fermées n'ont pas de commande : la balise d'objectif en tient lieu
    const k = a.quartier - 1, {x, y} = a.point;
    if (q.ouverts[k]) continue;
    ctx.fillStyle = "#10161a"; ctx.fillRect(x - 11, y - 11, 22, 22);
    ctx.strokeStyle = "#ffbf43"; ctx.lineWidth = 2; ctx.strokeRect(x - 11, y - 11, 22, 22);
    ctx.fillStyle = "#ffbf43"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
    ctx.fillText("SAS", x, y + 4);
    libelleMonde(ctx, s, q.tenue[k] ? "OUVERTURE…" : "RESTER " + QUARTIERS.commandeSecondes + " S · " + horloge(ouvertureTick(s, k)), x, y - 18, 10, "center");
    ctx.textAlign = "left";
    if (q.tenue[k]) { ctx.beginPath(); ctx.arc(x, y, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q.tenue[k] / (QUARTIERS.commandeSecondes * TICK)); ctx.stroke(); }
  }
  ctx.restore();
}

// Activation par la vue : le nouveau plan par défaut, l'ancien avec &plan=ancien dans l'adresse.
export function activerQuartiersVue(loc = globalThis.location) {
  const voulu = new URLSearchParams(loc?.search ?? "").get("plan"), ancien = voulu === "ancien";
  activerQuartiers(!ancien);
  activerRemaniement(!ancien && voulu !== "v144"); // v1.75 : &plan=v144 garde les plans d'avant le remaniement
  return !ancien;
}
