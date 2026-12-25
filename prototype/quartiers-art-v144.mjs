// v1.44 — Habillage BLOCKOUT des plans en quartiers et libellés du monde (bible 181 §9 : constat en navigateur).
//
// Dessin seul : aucune collision, aucune règle, aucun état de jeu lu en écriture. Le décor est ORIGINAL et
// schématique (formes simples par grammaire) ; il ne reproduit aucun décor d'un film ou d'un jeu.
// V145 ajoute des textures individuelles à la coque et aux structures des Ingénieurs.
// Le registre v144 conserve le statut de son socle BLOCKOUT ; les exports sont suivis séparément.
//
// Déterminisme : le décor d'une case vient d'un hachage dérivé de la graine de la partie et de la case.
// Le générateur de la partie n'est ni lu ni modifié. Le décor d'un plan est calculé une fois (table par
// plan) ; la vue garde en plus son cache de terrain, qui ne repeint les cases que si la caméra bouge.
//
// Grammaires : bloc (dalles, plinthes, mobilier schématique), exterieur (poussière, traces, épaves),
// dedale (caillebotis, tuyaux, marquages), ruche (sol irrégulier, parois organiques), hall (grandes
// dalles et marquages : les grands espaces des cartes fermées). Habillages par le champ `art` : roche, coque
// (Derelict), ingenieur (structures des Ingénieurs de LV-223 et Planète 4 : pierre sombre, grandes dalles,
// piliers et niches ; aucun mobilier humain ; formes simples originales, BLOCKOUT).
import {grilleDe, colonnesDe} from "./grille-v144.mjs";
import {drawIndividualFloor,drawIndividualWall} from "./individual-scenery-v145.mjs";
import {individualSpriteForView,individualSpriteReady,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {contextProjection} from "./mission-projection.mjs";
import {textureDeCase, dessinerTexture} from "./textures-v170.mjs";
import {dessinerPropV170} from "./props-v170.mjs";
import {architectureArtwork,architectureInView,architectureOpacity,drawArchitectureFace} from "./architecture-art-v163.mjs";

const TILE = 32;
export const GRAMMAIRES_ART = Object.freeze(["bloc", "exterieur", "dedale", "ruche", "hall", "roche", "coque", "ingenieur"]);
// Nom affiché d'une grammaire de quartier (plaque de quartier).
export const GRAMMAIRES_NOMS = Object.freeze({bloc: "Bloc de vie", exterieur: "Extérieur", dedale: "Dédale industriel", ruche: "Ruche", epave: "Épave", hall: "Grand hall"});
// Nom affiché d'un habillage (champ `art` d'un quartier) : prioritaire sur la grammaire pour la plaque, car il
// nomme le lieu (bible 181, décision 67). Un habillage sans nom ici retombe sur la grammaire.
export const HABILLAGES_NOMS = Object.freeze({ingenieur: "Structure des Ingénieurs", coque: "Épave", roche: "Extérieur rocheux"});
export const nomDuLieuQuartier = def => HABILLAGES_NOMS[def?.art] ?? GRAMMAIRES_NOMS[def?.grammaire] ?? def?.grammaire;
export const ART = Object.freeze({
  status: "PROVISOIRE", visual: "BLOCKOUT",
  sel: 0x0A57D144,          // dérive la graine du décor de celle de la partie
  mobilier: 34,             // part des cases de salle contre un mur qui portent un meuble, en centièmes
  // Zones du HUD, en pixels d'écran : un libellé du monde qui y entre n'est pas dessiné.
  hudGauche: Object.freeze([470, 160]), hudDroite: Object.freeze([150, 145]), hudBas: 120,
  // Plaque de quartier, en pixels d'écran : bord haut, marge avec les zones du HUD, hauteur.
  plaqueHaut: 10, plaqueMarge: 12, plaqueHauteur: 34,
  contour: "rgba(150,176,186,.26)", // contour des murs sous le voile d'un quartier éteint
  contourCoque: "rgba(206,196,236,.62)", // même contour dans l'épave : fond et sol y sont presque noirs, le trait porte seul la forme
  lueurCoque: "rgba(150,140,190,.16)" // halo large sous le trait de la coque
});

// ---- Hachage dérivé de la graine -------------------------------------------------------------------------
export function alea(graine, x, y) {
  let v = ((graine ^ ART.sel) ^ Math.imul(x + 1, 0x9E3779B1) ^ Math.imul(y + 1, 0x85EBCA6B)) >>> 0;
  v ^= v >>> 15; v = Math.imul(v, 0x2C1B3C6D); v ^= v >>> 12; v = Math.imul(v, 0x297A2D39); v ^= v >>> 15;
  return v >>> 0;
}

// ---- Table de décor d'un plan (calculée une fois) --------------------------------------------------------
// gram : grammaire de la case (indice dans GRAMMAIRES_ART) ; bords : pour un sol, côtés murés (1 N, 2 E,
// 4 S, 8 O) ; pour un mur, côtés au sol, puis coins au sol (16 NE, 32 SE, 64 SO, 128 NO) ; meuble : 0, ou
// 1 couchette, 2 table, 3 armoire.
const tables = new WeakMap();
export const grammaireArt = (def, ferme) => GRAMMAIRES_ART.includes(def.art) ? def.art : def.grammaire === "exterieur" && ferme ? "hall" : GRAMMAIRES_ART.includes(def.grammaire) ? def.grammaire : "dedale";
export function decorDuPlan(plan, defs, graine = 0) {
  let t = tables.get(plan);
  if (t && t.graine === graine >>> 0) return t;
  const C = plan.cols, R = plan.rows, N = C * R, g = plan.base, z = plan.zone;
  const gram = new Uint8Array(N), bords = new Uint8Array(N), meuble = new Uint8Array(N);
  const indices = defs.map(d => GRAMMAIRES_ART.indexOf(grammaireArt(d, !!plan.defs)));
  const sol = (x, y) => x >= 0 && y >= 0 && x < C && y < R && g[y * C + x] === 1;
  const zoneDe = (x, y) => x >= 0 && y >= 0 && x < C && y < R ? z[y * C + x] : 0;
  const pris = new Uint8Array(N), prendre = (x, y) => { if (x >= 0 && y >= 0 && x < C && y < R) pris[y * C + x] = 1; };
  const T = plan.terrain ?? {};
  for (const nom of ["bouches", "cuves", "conduites", "generateurs", "portes"]) for (const e of T[nom] ?? []) prendre(e.x, e.y);
  for (const a of T.appuis ?? []) { if (a.socle) prendre(...a.socle); prendre(a.x + (a.w >> 1), a.y + (a.h >> 1)); }
  for (const c of plan.casiers ?? []) prendre(c[1], c[2]);
  for (const a of plan.sas ?? []) if (a.commande) prendre(...a.commande);
  for (const c of [plan.depart, plan.relais, plan.sortie]) if (c) prendre(...c);
  const salle = new Uint8Array(N);
  for (const s of plan.salles ?? []) for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) if (sol(x, y)) salle[y * C + x] = 1;
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
    const i = y * C + x, n = sol(x, y - 1), e = sol(x + 1, y), s = sol(x, y + 1), o = sol(x - 1, y);
    if (g[i]) {
      gram[i] = indices[z[i] - 1] ?? 0;
      bords[i] = (n ? 0 : 1) | (e ? 0 : 2) | (s ? 0 : 4) | (o ? 0 : 8);
      const h = alea(graine, x, y);
      if (gram[i] === 0 && salle[i] && bords[i] && !pris[i] && !plan.sasCases?.[i] && h % 100 < ART.mobilier) meuble[i] = 1 + (h >>> 8) % 3;
    } else {
      bords[i] = (n ? 1 : 0) | (e ? 2 : 0) | (s ? 4 : 0) | (o ? 8 : 0) | (sol(x + 1, y - 1) ? 16 : 0) | (sol(x + 1, y + 1) ? 32 : 0) | (sol(x - 1, y + 1) ? 64 : 0) | (sol(x - 1, y - 1) ? 128 : 0);
      // Un mur prend la grammaire de sa zone, sinon celle du sol voisin.
      const zi = z[i] || zoneDe(x, y - 1) || zoneDe(x + 1, y) || zoneDe(x, y + 1) || zoneDe(x - 1, y) || zoneDe(x + 1, y + 1) || zoneDe(x - 1, y - 1) || zoneDe(x + 1, y - 1) || zoneDe(x - 1, y + 1) ||
        1 + defs.findIndex(({cases: [a, b, w, l]}) => x >= a && x < a + w && y >= b && y < b + l); // cœur d'un massif : aucun sol voisin
      gram[i] = indices[zi - 1] ?? 0;
    }
  }
  t = {graine: graine >>> 0, gram, bords, meuble};
  tables.set(plan, t);
  return t;
}

