// v1.81 — Niveaux garnis : engins et machines sur les massifs isolés, mobilier au pied des murs, traces au sol.
// Dessin seul, déduit du plan et de la graine : aucune case, aucun état, aucun tirage de partie n'est touché.
// Un massif était déjà plein ; le mobilier est plat contre son mur et ne bloque rien (bible 218). Tracés ORI.
import {alea, decorDuPlan, grammaireArt} from "./quartiers-art-v144.mjs";
import {dessinerPropV170} from "./props-v170.mjs";
import {mele} from "./silhouettes-v176.mjs";

const T = 32, TAU = Math.PI * 2, NOIR = "#05080a", BLANC = "#eef4f5";
const palette = (metal, sombre, clair, accent, tissu) => Object.freeze({metal, sombre, clair, accent, tissu});
export const THEMES = Object.freeze({
  colonie: palette("#6b7274", "#2b3134", "#a4aba8", "#c98a35", "#54656e"), cargo: palette("#837b67", "#35302a", "#c9bfa2", "#d0863a", "#6d5f4b"),
  usine: palette("#6f5b4a", "#2d2521", "#a08a70", "#c46a34", "#5b5348"), labo: palette("#87929a", "#2f383f", "#ccd4d6", "#5fa4c4", "#6f8590"),
  militaire: palette("#5f6750", "#282c25", "#98a083", "#c9a13f", "#4f583f"), expedition: palette("#7b858d", "#2b3238", "#c3cbd0", "#d9a441", "#4d6680")});
const LIEUX = {mission_survival_f79: "cargo", mission_carte_navette: "cargo", mission_survival_f92: "usine", mission_carte_fonderie: "usine", mission_survival_f97: "labo", mission_survival_f24: "labo",
  mission_carte_sulaco: "militaire", mission_carte_betty: "usine", mission_survival_p12: "expedition", mission_survival_c17: "expedition"};
export const themeDe = mission => LIEUX[mission] ?? "colonie";

// ---- Outils de tracé ------------------------------------------------------------------------------------
function outils(c, P, h) {
  const o = {c, P, h, n: k => h >>> k & 7};
  o.r = (x, y, w, l, f) => { c.fillStyle = f; c.fillRect(x, y, w, l); };
  o.trait = (f, e, ...q) => { c.strokeStyle = f; c.lineWidth = e; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.stroke(); };
  o.poly = (f, ...q) => { c.fillStyle = f; c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.closePath(); c.fill(); c.strokeStyle = NOIR; c.lineWidth = .8; c.stroke(); };
  o.degrade = (x0, y0, x1, y1, ...t) => { const g = c.createLinearGradient(x0, y0, x1, y1); t.forEach((v, i) => g.addColorStop(i / (t.length - 1), v)); return g; };
  // Volume vu de haut : dessus éclairé, face basse sombre de `f` px, arêtes claires.
  o.boite = (x, y, w, l, f, t) => {
    o.r(x + 1.5, y + 2, w + 1, l + 1, "#00000066"); o.r(x, y, w, l, NOIR);
    o.r(x + .8, y + .8, w - 1.6, l - f - .8, o.degrade(0, y, 0, y + l - f, mele(t, BLANC, .16), t, mele(t, NOIR, .14)));
    if (f) o.r(x + .8, y + l - f, w - 1.6, f - .8, o.degrade(0, y + l - f, 0, y + l, mele(t, NOIR, .38), mele(t, NOIR, .66)));
    o.r(x + .8, y + .8, w - 1.6, .9, mele(t, BLANC, .42)); if (f) o.r(x + .8, y + l - f - .5, w - 1.6, .9, mele(t, BLANC, .3));
  };
  o.tube = (x, y, w, l, t, debout) => { o.r(x + 1.5, y + 1.5, w, l, "#00000066"); o.r(x, y, w, l, NOIR); const g = [mele(t, NOIR, .5), mele(t, BLANC, .34), t, mele(t, NOIR, .62)]; o.r(x + .6, y + .6, w - 1.2, l - 1.2, debout ? o.degrade(x, 0, x + w, 0, ...g) : o.degrade(0, y, 0, y + l, ...g)); };
  o.rond = (x, y, r, t, bord = NOIR) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = o.degrade(x - r, y - r, x + r, y + r, mele(t, BLANC, .3), t, mele(t, NOIR, .4)); c.fill(); c.strokeStyle = bord; c.lineWidth = .9; c.stroke(); };
  o.anneau = (x, y, r, t, e = 1) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = t; c.lineWidth = e; c.stroke(); };
  o.voyant = (x, y, t) => { o.rond(x, y, 2.4, mele(t, NOIR, .72), "#00000000"); o.r(x - .8, y - .8, 1.6, 1.6, mele(t, BLANC, .3)); };
  o.ecran = (x, y, w, l, t = "#5fbf8a") => { o.r(x, y, w, l, NOIR); o.r(x + .7, y + .7, w - 1.4, l - 1.4, mele(t, NOIR, .72)); for (let i = 0; i < Math.floor(l / 2.2); i++) o.r(x + 1.6, y + 1.7 + i * 2.1, (w - 3.4) * (.4 + (h >>> i & 3) * .2), .8, t); };
  o.danger = (x, y, w, l) => { o.r(x, y, w, l, "#c9a13f"); for (let k = 0; k < w - 2; k += 6) o.r(x + k, y, 3, l, "#17191a"); };
  o.fentes = (x, y, w, n, pas = 2.4) => { for (let i = 0; i < n; i++) o.r(x, y + i * pas, w, 1, "#0a0d0f"); };
  o.rouille = (x, y, w, l) => { for (let i = 0; i < 5; i++) o.r(x + (h >>> i * 3 & 31) / 31 * (w - 4), y + (h >>> i * 4 & 15) / 15 * (l - 3), 2 + (h >>> i & 3), 1.4, "#6b3f2466"); };
  return o;
}

