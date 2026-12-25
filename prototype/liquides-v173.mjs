// v1.73 — Liquides ombrés par pixel (dessin seul, aucun état de partie, aucun tirage du moteur).
// Deux familles : l'EAU ÉTENDUE (mer, lac, pont inondé) calculée à résolution réduite et ancrée au monde,
// et les NAPPES (acide, flaque de pluie, métal en fusion) dont une boucle de 32 images est construite à la demande.
// Sans toile hors écran, chaque fonction rend false et l'appelant garde son dessin d'origine. Valeurs PROVISOIRES.
const TAU = Math.PI * 2, N = 256, M = N - 1;
const frac = v => v - Math.floor(v);
const hache = n => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const borne = v => v < 0 ? 0 : v > 1 ? 1 : v;
const lisse = (a, b, v) => { const k = borne((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

function toile(w, h) {
  const c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h)
    : typeof document !== "undefined" ? Object.assign(document.createElement("canvas"), {width: w, height: h}) : null;
  const g = c?.getContext?.("2d"), img = g?.createImageData?.(w, h);
  return img?.data ? {c, g, img, w, h} : null;
}

// Le shader peut-il tourner ici ? Sinon l'appelant garde ses aplats.
let possible;
export const eauOmbree = () => possible ??= !!toile(4, 4);

// ---- Tuiles périodiques 256² : relief de houle (pentes et hauteur) et réseau de caustiques ------------------
let tuiles = null;
export function tuilesLiquide() {
  if (tuiles) return tuiles;
  const nx = new Float32Array(N * N), ny = new Float32Array(N * N), h = new Float32Array(N * N), caustique = new Float32Array(N * N);
  // Houle : ondes à nombres d'onde entiers (donc périodiques), étalées autour de l'axe du vent (+x).
  const ondes = [];
  for (let i = 0; i < 26; i++) {
    const k = 1.6 + 10.5 * (i / 26) ** 1.3, a = (hache(i + 3) - .5) * 2.3, kx = Math.round(k * Math.cos(a)), ky = Math.round(k * Math.sin(a));
    if (kx || ky) ondes.push([kx, ky, 1 / Math.hypot(kx, ky) ** 1.25, hache(i + 70) * TAU]);
  }
  // Phases entières : une table de 256 valeurs par onde suffit, sans sinus par point.
  const th = new Float32Array(N), td = new Float32Array(N);
  for (const [kx, ky, a, p] of ondes) {
    for (let i = 0; i < N; i++) { const f = i / N * TAU + p; th[i] = a * (Math.sin(f) + .22 * Math.cos(2 * f)); td[i] = a * (Math.cos(f) - .44 * Math.sin(2 * f)); } // second harmonique : crêtes plus fines que les creux
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, f = (kx * x + ky * y) & M; h[i] += th[f]; nx[i] += td[f] * kx; ny[i] += td[f] * ky; }
  }
  let max = 0; for (const z of h) max = Math.max(max, Math.abs(z));
  for (let i = 0; i < N * N; i++) { h[i] /= max; nx[i] *= .12; ny[i] *= .12; }
  // Caustiques : arêtes d'un pavage de Voronoï périodique (F2 − F1), 9 × 9 germes, tordu par la houle pour perdre ses droites.
  const G = 9, germes = Array.from({length: G * G}, (_, i) => [i % G + hache(i * 1.7), Math.floor(i / G) + hache(i * 2.3 + 40)]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const s = y * N + x, u = x / N * G + h[s] * .55 + nx[s] * .12, v = y / N * G - h[(s + 97) & 65535] * .5 + ny[s] * .12, ci = Math.floor(u), cj = Math.floor(v); let f1 = 9, f2 = 9;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const a = (i + 2 * G) % G, b = (j + 2 * G) % G, k = germes[b * G + a], ex = k[0] - a + i - u, ey = k[1] - b + j - v, d = Math.sqrt(ex * ex + ey * ey);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    caustique[y * N + x] = (1 - borne((f2 - f1) / .55)) ** 2.4;
  }
  return tuiles = {nx, ny, h, caustique};
}

// ---- Rivages : distance signée au bord de l'eau (m), positive dans l'eau ------------------------------------
function chanfrein(d, w, h, pas) {
  const D = pas * Math.SQRT2, m = (i, j, a, b, c) => { if (a >= 0 && a < w && b >= 0 && b < h && d[b * w + a] + c < d[j * w + i]) d[j * w + i] = d[b * w + a] + c; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { m(i, j, i - 1, j, pas); m(i, j, i, j - 1, pas); m(i, j, i - 1, j - 1, D); m(i, j, i + 1, j - 1, D); }
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { m(i, j, i + 1, j, pas); m(i, j, i, j + 1, pas); m(i, j, i + 1, j + 1, D); m(i, j, i - 1, j + 1, D); }
}
// eau : fonction (x, y) → booléen. Le bord de la zone n'est pas un rivage : l'eau y continue.
export function champRivage(largeur, hauteur, eau) {
  const pas = Math.max(.25, Math.max(largeur, hauteur) / 520), w = Math.ceil(largeur / pas), h = Math.ceil(hauteur / pas);
  const dans = new Float32Array(w * h), hors = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = eau((i + .5) * pas, (j + .5) * pas), k = j * w + i; dans[k] = e ? 1e4 : 0; hors[k] = e ? 0 : 1e4; }
  chanfrein(dans, w, h, pas); chanfrein(hors, w, h, pas);
  for (let k = 0; k < w * h; k++) dans[k] = dans[k] > 0 ? dans[k] - pas / 2 : pas / 2 - hors[k];
  return (x, y) => {
    const u = Math.min(w - 1.001, Math.max(0, x / pas - .5)), v = Math.min(h - 1.001, Math.max(0, y / pas - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * w + i;
    const e = i + 1 < w ? 1 : 0, s = j + 1 < h ? w : 0;
    return (dans[k] * (1 - a) + dans[k + e] * a) * (1 - b) + (dans[k + s] * (1 - a) + dans[k + s + e] * a) * b;
  };
}

// ---- Eau étendue --------------------------------------------------------------------------------------------
// houle : taille de tuile (m) ; pente : relief ; fond : profondeur (m du bord) où l'eau devient opaque.
export const EAUX = Object.freeze({
  mer: {haut: "#8fb0ae", bas: "#24485a", ciel: "#d3e2e6", soleil: "#dfe9ea", houle: 34, pente: 1.25, fond: 9, vitesse: 1.7, ecume: 1, lit: 0.55, caustique: .2, opaque: .97, recul: 2.6},
  lac: {haut: "#6cc0b0", bas: "#145a68", ciel: "#d2ebe8", soleil: "#fff4d8", houle: 21, pente: .8, fond: 14, vitesse: .9, ecume: .45, lit: 0.7, caustique: .6, opaque: .96, recul: 2.4},
  inondation: {haut: "#2f7d77", bas: "#083035", ciel: "#8fd0c8", soleil: "#d8fff4", houle: 7, pente: .55, fond: 5, vitesse: .4, ecume: .12, lit: 0.3, caustique: .85, opaque: .5, recul: .05},
  ruissellement: {haut: "#3c6470", bas: "#132d38", ciel: "#9cc0cc", soleil: "#e6f6ff", houle: 5, pente: .5, fond: 2.5, vitesse: .45, ecume: .2, lit: 0.35, caustique: .45, opaque: .55, recul: .12},
  refrigerant: {haut: "#a9d6e4", bas: "#3f7f99", ciel: "#e6fbff", soleil: "#ffffff", houle: 6, pente: .35, fond: 3, vitesse: .25, ecume: .5, lit: 0.2, caustique: .35, opaque: .42, recul: .12}
});
const palettes = new Map();
const palette = nom => { let p = palettes.get(nom); if (!p) { const e = EAUX[nom]; palettes.set(nom, p = {...e, haut: rvb(e.haut), bas: rvb(e.bas), ciel: rvb(e.ciel), soleil: rvb(e.soleil)}); } return p; };

// Ombrage pur : remplit les lignes j0 à j1 de `data` (RGBA), grille w × h de pas (qx, qy) mètres partant de (x0, y0).
export function ombrerEau(data, w, h, {x0, y0, qx, qy, t, type, rive, cap = 0, vent = 1, couverture = .3, eclair = 0, fin = false, j0 = 0, j1 = h}) {
  const T = tuilesLiquide(), p = palette(type), co = Math.cos(cap), si = Math.sin(cap), k1 = N / p.houle, k2 = N / (p.houle * .43), kc = N / (p.houle * .62);
  const v = p.vitesse * t, pente = p.pente * (.75 + .25 * vent), jour = 1 - .15 * couverture, e = eclair * 90;
  // Lumière rasante de nord-ouest ; vue de dessus, d'où un demi-vecteur fixe.
  const hx = -.30, hy = -.36, hz = Math.sqrt(1 - hx * hx - hy * hy);
  let peints = 0;
  for (let j = j0; j < j1; j++) {
    const y = y0 + (j + .5) * qy;
    for (let i = 0; i < w; i++) {
      const o = (j * w + i) * 4, x = x0 + (i + .5) * qx, d = rive(x, y);
      if (d < -1.6) { data[o + 3] = 0; continue; }
      // Repère du vent : deux trains de houle qui se croisent, à des échelles et des vitesses différentes.
      const u = x * co + y * si, q = y * co - x * si;
      const a = ((q * k1 + v * .11 * k1) & M) * N + ((u * k1 - v * k1) & M);
      const b = (((q * .93 + u * .37 - v * .28) * k2) & M) * N + (((u * .93 - q * .37 - v * .62) * k2) & M);
      const z = T.h[a] * .65 + T.h[b] * .35;
      // Ligne d'eau : bord irrégulier et ressac lent. En deçà, sol mouillé.
      const ligne = p.recul * (.95 + .5 * T.h[((y * 5) & M) * N + ((x * 5) & M)] + 1.1 * T.h[((y * 2.3) & M) * N + ((x * 2.3 + 60) & M)] + .3 * Math.sin(t * .8 + x * .13 + y * .17)), dl = d - ligne;
      if (dl < 0) { data[o] = 9; data[o + 1] = 13; data[o + 2] = 15; data[o + 3] = 120 * lisse(-1.6 - ligne, 0, dl); continue; }
      const mx = (T.nx[a] + T.nx[b] * .8) * pente, my = (T.ny[a] + T.ny[b] * .8) * pente, inv = 1 / Math.sqrt(1 + mx * mx + my * my);
      const wx = -(mx * co - my * si) * inv, wy = -(mx * si + my * co) * inv;
      const prof = 1 - Math.exp(-dl * 2.6 / p.fond), reflet = .06 + .7 * (1 - inv) + .16 * borne(.5 - wy * 1.4) * (1 - .3 * prof);
      const ndh = wx * hx + wy * hy + inv * hz, eclat = ndh > .9 ? ((ndh - .9) / .1) ** 8 * (fin ? .3 : .8) * (1 - .45 * couverture) : 0;
      const ca = T.caustique[(((q + mx * .5) * kc + v * 5) & M) * N + (((u + my * .5) * kc - v * 7) & M)], cb = T.caustique[(((q * .9 - u * .4) * kc - v * 6) & M) * N + (((u * .9 + q * .4) * kc + v * 4) & M)];
      const caust = ca * cb * p.caustique * (1 - prof * .88) * jour * 2.4;
      // Écume : ourlet du rivage, vagues qui s'y brisent, moutons au sommet des crêtes par grand vent.
      const fil = T.caustique[((q * kc * 1.15 + mx * 5 - v * 6) & M) * N + ((u * kc * 1.15 + my * 5 - v * 15) & M)], grain = .12 + .5 * Math.max(ca, cb) + .7 * fil, train = Math.sin(dl * 1.5 + t * 1.1 + z * 2.4);
      const ecume = p.ecume * borne((1 - lisse(.1, .8, dl)) * (.35 + .6 * grain) + (1 - lisse(.4, 5, dl)) * lisse(.72, .98, train) * grain + (fin ? 0 : lisse(.62 - .1 * vent, .95, z) * grain * .55 * vent));
      // Lit de pierres immobile, vu à travers la surface : la houle le déforme et la profondeur l'efface (v1.74).
      const bx = x * 21 + mx * 26, by = y * 21 + my * 26, pierre = 1 - (1 - prof) * p.lit * (.5 + .5 * T.h[(by & M) * N + (bx & M)] + .55 * T.caustique[((by * .7) & M) * N + ((bx * .7) & M)]);
      const relief = (.86 + .3 * z) * jour * pierre;
      for (let c = 0; c < 3; c++) {
        let val = (p.haut[c] * (1 - prof) + p.bas[c] * prof) * relief;
        val += (p.ciel[c] * jour - val) * reflet + p.soleil[c] * (caust + eclat) + e;
        data[o + c] = val + (232 * jour + e - val) * ecume;
      }
      data[o + 3] = 255 * Math.min(1, (.34 + .66 * prof) * p.opaque + ecume * .5 + eclat * .4) * lisse(0, .3, dl);
      peints++;
    }
  }
  return peints;
}

// Dessine l'eau visible. `c` : caméra {x, y, w, h, scale, verticalScale}, contexte déjà en unités du monde.
// zone : boîte de l'eau [x0, y0, x1, y1]. Grille ancrée au monde : la surface ne glisse pas avec la caméra.
const surfaces = new WeakMap();
export function dessinerEau(ctx, c, boite, params, cle = "eau") {
  const sy = c.verticalScale ?? 1, x0 = Math.max(c.x, boite[0]), y0 = Math.max(c.y, boite[1]), x1 = Math.min(c.x + c.w, boite[2]), y1 = Math.min(c.y + c.h, boite[3]);
  if (!(x1 > x0 && y1 > y0)) return true; // rien à l'écran
  // Un point pour 3 px d'écran, 60 000 points au plus. L'image suivante est ombrée par quarts sur quatre images
  // d'écran (environ 15 surfaces par seconde, sans à-coup) ; ancrée au monde, la courante défile avec le sol.
  // Elle n'est refaite d'un coup que si la caméra sort de sa marge.
  const r = Math.max(3, Math.sqrt(c.w * c.h * c.scale * c.scale * sy / 6e4)), qx = r / c.scale, qy = r / (c.scale * sy);
  let m = surfaces.get(ctx); if (!m) surfaces.set(ctx, m = new Map());
  let s = m.get(cle);
  const couvre = g => g && g.qx === qx && g.qy === qy && g.rive === params.rive && g.x <= x0 && g.y <= y0 && g.x + s.w * qx >= x1 && g.y + s.h * qy >= y1;
  const plan = () => {
    const marge = 8, x = (Math.floor(x0 / qx) - marge) * qx, y = (Math.floor(y0 / qy) - marge) * qy;
    // Taille arrondie à 32 points : pas de réallocation à chaque pas de caméra le long d'une rive.
    const W = Math.ceil((Math.ceil((x1 - x) / qx) + marge) / 32) * 32, H = Math.ceil((Math.ceil((y1 - y) / qy) + marge) / 32) * 32;
    return {x, y, qx, qy, W, H, rive: params.rive, params, j: 0};
  };
  const ombrer = n => {
    const g = s.suite, j1 = Math.min(s.h, g.j + n);
    ombrerEau(s.img.data, s.w, s.h, {...g.params, x0: g.x, y0: g.y, qx, qy, j0: g.j, j1}); g.j = j1;
    if (j1 === s.h) { s.g.putImageData(s.img, 0, 0); s.vue = g; s.suite = null; }
  };
  if (!s || !couvre(s.vue)) {
    const g = plan();
    if (!s || s.w !== g.W || s.h !== g.H) { s = toile(g.W, g.H); if (!s) return false; m.set(cle, s); }
    s.suite = g; ombrer(s.h);
  } else if (s.suite || params.t !== s.vue.params.t) {
    s.suite ??= plan();
    if (couvre(s.suite)) ombrer(Math.ceil(s.h / 4)); else s.suite = null;
  }
  const v = s.vue;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "low"; // bilinéaire : le bicubique coûte une image sur deux sans GPU
  ctx.beginPath(); ctx.rect(boite[0], boite[1], boite[2] - boite[0], boite[3] - boite[1]); ctx.clip();
  ctx.drawImage(s.c, v.x, v.y, s.w * qx, s.h * qy); ctx.restore();
  return true;
}

// Détail à pleine résolution (v1.74) : ridules, éclats et dentelle d'écume, trop fins pour la grille d'ombrage.
// Deux tuiles périodiques défilent à des vitesses différentes ; leur croisement suffit à faire scintiller l'eau.
const COTE_FIN = 512, motifs = new WeakMap(); let fines;
const bil = (T, x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, o = (j & M) * N, u = ((j + 1) & M) * N; return (T[o + (i & M)] * (1 - a) + T[o + ((i + 1) & M)] * a) * (1 - b) + (T[u + (i & M)] * (1 - a) + T[u + ((i + 1) & M)] * a) * b; };
// Pur : rgba 512² d'une couche. 0 = ridules et éclats, 1 = écume en dentelle sur les crêtes.
export function ombrerFin(data, couche) {
  const T = tuilesLiquide(), n = COTE_FIN * COTE_FIN, p = new Float32Array(n), z = new Float32Array(n); let sp = 0, sz = 0;
  for (let j = 0; j < COTE_FIN; j++) for (let i = 0; i < COTE_FIN; i++) {
    const k = j * COTE_FIN + i, a = i * 1.5, b = j * 1.5 + 40, c = i * 2.5 + 90, d = j * 3 + 11;
    p[k] = bil(T.nx, a, b) + .5 * bil(T.ny, a, b) + .8 * bil(T.nx, c, d) + .4 * bil(T.ny, c, d); z[k] = bil(T.h, i * .5, j * .5 + 77) + .5 * bil(T.h, i * 1.5 + 20, j + 5); sp += p[k] ** 2; sz += z[k] ** 2;
  }
  sp = Math.sqrt(sp / n); sz = Math.sqrt(sz / n);
  for (let j = 0; j < COTE_FIN; j++) for (let i = 0; i < COTE_FIN; i++) {
    const k = j * COTE_FIN + i, o = k * 4, q = p[k] / sp, m = z[k] / sz;
    if (couche) {
      const w = q * 3, l1 = bil(T.caustique, i * 1.5 + w, j * 1.5 - w), l2 = bil(T.caustique, i * 3 - w, j * 3.5 + w), e = lisse(.9, 2.1, m) * borne(.15 + l1 * 1.1 + l2 * .8 * lisse(1.2, 2.2, m));
      data[o] = 226; data[o + 1] = 236; data[o + 2] = 236; data[o + 3] = 235 * e;
    } else {
      const clair = lisse(.7, 2.6, -q) * (.45 + .55 * lisse(-1, 1.2, m)), sombre = lisse(.3, 2, q);
      if (clair * 1.6 > sombre) { data[o] = 214; data[o + 1] = 232; data[o + 2] = 238; data[o + 3] = 215 * clair; } else { data[o] = 3; data[o + 1] = 17; data[o + 2] = 25; data[o + 3] = 120 * sombre; }
    }
  }
}
function tuilesFines() {
  if (fines === undefined) {
    fines = [0, 1].map(k => { const s = toile(COTE_FIN, COTE_FIN); if (s) { ombrerFin(s.img.data, k); s.g.putImageData(s.img, 0, 0); } return s?.c; });
    if (!fines[0]) fines = null;
  }
  return fines;
}
// R : rectangles d'eau. La couche s'arrête à `retrait` mètres du bord pour ne pas briller sur la grève.
export function detailEau(ctx, c, R, retrait, {t, cap, vent, couverture}, ecume) {
  const F = tuilesFines(); if (!F) return false;
  let m = motifs.get(ctx);
  if (m === undefined) { m = typeof DOMMatrix === "undefined" ? null : F.map(im => ctx.createPattern?.(im, "repeat")); if (!m?.[0]?.setTransform) m = null; motifs.set(ctx, m); }
  if (!m) return false;
  // Un texel ≈ un pixel d'écran, par paliers de deux : la taille ne glisse pas pendant un zoom.
  const l = 2 ** Math.round(Math.log2(1 / c.scale / .06)) * .06, base = ctx.globalAlpha;
  ctx.save(); ctx.beginPath();
  for (const [x, y, w, h] of R) {
    const a = Math.max(c.x, x + (x > .1 ? retrait : 0)), b = Math.max(c.y, y + (y > .1 ? retrait : 0)), d = Math.min(c.x + c.w, x + w - retrait), e = Math.min(c.y + c.h, y + h - retrait);
    if (d > a && e > b) ctx.rect(a, b, d - a, e - b);
  }
  for (const [k, v, alpha, biais] of [[0, .8, .3 + .25 * vent - .08 * couverture, .12], [1, 1.35, ecume * (.25 + .6 * vent), -.08]]) {
    if (alpha < .04) continue;
    m[k].setTransform(new DOMMatrix().translate(Math.cos(cap + biais) * v * t, Math.sin(cap + biais) * v * t).rotate(cap * 180 / Math.PI).scale(l * (1 + k), l * (1 + k)));
    ctx.globalAlpha = base * Math.min(1, alpha); ctx.fillStyle = m[k]; ctx.fill();
  }
  ctx.restore(); return true;
}

// Impacts de pluie sur l'eau : ronds ancrés au monde, seulement là où il y a de l'eau.
export function rondsPluie(ctx, c, rive, t, pluie, seuil = 2) {
  if (!(pluie > .05)) return;
  const n = Math.min(150, Math.ceil(c.w * c.h * .12 * pluie)), e = Math.max(.03, 1 / c.scale);
  ctx.save(); ctx.lineWidth = e; ctx.strokeStyle = "#dcecee";
  for (let i = 0; i < n; i++) {
    const p = t / .75 + hache(i), k = Math.floor(p), a = p - k, u = hache(i * 3.7 + k * 1.3) * c.w, v = hache(i * 9.1 + k * 2.9) * c.h;
    const x = c.x + (((u - c.x) % c.w) + c.w) % c.w, y = c.y + (((v - c.y) % c.h) + c.h) % c.h;
    if (rive(x, y) < seuil) continue;
    ctx.globalAlpha = .5 * (1 - a) * (1 - a); ctx.beginPath(); ctx.arc(x, y, .06 + a * .55, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

// Sillage : un acteur qui avance dans l'eau laisse des ronds qui s'élargissent. État de vue seulement.
const sillages = new WeakMap();
export function sillage(ctx, acteur, x, y, t, r, couleur = "#d9f2ee") {
  let s = sillages.get(acteur);
  if (!s || t < s.t || Math.hypot(x - s.x, y - s.y) > r * 8) sillages.set(acteur, s = {x, y, t, ronds: []});
  if (Math.hypot(x - s.x, y - s.y) > r * .7 || t - s.t > 1.1) { s.ronds.push([x, y, t]); s.x = x; s.y = y; s.t = t; if (s.ronds.length > 12) s.ronds.shift(); }
  ctx.save(); ctx.strokeStyle = couleur; ctx.lineWidth = r * .12;
  for (const [a, b, n] of s.ronds) {
    const k = (t - n) / 1.7;
    if (k < 0 || k >= 1) continue;
    ctx.globalAlpha = .42 * (1 - k) ** 1.5; ctx.beginPath(); ctx.arc(a, b, r * (.5 + 2.1 * k), 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

// ---- Nappes : boucle de 32 images en 2,56 s, 3 silhouettes par type ------------------------------------------
export const NAPPES = Object.freeze({
  acide: {fin: "#a4c626", epais: "#5d7a10", ciel: "#f2ffb4", bord: "#26330a", bulles: 7, relief: 1, eclat: 1, alpha: .9, lueur: 40},
  eau: {fin: "#3d5360", epais: "#577484", ciel: "#cfe4ee", bord: "#0f171c", bulles: 0, relief: .9, eclat: .7, alpha: .6, lueur: 0},
  fonte: {fin: "#ff9a2e", epais: "#ffd36a", ciel: "#fff3c4", bord: "#5a1604", bulles: 4, relief: .6, eclat: .35, alpha: .96, lueur: 60, rond: true}
});
export const IMAGES_NAPPE = 32, COTE_NAPPE = 112, BOUCLE_NAPPE = 2.56;

// Ombrage pur d'une image de nappe, carré c × c, disque unité inscrit. phase ∈ [0, 1[ : la boucle se referme.
export function ombrerNappe(data, c, type, variante, phase) {
  const p = NAPPES[type], T = tuilesLiquide(), g = 1000 + variante * 57, haut = new Float32Array(c * c), a0 = phase * TAU;
  const [fin, epais, ciel, bord] = [p.fin, p.epais, p.ciel, p.bord].map(rvb);
  // Silhouette par métaballes : un corps, neuf lobes qui respirent, trois gouttes détachées.
  const boules = p.rond ? [[0, 0, .9]] : [[0, 0, .34]];
  if (!p.rond) for (let i = 0; i < 12; i++) {
    const a = (i + hache(g + i) * .8) / (i < 9 ? 9 : 3) * TAU, d = i < 9 ? .36 + .30 * hache(g + i * 5) : .86, r = (i < 9 ? .10 + .085 * hache(g + i * 7) : .04 + .025 * hache(g + i)) * (1 + .05 * Math.sin(a0 + i * 2.1));
    boules.push([Math.cos(a) * d, Math.sin(a) * d, r]);
  }
  const bulles = Array.from({length: p.bulles}, (_, i) => {
    const f = frac(phase * (1 + i % 2) + hache(g + i * 11)), a = hache(g + i * 13 + 1) * TAU, d = .5 * Math.sqrt(hache(g + i * 17 + 2));
    return [Math.cos(a) * d, Math.sin(a) * d, (.03 + .07 * hache(g + i * 19)) * Math.min(1, f * 1.5), f > .88 ? (f - .88) / .12 : 0];
  });
  const dx = Math.round(Math.cos(a0) * 12), dy = Math.round(Math.sin(a0) * 12); // ondulation qui tourne : raccord exact
  for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) {
    const x = (i + .5) / c * 2 - 1, y = (j + .5) / c * 2 - 1; let f = 0;
    for (const [bx, by, r] of boules) f += r * r / ((x - bx) ** 2 + (y - by) ** 2 + 1e-4);
    if (p.rond) f = 1 + (.97 - Math.sqrt(x * x + y * y)) * 9;
    if (f <= 1 || x * x + y * y > .97) continue;
    let z = .16 * Math.sqrt(borne((f - 1) / .9)) + .03 * p.relief * (T.h[((j * 2 + dy + g) & M) * N + ((i * 2 + dx) & M)] + T.h[((j * 3 - dy) & M) * N + ((i * 3 - dx + g) & M)]);
    for (const [bx, by, r, creve] of bulles) { const d = Math.sqrt((x - bx) ** 2 + (y - by) ** 2) / (r + .001); if (d < 1) z += creve ? -r * .4 * (1 - d) * (1 - creve) : r * .75 * Math.sqrt(1 - d * d); else if (d < 1.35) z -= r * .12 * (1.35 - d); }
    haut[j * c + i] = Math.max(z, .002);
  }
  for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) {
    const k = j * c + i, z = haut[k], o = k * 4;
    if (!z) { data[o + 3] = 0; continue; }
    const e = c / 2, nx = -((i + 1 < c ? haut[k + 1] : 0) - (i ? haut[k - 1] : 0)) * e * .5, ny = -((j + 1 < c ? haut[k + c] : 0) - (j ? haut[k - c] : 0)) * e * .5, n = 1 / Math.sqrt(1 + nx * nx + ny * ny);
    const ndh = (-nx * .34 - ny * .42 + .84) * n, eclat = ndh > .9 ? borne((ndh - .9) / .1) ** 9 * p.eclat : 0;
    const ep = borne(z / .17), lisere = 1 - lisse(.02, .1, z), reflet = .05 + .5 * (1 - n) * borne(.6 - ny * n * .8);
    if (type === "fonte") {
      // Coulée : fissures incandescentes entre des plaques refroidies. Deux défilements fondus ferment la boucle.
      const lire = q => T.caustique[((j + g + (q * 26 | 0)) & M) * N + ((i + (q * 40 | 0)) & M)] * .75 + (T.h[((j * 2) & M) * N + ((i * 2 + (q * 60 | 0)) & M)] * .5 + .5) * .45;
      const chaud = borne((lire(phase) * (1 - phase) + lire(phase - 1) * phase) * 1.15) * (1 - .55 * lisere);
      data[o] = 60 + 215 * lisse(0, .5, chaud) + 60 * eclat; data[o + 1] = 14 + 215 * lisse(.22, .95, chaud) + 40 * eclat; data[o + 2] = 8 + 150 * lisse(.62, 1.05, chaud);
    } else for (let q = 0; q < 3; q++) {
      let v = fin[q] * (1 - ep) + epais[q] * ep;
      v += (ciel[q] - v) * reflet; v += (bord[q] - v) * lisere * .8;
      data[o + q] = v + 255 * eclat + p.lueur * (1 - lisere) * (fin[q] / 255);
    }
    data[o + 3] = 255 * p.alpha * lisse(.004, .05, z);
  }
}

const boucles = new Map();
function imageNappe(type, variante, i) {
  const cle = type + variante; let b = boucles.get(cle);
  if (!b) boucles.set(cle, b = []);
  if (b[i] !== undefined) return b[i];
  const t = toile(COTE_NAPPE, COTE_NAPPE);
  if (!t) return b[i] = null;
  ombrerNappe(t.img.data, COTE_NAPPE, type, variante, i / IMAGES_NAPPE); t.g.putImageData(t.img, 0, 0);
  return b[i] = t.c;
}
// Nappe de rayon r (unités du contexte). Deux images consécutives fondues : mouvement continu. false sans toile.
export function dessinerNappe(ctx, type, x, y, r, t, graine = 0, alpha = 1, aplati = 1) {
  const v = Math.floor(hache(graine) * 3), p = frac(t / BOUCLE_NAPPE + hache(graine + 5)) * IMAGES_NAPPE, i = Math.floor(p) % IMAGES_NAPPE;
  const a = imageNappe(type, v, i), b = a && imageNappe(type, v, (i + 1) % IMAGES_NAPPE);
  if (!a) return false;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, aplati);
  // Miroir et non rotation : la lumière garde presque sa direction d'une nappe à l'autre.
  if (hache(graine + 9) > .5) ctx.scale(-1, 1);
  const base = ctx.globalAlpha * alpha;
  ctx.globalAlpha = base; ctx.drawImage(a, -r, -r, 2 * r, 2 * r);
  ctx.globalAlpha = base * (p - Math.floor(p)); if (ctx.globalAlpha > .02) ctx.drawImage(b, -r, -r, 2 * r, 2 * r);
  ctx.restore();
  return true;
}

// Fumerolles de l'acide qui ronge le sol : volutes douces qui montent et se dissipent.
let volute;
export function fumerolles(ctx, x, y, r, t, graine = 0, alpha = 1) {
  if (volute === undefined) {
    const s = toile(32, 32); volute = s?.c ?? null;
    if (s) { for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const o = (j * 32 + i) * 4, d = Math.hypot(i - 15.5, j - 15.5) / 16; s.img.data.set([214, 226, 190, 255 * lisse(1, 0, d) ** 1.6], o); } s.g.putImageData(s.img, 0, 0); }
  }
  if (!volute) return false;
  ctx.save(); const base = ctx.globalAlpha * alpha;
  for (let i = 0; i < 4; i++) {
    const p = t / 2.1 + i / 4 + hache(graine + i), k = Math.floor(p), a = p - k, u = (hache(graine + i * 7 + k * 3.3) - .5) * r, v = (hache(graine + i * 5 + k * 1.9) - .5) * r * .8, d = r * (.35 + .75 * a);
    ctx.globalAlpha = base * .26 * Math.sin(Math.PI * a) ** 1.3;
    ctx.drawImage(volute, x + u + Math.sin(a * 5 + i) * r * .12 - d, y + v - a * r * 1.5 - d, 2 * d, 2 * d);
  }
  ctx.restore();
  return true;
}

// Gerbe à l'impact : gouttes balistiques étirées dans leur course. age ∈ [0, 1].
export function gerbe(ctx, x, y, age, graine, portee, couleur = "#c6e64a") {
  if (!(age >= 0 && age < 1)) return;
  ctx.save(); ctx.strokeStyle = couleur; ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const a = hache(graine + i * 3.1) * TAU, d = portee * (.35 + .65 * hache(graine + i * 7.7)), e = 1 - (1 - age) ** 2, q = Math.max(0, e - .16), l = portee * .3 * age * (1 - age);
    ctx.globalAlpha = .9 * (1 - age); ctx.lineWidth = portee * (.07 + .1 * hache(graine + i));
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * d * q, y + Math.sin(a) * d * q - l); ctx.lineTo(x + Math.cos(a) * d * e, y + Math.sin(a) * d * e - l); ctx.stroke();
  }
  ctx.restore();
}

// ---- Eau d'une zone de campagne ------------------------------------------------------------------------------
const TYPE_MONDE = Object.freeze({fury161: "mer", planet4: "lac"}), zones = new WeakMap();
// Mers et lacs : union des props « water ». Pont inondé (zone.airWells) : toute la zone hors murs.
export function eauDeZone(world, zone) {
  if (zones.has(zone)) return zones.get(zone);
  const eaux = (zone.props ?? []).filter(p => p.kind === "water"), R = eaux.map(p => [p.x - p.w / 2, p.y - p.h / 2, p.w, p.h]);
  let e = null;
  const dans = (r, x, y, m = 0) => x >= r[0] - m && y >= r[1] - m && x <= r[0] + r[2] + m && y <= r[1] + r[3] + m;
  if (R.length) {
    const bords = (i, j) => R.reduce((m, r) => (i ? Math.max(m, r[j] + r[j + 2]) : Math.min(m, r[j])), i ? -Infinity : Infinity);
    e = {type: TYPE_MONDE[world?.id] ?? "lac", rects: R, rive: champRivage(zone.w, zone.h, (x, y) => R.some(r => dans(r, x, y))),
      boite: [Math.max(0, bords(0, 0) - 1.6), Math.max(0, bords(0, 1) - 1.6), Math.min(zone.w, bords(1, 0) + 1.6), Math.min(zone.h, bords(1, 1) + 1.6)],
      // Les murs de collision posés dans l'eau ne se peignent plus : ils la cachaient.
      murs: new Set((zone.walls ?? []).filter(m => [[.02, .02], [.98, .02], [.02, .98], [.98, .98], [.5, .5]].every(([u, v]) => R.some(r => dans(r, m[0] + u * m[2], m[1] + v * m[3], .6)))))};
  } else if (zone.airWells) {
    e = {type: "inondation", rive: champRivage(zone.w, zone.h, (x, y) => !(zone.walls ?? []).some(m => dans(m, x, y))), boite: [0, 0, zone.w, zone.h], murs: new Set()};
  }
  zones.set(zone, e);
  return e;
}
export function dessinerEauZone(ctx, c, eau, m) {
  const ok = dessinerEau(ctx, c, eau.boite, {t: m.t, type: eau.type, rive: eau.rive, cap: m.cap, vent: m.vent, couverture: m.couverture, eclair: m.eclair, fin: !!eau.rects});
  if (ok && eau.rects) detailEau(ctx, c, eau.rects, EAUX[eau.type].recul + .8, m, EAUX[eau.type].ecume);
  if (ok) rondsPluie(ctx, c, eau.rive, m.t, m.pluie);
  return ok;
}