// ---- Une case ---------------------------------------------------------------------------------------------
// Teintes de base : celles du plan v1.44 (le grand hall garde celle de l'extérieur, sa grammaire d'origine).
const SOL = Object.freeze(["#27313a", "#3a342a", "#302a23", "#1b2622", "#3a342a", "#2b2e30", "#262330", "#1c1b20"]);
// Tache à pans coupés, en aplats seulement (le cache de terrain et les tests n'ont que des rectangles).
function tache(ctx, cx, cy, r) { ctx.fillRect(cx - r, cy - r + 2, 2 * r, 2 * r - 4); ctx.fillRect(cx - r + 2, cy - r, 2 * r - 4, 2 * r); }
const MUR = Object.freeze([
  Object.freeze({fond: "#0c1114", face: "#3b4851", arete: "#62737e"}),
  Object.freeze({fond: "#221d17", face: "#5a4a38", arete: "#86705a"}),
  Object.freeze({fond: "#15130f", face: "#463f33", arete: "#74694f"}),
  Object.freeze({fond: "#0c1310", face: "#2c4136", arete: "#4a6654"}),
  Object.freeze({fond: "#0c1114", face: "#4a4c48", arete: "#77786c"}),
  Object.freeze({fond: "#121415", face: "#474c50", arete: "#7d858a"}), // roche à nu (extérieur sans colonie)
  Object.freeze({fond: "#0d0b12", face: "#5b5568", arete: "#9a93ab"}), // coque de l'épave
  Object.freeze({fond: "#08080a", face: "#36343c", arete: "#67636f"})  // pierre des Ingénieurs
]);
const EP = 7; // épaisseur lisible de la face d'un mur, en pixels
function bande(ctx, px, py, cote, de, ep) { // bande le long d'un côté de la case, à `de` pixels du bord
  if (cote === 1) ctx.fillRect(px, py + de, TILE, ep);
  else if (cote === 2) ctx.fillRect(px + TILE - de - ep, py, ep, TILE);
  else if (cote === 4) ctx.fillRect(px, py + TILE - de - ep, TILE, ep);
  else ctx.fillRect(px + de, py, ep, TILE);
}
function mur(ctx, px, py, g, b, h) {
  const m = MUR[g];
  ctx.fillStyle = m.fond; ctx.fillRect(px, py, TILE, TILE);
  if (!b) return;
  if (g === 3) { // paroi organique : bourrelets irréguliers du côté du sol
    for (const cote of [1, 2, 4, 8]) if (b & cote) for (let n = 0; n < 3; n++) {
      const r = 5 + ((h >>> (n * 3)) & 1) + ((h >>> (n * 3 + 1)) & 1), le = 6 + n * 10, de = 7;
      const cx = cote === 2 ? px + TILE - de : cote === 8 ? px + de : px + le, cy = cote === 1 ? py + de : cote === 4 ? py + TILE - de : py + le;
      ctx.fillStyle = m.face; tache(ctx, cx, cy, r);
      ctx.fillStyle = m.arete; ctx.fillRect(cx - 2, cy - 2, 3, 3);
    }
    return;
  }
  if (g === 5) { // roche à nu : éboulis de profondeur inégale, sans arête droite ni rivet (BLOCKOUT)
    for (const cote of [1, 2, 4, 8]) if (b & cote) for (let n = 0; n < 2; n++) {
      const d = 5 + 3 * ((h >>> (n * 2 + cote)) & 3), o = n * 16, long = cote & 5;
      const x = cote === 2 ? px + TILE - d : long ? px + o : px, y = cote === 4 ? py + TILE - d : long ? py : py + o;
      ctx.fillStyle = m.face; ctx.fillRect(x, y, long ? 16 : d, long ? d : 16);
      ctx.fillStyle = m.arete; ctx.fillRect(cote === 2 ? x : long ? x + 3 : x + d - 2, cote === 4 ? y : long ? y + d - 2 : y + 3, long ? 9 : 2, long ? 2 : 9);
    }
    return;
  }
  if (g === 6) { // coque de l'épave : bande lisse et membrures courtes vers le sol (BLOCKOUT, forme originale)
    for (const cote of [1, 2, 4, 8]) if (b & cote) {
      ctx.fillStyle = m.face; bande(ctx, px, py, cote, 0, 5);
      for (let n = 2; n < TILE; n += 10) { // membrures
        if (cote & 5) ctx.fillRect(px + n, cote === 1 ? py + 5 : py + TILE - 12, 4, 7); else ctx.fillRect(cote === 8 ? px + 5 : px + TILE - 12, py + n, 7, 4);
      }
      ctx.fillStyle = m.arete; bande(ctx, px, py, cote, 4, 1);
    }
    ctx.fillStyle = m.face;
    if (b & 16 && !(b & 3)) ctx.fillRect(px + TILE - 5, py, 5, 5);
    if (b & 32 && !(b & 6)) ctx.fillRect(px + TILE - 5, py + TILE - 5, 5, 5);
    if (b & 64 && !(b & 12)) ctx.fillRect(px, py + TILE - 5, 5, 5);
    if (b & 128 && !(b & 9)) ctx.fillRect(px, py, 5, 5);
    return;
  }
  if (g === 7) { // pierre des Ingénieurs : parement épais, pilier toutes les trois cases, niche entre deux (BLOCKOUT, forme originale)
    const x = px / TILE, y = py / TILE;
    for (const cote of [1, 2, 4, 8]) if (b & cote) {
      const long = cote & 5, rang = long ? x % 3 : y % 3;
      ctx.fillStyle = m.face; bande(ctx, px, py, cote, 0, 9);
      ctx.fillStyle = m.arete; bande(ctx, px, py, cote, 8, 1);
      if (rang === 0) { // pilier : saillie carrée vers le sol, arête claire
        const d = 16, l = 12, o = 10;
        const rx = cote === 2 ? px + TILE - d : cote === 8 ? px : px + o, ry = cote === 4 ? py + TILE - d : cote === 1 ? py : py + o;
        ctx.fillStyle = m.face; ctx.fillRect(rx, ry, long ? l : d, long ? d : l);
        ctx.fillStyle = m.arete; ctx.fillRect(rx, ry, long ? 2 : d, long ? d : 2);
        ctx.fillStyle = "#121116"; ctx.fillRect(long ? rx + l - 2 : rx, long ? ry : ry + l - 2, long ? 2 : d, long ? d : 2);
      } else if (rang === 1) { // niche : creux sombre dans le parement
        ctx.fillStyle = m.fond;
        if (long) ctx.fillRect(px + 9, cote === 1 ? py + 2 : py + TILE - 8, 14, 6); else ctx.fillRect(cote === 8 ? px + 2 : px + TILE - 8, py + 9, 6, 14);
      }
    }
    ctx.fillStyle = m.face;
    if (b & 16 && !(b & 3)) ctx.fillRect(px + TILE - 9, py, 9, 9);
    if (b & 32 && !(b & 6)) ctx.fillRect(px + TILE - 9, py + TILE - 9, 9, 9);
    if (b & 64 && !(b & 12)) ctx.fillRect(px, py + TILE - 9, 9, 9);
    if (b & 128 && !(b & 9)) ctx.fillRect(px, py, 9, 9);
    return;
  }
  for (const cote of [1, 2, 4, 8]) if (b & cote) {
    ctx.fillStyle = m.face; bande(ctx, px, py, cote, 0, EP);
    ctx.fillStyle = m.arete; bande(ctx, px, py, cote, 0, 1);
    ctx.fillStyle = "#07090b"; bande(ctx, px, py, cote, EP, 1);
  }
  // Coins : le sol n'est qu'en diagonale.
  ctx.fillStyle = m.face;
  if (b & 16 && !(b & 3)) ctx.fillRect(px + TILE - EP, py, EP, EP);
  if (b & 32 && !(b & 6)) ctx.fillRect(px + TILE - EP, py + TILE - EP, EP, EP);
  if (b & 64 && !(b & 12)) ctx.fillRect(px, py + TILE - EP, EP, EP);
  if (b & 128 && !(b & 9)) ctx.fillRect(px, py, EP, EP);
  if (g === 1) { ctx.fillStyle = m.arete; ctx.fillRect(px + 10 + (h & 7), py + 11, 2, 2); ctx.fillRect(px + 14, py + 18 + ((h >>> 3) & 3), 2, 2); } // épave : rivets
}
function mobilier(ctx, px, py, genre, b) { // en partie, garniture-v181.mjs pose le mobilier de chaque pièce
  // Schématique et bas, posé contre le mur : il se lit comme un tracé au sol et ne gêne rien.
  const cote = b & 1 ? 1 : b & 4 ? 4 : b & 8 ? 8 : 2, long = cote === 1 || cote === 4;
  const x = cote === 2 ? px + 13 : px + 5, y = cote === 4 ? py + 13 : py + 5, w = long ? 22 : 14, l = long ? 14 : 22;
  if (genre === 1) { // couchette
    ctx.fillStyle = "#3e4c57"; ctx.fillRect(x, y, w, l);
    ctx.fillStyle = "#8795a0"; ctx.fillRect(x + 1, y + 1, long ? 6 : w - 2, long ? l - 2 : 6);
    ctx.fillStyle = "#222b32"; ctx.fillRect(x, y + l - 1, w, 1);
  } else if (genre !== 1 && dessinerPropV170(ctx, genre === 2 ? "prop_terminal" : "prop_casier", px + 16, py + 16, genre === 2 ? 26 : 24)) { // v1.70 : poste de travail, casier
  } else if (genre === 2) { // table et deux tabourets
    ctx.fillStyle = "#4b4a40"; ctx.fillRect(x + 3, y + 3, w - 6, l - 6);
    ctx.fillStyle = "#6a685a"; ctx.fillRect(x + 3, y + 3, w - 6, 1);
    ctx.fillStyle = "#35404a"; ctx.fillRect(x, y + (long ? 5 : 1), 3, 3); ctx.fillRect(x + w - 3, y + l - (long ? 8 : 4), 3, 3);
  } else { // armoire
    const ax = cote === 2 ? px + 19 : cote === 8 ? px + 4 : px + 4, ay = cote === 4 ? py + 19 : cote === 1 ? py + 4 : py + 4, aw = long ? 24 : 9, al = long ? 9 : 24;
    ctx.fillStyle = "#4c5a52"; ctx.fillRect(ax, ay, aw, al);
    ctx.fillStyle = "#26302b"; if (long) { ctx.fillRect(ax + 8, ay, 1, al); ctx.fillRect(ax + 16, ay, 1, al); } else { ctx.fillRect(ax, ay + 8, aw, 1); ctx.fillRect(ax, ay + 16, aw, 1); }
  }
}
function sol(ctx, px, py, x, y, g, b, h, graine) {
  ctx.fillStyle = SOL[g]; ctx.fillRect(px, py, TILE, TILE);
  if (g === 0) { // bloc de vie : dalles et plinthes
    ctx.fillStyle = "#313d47"; ctx.fillRect(px, py, TILE - 1, 1); ctx.fillRect(px, py, 1, TILE - 1);
    ctx.fillStyle = "#1f272e"; ctx.fillRect(px, py + TILE - 1, TILE, 1); ctx.fillRect(px + TILE - 1, py, 1, TILE);
    if (b) { ctx.fillStyle = "#55646d"; for (const cote of [1, 2, 4, 8]) if (b & cote) bande(ctx, px, py, cote, 0, 3); }
  } else if (g === 1) { // extérieur : poussière, cailloux, traces de roues
    ctx.fillStyle = "#4a4336"; ctx.fillRect(px + (h & 31) % 29, py + ((h >>> 5) & 31) % 29, 3, 2);
    ctx.fillStyle = "#2f2a22"; ctx.fillRect(px + ((h >>> 10) & 31) % 29, py + ((h >>> 15) & 31) % 29, 2, 2);
    if (alea(graine, 4099, y) % 6 === 0 && (h >>> 20) % 9) { ctx.fillStyle = "#322d24"; ctx.fillRect(px, py + 8, TILE, 3); ctx.fillRect(px, py + 21, TILE, 3); }
    if ((h >>> 24) % 41 === 0) { ctx.fillStyle = "#57503f"; tache(ctx, px + 16, py + 16, 4); }
  } else if (g === 2) { // dédale industriel : caillebotis, tuyaux le long des murs, marquages
    ctx.fillStyle = "#211e19";
    for (let n = 7; n < TILE; n += 8) ctx.fillRect(px, py + n, TILE, 1);
    ctx.fillRect(px + 15, py, 1, TILE); ctx.fillRect(px + 31, py, 1, TILE);
    for (const cote of [1, 2, 4, 8]) if (b & cote) {
      ctx.fillStyle = cote & 5 ? "#86724a" : "#62717a"; bande(ctx, px, py, cote, 2, 4);
      ctx.fillStyle = "#1a1713"; bande(ctx, px, py, cote, 6, 1);
      ctx.fillStyle = "#b3a27a"; if (cote & 5) ctx.fillRect(px + 13, cote === 1 ? py + 1 : py + TILE - 7, 3, 6); else ctx.fillRect(cote === 8 ? px + 1 : px + TILE - 7, py + 13, 6, 3); // collier
    }
    if (!b && h % 17 === 0) { // marquage de danger
      ctx.fillStyle = "#b8973a"; ctx.fillRect(px + 4, py + 13, 24, 6);
      ctx.fillStyle = "#1a1713"; for (let n = 7; n < 26; n += 7) ctx.fillRect(px + n, py + 13, 3, 6);
    }
  } else if (g === 3) { // ruche : sol irrégulier
    ctx.fillStyle = "#25382f"; tache(ctx, px + 8 + (h & 15), py + 8 + ((h >>> 4) & 15), 4 + ((h >>> 8) & 3));
    ctx.fillStyle = "#121a16"; tache(ctx, px + 7 + ((h >>> 10) & 15), py + 7 + ((h >>> 14) & 15), 3 + ((h >>> 18) & 3));
    if ((h >>> 20) % 5 === 0) { ctx.fillStyle = "#2f463a"; ctx.fillRect(px + ((h >>> 23) & 15), py + 14 + ((h >>> 27) & 7), 12, 2); }
  } else if (g === 5) { // roche à nu : cailloux, fissure en escalier, bloc isolé ; ni dalle ni trace de roue
    ctx.fillStyle = "#3b4043"; ctx.fillRect(px + (h & 31) % 28, py + ((h >>> 5) & 31) % 28, 4, 3); ctx.fillRect(px + ((h >>> 3) & 31) % 29, py + ((h >>> 11) & 31) % 29, 2, 2);
    ctx.fillStyle = "#1e2123"; ctx.fillRect(px + ((h >>> 10) & 31) % 29, py + ((h >>> 15) & 31) % 29, 3, 2);
    if ((h >>> 20) % 4 === 0) { const fx = px + 4 + ((h >>> 22) & 15), fy = py + 5 + ((h >>> 26) & 7); ctx.fillStyle = "#191b1d"; ctx.fillRect(fx, fy, 6, 1); ctx.fillRect(fx + 5, fy + 1, 1, 5); ctx.fillRect(fx + 5, fy + 6, 7, 1); ctx.fillRect(fx + 11, fy + 7, 1, 5); }
    if ((h >>> 24) % 29 === 0) { ctx.fillStyle = "#4b5155"; tache(ctx, px + 16, py + 16, 6); ctx.fillStyle = "#6a7277"; ctx.fillRect(px + 12, py + 11, 6, 2); }
  } else if (g === 6) { // épave : nervures décalées d'une colonne à l'autre, épine centrale, alvéoles rares (BLOCKOUT, forme originale)
    ctx.fillStyle = "#37324a";
    for (let n = (x & 1) ? 5 : 1; n < TILE; n += 8) ctx.fillRect(px + 2, py + n, TILE - 4, 2);
    ctx.fillStyle = "#15121d"; ctx.fillRect(px, py, 1, TILE);
    if (y % 6 === 0) { ctx.fillStyle = "#4d4763"; ctx.fillRect(px, py + 14, TILE, 3); }
    if (!b && h % 23 === 0) { ctx.fillStyle = "#4d4763"; tache(ctx, px + 16, py + 16, 7); ctx.fillStyle = "#15121d"; tache(ctx, px + 16, py + 16, 4); }
  } else if (g === 7) { // pierre des Ingénieurs : grandes dalles de trois cases, joints sombres, rainure gravée rare (BLOCKOUT, forme originale)
    ctx.fillStyle = "#26252c";
    if (x % 3 === 0) ctx.fillRect(px, py, 1, TILE);
    if (y % 3 === 0) ctx.fillRect(px, py, TILE, 1);
    ctx.fillStyle = "#0e0d11";
    if (x % 3 === 2) ctx.fillRect(px + TILE - 2, py, 2, TILE);
    if (y % 3 === 2) ctx.fillRect(px, py + TILE - 2, TILE, 2);
    if (x % 3 === 1 && y % 3 === 1 && !b && alea(graine, x / 3 | 0, 7919 + (y / 3 | 0)) % 5 === 0) { // rainure en équerres autour du centre de la dalle
      ctx.fillStyle = "#121116"; ctx.fillRect(px + 4, py + 4, 10, 2); ctx.fillRect(px + 4, py + 4, 2, 10); ctx.fillRect(px + 18, py + 26, 10, 2); ctx.fillRect(px + 26, py + 18, 2, 10);
      ctx.fillStyle = "#3a3842"; ctx.fillRect(px + 13, py + 13, 6, 6);
    }
    if (b) { ctx.fillStyle = "#121116"; for (const cote of [1, 2, 4, 8]) if (b & cote) bande(ctx, px, py, cote, 0, 3); } // rigole au pied du parement
  } else { // grand hall : grandes dalles, voies et repères au sol
    ctx.fillStyle = "#2c2820";
    if (x % 4 === 3) ctx.fillRect(px + TILE - 1, py, 1, TILE);
    if (y % 4 === 3) ctx.fillRect(px, py + TILE - 1, TILE, 1);
    ctx.fillStyle = "#a88c3c";
    if (x % 8 === 0) ctx.fillRect(px + 14, py + 5, 4, 22);
    if (y % 8 === 0) ctx.fillRect(px + 5, py + 14, 22, 4);
    if (x % 8 === 4 && y % 8 === 4) { ctx.fillStyle = "#56646c"; ctx.fillRect(px + 6, py + 6, 8, 2); ctx.fillRect(px + 6, py + 6, 2, 8); ctx.fillRect(px + 18, py + 24, 8, 2); ctx.fillRect(px + 24, py + 18, 2, 8); }
  }
}
function siegePiloteIllustre(ctx, s, x, y) {
  if (x < 113 || x >= 116 || y < 24 || y >= 27 || s.quartiers?.lieu !== "derelict" ||
      contextProjection(ctx) !== "three-quarter" || !s.terrain?.quartiers?.some(q => q.id === "pilote" && q.ouvert)) return false;
  const entry = individualSpriteForView("prop_space_jockey", "three-quarter");
  return !!entry && !entry.displayOnly && individualSpriteReady(loadIndividualSprite(entry.id));
}

