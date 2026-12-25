// v1.74 — Volume des modèles 2D (dessin seul, aucun état de partie, aucune image nouvelle).
// Ombres portées tirées de la silhouette des sprites, relief éclairé par la lampe du joueur, murs avec hauteur,
// sols sans répétition visible, massifs rocheux et chaussées. La lumière du décor vient du nord-ouest partout.
// Sans toile hors écran, chaque fonction rend false ou null et l'appelant garde son dessin. Valeurs PROVISOIRES.
import {tuilesLiquide} from "./liquides-v173.mjs";
const frac = v => v - Math.floor(v), hache = n => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const borne = v => v < 0 ? 0 : v > 1 ? 1 : v, lisse = (a, b, v) => { const k = borne((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export function toileRelief(w, h) {
  const c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h)
    : typeof document !== "undefined" ? Object.assign(document.createElement("canvas"), {width: w, height: h}) : null;
  const g = c?.getContext?.("2d");
  return g?.createImageData?.(1, 1)?.data ? {c, g, w, h} : null;
}
const prete = im => im?.complete && im.naturalWidth > 0;

// ---- Ombre portée : silhouette noire réduite à 48 px, donc floue une fois agrandie ---------------------------
const silhouettes = new WeakMap();
function silhouette(image) {
  if (silhouettes.has(image)) return silhouettes.get(image);
  const k = 48 / Math.max(image.naturalWidth, image.naturalHeight), w = Math.max(4, Math.round(image.naturalWidth * k)), h = Math.max(4, Math.round(image.naturalHeight * k)), m = 6;
  const t = toileRelief(w + 2 * m, h + 2 * m);
  if (t) {
    t.g.imageSmoothingQuality = "high";
    // Flou de boîte par neuf poses décalées, puis teinte : aucune lecture de pixel, donc aucun souci de file://.
    t.g.globalAlpha = .2; for (let j = -2; j <= 2; j += 2) for (let i = -2; i <= 2; i += 2) t.g.drawImage(image, m + i, m + j, w, h);
    t.g.globalAlpha = 1; t.g.globalCompositeOperation = "source-in"; t.g.fillStyle = "#03060a"; t.g.fillRect(0, 0, t.w, t.h);
    Object.assign(t, {iw: w, ih: h, m});
  }
  silhouettes.set(image, t); return t;
}
// Trois poses de plus en plus loin et légères, cuites en une image : contact net au pied, pénombre au bout.
const portees = new WeakMap();
function portee(image, dx, dy) { // décalage en pixels de silhouette, arrondi
  let m = portees.get(image); if (!m) portees.set(image, m = new Map());
  const cle = dx * 256 + dy; if (m.has(cle)) return m.get(cle);
  const s = silhouette(image), gx = Math.abs(dx), gy = Math.abs(dy), t = s && toileRelief(s.w + 2 * gx, s.h + 2 * gy);
  if (t) for (const [d, a] of [[.12, .62], [.5, .42], [1, .28]]) { t.g.globalAlpha = a; t.g.drawImage(s.c, gx + dx * d, gy + dy * d); }
  m.set(cle, t); return t;
}
// Boîte de l'image (x, y centre). haut : hauteur apparente de l'objet, dans l'unité du contexte.
// quart : l'image est tournée de 90° ; w et h restent ceux de l'image avant rotation.
export function ombrePortee(ctx, image, x, y, w, h, haut, alpha = .55, quart = false) {
  if (!prete(image)) return false;
  const s = silhouette(image);
  if (!s) return false;
  const kx = w / s.iw, ky = h / s.ih, u = haut * .75, v = haut, t = portee(image, Math.round((quart ? v : u) / kx), Math.round((quart ? -u : v) / ky));
  if (!t) return false;
  const base = ctx.globalAlpha, l = t.w * kx, k = t.h * ky;
  ctx.globalAlpha = base * alpha;
  if (quart) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 2); ctx.drawImage(t.c, -l / 2, -k / 2, l, k); ctx.restore(); }
  else ctx.drawImage(t.c, x - l / 2, y - k / 2, l, k);
  ctx.globalAlpha = base; return true;
}