// ---- Volumes posés sur un massif plein : (o, W, H) en px, coin haut gauche à l'origine ------------------
const TEINTES = ["#7a4636", "#4d6170", "#5f6a4c", "#8a7340", "#6d6f70"];
const machine = (o, W, H, t = o.P.metal) => o.boite(1, 1, W - 2, H - 2, 11, t);
export const VOLUMES = Object.freeze({
  conteneur(o, W, H) { // tôle nervurée, portes, numéro au pochoir
    const t = TEINTES[o.h % 5], long = W >= H; o.boite(1, 1, W - 2, H - 2, 12, t);
    if (long) for (let x = 6; x < W - 5; x += 5) o.r(x, 4, 1.6, H - 17, mele(t, NOIR, .32)); else for (let y = 6; y < H - 17; y += 5) o.r(4, y, W - 8, 1.6, mele(t, NOIR, .32));
    for (const x of [2, W - 7]) for (const y of [2, H - 18]) o.r(x, y, 5, 5, mele(t, NOIR, .55));
    o.r(W / 2 - .6, H - 12, 1.2, 10, NOIR); for (const x of [W * .3, W * .7]) { o.r(x, H - 12, 1.4, 10, mele(t, BLANC, .35)); o.r(x - 2, H - 7, 5, 1.4, "#0a0d0f"); }
    o.r(W / 2 - 13, H * .36 - 5, 26, 10, mele(t, NOIR, .25)); for (let i = 0; i < 4; i++) o.r(W / 2 - 10 + i * 5.4, H * .36 - 3, 3.4, 1 + (o.h >>> i & 1) * 5, mele(t, BLANC, .6)); o.rouille(4, 6, W - 8, H - 20);
  },
  caisses(o, W, H) { // pile sur palette, sanglée
    o.r(2, 2, W - 4, H - 3, "#3b3023"); for (let x = 4; x < W - 4; x += 8) o.r(x, 2, 5, H - 4, "#5b4a34");
    const nx = Math.max(1, Math.round(W / 34)), ny = Math.max(1, Math.round(H / 32)), w = (W - 6) / nx, l = (H - 6) / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = o.h >>> (i * 3 + j * 5) % 24 & 7, t = v < 3 ? o.P.tissu : v < 6 ? o.P.metal : "#7d6a49", d = v % 3; o.boite(3 + i * w + d * .7, 3 + j * l, w - 2 - d, l - 1, 8, t); o.r(3 + i * w + w * .28, 3 + j * l, 2, l - 2, "#15191bb0"); o.r(3 + i * w + w * .68, 3 + j * l, 2, l - 2, "#15191bb0"); if (v & 1) o.r(3 + i * w + w * .4, 6 + j * l, 7, 4, mele(t, BLANC, .55)); }
  },
  cuve(o, W, H) { // réservoir vertical, trappe, jauge
    const r = Math.min(W, H) / 2 - 3, x = W / 2, y = H / 2; o.r(2, 2, W - 4, H - 4, "#15191b"); o.danger(3, H - 7, W - 6, 4);
    o.rond(x + 2, y + 2, r, "#0a0d0f"); o.rond(x, y - 1, r, o.P.metal); o.anneau(x, y - 1, r * .8, mele(o.P.metal, NOIR, .4), 1.4); o.rond(x, y - 1, r * .42, o.P.clair); for (let i = 0; i < 8; i++) o.r(x + Math.cos(i * TAU / 8) * r * .9 - .8, y - 1 + Math.sin(i * TAU / 8) * r * .9 - .8, 1.8, 1.8, NOIR); o.trait(NOIR, 2, x - r * .25, y - 1, x + r * .25, y - 1);
    o.tube(x + r * .5, 2, 6, r * .8, o.P.accent, true); o.voyant(x - r * .62, y + r * .3, "#e0b050");
  },
  citerne(o, W, H) { // réservoir couché sur berceaux
    const long = W >= H; o.r(2, 3, W - 4, H - 5, "#171b1d");
    if (long) { for (const x of [W * .2, W * .72]) o.r(x, 2, 7, H - 4, mele(o.P.sombre, BLANC, .1)); o.tube(4, 5, W - 8, H - 13, o.P.clair); for (let x = 14; x < W - 10; x += 18) o.r(x, 5, 1.4, H - 13, "#0a0d0f80"); o.rond(W / 2, H * .36, 5, o.P.metal); o.danger(W * .3, H - 14, W * .4, 3.4); }
    else { for (const y of [H * .2, H * .7]) o.r(2, y, W - 4, 7, mele(o.P.sombre, BLANC, .1)); o.tube(5, 4, W - 10, H - 9, o.P.clair, true); for (let y = 14; y < H - 10; y += 18) o.r(5, y, W - 10, 1.4, "#0a0d0f80"); o.rond(W * .45, H / 2, 5, o.P.metal); }
    o.rouille(6, 8, W - 12, H - 20);
  },
  turbine(o, W, H) { // carter, rotor, tableau
    machine(o, W, H); const r = Math.min(W, H - 12) * .36, x = W >= H ? W * .34 : W / 2, y = W >= H ? (H - 11) / 2 : H * .32;
    o.rond(x, y, r + 3, o.P.sombre); o.rond(x, y, r, "#1a1f22"); for (let i = 0; i < 9; i++) o.trait(mele(o.P.metal, BLANC, .15), r * .16, x + Math.cos(i * TAU / 9) * r * .3, y + Math.sin(i * TAU / 9) * r * .3, x + Math.cos(i * TAU / 9 + .5) * r * .86, y + Math.sin(i * TAU / 9 + .5) * r * .86); o.rond(x, y, r * .28, o.P.accent);
    if (W >= H) { o.fentes(W * .68, 7, W * .24, Math.floor((H - 24) / 2.4)); } else o.fentes(8, H * .62, W - 16, Math.floor((H * .38 - 18) / 2.4));
    o.ecran(W * .62, H - 10, 13, 7); o.voyant(W * .3, H - 6, "#d2694a"); o.danger(5, H - 3.6, W * .2, 2.4);
  },
  echangeur(o, W, H) { // faisceau de tuyaux, vannes
    o.r(1, 1, W - 2, H - 2, "#101416"); const long = W >= H, n = Math.floor(((long ? H : W) - 8) / 10);
    for (let i = 0; i < n; i++) { const t = [o.P.metal, o.P.clair, o.P.accent, o.P.sombre][(i + o.n(3)) % 4]; long ? o.tube(2, 4 + i * 10, W - 4, 8, t) : o.tube(4 + i * 10, 2, 8, H - 4, t, true); }
    for (let k = 0; k < 3; k++) { const a = (k + .5) / 3; long ? o.r(W * a - 2, 2, 5, H - 4, mele(o.P.sombre, BLANC, .16)) : o.r(2, H * a - 2, W - 4, 5, mele(o.P.sombre, BLANC, .16)); }
    const x = long ? W * .34 : W / 2, y = long ? H / 2 : H * .34; o.anneau(x, y, 7, "#a3372c", 2.4); o.trait("#a3372c", 1.6, x - 6, y, x + 6, y); o.trait("#a3372c", 1.6, x, y - 6, x, y + 6);
  },
  armoires(o, W, H) { // baies électriques
    const n = Math.max(1, Math.round(W / 24)), w = (W - 2) / n; for (let i = 0; i < n; i++) { const x = 1 + i * w; o.boite(x, 1, w - 1, H - 2, 15, i % 2 ? o.P.metal : mele(o.P.metal, NOIR, .15)); o.fentes(x + 4, 5, w - 9, Math.min(12, Math.floor((H - 26) / 2.6)), 2.6); o.r(x + w - 6, H - 12, 1.4, 6, BLANC); o.voyant(x + 5, H - 11, i + o.h & 1 ? "#6fe0a0" : "#e0b050"); o.r(x + 3.5, H - 7, w - 13, 3, "#0a0d0f"); }
  },
  engin(o, W, H) { // porteur à chenilles : châssis, cabine, plateau
    const c = o.c, long = W >= H; c.save(); if (!long) { c.translate(W, 0); c.rotate(Math.PI / 2); [W, H] = [H, W]; } const t = o.P.accent;
    for (const y of [2, H - 15]) { o.r(2, y, W - 4, 13, "#0d1012"); for (let x = 4; x < W - 6; x += 5) o.r(x, y + 1, 3, 11, "#33393c"); }
    o.boite(7, 9, W - 14, H - 19, 5, mele(o.P.metal, t, .35)); o.boite(W * .62, 7, W * .3, H - 15, 5, t); o.poly("#1d2c33", W * .8, 11, W * .89, 13, W * .89, H - 17, W * .8, H - 14); o.trait("#7fb0c070", 1, W * .83, 13, W * .83, H - 17);
    o.boite(11, 12, W * .44, H - 26, 4, mele(o.P.sombre, BLANC, .12)); for (let x = 15; x < W * .5; x += 8) o.r(x, 13, 1.2, H - 31, "#0a0d0f"); o.danger(8, 9.5, W * .14, 3); for (const y of [12, H - 19]) o.r(W - 8, y, 3, 5, "#ffeec0"); c.restore();
  },
  pilier(o, W, H) { machine(o, W, H, mele(o.P.metal, NOIR, .1)); const e = Math.min(W, H) * .2; o.r(e, e, W - 2 * e, H - 2 * e - 9, mele(o.P.metal, NOIR, .35)); o.tube(W * .5 - 3, 3, 6, H - 14, o.P.sombre, true); o.danger(3, H - 7, W - 6, 4); },
  rocher(o, W, H) { // bloc à facettes
    const q = [], n = 10, k = i => (.93 + (o.h >>> i * 2 & 3) * .025) / Math.max(Math.abs(Math.cos(i * TAU / n)), Math.abs(Math.sin(i * TAU / n))) ** .8, // presque carré : le bloc plein se lit en entier
      pt = (i, f) => [W / 2 + Math.cos(i * TAU / n) * W * .5 * k(i) * f, H / 2 + Math.sin(i * TAU / n) * H * .5 * k(i) * f], t = "#555b5e";
    for (let i = 0; i < n; i++) q.push(...pt(i, 1)); o.r(0, 0, W, H, "#2b3037"); o.poly(mele(t, NOIR, .45), ...q);
    for (let i = 0; i < n; i++) o.poly(mele(t, i > 5 ? BLANC : NOIR, i > 5 ? .1 + (i - 5) * .05 : .12 + i * .05), ...pt(i, .97), ...pt(i + 1 === n ? 0 : i + 1, .97), ...pt(i + 1 === n ? 0 : i + 1, .55), ...pt(i, .55));
    const s = []; for (let i = 0; i < n; i++) s.push(...pt(i, .55)); o.poly(mele(t, BLANC, .2), ...s); o.trait("#1b1f21", 1, W * .4, H * .4, W * .52, H * .55, W * .48, H * .66);
  },
  stele(o, W, H) { // bloc taillé des Ingénieurs : cannelures, sillons concentriques
    const t = "#45444d"; o.boite(1, 1, W - 2, H - 2, 13, t); for (let x = 5; x < W - 4; x += 5) o.r(x, H - 13, 1.6, 11, "#131217"); const x = W / 2, y = (H - 12) / 2, r = Math.min(W, H - 14) * .4;
    for (const f of [1, .74, .46]) { o.anneau(x, y, r * f, "#17161b", 2.2); o.anneau(x + .7, y + .8, r * f, "#77747f88", .8); } o.rond(x, y, r * .2, "#232228"); for (let i = 0; i < 6; i++) o.trait("#17161b", 1.6, x + Math.cos(i * TAU / 6) * r * .78, y + Math.sin(i * TAU / 6) * r * .78, x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * r);
  },
  resine(o, W, H) { // colonne sécrétée
    o.r(0, 0, W, H, "#0c1210"); const t = "#33443b"; for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + o.n(2) * .2; o.trait(mele(t, NOIR, .3), Math.min(W, H) * .16, W / 2, H / 2, W / 2 + Math.cos(a) * W * .42, H / 2 + Math.sin(a) * H * .42); o.trait(mele(t, BLANC, .16), 1.4, W / 2 + Math.cos(a) * 3, H / 2 + Math.sin(a) * 3, W / 2 + Math.cos(a) * W * .4, H / 2 + Math.sin(a) * H * .4); } o.rond(W / 2, H / 2, Math.min(W, H) * .26, t); o.anneau(W / 2, H / 2, Math.min(W, H) * .15, "#0c1210", 1.4);
  }
});