// Une case du terrain d'un plan en quartiers. `defs` : quartiers du plan (id, grammaire, cases).
export function dessinerCaseArt(ctx, s, plan, defs, x, y) {
  const t = decorDuPlan(plan, defs, s.seed), i = y * plan.cols + x, px = x * TILE, py = y * TILE, g = t.gram[i], h = alea(s.seed, x, y);
  if (s.grid[i]) {
    const tx = textureDeCase(s, g); // v1.70 : texture générée si prête, sinon dessin procédural
    if (!tx?.sol || !dessinerTexture(ctx, tx.sol, px, py, tx.voile, t.bords[i] & 15)) sol(ctx, px, py, x, y, g, t.bords[i], h, s.seed);
    drawIndividualFloor(ctx,g,px,py);
    if (g === 3 && h % 19 === 0) dessinerPropV170(ctx, t.bords[i] & 15 ? "ruche_excroissance" : "ruche_flaque", px + 16, py + 16, t.bords[i] & 15 ? 24 : 28); // v1.71 : décor de ruche, rare
    if (t.meuble[i] && !s.quartiers) mobilier(ctx, px, py, t.meuble[i], t.bords[i]);
    if (plan.sasCases?.[i]) { dessinerPropV170(ctx, "prop_grille_sol", px + 16, py + 16, 30); ctx.fillStyle = "#7fe0a030"; ctx.fillRect(px, py, TILE, TILE); }
    return;
  }
  if (plan.base[i]) { // sol du plan muré pour l'instant : quartier fermé, porte scellée
    ctx.fillStyle = "#0c1114"; ctx.fillRect(px, py, TILE, TILE);
    if (plan.sasCases?.[i]) { ctx.fillStyle = "#ffbf43"; for (let b = 0; b < TILE; b += 8) ctx.fillRect(px + b, py, 4, TILE); }
    return;
  }
  if (siegePiloteIllustre(ctx, s, x, y)) {
    // Le PNG du siège remplace visuellement le bloc [113,24,3,3] ; les neuf
    // collisions restent pleines. Le mur de secours demeure tant que le PNG
    // trois quarts n'est pas prêt, et dans les autres vues. La case centrale
    // n'a pas de voisin au sol : sa grammaire déduite ne décrit pas la salle.
    sol(ctx, px, py, x, y, 6, 0, h, s.seed);
    drawIndividualFloor(ctx, 6, px, py);
    return;
  }
  if(!drawIndividualWall(ctx,g,px,py,t.bords[i])&&!(textureDeCase(s,g)?.mur&&dessinerTexture(ctx,textureDeCase(s,g).mur,px,py,.35)))mur(ctx, px, py, g, t.bords[i], h);
}