// Ombre de contact d'un acteur : tache douce, partagée.
let tache;
export function ombreContact(ctx, x, y, r, alpha = .5) {
  if (tache === undefined) {
    const t = toileRelief(48, 48); tache = t?.c ?? null;
    if (t) { const d = t.g.createRadialGradient(24, 24, 2, 24, 24, 24); d.addColorStop(0, "#02050af0"); d.addColorStop(.45, "#02050a90"); d.addColorStop(1, "#02050a00"); t.g.fillStyle = d; t.g.fillRect(0, 0, 48, 48); }
  }
  if (!tache) return false;
  const b = ctx.globalAlpha; ctx.globalAlpha = b * alpha; ctx.drawImage(tache, x - r + r * .22, y - r * .72 + r * .3, 2 * r, 1.44 * r); ctx.globalAlpha = b;
  return true;
}

// ---- Relief éclairé : 4 cartes de lumière (E, S, O, N) déduites de la luminance et du bord du sprite ---------
export const COTE_RELIEF = 160;
// Pur : rgba c × l → quatre alphas (Uint8) de lumière reçue depuis +x, +y, −x, −y.
export function cartesRelief(rgba, c, l) {
  const z = new Float32Array(c * l), out = [0, 1, 2, 3].map(() => new Uint8ClampedArray(c * l));
  for (let i = 0; i < c * l; i++) z[i] = (rgba[i * 4] * .3 + rgba[i * 4 + 1] * .59 + rgba[i * 4 + 2] * .11) / 255 * .55 * rgba[i * 4 + 3] / 255 + rgba[i * 4 + 3] / 255 * .5;
  const v = (i, j) => z[Math.min(l - 1, Math.max(0, j)) * c + Math.min(c - 1, Math.max(0, i))];
  for (let j = 0; j < l; j++) for (let i = 0; i < c; i++) {
    const o = j * c + i, a = rgba[o * 4 + 3] / 255;
    if (a < .1) continue;
    // Deux échelles : le grain et la forme générale.
    const nx = -(v(i + 1, j) - v(i - 1, j)) * 2.2 - (v(i + 4, j) - v(i - 4, j)) * 1.1, ny = -(v(i, j + 1) - v(i, j - 1)) * 2.2 - (v(i, j + 4) - v(i, j - 4)) * 1.1, n = 1 / Math.sqrt(1 + nx * nx + ny * ny);
    const f = [nx, ny, -nx, -ny];
    for (let k = 0; k < 4; k++) out[k][o] = 255 * a * borne(f[k] * n) ** 1.15;
  }
  return out;
}
const reliefs = new WeakMap(); let budget = 0, instant = -1;
function relief(image, t) {
  if (reliefs.has(image)) return reliefs.get(image);
  if (t !== instant) { instant = t; budget = 1; } // une seule carte construite par image d'écran
  if (!budget) return null;
  budget--; let r = null;
  try {
    const k = Math.min(1, COTE_RELIEF / Math.max(image.naturalWidth, image.naturalHeight)), w = Math.max(2, Math.round(image.naturalWidth * k)), h = Math.max(2, Math.round(image.naturalHeight * k)), s = toileRelief(w, h);
    if (s) {
      s.g.drawImage(image, 0, 0, w, h);
      const cartes = cartesRelief(s.g.getImageData(0, 0, w, h).data, w, h);
      r = cartes.map(a => { const d = toileRelief(w, h), im = d.g.createImageData(w, h); for (let i = 0; i < w * h; i++) { im.data[i * 4] = 255; im.data[i * 4 + 1] = 236; im.data[i * 4 + 2] = 200; im.data[i * 4 + 3] = a[i]; } d.g.putImageData(im, 0, 0); return d.c; });
    }
  } catch { r = null; } // image d'une autre origine (file://) : pas de lecture, pas de relief
  reliefs.set(image, r); return r;
}
// lampe : {x, y, cap, t, force}. Dessine sur le sprite la lumière reçue du côté de la lampe.
export function reliefLampe(ctx, image, x, y, w, h, lampe, quart = false) {
  if (!lampe || !prete(image)) return false;
  const dx = lampe.x - x, dy = lampe.y - y, d = Math.max(0, Math.hypot(dx, dy) - Math.min(w, h) * .3), portee = 13;
  if (d > portee) return false;
  const face = Math.cos(Math.atan2(-dy, -dx) - lampe.cap), f = (1 - d / portee) ** 1.4 * (.35 + .65 * lisse(.55, .92, face)) * (lampe.force ?? 1);
  if (f < .03) return false;
  const r = relief(image, lampe.t);
  if (!r) return false;
  const n = Math.hypot(dx, dy) || 1, u = (quart ? dy : dx) / n, v = (quart ? -dx : dy) / n, b = ctx.globalAlpha;
  ctx.save(); ctx.translate(x, y); if (quart) ctx.rotate(Math.PI / 2);
  ctx.globalCompositeOperation = "lighter";
  for (const [k, q] of [[u > 0 ? 0 : 2, Math.abs(u)], [v > 0 ? 1 : 3, Math.abs(v)]]) if (q > .08) { ctx.globalAlpha = b * Math.min(1, f * q); ctx.drawImage(r[k], -w / 2, -h / 2, w, h); }
  ctx.restore(); return true;
}

