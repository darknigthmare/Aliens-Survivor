// v1.75 — Remaniement des plans en quartiers (bible 212 ; prolonge la bible 181).
//
// Une seule passe, appliquée APRÈS la génération, commune aux quatre familles de plans : Hadley, cartes
// fermées, Survies de film et cartes sans fin, Derelict. Elle corrige des faiblesses mesurées, pas une forme :
//   sas       un second passage vers l'habitation de Hadley (un seul sas pendant six minutes, avant) ;
//   issues    une seconde sortie aux pièces et coursives qui n'en avaient qu'une (sauf salle du pilote, voulue) ;
//   places    une à deux pièces par bloc de vie ouvertes sur le couloir, pour tourner devant la horde ;
//   bords     contreforts et angles coupés : un extérieur n'est plus un rectangle ;
//   abris     un point d'appui à deux entrées dans chaque extérieur qui n'en avait pas (sauf Derelict, voulu) ;
//   couverts  groupes d'obstacles composés dans les extérieurs, piliers dans les très grandes salles ;
//   nid       une chambre de ponte dans la ruche de Hadley, gardée par des œufs, avec les casiers du quartier.
// Puis, sans toucher au sol : lignes peintes qui mènent aux sas et à l'extraction (installations humaines).
//
// Chaque étape est validée par le validateur du plan ; une étape qui casse une règle est retirée, puis annulée seule.
// Déterminisme : générateur dérivé de la graine du plan, propre au module ; celui de la partie n'est pas lu.
// Révision 2 de l'état `s.quartiers` : une sauvegarde ou une partie de référence en révision 1 garde son plan.
//
// Formes ORIGINALES. TOUTES LES VALEURS SONT PROVISOIRES (jamais jouées). Visuel BLOCKOUT.
import {generateur, quartiersGraine, QUARTIER_DEFS} from "./quartiers-v144.mjs";
import {grammaireArt} from "./quartiers-art-v144.mjs";

const TILE = 32;
export const REMANIEMENT = Object.freeze({
  status: "PROVISOIRE", visual: "BLOCKOUT", revision: 2,
  percee: Object.freeze({bloc: 3, dedale: 3, ruche: 5}), // mur traversable ; l'épave n'est pas percée (une seule issue au pilote, bible 181 §7)
  refuge: 9,            // une poche plus petite (cellule, local) garde son unique porte : on peut s'y enfermer
  portesMax: 60,        // au-delà, une issue nouvelle reste ouverte (borne du terrain : 64)
  place: Object.freeze([25, 90]), placesPar: 700, placeEcart: 12, // surface d'une pièce ouverte, sol par place, écart
  marge: 3,             // sol libre autour d'un couvert : un grand corps passe
  arene: 7,             // rayon laissé nu autour du départ et de l'extraction
  couvertMax: 6,        // on cesse de poser quand plus aucune case n'est à plus de six cases d'un couvert
  nid: Object.freeze({rx: 7, ry: 6, oeufs: 8, colonnes: 5})
});
let actif = false;
export const activerRemaniement = v => { actif = !!v; };
export const remaniementActif = () => actif;
// Révision d'une partie neuve. Le défi du jour garde l'ancien plan : un jour déjà joué ne change pas.
export const revisionPlan = options => (options?.remaniement ?? actif) && !options?.rules?.daily ? REMANIEMENT.revision : 1;
export const revisionAdmise = r => r === 1 || r === REMANIEMENT.revision;

const defsDe = plan => plan.defs ?? QUARTIER_DEFS;
const centre = ([x, y]) => Object.freeze({x: (x + .5) * TILE, y: (y + .5) * TILE});
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