// Derived face locations are cached by plan, outside simulation/saves. Current
// grid openings and image readiness are still checked on every render, including
// a stationary camera while the floor raster remains cached.
const facesArchitecturales=new WeakMap();
export function facadesDuPlan(plan,defs,graine=0){
  const decor=decorDuPlan(plan,defs,graine),old=facesArchitecturales.get(plan);
  if(old?.decor===decor)return old.faces;
  const faces=[];
  for(let y=0;y<plan.rows-1;y++)for(let x=0;x<plan.cols;x++){
    const i=y*plan.cols+x,g=decor.gram[i];
    if(plan.base[i]||!(decor.bords[i]&4)||(g!==6&&g!==7))continue;
    const subject=g===6?"prop_derelict_wall":x%3===0?"prop_engineer_pillar":"prop_engineer_niche";
    faces.push({x,y,index:i,southIndex:i+plan.cols,subject,depth:(y+1)*TILE});
  }
  facesArchitecturales.set(plan,{decor,faces});return faces;
}

export function dessinerFacadesArt(ctx,s,plan,defs,paintActor,view){
  if(contextProjection(ctx)!=="three-quarter"||!s?.quartiers)return 0;
  const artBySubject=new Map();let count=0;
  for(const face of facadesDuPlan(plan,defs,s.seed)){
    if(s.grid[face.index]||!s.grid[face.southIndex]||siegePiloteIllustre(ctx,s,face.x,face.y))continue;
    if(!artBySubject.has(face.subject))artBySubject.set(face.subject,architectureArtwork(face.subject));
    const art=artBySubject.get(face.subject),x=face.x*TILE;
    if(!art||!architectureInView(art,x,face.depth,view))continue;
    const opacity=architectureOpacity(art,s.p,x,face.depth),draw=()=>drawArchitectureFace(ctx,art,x,face.depth,opacity);
    if(paintActor)paintActor(face.depth,draw);else draw();count++;
  }
  return count;
}