// ---- Murs : ombre au sol, arête éclairée et face sud ----------------------------------------------------------
const degrades = new WeakMap();
const degrade = ctx => {
  let g = degrades.get(ctx);
  if (!g) { g = ctx.createLinearGradient(0, 0, 0, 1); g.addColorStop(0, "#02050acc"); g.addColorStop(.35, "#02050a70"); g.addColorStop(1, "#02050a00"); degrades.set(ctx, g); }
  return g;
};
// À dessiner pour tous les murs AVANT le premier mur : les murs voisins recouvrent les ombres intérieures.
export function ombreMur(ctx, [x, y, w, h], haut) {
  const g = degrade(ctx);
  ctx.save(); ctx.fillStyle = g; const base = ctx.globalAlpha;
  ctx.globalAlpha = base * .8;
  ctx.save(); ctx.translate(x, y + h); ctx.transform(1, 0, .55 * haut, haut, 0, 0); ctx.fillRect(0, 0, w, 1); ctx.restore(); // sud
  ctx.save(); ctx.translate(x + w, y); ctx.transform(0, 1, .6 * haut, .75 * haut, 0, 0); ctx.fillRect(0, 0, h, 1); ctx.restore(); // est
  ctx.globalAlpha = base * .35; // occlusion au pied des deux autres côtés
  ctx.save(); ctx.translate(x, y); ctx.scale(1, -haut * .35); ctx.fillRect(0, 0, w, 1); ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.transform(0, 1, -haut * .35, 0, 0, 0); ctx.fillRect(0, 0, h, 1); ctx.restore();
  ctx.restore();
}
// Pur : parties de chaque côté d'un mur qu'aucun autre mur ne touche. {s, n, e, o} : listes de [début, fin].
export function aretesExposees(murs) {
  return new Map(murs.map(m => {
    const [x, y, w, h] = m, cote = (a, b, touche) => {
      let libres = [[a, b]];
      for (const q of murs) {
        if (q === m) continue;
        const p = touche(q); if (!p) continue;
        libres = libres.flatMap(([u, v]) => p[1] <= u || p[0] >= v ? [[u, v]] : [[u, p[0]], [p[1], v]].filter(([c, d]) => d - c > .05));
      }
      return libres;
    }, H = Y => q => q[1] < Y && q[1] + q[3] > Y && [q[0], q[0] + q[2]], V = X => q => q[0] < X && q[0] + q[2] > X && [q[1], q[1] + q[3]];
    return [m, {s: cote(x, x + w, H(y + h + .06)), n: cote(x, x + w, H(y - .06)), e: cote(y, y + h, V(x + w + .06)), o: cote(y, y + h, V(x - .06))}];
  }));
}
const aretes = new WeakMap();
// Dessus éclairé au nord-ouest, face sud à l'ombre : seulement le long du vide, jamais entre deux murs accolés.
export function volumeMur(ctx, zone, mur, haut) {
  let a = aretes.get(zone); if (!a) aretes.set(zone, a = aretesExposees(zone.walls));
  const [x, y, w, h] = mur, c = a.get(mur), f = Math.min(haut * .6, h * .4), e = Math.min(.08, w * .1, h * .1);
  if (!c) return;
  ctx.fillStyle = "#03070aa0"; for (const [u, v] of c.s) ctx.fillRect(u, y + h - f, v - u, f);
  ctx.fillStyle = "#e6eef230"; for (const [u, v] of c.s) ctx.fillRect(u, y + h - f - e, v - u, e);
  for (const [u, v] of c.n) ctx.fillRect(u, y, v - u, e);
  for (const [u, v] of c.o) ctx.fillRect(x, u, e, v - u);
  ctx.fillStyle = "#00000070"; for (const [u, v] of c.e) ctx.fillRect(x + w - e, u, e, v - u);
  for (const [u, v] of c.s) ctx.fillRect(u, y + h - e, v - u, e);
}