// ---- Mobilier au pied d'un mur : x de −l/2 à l/2, mur en y = 0, saillie d ≤ 22 px ------------------------
const M = (l, d, tracer) => Object.freeze({l, d, tracer});
export const MOBILIER = Object.freeze({
  lit: M(42, 18, o => { o.boite(-21, 0, 42, 18, 3, o.P.sombre); o.r(-18, 2.5, 37, 11, o.P.tissu); o.r(-18, 2.5, 9, 11, "#c9ccc4"); o.r(-7, 2.5, 2, 11, mele(o.P.tissu, BLANC, .3)); o.trait(mele(o.P.tissu, NOIR, .35), 1, 0, 4, 8, 8, 16, 5); }),
  couchette: M(44, 20, o => { o.boite(-22, 0, 44, 20, 4, mele(o.P.metal, NOIR, .2)); o.r(-19, 3, 38, 11, "#5a4f42"); o.r(-19, 3, 8, 11, "#9b9282"); for (const x of [-21, 19]) o.r(x, 0, 2, 20, o.P.clair); o.trait("#0a0d0f", .8, -8, 6, 12, 7); }),
  casier: M(28, 14, (o, c) => { if (dessinerPropV170(c, "prop_casier", 0, 8, 24)) return; o.boite(-14, 0, 28, 14, 7, o.P.metal); for (const x of [-5, 4]) o.r(x, 0, 1, 13, NOIR); for (const x of [-11, -2, 7]) { o.fentes(x, 8.5, 4, 2, 2); o.r(x + 4, 9, 1, 3, BLANC); } }),
  poste: M(30, 18, (o, c) => { if (dessinerPropV170(c, "prop_terminal", 0, 9, 26)) return; o.boite(-15, 0, 30, 14, 5, o.P.metal); o.ecran(-10, 1.5, 14, 7); o.r(-9, 10, 14, 2, o.P.clair); }),
  pupitre: M(56, 17, o => { o.boite(-28, 0, 56, 16, 5, o.P.metal); for (let i = 0; i < 4; i++) o.ecran(-26 + i * 13.4, 1.4, 11, 6, i === o.h % 4 ? o.P.accent : "#5fbf8a"); for (let i = 0; i < 12; i++) o.r(-24 + i * 4.2, 9, 2, 1.4, i % 5 ? o.P.clair : "#d2694a"); }),
  baie: M(30, 15, o => { o.boite(-15, 0, 30, 15, 9, mele(o.P.metal, NOIR, .3)); for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) o.r(-12 + i * 9, 7 + j * 1.5, 5, .8, (o.h >>> i + j & 1) ? "#6fe0a0" : "#2f4a3c"); }),
  chaise: M(14, 15, o => { o.boite(-6, 3, 12, 10, 3, o.P.tissu); o.r(-6, 2, 12, 3, mele(o.P.tissu, NOIR, .3)); }),
  table: M(40, 20, o => { for (const x of [-15, 0, 15]) o.rond(x, 18, 3, o.P.sombre); o.boite(-20, 1, 40, 14, 3, mele(o.P.clair, NOIR, .22)); o.rond(-10, 6, 2.6, BLANC); o.r(2, 4, 7, 4, o.P.accent); o.rond(14, 7, 1.6, "#5a6d78"); }),
  cuisine: M(52, 17, o => { o.boite(-26, 0, 52, 17, 6, o.P.clair); for (const x of [-18, -8]) o.anneau(x, 5.5, 3.4, "#20262a", 1.6); o.r(2, 2, 11, 7, "#3a4348"); o.r(3, 3, 9, 5, "#59656b"); o.trait(BLANC, 1.2, 7, 1, 7, 5); o.r(17, 2.5, 6, 6, "#7a4a35"); for (let x = -22; x < 24; x += 12) o.r(x, 13, 7, 1, "#20262a"); }),
  distributeur: M(24, 15, o => { o.boite(-12, 0, 24, 15, 9, mele(o.P.accent, NOIR, .25)); o.r(-9, 7, 11, 6, "#1a2a30"); for (let i = 0; i < 6; i++) o.r(-8 + i % 3 * 3.4, 8 + (i / 3 | 0) * 2.4, 2, 1.6, ["#c98a35", "#6f9cb0", "#a3372c"][i % 3]); o.voyant(7, 9, "#6fe0a0"); }),
  frigo: M(22, 16, o => { o.boite(-11, 0, 22, 16, 9, o.P.clair); o.r(-.5, 7, 1, 8, NOIR); o.r(2, 9, 1.2, 4, o.P.sombre); o.r(-8, 9, 4, 3, o.P.accent); }),
  litMedical: M(46, 19, o => { o.boite(-20, 1, 40, 17, 3, "#b9c2c2"); o.r(-17, 3.5, 33, 11, "#dfe6e4"); o.r(-17, 3.5, 8, 11, BLANC); o.r(-4, 3.5, 16, 11, "#7fa6ae"); o.trait("#9fb0b5", 1.4, 21, 2, 21, 14); o.rond(21, 2, 2, "#c7e0e4"); }),
  pharmacie: M(30, 13, o => { o.boite(-15, 0, 30, 13, 8, "#c4ccc9"); o.r(-13, 6, 26, 5, "#33454b"); for (let i = 0; i < 7; i++) o.r(-12 + i * 3.6, 7, 2, 3.4, ["#d9dfd9", "#8fb968", "#c98a35", "#6f9cb0"][(i + o.h) % 4]); o.r(-2, 1.6, 4, 1.4, "#b23a34"); o.r(-.7, .4, 1.4, 4, "#b23a34"); }),
  scanner: M(40, 22, o => { o.boite(-18, 4, 36, 14, 4, "#aeb8ba"); o.r(-15, 6.5, 30, 7, "#5f7f88"); o.trait("#dfe6e4", 5, -2, 1, -2, 21); o.trait("#6f8f98", 1.4, -2, 2, -2, 20); o.voyant(12, 16.5, "#5fa4c4"); }),
  paillasse: M(54, 17, o => { o.boite(-27, 0, 54, 17, 6, "#aeb9ba"); o.rond(-19, 5, 3, "#6fae9a"); o.rond(-12, 5, 2.2, "#c98a35"); o.boite(-5, 1.5, 9, 8, 2, "#3a4449"); o.trait(BLANC, 1.2, -1, 2, 2, 7); o.ecran(9, 1.5, 14, 7, "#5fa4c4"); }),
  specimen: M(22, 22, o => { o.boite(-11, 0, 22, 22, 4, o.P.sombre); o.rond(0, 9, 8, "#4f8f86"); o.rond(0, 9, 6.4, "#6fb8a6", "#2f5f58"); o.trait("#c9d8b0", 2, -2, 6, 1, 9, -1, 12); o.r(-4, 4, 2, 5, "#e6fff880"); }),
  etagere: M(46, 13, o => { o.boite(-23, 0, 46, 13, 4, mele(o.P.metal, NOIR, .3)); for (let i = 0; i < 5; i++) { const v = o.h >>> i * 2 & 3; o.boite(-21 + i * 8.6, 1.4, 7, 6 + (v & 1), 2, [o.P.tissu, "#7d6a49", o.P.accent, o.P.clair][v]); } }),
  ratelier: M(48, 12, o => { o.boite(-24, 0, 48, 12, 4, o.P.sombre); for (let i = 0; i < 6; i++) { const x = -20 + i * 7.6; if (i === o.h % 6) continue; o.trait("#0a0d0f", 3, x, 2, x, 9.5); o.trait(mele(o.P.metal, BLANC, .15), 1.2, x, 1.5, x, 6); o.r(x - 1.6, 6, 3, 2.6, "#4f5a3c"); } }),
  munitions: M(36, 16, o => { for (const [x, y, t] of [[-18, 1, "#565f44"], [-1, 0, "#4a523c"], [-10, 5, "#626b4c"]]) { o.boite(x, y, 17, 10, 4, t); o.r(x + 3, y + 2, 6, 1.4, "#c9a13f"); } }),
  caissonSommeil: M(24, 22, o => { o.boite(-11, 0, 22, 22, 4, "#c3cac8"); o.r(-7.5, 2.5, 15, 14, "#1f3a44"); o.r(-6, 4, 12, 11, "#3f6f7c"); o.trait("#c9f0f080", 1.2, -4, 5, -4, 13); o.rond(0, 7, 2.6, "#8a9a94"); o.voyant(7, 19, "#6fe0a0"); }),
  siege: M(20, 21, o => { o.boite(-9, 5, 18, 15, 4, o.P.tissu); o.r(-9, 3, 18, 4, mele(o.P.tissu, NOIR, .35)); for (const x of [-10, 8]) o.r(x, 7, 2.4, 11, o.P.metal); o.trait("#c9a13f", 1.4, -5, 7, 4, 17); }),
  lavabos: M(44, 14, o => { o.boite(-22, 0, 44, 14, 4, "#a9b3b2"); for (const x of [-14, 0, 14]) { o.rond(x, 6, 4, "#dfe6e4"); o.rond(x, 6, 1, "#3a4348"); o.trait("#7d888a", 1.6, x, .8, x, 4); } }),
  douche: M(26, 20, o => { o.r(-13, 0, 26, 20, "#68757a"); for (let i = 0; i < 5; i++) o.r(-13, i * 4, 26, .8, "#465055"); o.rond(0, 10, 3, "#262d30"); o.trait(BLANC, 1.6, -13, 0, -13, 20); o.rond(7, 3, 2.4, "#b4bebf"); }),
  bureau: M(38, 19, o => { o.rond(4, 17, 3.6, o.P.tissu); o.boite(-19, 0, 38, 14, 4, "#7a6a50"); o.ecran(-14, 1.4, 12, 6.4, "#7fb0e0"); o.r(2, 3, 6, 5, BLANC); o.r(4, 2, 6, 5, "#d9d4c0"); o.rond(14, 5, 1.8, o.P.accent); }),
  classeurs: M(28, 14, o => { for (const x of [-14, 0]) { o.boite(x, 0, 14, 14, 8, mele(o.P.metal, BLANC, .06)); for (const y of [8, 11]) o.r(x + 4, y, 6, 1, NOIR); } }),
  canape: M(42, 18, o => { o.boite(-21, 0, 42, 18, 4, o.P.tissu); o.r(-19, 1, 38, 4, mele(o.P.tissu, BLANC, .14)); for (const x of [-7, 6]) o.r(x, 5, 1, 8, mele(o.P.tissu, NOIR, .5)); }),
  jeu: M(30, 20, o => { o.boite(-15, 0, 30, 19, 4, "#3a4a40"); o.r(-12, 2, 24, 11, "#4f7a5f"); o.r(-.5, 2, 1, 11, BLANC); o.rond(-6, 6, 1.4, "#c98a35"); o.rond(5, 9, 1.4, BLANC); }),
  plante: M(18, 18, o => { o.rond(0, 9, 5.6, "#6d5038"); for (let i = 0; i < 7; i++) o.trait(i & 1 ? "#5f8a4a" : "#476b3a", 2.4, 0, 9, Math.cos(i * .9) * 8, 9 + Math.sin(i * .9) * 7.6); }),
  etabli: M(50, 17, o => { o.boite(-25, 0, 50, 17, 5, "#6b5a42"); o.boite(-22, 2, 8, 7, 2, o.P.metal); o.trait("#aab4b8", 1.6, -9, 3, -1, 8); o.trait(o.P.accent, 2, 4, 8, 11, 4); o.r(14, 2.4, 8, 6, "#a3372c"); o.r(16, 3, 4, 1.2, BLANC); }),
  barils: M(34, 19, o => { [[-10, 7], [2, 6], [11, 10]].forEach(([x, y], i) => { const t = [o.P.accent, o.P.metal, "#5b6b52"][(i + o.h) % 3]; o.rond(x + 1.5, y + 2, 6.4, "#0a0d0f"); o.rond(x, y, 6.4, t); o.anneau(x, y, 4.6, mele(t, NOIR, .4)); o.rond(x + 2, y - 2, 1.1, NOIR); }); }),
  bouteilles: M(28, 13, o => { for (let i = 0; i < 4; i++) { const x = -10 + i * 6.8, t = ["#7a8a92", "#a3372c", "#c9ccc4"][(i + o.h) % 3]; o.rond(x, 6, 3.8, t); o.rond(x, 6, 1.3, "#1a1f22"); } o.trait("#c9a13f", 1.4, -14, 8.5, 14, 8.5); }),
  extincteur: M(12, 11, o => { o.r(-5, 0, 10, 3, "#d9dfd9"); o.rond(0, 5.4, 3.6, "#b23a34"); o.trait(NOIR, 1.4, 0, 5, 3.5, 2.4); }),
  tableau: M(26, 9, o => { o.boite(-13, 0, 26, 9, 5, o.P.metal); o.voyant(-8, 6, "#d2694a"); o.voyant(-3, 6, "#6fe0a0"); o.r(3, 4.5, 6, 3, "#c9a13f"); o.trait("#0a0d0f", 1.6, 13, 3, 16, 3, 16, 8); }),
  compresseur: M(36, 18, o => { o.tube(-18, 2, 26, 12, o.P.accent); o.boite(6, 1, 12, 15, 5, o.P.sombre); o.fentes(8, 3, 8, 3); o.rond(-5, 8, 2.6, BLANC); o.trait("#a3372c", 1, -5, 8, -3.6, 6.6); }),
  tuyaux: M(56, 12, o => { o.tube(-28, 1, 56, 4.6, o.P.clair); o.tube(-28, 6, 56, 3.8, o.P.accent); for (const x of [-18, 0, 18]) o.r(x, 0, 2.6, 11, o.P.sombre); o.anneau(9, 5, 4, "#a3372c", 1.8); }),
  cartons: M(34, 17, o => { o.boite(-17, 1, 16, 14, 5, "#8a744f"); o.boite(1, 0, 14, 12, 4, "#7d6847"); o.r(-10, 1, 2, 9, "#c9b98a"); o.r(7, 0, 2, 8, "#c9b98a"); }),
  poubelle: M(16, 13, o => { o.boite(-7, 0, 14, 13, 5, "#4a5552"); o.r(-5, 2, 10, 3, "#0a0d0f"); o.r(3, 3, 5, 2, "#b9b29a"); }),
  echelle: M(20, 13, o => { for (const x of [-7, 6]) o.r(x, 0, 2, 13, o.P.clair); for (let y = 1; y < 13; y += 3) o.r(-7, y, 15, 1.4, o.P.metal); }),
  moules: M(44, 18, o => { for (const x of [-20, -5, 10]) { o.boite(x, 1, 13, 16, 4, "#4b4744"); o.r(x + 2.4, 3.4, 8, 8, x === -5 ? "#d2694a" : "#26211f"); if (x === -5) o.r(x + 4, 5, 5, 4, "#ffb060"); } }),
  gravats: M(38, 16, o => { for (let i = 0; i < 9; i++) { const x = -15 + (o.h >>> i & 15) * 2, y = 2 + (o.h >>> i * 2 & 7) * 1.3, r = 2 + (o.h >>> i & 3); o.poly(mele("#5d6265", i & 1 ? NOIR : BLANC, .14), x - r, y, x, y - r, x + r, y - .4, x + r * .5, y + r); } }),
  oeuf: M(20, 19, o => { o.rond(1.5, 11, 8, "#0a0f0d"); o.rond(0, 9.6, 7.4, "#6b6a4c"); o.trait("#2a2c20", 1.4, -4, 9.6, 4, 9.6); o.trait("#2a2c20", 1.4, 0, 5.6, 0, 13.6); o.rond(0, 9.6, 1.6, "#a98a74"); for (const [x, y] of [[-7, 15], [7, 15]]) o.trait("#3b4a40", 2, x * .6, 13, x, y + 1); }),
  cocon: M(28, 22, o => { o.poly("#26332c", -13, 0, 13, 0, 10, 14, 4, 21, -5, 20, -11, 12); for (let i = 0; i < 6; i++) o.trait(i & 1 ? "#465a4e" : "#17201b", 1.8, -11 + i * 4.4, 0, -6 + i * 2.6, 19); o.rond(0, 6, 3.6, "#8a7a68"); o.trait("#8a7a68", 3, 0, 10, 0, 15); o.trait("#3b4d43", 2, -8, 9, 8, 12); }),
  nervures: M(48, 13, o => { for (let i = 0; i < 7; i++) { const x = -21 + i * 7; o.trait("#101714", 5, x, 0, x + 2, 11); o.trait("#3f5247", 3, x, 0, x + 2, 10); o.trait("#6b8274", .8, x - .6, 1, x + 1, 8); } }),
  urnes: M(40, 18, o => { for (const x of [-13, 0, 13]) { o.rond(x + 1, 10, 6, "#0a0a0c"); o.rond(x, 8.6, 5.8, "#4a4c4a"); o.anneau(x, 8.6, 3.6, "#1b1c1c", 1.4); o.rond(x, 8.6, 1.4, x === 0 && o.h & 1 ? "#0a0a0a" : "#77797a"); } }),
  console_pierre: M(44, 16, o => { o.boite(-22, 0, 44, 16, 6, "#45444d"); for (let i = 0; i < 5; i++) o.rond(-16 + i * 8, 5, 2.2, i === o.h % 5 ? "#6fb8a6" : "#26252b"); o.trait("#17161b", 1.2, -19, 8.6, 19, 8.6); }),
  membrure: M(40, 16, o => { for (const x of [-15, -5, 5, 15]) { o.trait("#0f0d15", 7, x, 0, x * 1.1, 13); o.trait("#4f4a60", 4.6, x, 0, x * 1.1, 12); o.trait("#8a84a0", 1, x - 1, 1, x * 1.1 - 1, 10); } })
});

