// v1.72 — Carte de lumière en lumens (dessin seul, aucun état de partie).
// Une couche d'obscurité ambiante, puis chaque source retire de l'ombre selon son éclairement
// E = lumens / (4π d²) (lux), saturé par 1 − exp(−E / E0). Les murs bloquent la lumière :
// polygone de visibilité par lancer de rayons sur une grille d'occupation. Rendu à résolution
// réduite (cellules floues), puis étiré sur l'écran : la lumière est douce par nature.
export const LUMIERE = Object.freeze({
  E0: 1,            // lux pour lequel une source retire 63 % de l'ombre (PROVISOIRE)
  luxMin: 0.08,     // au-delà, la source n'éclaire plus rien de visible
  rayons: 72,       // rayons du polygone de visibilité
  pasRayon: 0.25,   // m
  reduction: 4,     // la carte est calculée à 1/4 de la résolution de l'écran
  arrets: 10        // arrêts du dégradé en 1/d²
});

export const porteeLumens = lumens => Math.sqrt(lumens / (4 * Math.PI * LUMIERE.luxMin)); // m
export const eclairement = (lumens, d) => lumens / (4 * Math.PI * Math.max(d, 0.35) ** 2); // lux, 35 cm de cœur
export const retrait = lux => 1 - Math.exp(-lux / LUMIERE.E0);

// Polygone de visibilité (mètres) : chaque rayon avance jusqu'au premier point opaque ou à la portée.
export function visibilite(x, y, portee, opaque, cone = null) {
  const n = LUMIERE.rayons, pts = [];
  const a0 = cone ? cone.cap - cone.demi : 0, da = cone ? 2 * cone.demi / n : 2 * Math.PI / n;
  if (cone) pts.push([x, y]);
  for (let i = 0; i <= (cone ? n : n - 1); i++) {
    const a = a0 + i * da, cx = Math.cos(a), cy = Math.sin(a);
    let d = 0;
    while (d < portee && !(opaque && opaque(x + cx * (d + LUMIERE.pasRayon), y + cy * (d + LUMIERE.pasRayon)))) d += LUMIERE.pasRayon;
    pts.push([x + cx * Math.min(d + LUMIERE.pasRayon * .6, portee), y + cy * Math.min(d + LUMIERE.pasRayon * .6, portee)]);
  }
  return pts;
}

const toiles = new WeakMap();
function toile(ctx, w, h) {
  let t = toiles.get(ctx);
  const W = Math.max(1, Math.ceil(w / LUMIERE.reduction)), H = Math.max(1, Math.ceil(h / LUMIERE.reduction));
  if (!t) {
    const c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, H) : typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (!c) return null;
    t = {c, g: c.getContext("2d")}; toiles.set(ctx, t);
  }
  if (t.c.width !== W || t.c.height !== H) { t.c.width = W; t.c.height = H; }
  return t;
}

// sources : [{x, y, lumens, couleur?, cone?: {cap, demi}}] en mètres ; vue : {X, Y, e (px/m), sy}.
// ombre : opacité de l'obscurité ambiante (0 = plein jour). Renvoie false sans ombre ou sans toile hors écran.
export function dessinerCarteLumiere(ctx, largeur, hauteur, vue, ombre, sources, opaque) {
  if (!(ombre > 0.01)) return false;
  const t = toile(ctx, largeur, hauteur);
  if (!t) return false;
  const {g, c} = t, k = 1 / LUMIERE.reduction, sy = vue.sy ?? 1;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = `rgba(2,6,9,${ombre.toFixed(3)})`; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "destination-out";
  const lueurs = [];
  for (const s of sources) {
    const portee = porteeLumens(s.lumens), px = vue.X(s.x) * k, py = vue.Y(s.y) * k, r = portee * vue.e * k;
    if (px + r < 0 || py + r * sy < 0 || px - r > c.width || py - r * sy > c.height) continue;
    const poly = visibilite(s.x, s.y, portee, opaque, s.cone);
    g.save(); g.beginPath();
    poly.forEach(([x, y], i) => (i ? g.lineTo : g.moveTo).call(g, vue.X(x) * k, vue.Y(y) * k));
    g.closePath(); g.clip();
    g.translate(px, py); g.scale(1, sy);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
    for (let i = 0; i <= LUMIERE.arrets; i++) {
      const f = i / LUMIERE.arrets;
      grad.addColorStop(f, `rgba(0,0,0,${retrait(eclairement(s.lumens, f * portee)).toFixed(3)})`);
    }
    g.fillStyle = grad; g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
    if (s.couleur) lueurs.push({s, poly, px: px / k, py: py / k, r: r / k});
  }
  ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(c, 0, 0, c.width, c.height, 0, 0, c.width / k, c.height / k);
  // Teinte des sources colorées, ajoutée sur la scène (couleur de la lampe, pas d'effet sur l'ombre).
  ctx.globalCompositeOperation = "lighter";
  for (const {s, poly, px, py, r} of lueurs) {
    ctx.save(); ctx.beginPath();
    poly.forEach(([x, y], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, vue.X(x), vue.Y(y)));
    ctx.closePath(); ctx.clip();
    ctx.translate(px, py); ctx.scale(1, sy);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * .55);
    grad.addColorStop(0, s.couleur + "26"); grad.addColorStop(1, s.couleur + "00");
    ctx.fillStyle = grad; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.restore();
  }
  ctx.restore();
  return true;
}

// Grille d'occupation d'une zone (murs en rectangles [x, y, w, h], mètres), mise en cache par zone.
const grilles = new WeakMap();
export function opaciteZone(zone, pas = 0.5) {
  let o = grilles.get(zone);
  if (o) return o;
  const W = Math.ceil(zone.w / pas), H = Math.ceil(zone.h / pas), plein = new Uint8Array(W * H);
  for (const [x, y, w, h] of zone.walls ?? []) {
    for (let j = Math.max(0, Math.floor(y / pas)); j < Math.min(H, Math.ceil((y + h) / pas)); j++)
      for (let i = Math.max(0, Math.floor(x / pas)); i < Math.min(W, Math.ceil((x + w) / pas)); i++) plein[j * W + i] = 1;
  }
  o = (x, y) => { const i = Math.floor(x / pas), j = Math.floor(y / pas); return i < 0 || j < 0 || i >= W || j >= H || plein[j * W + i] === 1; };
  grilles.set(zone, o);
  return o;
}

// Sources d'une zone de campagne : props lumineux (lumens PROVISOIRES, ordres de grandeur réels).
export const LUMENS_PROPS = Object.freeze({
  console: {lumens: 120, couleur: "#7dffc0"}, operationsCRT: {lumens: 120, couleur: "#ffb45a"},
  beacon: {lumens: 260, couleur: "#ff5a48"}, generator: {lumens: 320, couleur: "#ffc070"},
  furnace: {lumens: 1800, couleur: "#ff7a2a"}, tank: {lumens: 40, couleur: "#9ad8ff"}
});
export function sourcesDeZone(zone) {
  const out = [];
  for (const p of zone.props ?? []) {
    const l = LUMENS_PROPS[p.kind];
    // La source est posée juste devant le prop (le centre est dans son volume).
    if (l) out.push({x: p.x, y: p.y + Math.min(p.h ?? 1, 2) / 2 + .2, lumens: l.lumens, couleur: l.couleur});
  }
  return out;
}