// ---- Libellés du monde et HUD ----------------------------------------------------------------------------
// Fenêtre de la caméra, comme la vue la calcule ; null sans toile réelle (tests, cache de terrain).
export function ecranDe(ctx, s) {
  const W = ctx.canvas?.width, H = ctx.canvas?.height;
  if (!(W > 0 && H > 0) || !s?.p) return null;
  const {COLS, ROWS} = grilleDe(s);
  return {W, H, ox: Math.max(0, Math.min(COLS * TILE - W, s.p.x - W / 2)), oy: Math.max(0, Math.min(ROWS * TILE - H, s.p.y - H / 2))};
}
// Vrai si le rectangle d'écran touche une zone du HUD.
export function sousHud(x, y, w, h, W, H) {
  const [gw, gh] = ART.hudGauche, [dw, dh] = ART.hudDroite;
  return (x < gw && y < gh) || (x + w > W - dw && y < dh) || y + h > H - ART.hudBas;
}
// Ramène un point du monde hors des zones du HUD, avec une marge autour du point. `e` : fenêtre de ecranDe.
export function ramenerHorsHud(e, x, y, marge = 0) {
  if (!e) return {x, y};
  const [gw, gh] = ART.hudGauche, [dw, dh] = ART.hudDroite;
  const sx = Math.max(marge, Math.min(e.W - marge, x - e.ox)); let sy = y - e.oy;
  if (sy + marge > e.H - ART.hudBas) sy = e.H - ART.hudBas - marge;
  else if (sx - marge < gw && sy - marge < gh) sy = gh + marge;
  else if (sx + marge > e.W - dw && sy - marge < dh) sy = dh + marge;
  return {x: sx + e.ox, y: sy + e.oy};
}
const largeurTexte = (ctx, texte, taille) => ctx.measureText?.(texte)?.width ?? texte.length * taille * .6;
// Écrit un libellé en coordonnées du monde, sauf s'il passerait sous le HUD. Renvoie vrai s'il est écrit.
export function libelleMonde(ctx, s, texte, x, y, taille = 11, aligne = "left") {
  ctx.font = "bold " + taille + "px monospace"; ctx.textAlign = aligne;
  const e = ecranDe(ctx, s);
  if (e) {
    const w = largeurTexte(ctx, texte, taille), gx = (aligne === "center" ? x - w / 2 : x) - e.ox;
    if (sousHud(gx, y - taille - e.oy, w, taille + 4, e.W, e.H)) return false;
  }
  ctx.fillText(texte, x, y);
  return true;
}