// ---- Traces au sol : à plat, centrées ------------------------------------------------------------------
export const TRACES = Object.freeze({
  cable: o => { o.trait("#0a0d0f", 3, -22, 4, -10, -6, 2, 5, 12, -3, 22, 2); o.trait("#39434a", 1.2, -22, 3.4, -10, -6.6, 2, 4.4, 12, -3.6, 22, 1.4); },
  rouleau: o => { for (const r of [9, 6.6, 4.2]) { o.anneau(0, 0, r, "#0a0d0f", 2.4); o.anneau(-.4, -.5, r, "#5a4a34", 1.2); } o.trait("#5a4a34", 1.4, 9, 0, 17, 5); },
  papiers: o => { for (let i = 0; i < 4; i++) { const c = o.c; c.save(); c.translate(-10 + i * 7, (o.h >>> i * 3 & 7) - 4); c.rotate((o.h >>> i * 2 & 7) * .4); o.r(-3, -4, 6, 8, "#b9b8a8"); for (let k = -2; k < 3; k += 1.6) o.r(-2, k, 3.6, .5, "#55605f"); c.restore(); } },
  huile: o => { for (let i = 0; i < 5; i++) { o.c.beginPath(); o.c.ellipse((o.h >>> i & 7) - 4 + i * 2 - 4, (o.h >>> i * 2 & 7) - 4, 5 + i, 3 + i * .7, 0, 0, TAU); o.c.fillStyle = "#07090b9a"; o.c.fill(); } o.trait("#6f8a9a40", 1.2, -6, -2, 3, -4); },
  grille: o => { o.r(-14, -14, 28, 28, "#0a0d0f"); for (let i = 0; i < 7; i++) o.r(-12.5, -12.5 + i * 3.7, 25, 1.6, mele(o.P.metal, NOIR, .3)); for (const x of [-13, 11]) for (const y of [-13, 11]) o.r(x, y, 2, 2, o.P.clair); },
  douilles: o => { for (let i = 0; i < 11; i++) { const x = (o.h >>> i & 31) - 15, y = (o.h >>> i * 2 & 15) - 8; o.r(x, y, i & 1 ? 2.8 : 1.2, i & 1 ? 1.2 : 2.8, "#a88c4a"); } },
  acide: o => { o.c.beginPath(); o.c.ellipse(0, 0, 13, 9, 0, 0, TAU); o.c.fillStyle = "#1a1f10b0"; o.c.fill(); for (const [x, y, r] of [[-3, 0, 5], [4, 2, 3.6], [1, -4, 3], [10, -3, 1.6], [-11, 4, 1.8]]) { o.rond(x, y, r, "#07090a", "#6f7a3a"); } },
  trainee: o => { for (let i = 0; i < 7; i++) { o.c.beginPath(); o.c.ellipse(-20 + i * 6.4, Math.sin(i * .8) * 2, 5, 3.4 - i * .35, 0, 0, TAU); o.c.fillStyle = "#3a100ea8"; o.c.fill(); } },
  debris: o => { for (let i = 0; i < 8; i++) { const x = (o.h >>> i & 31) - 15, y = (o.h >>> i * 3 & 15) - 7, r = 1.4 + (o.h >>> i & 1) * 1.6; o.poly(i % 3 ? o.P.metal : o.P.sombre, x - r, y - r * .6, x + r, y - r, x + r * .7, y + r); } },
  marquage: o => { for (let i = 0; i < 3; i++) o.trait("#c9a13f70", 3, -12 + i * 10, -7, -5 + i * 10, 0, -12 + i * 10, 7); },
  aire: o => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { o.r(a * 24 - (a > 0 ? 10 : 0), b * 24 - (b > 0 ? 3 : 0), 10, 3, "#d0cdb870"); o.r(a * 24 - (a > 0 ? 3 : 0), b * 24 - (b > 0 ? 10 : 0), 3, 10, "#d0cdb870"); } o.trait("#d0cdb850", 3, -6, 8, -6, -8, 6, 8, 6, -8); },
  plaque: o => { o.r(-15, -10, 30, 20, "#0a0d0f80"); o.r(-14, -9, 28, 18, mele(o.P.metal, NOIR, .35)); for (const x of [-12, 10]) for (const y of [-7, 5]) o.r(x, y, 2, 2, o.P.clair); for (let x = -8; x < 9; x += 4) for (let y = -5; y < 5; y += 4) o.r(x, y, 1.8, .8, mele(o.P.metal, BLANC, .1)); },
  tapis: o => { o.r(-26, -17, 52, 34, mele(o.P.tissu, NOIR, .35)); o.r(-23, -14, 46, 28, mele(o.P.tissu, NOIR, .15)); for (let x = -20; x < 20; x += 8) o.r(x, -11, 3, 22, mele(o.P.tissu, NOIR, .28)); },
  outils: o => { o.trait("#8a9498", 2, -10, 3, 2, -4); o.anneau(3.6, -5, 2.2, "#8a9498", 1.6); o.trait("#a3372c", 2.6, 6, 6, 11, 3); o.trait("#aab4b8", 1.2, 11, 3, 16, 0); },
  ornieres: o => { for (const y of [-8, 8]) for (let x = -26; x < 26; x += 6) o.r(x, y - 3, 3.6, 6, "#00000038"); },
  cailloux: o => { for (let i = 0; i < 10; i++) { const x = (o.h >>> i & 31) - 15, y = (o.h >>> i * 2 & 31) * .6 - 9, r = 1 + (o.h >>> i & 3) * .7; o.rond(x, y, r, "#666c6e", "#15191b"); } },
  fissure: o => { o.trait("#0a0c0e", 1.8, -20, -4, -10, 2, -3, -3, 6, 5, 14, 1, 20, 7); o.trait("#0a0c0e", 1.2, -3, -3, 0, -11); o.trait("#0a0c0e", 1.2, 6, 5, 3, 12); },
  cendre: o => { for (let i = 0; i < 6; i++) { o.c.beginPath(); o.c.ellipse((o.h >>> i & 15) - 8, (o.h >>> i * 2 & 7) - 4, 9, 5, 0, 0, TAU); o.c.fillStyle = "#8a8f9014"; o.c.fill(); } },
  filaments: o => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + o.n(1) * .3, l = 11 + (o.h >>> i & 7); o.trait("#0d1411", 3.4, 0, 0, Math.cos(a) * l, Math.sin(a) * l * .8); o.trait("#3f5a4c", 1.4, 0, 0, Math.cos(a) * l, Math.sin(a) * l * .8); } o.rond(0, 0, 3.4, "#2f443a"); },
  mucus: o => { for (let i = 0; i < 4; i++) { o.c.beginPath(); o.c.ellipse(i * 5 - 8, (o.h >>> i * 2 & 7) - 4, 7 - i, 4.4 - i * .5, 0, 0, TAU); o.c.fillStyle = "#8fae8a30"; o.c.fill(); } o.trait("#dff0d850", 1, -8, -2, -3, -3); },
  sillons: o => { for (const r of [15, 10.6, 6]) { o.anneau(0, 0, r, "#0b0a0e90", 2); o.anneau(.6, .7, r, "#6a677440", .8); } for (let i = 0; i < 3; i++) o.trait("#0b0a0e90", 2, Math.cos(i * TAU / 3) * 6, Math.sin(i * TAU / 3) * 6, Math.cos(i * TAU / 3) * 15, Math.sin(i * TAU / 3) * 15); },
  encre: o => { for (let i = 0; i < 5; i++) { o.c.beginPath(); o.c.ellipse(i * 4 - 8, (o.h >>> i & 7) - 4, 6, 3.6, 0, 0, TAU); o.c.fillStyle = "#030304c0"; o.c.fill(); } o.trait("#7d7f8a50", 1, -7, -2, 1, -3); }
});