// ---- Mesures --------------------------------------------------------------------------------------------
// Distance de chaque case de sol au mur le plus proche (Tchebychev) : 2 = une case entourée de sol.
export function distancesAuMur({base: B, cols: C, rows: R}) {
  const d = new Int16Array(C * R);
  for (let i = 0; i < d.length; i++) d[i] = B[i] ? 999 : 0;
  for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) { const i = y * C + x; if (B[i]) d[i] = Math.min(d[i], 1 + Math.min(d[i - 1], d[i - C], d[i - C - 1], d[i - C + 1])); }
  for (let y = R - 2; y > 0; y--) for (let x = C - 2; x > 0; x--) { const i = y * C + x; if (B[i]) d[i] = Math.min(d[i], 1 + Math.min(d[i + 1], d[i + C], d[i + C + 1], d[i + C - 1])); }
  return d;
}
// Poches : cases que l'on ne peut quitter que par un seul passage (points d'articulation de l'axe des passages,
// tous sas ouverts, depuis le départ). Rend un numéro de poche par case (0 : aucune) et la taille de chacune.
export function pochesDuPlan(plan) {
  const {cols: C, base} = plan, N = base.length, d = distancesAuMur(plan), axe = i => d[i] >= 2;
  const ordre = new Int32Array(N), bas = new Int32Array(N), parent = new Int32Array(N).fill(-1), num = new Int32Array(N), rang = new Uint8Array(N), V = [-1, 1, -C, C];
  const racine = plan.depart[1] * C + plan.depart[0], pile = [racine], suite = [racine];
  let t = ordre[racine] = bas[racine] = 1;
  while (pile.length) {
    const i = pile[pile.length - 1];
    if (rang[i] < 4) {
      const j = i + V[rang[i]++];
      if (!axe(j)) continue;
      if (!ordre[j]) { parent[j] = i; ordre[j] = bas[j] = ++t; suite.push(j); pile.push(j); } else if (j !== parent[i]) bas[i] = Math.min(bas[i], ordre[j]);
    } else { pile.pop(); if (parent[i] >= 0) bas[parent[i]] = Math.min(bas[parent[i]], bas[i]); }
  }
  const tailles = [0];
  for (const j of suite) {
    const p = parent[j];
    if (p < 0) continue;
    if (num[p]) num[j] = num[p]; else if (p !== racine && bas[j] >= ordre[p]) { num[j] = tailles.length; tailles.push(0); }
    if (num[j]) tailles[num[j]]++;
  }
  return {axe: d, vu: ordre, num, tailles};
}
// Part du sol praticable de chaque quartier qui n'a qu'une issue (0 à 1).
export function partSansIssue(plan) {
  const {vu, num} = pochesDuPlan(plan), n = defsDe(plan).map(() => [0, 0]);
  for (let i = 0; i < vu.length; i++) if (vu[i] && plan.zone[i]) { const q = n[plan.zone[i] - 1]; q[0]++; if (num[i]) q[1]++; }
  return n.map(([a, b]) => a ? b / a : 0);
}

// ---- Atelier : copie modifiable d'un plan ----------------------------------------------------------------
const copie = p => ({...p, base: p.base.slice(), zone: p.zone.slice(), sasCases: p.sasCases.slice(), sas: [...p.sas], salles: [...p.salles], casiers: [...p.casiers], places: [...p.places],
  terrain: {...p.terrain, portes: [...p.terrain.portes], appuis: [...p.terrain.appuis]}});
const creuser = (p, k, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const n = j * p.cols + i; p.base[n] = 1; p.zone[n] = k + 1; } };
const murer = (p, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const n = j * p.cols + i; p.base[n] = 0; p.zone[n] = 0; } };
// Cases qu'aucun obstacle ne recouvre : éléments de terrain, ancres, casiers, commandes.
function reservees(p) {
  const T = p.terrain;
  return [...[...T.bouches, ...T.cuves, ...T.generateurs, ...T.conduites, ...T.portes].map(e => [e.x, e.y]), ...T.appuis.filter(a => a.socle).map(a => a.socle), ...p.casiers.map(c => [c[1], c[2]]),
    ...p.sas.map(a => a.commande), p.depart, p.relais, p.sortie, ...(p.objectifs ?? []).map(o => o.case),
    ...[...(p.scene?.caches ?? []), ...(p.scene?.tunnels ?? []), ...(p.scene?.scaffolds ?? []), ...(p.scene?.hatch ? [p.scene.hatch] : [])].map(c => [Math.floor(c.x / TILE), Math.floor(c.y / TILE)])];
}