// ---- Plaque de quartier ----------------------------------------------------------------------------------
// Quartier où se trouve le pilote ; entre deux quartiers (sas, bande de mur), le plus proche.
export function quartierDuPilote(defs, p) {
  const cx = Math.floor(p.x / TILE), cy = Math.floor(p.y / TILE);
  let choix = null, mini = Infinity;
  for (const def of defs ?? []) {
    const [x, y, w, h] = def.cases, d = Math.max(x - cx, cx - (x + w - 1), y - cy, cy - (y + h - 1), 0);
    if (d < mini) { mini = d; choix = def; }
  }
  return choix;
}
// Deux lignes : le nom du quartier, puis le lieu (habillage s'il existe, sinon grammaire) et la mention BLOCKOUT.
export const textePlaqueQuartier = def => def ? [def.nom.toUpperCase(), "QUARTIER · " + nomDuLieuQuartier(def) + " · BLOCKOUT"] : null;
// Coin haut gauche de la plaque, en pixels d'écran : en haut, entre les deux zones hautes du HUD ; si la
// bande est trop étroite, centrée juste sous elles. Jamais dans une zone du HUD.
export function placerPlaqueQuartier(W, H, largeur) {
  const g = ART.hudGauche[0] + ART.plaqueMarge, d = W - ART.hudDroite[0] - ART.plaqueMarge;
  if (d - g >= largeur) return {x: Math.round((g + d - largeur) / 2), y: ART.plaqueHaut};
  return {x: Math.max(0, Math.round((W - largeur) / 2)), y: Math.max(ART.hudGauche[1], ART.hudDroite[1]) + ART.plaqueMarge};
}
// La vue du monde note les quartiers du plan ; la passe d'écran dessine la plaque au-dessus du voile.
const plaques = new WeakMap();
export const noterQuartiers = (s, defs) => { plaques.set(s, defs); };
export function dessinerPlaqueQuartier(ctx, s, W, H) {
  const t = s?.quartiers && s.p ? textePlaqueQuartier(quartierDuPilote(plaques.get(s), s.p)) : null;
  if (!t) return null;
  ctx.save();
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.font = "bold 12px monospace"; const l1 = largeurTexte(ctx, t[0], 12);
  ctx.font = "bold 10px monospace"; const l2 = largeurTexte(ctx, t[1], 10);
  const w = Math.ceil(Math.max(l1, l2)) + 22, h = ART.plaqueHauteur, o = placerPlaqueQuartier(W, H, w);
  ctx.fillStyle = "rgba(8,13,16,.92)"; ctx.fillRect(o.x, o.y, w, h);
  ctx.fillStyle = "#ffcf7a"; ctx.fillRect(o.x, o.y, 3, h);
  ctx.fillStyle = "#f4efd8"; ctx.font = "bold 12px monospace"; ctx.fillText(t[0], o.x + 12, o.y + 14);
  ctx.fillStyle = "#b9cdc7"; ctx.font = "bold 10px monospace"; ctx.fillText(t[1], o.x + 12, o.y + 28);
  ctx.restore();
  return {x: o.x, y: o.y, w, h, texte: t};
}