// ---- Sol sans répétition : méga-tuile périodique faite de tampons tournés et fondus -----------------------------
export function megaTuile(image, repetitions = 4, cote = 320) {
  if (!prete(image)) return null;
  const n = repetitions * cote, t = toileRelief(n, n), p = t && toileRelief(cote * .92 | 0, cote * .92 | 0);
  if (!p) return null;
  for (let j = 0; j < repetitions; j++) for (let i = 0; i < repetitions; i++) t.g.drawImage(image, i * cote, j * cote, cote, cote);
  const r = p.w / 2, masque = p.g.createRadialGradient(r, r, r * .4, r, r, r);
  masque.addColorStop(0, "#000"); masque.addColorStop(.6, "#000000c8"); masque.addColorStop(1, "#0000");
  const nb = (repetitions * 4) ** 2;
  for (let k = 0; k < nb; k++) {
    // Un tampon : morceau de la tuile, tourné et décentré, découpé par un disque doux.
    p.g.globalCompositeOperation = "source-over"; p.g.clearRect(0, 0, p.w, p.h); p.g.save(); p.g.translate(r, r); p.g.rotate(hache(k) * Math.PI * 2); if (hache(k + 7) > .5) p.g.scale(-1, 1);
    // Tuiles en miroir : le tampon est pris au centre d'un quart, loin des axes de symétrie qui dessinent des rosaces.
    const ox = -(hache(k * 3 + 1) > .5 ? .25 : .75) * cote + (hache(k + 11) - .5) * cote * .12, oy = -(hache(k * 5 + 2) > .5 ? .25 : .75) * cote + (hache(k + 13) - .5) * cote * .12;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) p.g.drawImage(image, i * cote + ox, j * cote + oy, cote, cote);
    p.g.restore(); p.g.globalCompositeOperation = "destination-in"; p.g.fillStyle = masque; p.g.fillRect(0, 0, p.w, p.h);
    // Semis régulier et tremblé : la mégatuile entière est recouverte ; débords recopiés pour rester périodique.
    const m = Math.ceil(Math.sqrt(nb)), x = ((k * 7 % nb) % m + hache(k + 31)) / m * n, y = (Math.floor((k * 7 % nb) / m) + hache(k + 57)) / m * n;
    for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) if (x + a > -r && x + a < n + r && y + b > -r && y + b < n + r) t.g.drawImage(p.c, x + a - r, y + b - r);
  }
  // Grandes plages plus sombres ou plus claires : usure et humidité à l'échelle du terrain.
  for (let k = 0; k < repetitions * 5; k++) {
    const x = hache(k + 200) * n, y = hache(k + 300) * n, q = cote * (.45 + .7 * hache(k + 400)), c = k % 3 ? "4,8,12" : "190,186,172", f = k % 3 ? .17 : .1;
    for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) {
      if (x + a < -q || x + a > n + q || y + b < -q || y + b > n + q) continue;
      const d = t.g.createRadialGradient(x + a, y + b, 0, x + a, y + b, q); d.addColorStop(0, `rgba(${c},${f})`); d.addColorStop(1, `rgba(${c},0)`); t.g.fillStyle = d; t.g.fillRect(x + a - q, y + b - q, 2 * q, 2 * q);
    }
  }
  return Object.assign(t.c, {src: `mega:${image.src}`, complete: true, naturalWidth: n, naturalHeight: n});
}
const sols = new WeakMap();
// Même contrat qu'une image chargée ; rend l'image d'origine tant que la mégatuile est impossible.
export function solVarie(image) {
  if (!prete(image)) return image;
  if (!sols.has(image)) sols.set(image, megaTuile(image));
  return sols.get(image) ?? image;
}
export const REPETITIONS_SOL = im => String(im?.src).startsWith("mega:") ? 4 : 1;