// Second passage entre les opérations et l'habitation de Hadley : la bande de mur y est bordée de deux couloirs.
const SAS_HADLEY = Object.freeze({quartier: 1, cases: Object.freeze([44, 36, 3, 3]), commande: Object.freeze([48, 37])});
function etapeSas(p) {
  if (p.defs) return false;
  const [x, y, w, h] = SAS_HADLEY.cases;
  p.sas.push(Object.freeze({...SAS_HADLEY, point: centre(SAS_HADLEY.commande)}));
  creuser(p, 1, x, y, w, h);
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) p.sasCases[j * p.cols + i] = p.sas.length;
  return true;
}

// Seconde issue. Pour chaque poche, de la plus grande à la plus petite : la percée droite de trois cases qui
// rejoint le plus de chemin gagné pour le moins de mur, sans quitter le quartier.
function etapeIssues(p) {
  const defs = defsDe(p), C = p.cols, faits = new Set();
  let posees = 0;
  for (let tour = 0; tour < 40; tour++) {
    const {axe, vu, num, tailles} = pochesDuPlan(p);
    const liste = tailles.map((n, k) => [n, k]).filter(([n]) => n >= REMANIEMENT.refuge).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    let perce = false;
    for (const [, k] of liste) {
      const cases = [];
      for (let i = 0; i < num.length; i++) if (num[i] === k) cases.push(i);
      const cle = cases[0] + ":" + cases.length;
      if (faits.has(cle)) continue;
      const q = p.zone[cases[0]] - 1, max = REMANIEMENT.percee[defs[q].grammaire] ?? 0;
      let mieux = null;
      if (max) {
        const dist = new Int32Array(num.length).fill(-1), file = [cases[0]]; dist[cases[0]] = 0;
        for (let t = 0; t < file.length; t++) for (const v of [-1, 1, -C, C]) { const j = file[t] + v; if (dist[j] < 0 && axe[j] >= 2) { dist[j] = dist[file[t]] + 1; file.push(j); } }
        for (const i of cases) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const pas = dy * C + dx, cote = dx ? C : 1, sol = n => p.base[n] + p.base[n - cote] + p.base[n + cote];
          let l = 0, n = i + 2 * pas;
          while (l <= max && n > 2 * C && n < num.length - 2 * C && sol(n) === 0) { l++; n += pas; }
          if (!l || l > max || sol(n) !== 3) continue;
          const u = n + pas;
          if (!vu[u] || num[u] === k || p.zone[u] !== q + 1) continue;
          const x = (i + 2 * pas) % C, y = Math.floor((i + 2 * pas) / C);
          if (p.terrain.portes.some(o => cheb([o.x, o.y], [x, y]) < 4)) continue;
          const note = Math.min(dist[u], 60) - 6 * l;
          if (!mieux || note > mieux.note) mieux = {note, x, y, dx, dy, l, q};
        }
      }
      if (!mieux) { faits.add(cle); continue; }
      const {x, y, dx, dy, l} = mieux;
      creuser(p, q, dx ? (dx > 0 ? x : x - l + 1) : x - 1, dy ? (dy > 0 ? y : y - l + 1) : y - 1, dx ? l : 3, dy ? l : 3);
      if (l === 1 && defs[q].grammaire === "bloc" && p.terrain.portes.length < REMANIEMENT.portesMax) p.terrain.portes.push({x, y, axe: dx ? "v" : "h", quartier: defs[q].id, largeur: 3});
      posees++; perce = true;
      break; // les poches ont changé : on remesure
    }
    if (!perce) break;
  }
  return posees > 0;
}

