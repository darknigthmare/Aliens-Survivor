// v1.72 — Météo cohérente des extérieurs de campagne (dessin seul, horloge de jeu, aucun tirage moteur).
// Un seul état par monde pilote tout : couverture nuageuse, vent, pluie, orage, brume, particules.
// Le même vecteur de vent pousse les ombres de nuages au sol, la pluie, la poussière et les nappes.
// Climats : interprétations ORIGINALES par lieu (aucune scène reproduite). Valeurs PROVISOIRES.
export const CLIMATS = Object.freeze({
  hadley: {couverture: .8, pluie: .7, orage: .6, vent: 14, cap: .35, particule: "pluie", brume: "#7ba1b5"},
  fury161: {couverture: .9, pluie: .15, orage: 0, vent: 11, cap: 2.6, particule: "pluie", brume: "#8e979c"},
  planet4: {couverture: .55, pluie: .55, orage: .45, vent: 7, cap: 1.1, particule: "pluie", brume: "#8fa79a"},
  lv223: {couverture: .45, pluie: 0, orage: .2, vent: 18, cap: -.4, particule: "poussiere", brume: "#9c8060"},
  apres: {couverture: .85, pluie: 0, orage: .1, vent: 6, cap: .9, particule: "cendre", brume: "#7f7a76"},
  defaut: {couverture: .4, pluie: 0, orage: 0, vent: 5, cap: 0, particule: null, brume: "#8a9aa4"}
});
export const climatDe = world => CLIMATS[world?.id] ?? CLIMATS[world?.site] ?? CLIMATS.defaut;

const frac = v => v - Math.floor(v);
const hache = n => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const lisse = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

// État au temps t (s). Un front lent module tout ; le vent est intégré pour que la dérive ne saute pas.
// Hadley reprend son propre ciel (world-atmosphere.mjs) pour rester cohérent avec la pluie et la brume existantes.
export function meteoMonde(world, t, ciel = null, reduit = false) {
  const c = climatDe(world), T = reduit ? 0 : t, phi = world?.id?.length ?? 0, front = .5 + .5 * Math.sin(T * .021 + phi);
  const couverture = ciel ? .35 + .6 * ciel.cloud : Math.min(1, c.couverture * (.6 + .6 * front));
  const pluie = ciel ? ciel.rain : c.pluie * lisse(.35, .8, front);
  const orage = c.orage * lisse(.55, .95, ciel ? ciel.rain : front);
  const vitesse = c.vent * (.8 + .4 * front);
  // Dérive intégrée : vent = c.vent · (1 + .2 sin(.021 T + φ)), donc ∫ = c.vent · (T − .2/.021 · (cos(.021 T + φ) − cos φ)).
  const derive = c.vent * (T - .2 / .021 * (Math.cos(T * .021 + phi) - Math.cos(phi)));
  return {t: T, reduit, couverture, pluie, orage, vitesse, cap: c.cap, particule: c.particule, brume: c.brume,
    dx: Math.cos(c.cap) * derive, dy: Math.sin(c.cap) * derive, eclair: reduit ? 0 : eclair(T, orage, phi)};
}

// Éclair : au plus un par fenêtre de 6 s, double impulsion amortie (< 3 éclats/s, voile ≤ .28). Rien en mode réduit.
export function eclair(t, orage, graine = 0) {
  if (!(orage > .05)) return 0;
  const k = Math.floor(t / 6), h = hache(k + graine * 17);
  if (h > orage * .7) return 0;
  const d = t - (k * 6 + hache(k * 3.1 + graine) * 4.5);
  if (d < 0 || d > .9) return 0;
  return Math.max(Math.exp(-d * 9), d > .22 ? .7 * Math.exp(-(d - .22) * 7) : 0);
}