// ---- Matières procédurales : chaussée usée et dalles anciennes (tuiles périodiques 256²) ------------------------
const MATIERES = {bitume: [[64, 67, 68], .26], dalle: [[104, 99, 88], .34]}, matieres = new Map();
export function matiere(nom) {
  if (matieres.has(nom)) return matieres.get(nom);
  const N = 256, t = toileRelief(N, N), T = t && tuilesLiquide(); let c = null;
  if (t) {
    const im = t.g.createImageData(N, N), [base, contraste] = MATIERES[nom], dalle = nom === "dalle";
    const z = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const g = hache(i * 1.31 + j * 57.7), g2 = hache((i >> 1) * 3.1 + (j >> 1) * 91.3); let v = .5 * g + .3 * g2 + .35 * T.h[((j * 2) & 255) * N + ((i * 3) & 255)];
      v -= 1.3 * lisse(dalle ? .9 : .8, 1, T.caustique[j * N + i]) * lisse(-.1, .5, T.h[((j + 90) & 255) * N + i]); // fissures par endroits
      if (dalle) { const r = (j / 64) | 0, u = (i + (r & 1) * 42) % 85, w = j % 64, b = Math.min(u, 84 - u, w, 63 - w); v += .75 * (hache(r * 9 + (((i + (r & 1) * 42) % N) / 85 | 0)) - .5) - (.5 + .7 * hache(r * 5 + 1)) * (1 - lisse(0, 2.6, b + 1.6 * T.h[((j * 5) & 255) * N + ((i * 5) & 255)])); }
      z[j * N + i] = v;
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = z[j * N + i], e = (v - z[((j + 255) & 255) * N + ((i + 255) & 255)]) * .3, l = 1 + contraste * (v - .4) + e, o = (j * N + i) * 4;
      for (let q = 0; q < 3; q++) im.data[o + q] = base[q] * l; im.data[o + 3] = 255;
    }
    t.g.putImageData(im, 0, 0); c = Object.assign(t.c, {src: `matiere:${nom}`, complete: true, naturalWidth: N, naturalHeight: N});
  }
  matieres.set(nom, c); return c;
}

