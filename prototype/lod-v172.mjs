// v1.72 — Niveaux de détail des sprites (chaîne de mipmaps en Canvas 2D).
// Une image source (souvent 512 px) dessinée à 40 px d'écran fait crénelage et coûte un filtrage complet
// à chaque image. On choisit le plus petit niveau (64, 128, 256 px) au moins aussi large que l'affichage
// en pixels réels, construit une fois par réductions de moitié successives en filtrage haute qualité.
export const NIVEAUX_LOD = Object.freeze([64, 128, 256]);
export const statsLOD = {construits: 0, servis: 0};
const chaines = new WeakMap();

const toile = (w, h) => typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h)
  : typeof document !== "undefined" ? Object.assign(document.createElement("canvas"), {width: w, height: h}) : null;

function niveau(image, n, nw) {
  let chaine = chaines.get(image);
  if (!chaine) { chaine = new Map(); chaines.set(image, chaine); }
  if (chaine.has(n)) return chaine.get(n);
  // Source : le niveau au-dessus, ou l'original s'il fait au plus le double (jamais de réduction > ×2).
  const src = n * 2 >= nw ? image : niveau(image, n * 2, nw);
  if (!src) return null;
  const nh = image.naturalHeight ?? image.height, h = Math.max(1, Math.round(n * nh / nw)), c = toile(n, h);
  const g = c?.getContext("2d");
  if (!g) { chaine.set(n, null); return null; }
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  g.drawImage(src, 0, 0, n, h);
  chaine.set(n, c); statsLOD.construits++;
  return c;
}

// largeur : largeur de dessin dans le repère courant ; le facteur d'échelle du contexte donne les pixels réels.
export function imageLOD(ctx, image, largeur) {
  const nw = image?.naturalWidth ?? 0;
  if (!(nw > NIVEAUX_LOD[0]) || !(image.complete ?? true)) return image;
  const m = ctx?.getTransform?.(), pixels = Math.abs(largeur) * (m ? Math.hypot(m.a, m.b) : 1);
  const n = NIVEAUX_LOD.find(v => v >= pixels);
  if (!n || n >= nw) return image;
  const r = niveau(image, n, nw);
  if (!r) return image;
  statsLOD.servis++;
  return r;
}

// Streaming : libère la chaîne d'une image qui ne sert plus (zone lointaine). Reconstruite au besoin.
export const libererLOD = image => chaines.delete(image);