// Places : la cloison entre une pièce et ses couloirs tombe. La pièce quitte la liste des salles.
function etapePlaces(p) {
  const defs = defsDe(p), C = p.cols, avant = p.places.length;
  defs.forEach((def, k) => {
    if (def.grammaire !== "bloc") return;
    let sol = 0;
    for (const z of p.zone) if (z === k + 1) sol++;
    const appui = s => p.terrain.appuis.some(a => a.x === s.x && a.y === s.y) || p.terrain.generateurs.some(g => g.x >= s.x && g.x < s.x + s.w && g.y >= s.y && g.y < s.y + s.h);
    const murs = s => [[s.x, s.y - 1, s.w, 1, 0, -1], [s.x, s.y + s.h, s.w, 1, 0, 1], [s.x - 1, s.y, 1, s.h, -1, 0], [s.x + s.w, s.y, 1, s.h, 1, 0]].filter(([x, y, w, h, dx, dy]) => {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) for (let n = 1; n <= 3; n++) if (!p.base[(j + dy * n) * C + i + dx * n] || p.zone[(j + dy * n) * C + i + dx * n] !== k + 1) return false;
      return true;
    });
    const choix = p.salles.filter(s => s.quartier === k && s.w * s.h >= REMANIEMENT.place[0] && s.w * s.h <= REMANIEMENT.place[1] && !appui(s))
      .map(s => ({s, m: murs(s)})).filter(v => v.m.length).sort((a, b) => b.m.length - a.m.length || b.s.w * b.s.h - a.s.w * a.s.h || a.s.y - b.s.y || a.s.x - b.s.x);
    const prises = [], mi = s => [s.x + (s.w >> 1), s.y + (s.h >> 1)];
    for (const {s, m} of choix) {
      if (prises.length >= Math.max(1, Math.round(sol / REMANIEMENT.placesPar))) break;
      if (prises.some(o => cheb(mi(o), mi(s)) < REMANIEMENT.placeEcart)) continue;
      for (const [x, y, w, h] of m) {
        creuser(p, k, x, y, w, h);
        p.terrain.portes = p.terrain.portes.filter(o => !(o.x >= x && o.x < x + w && o.y >= y && o.y < y + h));
      }
      p.salles = p.salles.filter(o => o !== s);
      prises.push(s); p.places.push(Object.freeze({quartier: k, x: s.x, y: s.y, w: s.w, h: s.h}));
    }
  });
  return p.places.length > avant;
}