// ---- Massif rocheux : relief calculé pour un mur extérieur sans modèle -----------------------------------------
// Pur : remplit rgba (w × h) pour un massif de lm × hm mètres. Alpha nul hors du contour, qui reste dans le mur.
// Blocs fracturés : pavage de Voronoï dont chaque bloc est un pan incliné ; un second pavage, plus fin, l'écaille.
export function ombrerMassif(rgba, w, h, lm, hm, teinte, graine = 0) {
  const T = tuilesLiquide(), N = 256, z = new Float32Array(w * h), ton = new Float32Array(w * h), m = Math.min(lm, hm), d1 = hache(graine) * 256 | 0;
  const bruit = (x, y, k, a) => T.h[((y * k + a) & 255) * N + ((x * k + d1) & 255)];
  const pan = (x, y, g, s) => { // bloc le plus proche : [hauteur du pan, jointure, identifiant, centre x, centre y]
    const ci = Math.floor(x / g), cj = Math.floor(y / g); let f1 = 1e9, f2 = 1e9, id = 0, px = 0, py = 0;
    for (let b = cj - 1; b <= cj + 1; b++) for (let a = ci - 1; a <= ci + 1; a++) {
      const n = a * 13.7 + b * 71.9 + s, ex = (a + .1 + .8 * hache(n)) * g, ey = (b + .1 + .8 * hache(n + 4.4)) * g, d = (x - ex) * (x - ex) + (y - ey) * (y - ey) * 1.5;
      if (d < f1) { f2 = f1; f1 = d; id = n; px = ex; py = ey; } else if (d < f2) f2 = d;
    }
    return [((x - px) * (hache(id + 9) - .5) + (y - py) * (hache(id + 17) - .5)) * 1.5 + (hache(id + 23) - .3) * g * .5, borne((Math.sqrt(f2) - Math.sqrt(f1)) / (g * .16)), id, px, py];
  };
  const g1 = Math.max(1.6, m * .27), g2 = g1 * .36;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x0 = (i + .5) / w * lm, y0 = (j + .5) / h * hm, q = m * .03, x = x0 + q * bruit(x0, y0, 7, 0), y = y0 + q * bruit(x0, y0, 7, 90), bord = Math.min(x0, y0, lm - x0, hm - y0);
    const A = pan(x, y, g1, graine), c = Math.min(A[3], A[4], lm - A[3], hm - A[4]);
    // Seuls des blocs d'angle manquent : ailleurs la roche va jusqu'à la limite du mur, pour ne pas buter sur du vide.
    if (bord < m * .025 * (1.2 + bruit(x0, y0, 11, 30)) || c < g1 * .5 * hache(A[2] + 31) && Math.min(A[3], lm - A[3]) + Math.min(A[4], hm - A[4]) < g1 * 1.3) continue;
    const B = pan(x, y, g2, graine + 5), dome = Math.sqrt(borne(bord / (m * .5)));
    z[j * w + i] = .2 + m * .34 * dome + A[0] + B[0] * .55 - (1 - A[1]) * g1 * .07 - (1 - B[1]) * g2 * .045 + bruit(x, y, 23, 12) * .07;
    if (z[j * w + i] < .05) z[j * w + i] = .05;
    ton[j * w + i] = .86 + .2 * hache(A[2] + 2) + .08 * hache(B[2]);
  }
  const pas = lm / w;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, o = k * 4; if (!z[k]) { rgba[o + 3] = 0; continue; }
    const g = i ? z[k - 1] : 0, dr = i + 1 < w ? z[k + 1] : 0, ht = j ? z[k - w] : 0, bs = j + 1 < h ? z[k + w] : 0;
    const nx = Math.max(-2.5, Math.min(2.5, (g - dr) / (2 * pas))), ny = Math.max(-2.5, Math.min(2.5, (ht - bs) / (2 * pas))), n = 1 / Math.sqrt(1 + nx * nx + ny * ny);
    const l = borne((-nx * .5 - ny * .55 + .6) * n), creux = borne(.85 + ((z[k] * 4 - g - dr - ht - bs) / pas) * .2);
    const v = (.2 + .9 * l) * (.5 + .5 * creux) * ton[k] * (.88 + .24 * hache(i * 1.7 + j * 71.3));
    for (let q = 0; q < 3; q++) rgba[o + q] = teinte[q] * v; rgba[o + 3] = 255;
  }
}
const massifs = new WeakMap();
export function massif(ctx, mur, teinte) {
  let t = massifs.get(mur);
  if (t === undefined) {
    const [x, y, lm, hm] = mur, k = Math.min(11, 360 / Math.max(lm, hm)); t = toileRelief(Math.max(8, Math.round(lm * k)), Math.max(8, Math.round(hm * k)));
    if (t) { const im = t.g.createImageData(t.w, t.h); ombrerMassif(im.data, t.w, t.h, lm, hm, teinte, x * 3 + y); t.g.putImageData(im, 0, 0); }
    massifs.set(mur, t);
  }
  if (!t) return false;
  t.c.complete = true; t.c.naturalWidth = t.w; t.c.naturalHeight = t.h;
  const [x, y, w, h] = mur; ombrePortee(ctx, t.c, x + w / 2, y + h / 2, w, h, Math.min(3, Math.min(w, h) * .2), .7);
  ctx.drawImage(t.c, x, y, w, h); return true;
}
// Socle : ombre douce qui remplace l'aplat sous un modèle posé sur son mur de collision.
export function socle(ctx, [x, y, w, h]) {
  const r = Math.min(w, h), e = r * .5;
  return ombreContact(ctx, x + w / 2 - .11 * w, y + h / 2, w * .5 + e * .5, .5) && ombreContact(ctx, x + w / 2, y + h / 2 + .1 * h, Math.max(w * .55, h * .7), .35);
}