// ---- Ce qui va où --------------------------------------------------------------------------------------
// Pièces : le premier meuble est la signature de la pièce, toujours posé en premier.
export const PIECES = Object.freeze({
  controle: ["pupitre", "poste", "baie", "chaise", "tableau"], armurerie: ["ratelier", "munitions", "casier", "ratelier", "etabli"], infirmerie: ["litMedical", "pharmacie", "scanner", "litMedical", "lavabos"],
  labo: ["paillasse", "specimen", "baie", "paillasse", "poste", "frigo"], stockage: ["etagere", "cartons", "barils", "etagere", "bouteilles"], bureau: ["bureau", "classeurs", "plante", "poste", "chaise"],
  dortoir: ["lit", "casier", "lit", "plante", "casier"], cantine: ["table", "cuisine", "table", "distributeur", "frigo", "poubelle"], sanitaires: ["lavabos", "douche", "douche", "poubelle", "casier"],
  loisirs: ["canape", "jeu", "distributeur", "plante", "table"], atelier: ["etabli", "compresseur", "etagere", "bouteilles", "barils"], hypersommeil: ["caissonSommeil", "caissonSommeil", "caissonSommeil", "poste", "casier"],
  cellule: ["couchette", "lavabos", "couchette", "poubelle"], pilotage: ["pupitre", "siege", "pupitre", "baie", "siege"]
});
const PAR_QUARTIER = {operations: ["controle", "armurerie", "infirmerie", "labo", "bureau", "stockage"], habitation: ["dortoir", "cantine", "loisirs", "sanitaires", "dortoir", "stockage"], coursives: ["armurerie", "atelier", "stockage", "dortoir"],
  hypersommeil: ["hypersommeil", "infirmerie", "stockage"], refectoire: ["cantine", "stockage", "loisirs"], quartiers: ["cellule", "infirmerie", "cellule", "sanitaires"], pont_betty: ["pilotage", "cantine", "dortoir", "atelier"],
  pont_mess: ["pilotage", "cantine", "infirmerie", "dortoir"], controle: ["controle", "bureau", "armurerie", "stockage"], laboratoires: ["labo", "infirmerie", "labo", "stockage"]};