// Bruit de valeur fractal (4 octaves), périodique sur 256 cellules.
function bruit(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hache((a & 255) + (b & 255) * 263);
  return h(i, j) * (1 - u) * (1 - v) + h(i + 1, j) * u * (1 - v) + h(i, j + 1) * (1 - u) * v + h(i + 1, j + 1) * u * v;
}
export function fbm(x, y) {
  let s = 0, a = .5;
  for (let o = 0; o < 4; o++) { s += a * bruit(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; }
  return s / .9375;
}

const toiles = new WeakMap();
const ECHELLE_NUAGE = 22; // m par cellule de bruit : taches de 20 à 70 m, plusieurs par écran (lisibilité avant réalisme d’échelle)

// Ombres de nuages au sol, en coordonnées monde (le contexte est déjà en mètres, caméra appliquée).
// Calcul sur une grille de 48 × 32 points, étirée avec lissage : contour flou comme une vraie ombre portée.
export function ombresNuages(ctx, c, m) {
  if (m.couverture < .05) return;
  let t = toiles.get(ctx);
  const W = 48, H = 32;
  if (!t) {
    const cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, H) : typeof document !== "undefined" ? Object.assign(document.createElement("canvas"), {width: W, height: H}) : null;
    if (!cv) return;
    const g = cv.getContext("2d"), img = g?.createImageData?.(W, H);
    t = img?.data ? {cv, g, img} : {}; toiles.set(ctx, t); // toile sans pixels (contexte factice) : pas d'ombres
  }
  if (!t.img) return;
  const {img, g, cv} = t, seuil = 1 - m.couverture, a = 120 + 60 * m.orage;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const wx = c.x + (i + .5) / W * c.w - m.dx, wy = c.y + (j + .5) / H * c.h - m.dy;
    const n = fbm(wx / ECHELLE_NUAGE, wy / ECHELLE_NUAGE), k = (j * W + i) * 4;
    img.data[k] = 6; img.data[k + 1] = 10; img.data[k + 2] = 16;
    img.data[k + 3] = a * lisse(seuil - .08, seuil + .2, n);
  }
  g.putImageData(img, 0, 0);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1 - .85 * m.eclair;
  ctx.drawImage(cv, 0, 0, W, H, c.x, c.y, c.w, c.h); ctx.restore();
}

// Particules hors pluie (poussière de silice, cendre), en pixels écran, poussées par le même vent.
function particules(ctx, c, m) {
  const w = c.w * c.scale, h = c.h * c.scale * (c.verticalScale ?? 1), n = Math.min(140, Math.ceil(w * h / 5200));
  const cendre = m.particule === "cendre", vx = Math.cos(m.cap) * m.vitesse, vy = Math.sin(m.cap) * m.vitesse;
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(1 / c.scale, 1 / (c.scale * (c.verticalScale ?? 1)));
  ctx.fillStyle = cendre ? "rgba(200,196,190,.5)" : "rgba(196,160,112,.42)";
  for (let i = 0; i < n; i++) {
    const p = .5 + hache(i + 9) , sx = cendre ? 1.6 : 26 * p, sy = cendre ? 1.6 : 1.1;
    const x = frac(hache(i) + (m.t * vx * (cendre ? 1.2 : 5) * p - c.x * c.scale) / w) * w;
    const y = frac(hache(i + 99) + (m.t * (vy * (cendre ? 1.2 : 5) + (cendre ? 9 : 0)) * p - c.y * c.scale) / h) * h;
    ctx.save(); ctx.translate(x, y); ctx.rotate(cendre ? 0 : m.cap); ctx.fillRect(-sx / 2, -sy / 2, sx, sy); ctx.restore();
  }
  ctx.restore();
}

// Passe complète (extérieurs seulement). pluie : fonction de pluie existante, appelée avec un ciel compatible.
export function dessinerMeteo(ctx, c, m, pluie) {
  ombresNuages(ctx, c, m);
  // Ciel couvert : la lumière baisse ; brume teintée par le climat, plus dense en orage ou en tempête de poussière.
  ctx.save();
  ctx.fillStyle = "#0a0e14"; ctx.globalAlpha = .1 * m.couverture + .1 * m.orage; ctx.fillRect(c.x, c.y, c.w, c.h);
  ctx.fillStyle = m.brume; ctx.globalAlpha = m.particule === "poussiere" ? .06 + .1 * m.orage : .03 * m.couverture; ctx.fillRect(c.x, c.y, c.w, c.h);
  ctx.restore();
  if (!m.reduit && m.particule === "pluie" && m.pluie > .05 && pluie)
    pluie({t: m.t, reduced: false, rain: m.pluie, velocity: 40 + m.vitesse * 3.2, drift: Math.hypot(m.dx, m.dy) * 4.6});
  if (!m.reduit && (m.particule === "poussiere" || m.particule === "cendre")) particules(ctx, c, m);
  if (m.eclair > .01) {
    ctx.save(); ctx.fillStyle = "#dfe8ff"; ctx.globalAlpha = .28 * m.eclair; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.restore();
  }
}