// ---- Plan d'une zone : ce que chaque mur extérieur doit montrer ---------------------------------------------------
const SANS_VOLUME = new Set(["road", "path", "pad", "landingPad", "water", "wheat", "field", "grate", "vent", "pipe", "rail", "workLight", "beacon"]);
export const projetteOmbre = genre => !SANS_VOLUME.has(genre);
const plans = new WeakMap();
// Ensemble des murs qu'un modèle (rocher, toit, cuve…) occupe déjà.
export function mursHabilles(zone) {
  let p = plans.get(zone);
  if (!p) {
    p = new Set();
    if (zone.exterior) for (const m of zone.walls ?? []) for (const o of zone.props ?? []) {
      if (!projetteOmbre(o.kind) || !(o.w > 2)) continue;
      const lx = Math.min(m[0] + m[2], o.x + o.w / 2) - Math.max(m[0], o.x - o.w / 2), ly = Math.min(m[1] + m[3], o.y + o.h / 2) - Math.max(m[1], o.y - o.h / 2);
      if (lx > 0 && ly > 0 && lx * ly > .8 * m[2] * m[3]) { p.add(m); break; }
    }
    plans.set(zone, p);
  }
  return p;
}

// ---- Survie : murs de la grille ----------------------------------------------------------------------------------
// Case par case (les voisines ne sont que lues) : le cache de terrain peut peindre par morceaux sans couture.
let fondu;
export function volumeGrille(ctx, grille, cols, lignes, x0, y0, x1, y1, T, plein) {
  if (fondu === undefined) {
    const t = toileRelief(1, 32); fondu = t?.c ?? null;
    if (t) { const g = t.g.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, "#02050ad0"); g.addColorStop(.4, "#02050a66"); g.addColorStop(1, "#02050a00"); t.g.fillStyle = g; t.g.fillRect(0, 0, 1, 32); }
  }
  if (!fondu) return false;
  const mur = (x, y) => x >= 0 && y >= 0 && x < cols && y < lignes && plein(grille[y * cols + x]);
  const cote = (x, y, a, l, p, force) => { ctx.save(); ctx.globalAlpha = force; ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(fondu, 0, 0, l, p); ctx.restore(); };
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const X = x * T, Y = y * T;
    if (mur(x, y)) {
      if (y + 1 < lignes && !mur(x, y + 1)) { ctx.fillStyle = "#03070a9c"; ctx.fillRect(X, Y + T * .64, T, T * .36); ctx.fillStyle = "#dfe9ee38"; ctx.fillRect(X, Y + T * .6, T, T * .045); }
      ctx.fillStyle = "#dfe9ee2e"; if (y && !mur(x, y - 1)) ctx.fillRect(X, Y, T, 1.5); if (x && !mur(x - 1, y)) ctx.fillRect(X, Y, 1.5, T);
      ctx.fillStyle = "#0000006b"; if (x + 1 < cols && !mur(x + 1, y)) ctx.fillRect(X + T - 2, Y, 2, T);
    } else {
      if (mur(x, y - 1)) cote(X, Y, 0, T, T * .7, .8);
      if (mur(x - 1, y)) cote(X, Y + T, -Math.PI / 2, T, T * .5, .65);
      if (mur(x, y + 1)) cote(X + T, Y + T, Math.PI, T, T * .22, .45);
      if (mur(x + 1, y)) cote(X + T, Y, Math.PI / 2, T, T * .22, .45);
    }
  }
  return true;
}