const NOMMEES = {infirmerie: "infirmerie", armurerie: "armurerie", atelier: "atelier", poste_controle: "controle", passerelle: "pilotage", poste_pilotage: "pilotage", mess: "cantine", refectoire: "cantine", laboratoire: "labo", baie_hypersommeil: "hypersommeil"}; // lieux nommés du plan
const ORDINAIRE = ["stockage", "bureau", "dortoir", "atelier"];
const MURS = {bloc: ["extincteur", "tableau", "poubelle", "tuyaux", "cartons"], exterieur: ["barils", "gravats", "tuyaux", "bouteilles", "compresseur"], hall: ["barils", "bouteilles", "etagere", "compresseur", "extincteur", "echelle", "munitions"],
  dedale: ["tuyaux", "tableau", "barils", "compresseur", "echelle", "extincteur"], ruche: ["cocon", "nervures", "oeuf", "nervures"], roche: ["gravats"], coque: ["membrure"], ingenieur: ["urnes", "console_pierre"]};
const DEVANT = {bloc: ["cartons", "poubelle"], exterieur: ["barils", "gravats", "cartons"], hall: ["barils", "cartons", "munitions"], dedale: ["barils", "tuyaux", "bouteilles"]}; // au pied d'un objet plein
const SOLS = {bloc: ["papiers", "cable", "huile", "grille", "douilles", "trainee", "acide", "debris"], exterieur: ["ornieres", "debris", "cable", "huile", "aire", "cailloux", "rouleau", "acide"], hall: ["aire", "marquage", "cable", "huile", "rouleau", "outils", "douilles", "plaque"],
  dedale: ["grille", "huile", "outils", "cable", "plaque", "acide", "debris", "marquage"], ruche: ["filaments", "mucus", "filaments", "acide"], roche: ["cailloux", "fissure", "cendre"], coque: ["fissure", "mucus", "cendre"], ingenieur: ["sillons", "encre", "fissure", "cendre"]};