// Bords d'un extérieur : contreforts d'une à trois cases, angles coupés. Rien près d'un sas ni d'une ancre.
function etapeBords(p, tirer) {
  const ent = n => Math.floor(tirer() * n), C = p.cols;
  let n = 0;
  defsDe(p).forEach((def, k) => {
    if (def.grammaire !== "exterieur") return;
    const [X, Y, W, H] = def.cases, pris = reservees(p), sas = p.sas.map(a => a.cases);
    const poser = (x, y, w, h, m = REMANIEMENT.marge + 1) => { // le bloc, et le sol qui l'entoure vers l'intérieur, doivent être libres
      if (w < 1 || h < 1) return false;
      for (let j = Math.max(Y, y - m); j < Math.min(Y + H, y + h + m); j++) for (let i = Math.max(X, x - m); i < Math.min(X + W, x + w + m); i++) if (!p.base[j * C + i] && !(i >= x && i < x + w && j >= y && j < y + h)) return false;
      if (pris.some(([a, b]) => a >= x - 3 && a < x + w + 3 && b >= y - 3 && b < y + h + 3)) return false;
      if (sas.some(([a, b, c, d]) => a + c + 5 > x && a - 5 < x + w && b + d + 5 > y && b - 5 < y + h)) return false;
      murer(p, x, y, w, h); n++;
      return true;
    };
    for (const [gx, gy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { // angles : trois marches
      const t = 2 + ent(3);
      for (let m = 0; m < 3; m++) { const w = t * (3 - m) - m, h = 2; if (!poser(gx ? X + W - w : X, gy ? Y + H - h * (m + 1) : Y + h * m, w, h, m ? 0 : REMANIEMENT.marge)) break; }
    }
    for (const cote of [0, 1, 2, 3]) for (let t = 10 + ent(6), L = cote < 2 ? W : H; t < L - 12;) {
      const l = 3 + ent(6), d = 1 + ent(3), loin = cote & 1;
      if (cote < 2) poser(X + t, loin ? Y + H - d : Y, l, d); else poser(loin ? X + W - d : X, Y + t, d, l);
      t += l + 6 + ent(7);
    }
  });
  return n > 0;
}

// Groupes d'obstacles, en rectangles [x, y, w, h]. Tout passage intérieur fait au moins trois cases.
const FORMES = Object.freeze({
  rangee: [[0, 0, 5, 2], [2, 5, 5, 2]], equerre: [[0, 0, 6, 2], [0, 2, 2, 4]], chicane: [[0, 0, 2, 5], [5, 3, 2, 5]],
  piliers: [[0, 0, 2, 2], [5, 0, 2, 2], [0, 5, 2, 2], [5, 5, 2, 2]],
  paire: [[0, 0, 2, 2], [5, 0, 2, 2]], pilier: [[0, 0, 2, 2]],
  massif: [[1, 0, 3, 1], [0, 1, 5, 3], [1, 4, 3, 1]], crete: [[0, 0, 4, 2], [2, 2, 4, 2], [5, 4, 3, 2]],
  abri: [[0, 0, 3, 1], [6, 0, 3, 1], [0, 1, 1, 5], [8, 1, 1, 5], [0, 6, 3, 1], [6, 6, 3, 1]]
});
const PAR_HABILLAGE = Object.freeze({exterieur: ["rangee", "equerre", "chicane"], hall: ["rangee", "piliers", "chicane"], roche: ["massif", "crete"], ingenieur: ["piliers", "massif"]});
const NOM_ABRI = Object.freeze({exterieur: "Abri de chantier", hall: "Enclos de fret", roche: "Cercle de roches", ingenieur: "Enceinte basse"});
// Abri : la place est dégagée (les épaves isolées qui l'occupent disparaissent en entier), puis l'enclos est posé.
function etapeAbris(p, tirer) {
  if (p.lieu === "derelict") return false;
  const C = p.cols, m = REMANIEMENT.marge;
  let poses = 0;
  defsDe(p).forEach((def, k) => {
    if (def.grammaire !== "exterieur" || p.terrain.appuis.some(a => a.quartier === def.id)) return;
    const [X, Y, W, H] = def.cases, pris = reservees(p), art = grammaireArt(def, !!p.defs), libres = [];
    for (const debout of [false, true]) {
      const w = debout ? 7 : 9, h = debout ? 9 : 7;
      for (let y = Y + m; y <= Y + H - h - m; y++) for (let x = X + m; x <= X + W - w - m; x++)
        if (!pris.some(([a, b]) => a >= x - 1 && a <= x + w && b >= y - 1 && b <= y + h) && [p.depart, p.sortie].every(o => cheb(o, [x + (w >> 1), y + (h >> 1)]) >= REMANIEMENT.arene + 4)) libres.push([x, y, w, h, debout]);
    }
    if (!libres.length) return;
    const [x, y, w, h, debout] = libres[Math.floor(tirer() * libres.length)], file = [];
    const vider = (a, b) => { const i = b * C + a; if (a >= X && b >= Y && a < X + W && b < Y + H && !p.base[i]) { p.base[i] = 1; p.zone[i] = k + 1; file.push([a, b]); } };
    for (let b = y - m; b < y + h + m; b++) for (let a = x - m; a < x + w + m; a++) vider(a, b);
    while (file.length) { const [a, b] = file.pop(); vider(a + 1, b); vider(a - 1, b); vider(a, b + 1); vider(a, b - 1); }
    for (const f of FORMES.abri) { const [a, b, c, d] = debout ? [f[1], f[0], f[3], f[2]] : f; murer(p, x + a, y + b, c, d); }
    p.terrain.appuis.push({id: "abri_" + def.id, nom: NOM_ABRI[art] ?? NOM_ABRI.exterieur, x: x + 1, y: y + 1, w: w - 2, h: h - 2, socle: [x + (w >> 1), y + (h >> 1)], quartier: def.id});
    poses++;
  });
  return poses > 0;
}

// Couverts : un groupe à la fois, à l'endroit le plus vide, jusqu'à ce qu'aucune case ne soit trop loin d'un mur.
// Dans un bloc de vie, seules les très grandes salles en reçoivent, et ce sont des piliers.
function etapeCouverts(p, tirer) {
  const ent = n => Math.floor(tirer() * n), C = p.cols, m = REMANIEMENT.marge;
  let poses = 0;
  defsDe(p).forEach((def, k) => {
    if (def.grammaire !== "exterieur" && def.grammaire !== "bloc") return;
    const noms = def.grammaire === "bloc" ? ["piliers", "paire", "pilier"] : PAR_HABILLAGE[grammaireArt(def, !!p.defs)] ?? PAR_HABILLAGE.exterieur, [X, Y, W, H] = def.cases;
    const nu = (x, y) => cheb([x, y], p.depart) < REMANIEMENT.arene || cheb([x, y], p.sortie) < REMANIEMENT.arene;
    for (let tour = 0; tour < 24; tour++) {
      const d = distancesAuMur(p), pris = reservees(p), libres = [];
      let max = 0;
      for (let y = Y; y < Y + H; y++) for (let x = X; x < X + W; x++) { const i = y * C + x; if (p.zone[i] === k + 1 && d[i] > 4 && !nu(x, y)) { libres.push([x, y, d[i]]); max = Math.max(max, d[i]); } }
      if (max <= REMANIEMENT.couvertMax) break;
      let mieux = null;
      for (let e = 0; e < 90; e++) {
        const [cx, cy, dd] = libres[ent(libres.length)], tourne = ent(2), miroir = ent(2);
        let F = FORMES[noms[ent(noms.length)]], w = Math.max(...F.map(f => f[0] + f[2])), h = Math.max(...F.map(f => f[1] + f[3]));
        if (miroir) F = F.map(f => [w - f[0] - f[2], f[1], f[2], f[3]]);
        if (tourne) { F = F.map(f => [f[1], f[0], f[3], f[2]]); [w, h] = [h, w]; }
        const x = cx - (w >> 1), y = cy - (h >> 1);
        if ((mieux && dd <= mieux.dd) || x - m < X || y - m < Y || x + w + m > X + W || y + h + m > Y + H) continue;
        let ok = true;
        for (let j = y - m; ok && j < y + h + m; j++) for (let i = x - m; i < x + w + m; i++) if (p.zone[j * C + i] !== k + 1) { ok = false; break; }
        if (!ok || F.some(f => nu(x + f[0], y + f[1]) || nu(x + f[0] + f[2] - 1, y + f[1] + f[3] - 1) ||
          pris.some(([a, b]) => a >= x + f[0] - 2 && a < x + f[0] + f[2] + 2 && b >= y + f[1] - 2 && b < y + f[1] + f[3] + 2))) continue;
        mieux = {dd, x, y, F};
      }
      if (!mieux) break;
      for (const f of mieux.F) murer(p, mieux.x + f[0], mieux.y + f[1], f[2], f[3]);
      poses++;
    }
  });
  return poses > 0;
}

// Nid : dans la ruche de Hadley, la chambre la plus loin des sas s'élargit. Ses œufs sont ceux du moteur
// (type « egg », chiffres inchangés) ; les casiers du quartier y sont : le butin se paie.
// Même lissage que la ruche d'origine : un sol dont les quatre diagonales sont du sol ne garde pas de mur sur un côté.
function lisser(p, k) {
  const [X, Y, W, H] = defsDe(p)[k].cases, C = p.cols, B = p.base;
  for (let change = true, tour = 0; change && tour < 12; tour++) {
    change = false;
    for (let y = Y + 2; y < Y + H - 2; y++) for (let x = X + 2; x < X + W - 2; x++) {
      const i = y * C + x;
      if (B[i] && B[i - C - 1] && B[i - C + 1] && B[i + C - 1] && B[i + C + 1]) for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (!B[b * C + a]) { creuser(p, k, a, b, 1, 1); change = true; }
    }
  }
}
function etapeNid(p, tirer) {
  const defs = defsDe(p), k = defs.findIndex(q => q.grammaire === "ruche"), C = p.cols;
  if (k < 0) return false;
  const [X, Y, W, H] = defs[k].cases, {rx, ry, oeufs, colonnes} = REMANIEMENT.nid, entrees = p.sas.filter(a => a.quartier === k).map(a => a.cases);
  let c = null, loin = -1;
  for (let y = Y + ry + 3; y < Y + H - ry - 3; y++) for (let x = X + rx + 3; x < X + W - rx - 3; x++) {
    const n = Math.min(...entrees.map(a => Math.hypot(a[0] + 1 - x, a[1] + 1 - y)));
    if (p.base[y * C + x] && n > loin) { loin = n; c = [x, y]; }
  }
  if (!c) return false;
  for (let y = -ry; y <= ry; y++) { const l = Math.round(rx * Math.sqrt(1 - (y / (ry + .5)) ** 2)); creuser(p, k, c[0] - l, c[1] + y, 2 * l + 1, 1); }
  lisser(p, k);
  const pris = () => reservees(p), a0 = tirer() * Math.PI * 2, tour = (n, sur, r) => { const a = a0 + n / sur * Math.PI * 2; return [Math.round(c[0] + rx * r * Math.cos(a)), Math.round(c[1] + ry * r * Math.sin(a))]; };
  const degage = ([x, y]) => distancesAuMur(p)[y * C + x] >= 3;
  p.casiers = p.casiers.filter(v => v[0] !== k);
  const casiers = [[c[0] - 1, c[1]], [c[0] + 1, c[1]]]; // autant qu'avant : deux dans la ruche
  p.casiers.push(...casiers.map(([x, y]) => [k, x, y]));
  const piliers = [], places = [];
  for (let n = 0; n < colonnes; n++) { const t = tour(n, colonnes, .55); if (degage(t) && pris().every(o => cheb(o, t) >= 2) && piliers.every(o => cheb(o, t) >= 3)) { murer(p, t[0], t[1], 1, 1); piliers.push(t); } }
  for (let n = 0; n < oeufs * 3 && places.length < oeufs; n++) { const t = tour(n * 5 % 24, 24, .85); if (p.base[t[1] * C + t[0]] && piliers.every(o => cheb(o, t) >= 2) && places.every(o => cheb(o, t) >= 2)) places.push(t); }
  p.casiers.sort((a, b) => a[0] - b[0]);
  p.nid = Object.freeze({quartier: k, x: c[0], y: c[1], rx, ry, oeufs: Object.freeze(places.map(centre))});
  return true;
}

// ---- Lignes peintes -------------------------------------------------------------------------------------
// Une ligne au sol par sas, de l'entrée du quartier à la commande, et une vers l'extraction. Couleur : celle du
// quartier d'arrivée. Dessin seul. Ni dans la roche, ni dans l'épave, ni dans la ruche, ni chez les Ingénieurs.
export const COULEURS_GUIDES = Object.freeze(["#c9ced1", "#5aa9c9", "#d9a441", "#d2694a", "#8fb968", "#e8e2c8"]);
const EXTRACTION = 5;
function tracerGuides(p) {
  const C = p.cols, d = distancesAuMur(p), defs = defsDe(p), traits = new Map(), ks = p.sortieQuartier ?? 2;
  const humain = k => ["bloc", "exterieur", "dedale", "hall"].includes(grammaireArt(defs[k], !!p.defs));
  const entree = k => { if (!k) return p.depart; const [x, y, w, h] = p.sas.find(a => a.quartier === k).cases; return [x + (w >> 1), y + (h >> 1)]; };
  const ligne = (k, de, vers, couleur) => {
    if (!humain(k)) return;
    const a = de[1] * C + de[0], z = vers[1] * C + vers[0], venu = new Int32Array(p.base.length).fill(-1), file = [z];
    venu[z] = z;
    for (let t = 0; t < file.length && venu[a] < 0; t++) for (const v of [-1, 1, -C, C]) { const j = file[t] + v; if (venu[j] < 0 && p.base[j] && (d[j] >= 2 || j === a) && (p.zone[j] === k + 1 || j === a || p.sasCases[j])) { venu[j] = file[t]; file.push(j); } }
    if (venu[a] < 0) return;
    for (let i = a; ;) {
      const j = venu[i], v = j - i;
      if (!v) break;
      const bit = v === 1 ? 2 : v === -1 ? 8 : v === C ? 4 : 1, inverse = {1: 4, 2: 8, 4: 1, 8: 2}[bit];
      const pose = (n, b) => { const t = traits.get(n) ?? new Map(); t.set(couleur, (t.get(couleur) ?? 0) | b); traits.set(n, t); };
      pose(i, bit); pose(j, inverse); i = j;
    }
  };
  for (const a of p.sas) { const k = p.zone[a.commande[1] * C + a.commande[0]] - 1; if (k >= 0) ligne(k, entree(k), a.commande, a.quartier % EXTRACTION); }
  ligne(ks, entree(ks), p.sortie, EXTRACTION);
  return traits;
}
export function dessinerGuide(ctx, plan, x, y) {
  const t = plan.guides?.get(y * plan.cols + x);
  if (!t) return;
  const px = x * TILE, py = y * TILE;
  for (const [c, b] of t) {
    if ((x * 7 + y * 13 + c * 5) % 11 === 0) continue; // peinture usée
    const o = 14 + (c - 2) * 5; // lignes parallèles, jamais confondues
    ctx.fillStyle = COULEURS_GUIDES[c] + "8c";
    if (b & 1) ctx.fillRect(px + o, py, 3, o); if (b & 4) ctx.fillRect(px + o, py + o, 3, TILE - o);
    if (b & 8) ctx.fillRect(px, py + o, o, 3); if (b & 2) ctx.fillRect(px + o, py + o, TILE - o, 3);
  }
}

// ---- Passe complète -------------------------------------------------------------------------------------
const ETAPES = Object.freeze({sas: etapeSas, places: etapePlaces, issues: etapeIssues, abris: etapeAbris, bords: etapeBords, couverts: etapeCouverts, nid: etapeNid});
const faits = new WeakMap();
export function remanier(plan, valider) {
  let r = faits.get(plan);
  if (r) return r;
  const etapes = [], annulees = [];
  let p = {...plan, places: []};
  // Points d'apparition : une case qu'un couvert a prise n'en est plus une ; places et nid en gagnent un.
  const finir = q => {
    const d = distancesAuMur(q), libre = t => d[t[1] * q.cols + t[0]] >= 2;
    q.points = [...plan.points.filter(v => libre([Math.floor(v.x / TILE), Math.floor(v.y / TILE)])),
      ...q.places.map(s => [s.quartier, s.x + (s.w >> 1), s.y + (s.h >> 1)]).filter(t => libre(t.slice(1))).map(t => Object.freeze({q: t[0], ...centre(t.slice(1))}))];
    q.scene = Object.freeze({...q.scene, rooms: q.salles.map(s => [s.x, s.y, s.w, s.h])});
    return q;
  };
  Object.entries(ETAPES).forEach(([nom, etape], n) => {
    for (let essai = 0, raisons; essai < 4; essai++) { // quatre tirages, puis l'étape est abandonnée
      const q = copie(p);
      if (!etape(q, generateur(quartiersGraine(((plan.graine ?? 0) ^ 0x7e3a41c9) >>> 0, n * 4 + essai)))) return;
      ({raisons} = valider(finir(q)));
      if (!raisons.length) { p = q; etapes.push(nom); return; }
      if (essai === 3) annulees.push(nom + " : " + raisons.join());
    }
  });
  p.guides = tracerGuides(p);
  p.remaniement = Object.freeze({etapes: Object.freeze(etapes), annulees: Object.freeze(annulees)});
  p.revision = REMANIEMENT.revision;
  r = Object.freeze(p);
  faits.set(plan, r); faits.set(r, r);
  return r;
}