// ---- Point d'appui : un cadre, un nom, un socle ----------------------------------------------------------
// `visible(a)` : le quartier du point d'appui est ouvert. Le nom n'est pas répété quand un lieu nommé de la
// partie (s.genre2.lieux) le porte déjà au centre de la salle.
export function dessinerAppuis(ctx, s, appuis, visible = () => true) {
  ctx.save();
  for (const a of appuis) {
    if (!visible(a)) continue;
    ctx.strokeStyle = "#7fb8e0"; ctx.lineWidth = 1; ctx.setLineDash([6, 6]);
    ctx.strokeRect(a.x * TILE + 3, a.y * TILE + 3, a.w * TILE - 6, a.h * TILE - 6); ctx.setLineDash([]);
    ctx.fillStyle = "#7fb8e0";
    if (!s.genre2?.lieux?.some(l => l.id === a.id)) libelleMonde(ctx, s, a.nom.toUpperCase(), (a.x + a.w / 2) * TILE, a.y * TILE + 16, 10, "center");
    if (a.socle) {
      const cx = (a.socle[0] + .5) * TILE, cy = (a.socle[1] + .5) * TILE;
      ctx.strokeRect(cx - 12, cy - 12, 24, 24);
      libelleMonde(ctx, s, "SOCLE", cx, cy + 24, 10, "center");
    }
  }
  ctx.restore();
}