const MASSIFS = {exterieur: ["conteneur", "engin", "caisses", "citerne"], hall: ["conteneur", "caisses", "turbine", "engin", "citerne"], dedale: ["turbine", "echangeur", "cuve", "armoires"], roche: ["rocher"], ingenieur: ["stele"], ruche: ["resine"], bloc: ["pilier"]};
const DENSITE = Object.freeze({salle: .8, bloc: .16, exterieur: .3, hall: .4, dedale: .3, ruche: .42, roche: .3, coque: .22, ingenieur: .24}); // part du pied des murs occupée
const PAS_SOL = Object.freeze({bloc: 5, exterieur: 6, hall: 5, dedale: 5, ruche: 4, roche: 5, coque: 6, ingenieur: 6}); // une trace par carré de ce côté, en cases
const COTES = [[1, 0, -1, 0], [2, 1, 0, Math.PI / 2], [4, 0, 1, Math.PI], [8, -1, 0, -Math.PI / 2]]; // côté muré, direction du mur, rotation du dessin

// Rectangles pleins d'un massif isolé, coupés à cinq cases de long. Les grands massifs restent des murs.
function massifs(plan) {
  const {cols: C, rows: R, base: B} = plan, vu = new Uint8Array(C * R), sorties = [];
  for (let i = 0; i < C * R; i++) if (!B[i] && !vu[i]) {
    const f = [i]; vu[i] = 1; let bord = false;
    for (let t = 0; t < f.length; t++) { const x = f[t] % C, y = f[t] / C | 0; if (!x || !y || x === C - 1 || y === R - 1) { bord = true; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, j = Y * C + X; if (X >= 0 && Y >= 0 && X < C && Y < R && !B[j] && !vu[j]) { vu[j] = 1; f.push(j); } } }
    if (bord || f.length > 32) continue;
    const reste = new Set(f), a = j => reste.has(j);
    for (const j of f.sort((p, q) => p - q)) if (a(j)) {
      let w = 1, h = 1; while (w < 9 && a(j + w)) w++;
      for (; h < 9; h++) { let ok = true; for (let k = 0; k < w; k++) if (!a(j + h * C + k)) ok = false; if (!ok) break; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) reste.delete(j + y * C + x);
      const nx = Math.ceil(w / 5), ny = Math.ceil(h / 5), X = j % C, Y = j / C | 0;
      for (let v = 0; v < ny; v++) for (let u = 0; u < nx; u++) { const x0 = Math.round(u * w / nx), x1 = Math.round((u + 1) * w / nx), y0 = Math.round(v * h / ny), y1 = Math.round((v + 1) * h / ny); sorties.push({x: X + x0, y: Y + y0, w: x1 - x0, h: y1 - y0}); }
    }
  }
  return sorties;
}
const convient = (nom, w, h) => { const p = Math.min(w, h), g = Math.max(w, h); return nom === "engin" || nom === "citerne" ? p >= 2 && p <= 3 && g > p : nom === "conteneur" || nom === "turbine" || nom === "armoires" ? p >= 2 && (nom !== "armoires" || h <= 4) : nom === "cuve" ? p >= 2 && g - p <= 1 : true; };

// ---- Table d'un plan, calculée une fois ----------------------------------------------------------------
const tables = new WeakMap();
export function garnirPlan(plan, defs, graine = 0, theme = "colonie") {
  let t = tables.get(plan);
  if (t?.graine === graine >>> 0) return t;
  const {cols: C, rows: R, base: B} = plan, {bords, gram} = decorDuPlan(plan, defs, graine), noms = ["bloc", "exterieur", "dedale", "ruche", "hall", "roche", "coque", "ingenieur"];
  const pris = new Uint8Array(C * R), prendre = (x, y, m = 0) => { for (let j = y - m; j <= y + m; j++) for (let i = x - m; i <= x + m; i++) if (i >= 0 && j >= 0 && i < C && j < R) pris[j * C + i] = 1; };
  const Te = plan.terrain ?? {}, objets = [], pieces = [];
  for (const nom of ["bouches", "cuves", "conduites", "generateurs", "portes"]) for (const e of Te[nom] ?? []) { prendre(e.x, e.y, 1); if (nom === "portes") prendre(e.x + (e.w ?? 1) - 1, e.y + (e.h ?? 1) - 1, 1); }
  for (const a of Te.appuis ?? []) { if (a.socle) prendre(...a.socle, 1); prendre(a.x + (a.w >> 1), a.y + (a.h >> 1), 1); }
  for (const c of plan.casiers ?? []) prendre(c[1], c[2], 1);
  for (const a of plan.sas ?? []) if (a.commande) prendre(...a.commande, 1);
  for (const c of [plan.depart, plan.relais, plan.sortie]) if (c) prendre(...c, 2);
  plan.sasCases?.forEach?.((v, i) => { if (v) prendre(i % C, i / C | 0, 1); });
  const poser = (genre, nom, x, y, a, w, h, cases, v) => objets.push(Object.freeze({genre, nom, x, y, a, w, h, cases, v}));

  const objetPlein = new Uint8Array(C * R); // cases d'un massif devenu un objet
  // 1. Massifs isolés : ils étaient des blocs de mur, ils deviennent des objets.
  for (const m of massifs(plan)) {
    const g = noms[gram[m.y * C + m.x]], h = alea(graine ^ 0x51, m.x, m.y);
    if (!MASSIFS[g] || (g === "bloc" && Math.max(m.w, m.h) > 2)) continue;
    const choix = MASSIFS[g].filter(n => convient(n, m.w, m.h)), nom = choix[h % (choix.length || 1)] ?? (g === "exterieur" || g === "hall" ? "caisses" : g === "dedale" ? "armoires" : "pilier");
    for (let y = m.y; y < m.y + m.h; y++) for (let x = m.x; x < m.x + m.w; x++) objetPlein[y * C + x] = 1;
    poser("volume", nom, m.x * T, m.y * T, 0, m.w * T, m.h * T, null, h >>> 6 & 7);
  }
  // 2. Mobilier au pied des murs, une suite de cases murées à la fois.
  const salle = new Int16Array(C * R).fill(-1), rang = {};
  (plan.salles ?? []).forEach((s, n) => {
    const id = defs[s.quartier]?.id, liste = PAR_QUARTIER[id] ?? ORDINAIRE, k = rang[id] = (rang[id] ?? graine % liste.length) + 1;
    const art = defs[s.quartier] && grammaireArt(defs[s.quartier], !!plan.defs);
    if (art !== "bloc") return;
    const lieu = (Te.appuis ?? []).find(a => a.x >= s.x && a.y >= s.y && a.x < s.x + s.w && a.y < s.y + s.h), genre = NOMMEES[lieu?.id] ?? liste[k % liste.length]; pieces.push({...s, genre});
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) if (B[y * C + x]) salle[y * C + x] = pieces.length - 1;
  });
  const debut = pieces.map(() => 0);
  for (const [cote, dx, dy, a] of COTES) {
    const long = !dx, N = long ? R : C, L = long ? C : R, en = (n, l) => long ? n * C + l : l * C + n;
    const libre = (n, l) => { const i = en(n, l); return l < L && B[i] === 1 && bords[i] & cote && !pris[i] && !(bords[i] & (cote === 1 ? 4 : cote === 4 ? 1 : cote === 2 ? 8 : 2)); };
    for (let n = 1; n < N; n++) for (let l = 1; l < L; l++) {
      if (!libre(n, l)) continue;
      const i = en(n, l), s = salle[i], g = noms[gram[i]], h = alea(graine ^ cote * 977, n, l), contre = objetPlein[i + dx + dy * C] === 1, part = s >= 0 ? DENSITE.salle : DENSITE[g] * (contre ? .3 : 1); // rien ne se fixe à un conteneur
      if (h % 1000 >= part * 1000) continue;
      const liste = s >= 0 ? PIECES[pieces[s].genre] : contre && DEVANT[g] ? DEVANT[g] : theme === "usine" && g === "dedale" ? ["moules", ...MURS.dedale] : MURS[g], nom = liste[(s >= 0 && !debut[s] ? 0 : s >= 0 ? debut[s] : h >>> 10) % liste.length], m = MOBILIER[nom], cases = [];
      const nb = Math.ceil((m.l - 4) / T); let ok = true;
      for (let k = 0; k < nb; k++) { if (!libre(n, l + k) || salle[en(n, l + k)] !== s) { ok = false; break; } cases.push(en(n, l + k)); }
      if (!ok) continue;
      if (s >= 0) debut[s]++;
      for (const c of cases) pris[c] = 1;
      const milieu = (l + nb / 2) * T, face = (n + (dx > 0 || dy > 0 ? 1 : 0)) * T;
      poser("meuble", nom, long ? milieu : face, long ? face : milieu, a, m.l, m.d, cases, h >>> 6 & 7);
      l += nb - 1;
    }
  }
  // 3. Traces au sol, espacées, hors des lieux utiles.
  for (let q = 0; q < defs.length; q++) {
    const g = grammaireArt(defs[q], !!plan.defs), pas = PAS_SOL[g] ?? 5, [X, Y, W, H] = defs[q].cases;
    for (let y = Y; y < Y + H; y += pas) for (let x = X; x < X + W; x += pas) {
      const h = alea(graine ^ 0xb7, x, y), cx = x + h % pas, cy = y + (h >>> 5) % pas, i = cy * C + cx;
      if (cx >= C || cy >= R || !B[i] || pris[i] || plan.zone[i] !== q + 1 || bords[i]) continue;
      const s = salle[i], nom = s >= 0 && h % 5 === 0 && ["dortoir", "loisirs", "bureau"].includes(pieces[s].genre) ? "tapis" : SOLS[g][(h >>> 9) % SOLS[g].length];
      const cases = [i - 1, i, i + 1, i - C, i + C]; if (cases.some(c => B[c] !== 1)) continue;
      pris[i] = 1; poser("trace", nom, (cx + .5) * T, (cy + .5) * T, ["tapis", "grille", "plaque", "aire"].includes(nom) ? 0 : (h >>> 14 & 7) * TAU / 8, 56, 56, cases, h >>> 6 & 7);
    }
  }
  const ordre = {trace: 0, meuble: 1, volume: 2}; objets.sort((a, b) => ordre[a.genre] - ordre[b.genre] || a.y - b.y || a.x - b.x);
  t = {graine: graine >>> 0, objets: Object.freeze(objets), pieces};
  tables.set(plan, t);
  return t;
}

// ---- Dessin : chaque modèle est tracé une fois, puis recopié --------------------------------------------
const images = new Map(), FIN = 2, MARGE = 4;
const graineDe = v => alea(0x181, v * 31 + 7, v);
function tracer(c, o, P) {
  const u = outils(c, P, graineDe(o.v));
  if (o.genre === "volume") VOLUMES[o.nom](u, o.w, o.h); else if (o.genre === "meuble") MOBILIER[o.nom].tracer(u, c); else TRACES[o.nom](u);
}
export function dessinerObjet(ctx, o, theme) {
  ctx.save(); ctx.translate(o.x, o.y); if (o.a) ctx.rotate(o.a);
  const peint = o.nom === "casier" || o.nom === "poste"; // sprite peint : il se charge après coup, jamais mis en cache ici
  if (typeof OffscreenCanvas === "undefined" || peint) tracer(ctx, o, THEMES[theme]);
  else {
    const cle = [theme, o.genre, o.nom, o.w, o.h, o.v].join("|"), x = o.genre === "volume" ? 0 : -o.w / 2 - 6, y = o.genre === "trace" ? -o.h / 2 : 0, w = o.genre === "volume" ? o.w : o.w + 12;
    let im = images.get(cle);
    if (!im) { im = new OffscreenCanvas(Math.ceil((w + MARGE * 2) * FIN), Math.ceil((o.h + MARGE * 2) * FIN)); const c = im.getContext("2d"); c.scale(FIN, FIN); c.translate(MARGE - x, MARGE - y); tracer(c, o, THEMES[theme]); images.set(cle, im); }
    ctx.imageSmoothingEnabled = true; ctx.drawImage(im, x - MARGE, y - MARGE, im.width / FIN, im.height / FIN);
  }
  ctx.restore();
}
// Objets de la fenêtre [x0, x1[ × [y0, y1[ en cases. Un quartier fermé ou une porte scellée ne montre rien.
export function dessinerGarniture(ctx, s, plan, defs, {x0, y0, x1, y1}) {
  const theme = themeDe(s.missionId); let n = 0;
  for (const o of garnirPlan(plan, defs, s.seed, theme).objets) {
    const m = o.genre === "volume" ? 0 : 40, w = o.genre === "volume" ? o.w : 0, h = o.genre === "volume" ? o.h : 0;
    if (o.x + w + m < x0 * T || o.y + h + m < y0 * T || o.x - m > x1 * T || o.y - m > y1 * T) continue;
    if (o.cases?.some(i => s.grid[i] !== 1)) continue;
    dessinerObjet(ctx, o, theme); n++;
  }
  return n;
}