// ---- Libellé du geste de terrain -------------------------------------------------------------------------
// r : rectangle de la porte ou de la bouche, en pixels du monde. Le libellé se place du côté opposé au
// joueur : jamais sur lui, jamais sur la jauge de la porte (au-dessus de la case du milieu).
export function placerLibelleGeste(r, p, largeur) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (r.h > r.w) return {x: p.x >= cx ? r.x - 10 - largeur / 2 : r.x + r.w + 10 + largeur / 2, y: cy + 4};
  return {x: cx, y: p.y >= cy ? r.y - 16 : r.y + r.h + 20};
}
export function dessinerLibelleGeste(ctx, s, r, texte, refus = false) {
  ctx.save();
  ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
  const w = largeurTexte(ctx, texte, 10) + 10, o = placerLibelleGeste(r, s.p, w), e = ecranDe(ctx, s);
  if (e) o.x = Math.max(e.ox + 6 + w / 2, Math.min(e.ox + e.W - 6 - w / 2, o.x));
  ctx.fillStyle = "rgba(12,17,20,.88)"; ctx.fillRect(o.x - w / 2, o.y - 11, w, 15);
  ctx.fillStyle = refus ? "#ff8a5c" : "#fff0c8"; ctx.fillRect(o.x - w / 2, o.y - 11, 2, 15);
  ctx.fillText(texte, o.x, o.y);
  ctx.restore();
}

// Habillage (`art`) du quartier où se tient le pilote, d'après les quartiers notés par la vue du monde ; null sinon.
export function habillageDuPilote(s) {
  const defs = plaques.get(s);
  if (!defs) return null;
  const q = quartierDuPilote(defs, s.p), def = typeof q === "number" ? defs[q] : q;
  return def?.art ?? null;
}

// ---- Voile d'un quartier éteint ---------------------------------------------------------------------------
// En coordonnées de l'écran : voile percé d'un disque autour du joueur, puis contour des murs hors du disque
// pour que couloirs et salles restent devinables.
export function dessinerVoile(ctx, s, rayon, opacite, ox, oy, W, H) {
  const x = s.p.x - ox, y = s.p.y - oy;
  ctx.save();
  ctx.fillStyle = "rgba(4,6,8," + opacite + ")";
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(x, y, rayon, 0, Math.PI * 2, true); ctx.fill("evenodd");
  ctx.strokeStyle = "rgba(4,6,8," + (opacite / 2).toFixed(2) + ")"; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(x, y, rayon - 9, 0, Math.PI * 2); ctx.stroke();
  const g = s.grid, C = colonnesDe(g), R = g.length / C;
  const x0 = Math.max(0, Math.floor(ox / TILE)), y0 = Math.max(0, Math.floor(oy / TILE)), x1 = Math.min(C - 1, Math.ceil((ox + W) / TILE)), y1 = Math.min(R - 1, Math.ceil((oy + H) / TILE));
  const loin = (a, b) => Math.hypot(a - x, b - y) > rayon;
  // Dans l'épave (habillage « coque »), le trait de Hadley ne suffit pas : fond et sol sont presque noirs sous le voile.
  const coque = habillageDuPilote(s) === "coque";
  ctx.strokeStyle = coque ? ART.contourCoque : ART.contour; ctx.lineWidth = 2; ctx.beginPath();
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    const v = g[j * C + i], px = (i + 1) * TILE - ox, py = (j + 1) * TILE - oy;
    if (v !== g[j * C + i + 1] && loin(px, py - TILE / 2)) { ctx.moveTo(px, py - TILE); ctx.lineTo(px, py); }
    if (v !== g[(j + 1) * C + i] && loin(px - TILE / 2, py)) { ctx.moveTo(px - TILE, py); ctx.lineTo(px, py); }
  }
  if (coque) { ctx.save(); ctx.strokeStyle = ART.lueurCoque; ctx.lineWidth = 8; ctx.stroke(); ctx.restore(); }
  ctx.stroke();
  ctx.restore();
}

// ---- Bandeau du guide sans itinéraire --------------------------------------------------------------------
// Lecture seule. Sur un plan en quartiers, dit pourquoi : la cible est dans un quartier encore fermé, ou le
// joueur s'est enfermé derrière une porte scellée.
export function libelleSansItineraire(s, cible) {
  const defaut = "Itinéraire indisponible";
  if (!s?.quartiers || !cible) return defaut;
  const C = colonnesDe(s.grid), cx = Math.floor(cible.x / TILE), cy = Math.floor(cible.y / TILE);
  const q = s.terrain?.quartiers?.find(v => cx >= v.cases[0] && cy >= v.cases[1] && cx < v.cases[0] + v.cases[2] && cy < v.cases[1] + v.cases[3]);
  if (q ? !q.ouvert : !s.grid[cy * C + cx]) return (cible === s.exit ? "Extraction" : "Objectif") + " derrière un sas fermé";
  if (s.terrain?.portes?.some(p => p.depuis > 0)) return "Itinéraire coupé par une porte scellée";
  return defaut;
}
