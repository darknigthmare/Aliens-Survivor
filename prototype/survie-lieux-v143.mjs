// v1.43, second lot — Objets posés dans des lieux nommés (bible 179 §3 « Objets posés sur la carte »,
// §4 point 7). Sur la carte de Survie, deux ou trois lieux (armurerie, infirmerie, atelier) contiennent
// chacun un objet réel, à prendre une seule fois : un rang d'arme, un soin complet, un rang de passif.
// Déterminisme : le placement vient d'un générateur dérivé de la graine, propre au module ; s.rng n'est
// ni lu ni modifié. Les lieux ne sont pas solides : ni la navigation ni le combat ne changent.
// TOUTES LES VALEURS SONT PROVISOIRES (jamais mesurées avec des joueurs). Visuel BLOCKOUT : cadres et
// libellés. Noms et textes originaux. Registre : data/gameplay-genre2.v143.json.

import {grilleDe} from "./grille-v144.mjs"; // v1.44 : la grille fait 128 × 88 cases avec le plan en quartiers
const TILE = 32, COLS = 64, ROWS = 44; // identiques à core.mjs (vérifié par le test du module)
export const LIEUX_GRILLE = Object.freeze({TILE, COLS, ROWS});

export const LIEUX = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  min: 2, max: 3,        // lieux par carte
  nearCells: 10,         // distance de marche minimale au départ, en cases
  spacing: 380,          // écart minimal entre deux lieux, en pixels
  clearance: 120,        // écart minimal au relais, au pad, aux caches, aux casiers
  half: 22,              // demi-côté du cadre, en pixels
  reach: 30,             // portée de prise
  rankCap: 8             // rang maximal d'une arme (celui du moteur)
});
export const LIEU_DEFS = Object.freeze([
  Object.freeze({id: "armurerie", label: "Armurerie", objet: "rang d’arme", couleur: "#d9a441"}),
  Object.freeze({id: "infirmerie", label: "Infirmerie", objet: "soin complet", couleur: "#7fe0a0"}),
  Object.freeze({id: "atelier", label: "Atelier", objet: "rang de passif", couleur: "#7fb8e0"})
]);
export const LIEU_IDS = Object.freeze(LIEU_DEFS.map(d => d.id));
const def = id => LIEU_DEFS.find(d => d.id === id);

export function lieuxGraine(seed) {
  let x = (Math.imul((seed >>> 0) ^ 0x51ed270b, 0x9e3779b1) ^ 0x2b143f11) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0; x ^= x >>> 15;
  return (x >>> 0) || 1;
}
const ecart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Création, après la navigation (s.nav) et les casiers (s.butin). `fits` est celui de core.mjs.
export function lieuxCreer(s, fits) {
  const k = {rng: lieuxGraine(s.seed)}, {COLS, ROWS} = grilleDe(s);
  const tirer = () => { let x = k.rng >>> 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; k.rng = (x >>> 0) || 1; return k.rng / 4294967296; };
  const nombre = LIEUX.min + Math.floor(tirer() * (LIEUX.max - LIEUX.min + 1));
  const ordre = [...LIEU_IDS];
  for (let i = ordre.length - 1; i > 0; i--) { const j = Math.floor(tirer() * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
  const reperes = [s.exit, s.terminal, ...(s.cacheTerminals ?? []), ...(s.pnj?.type ? [s.pnj] : []), ...(s.butin?.casiers ?? [])].filter(Boolean);
  const cases = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    const x = (i % COLS + .5) * TILE, y = (Math.floor(i / COLS) + .5) * TILE;
    if ((s.nav?.[i] ?? -1) >= LIEUX.nearCells && fits(s.grid, x, y, LIEUX.half) && reperes.every(r => ecart(r, {x, y}) >= LIEUX.clearance)) cases.push({x, y});
  }
  const lieux = [];
  for (let essai = 0; essai < 240 && lieux.length < nombre && cases.length; essai++) {
    const c = cases.splice(Math.floor(tirer() * cases.length), 1)[0];
    if (lieux.every(o => ecart(o, c) >= LIEUX.spacing)) lieux.push({id: ordre[lieux.length], x: c.x, y: c.y, pris: false});
  }
  return lieux;
}

// Effet d'un lieu. Renvoie le texte du journal, ou null si l'objet ne sert à rien pour l'instant (il reste).
// api = {passif(s,id) -> bool, passifs(s) -> ids à essayer dans l'ordre}.
export function lieuPrendre(s, lieu, api) {
  const p = s.p;
  if (lieu.id === "infirmerie") {
    if (p.hp <= 0 || p.hp >= p.maxHp) return null;
    p.hp = p.maxHp;
    return "Infirmerie : soins complets.";
  }
  if (lieu.id === "armurerie") {
    if (p.rank < LIEUX.rankCap) { p.rank++; return "Armurerie : arme principale au rang " + p.rank + "."; }
    const w = (s.supportWeapons ?? []).find(w => w.rank < LIEUX.rankCap);
    if (!w) return null;
    w.rank++;
    return "Armurerie : arme de soutien au rang " + w.rank + ".";
  }
  for (const id of api.passifs(s)) if (api.passif(s, id)) return "Atelier : un équipement gagne un rang.";
  return null;
}

// Un pas. api = {event, clearLine, passif, passifs}.
export function lieuxStep(s, api) {
  const lieux = s.genre2?.lieux, p = s.p;
  if (!lieux) return;
  for (const lieu of lieux) {
    if (lieu.pris || ecart(lieu, p) > LIEUX.reach + p.r || !api.clearLine(s.grid, p, lieu)) continue;
    const texte = lieuPrendre(s, lieu, api);
    if (texte) { lieu.pris = true; api.event(s, texte); }
  }
}

export function lieuxValide(d) {
  const lieux = d.genre2.lieux, {COLS, ROWS} = grilleDe(d);
  if (!Array.isArray(lieux) || lieux.length > LIEUX.max || new Set(lieux.map(l => l?.id)).size !== lieux.length) return false;
  return lieux.every(l => l && typeof l === "object" && !Array.isArray(l) && Object.keys(l).sort().join() === "id,pris,x,y" &&
    LIEU_IDS.includes(l.id) && typeof l.pris === "boolean" && Number.isFinite(l.x) && Number.isFinite(l.y) &&
    l.x >= 0 && l.x < COLS * TILE && l.y >= 0 && l.y < ROWS * TILE);
}

export const lieuxLigne = s => s.genre2?.lieux?.length
  ? [["Lieux fouillés", s.genre2.lieux.filter(l => l.pris).length + "/" + s.genre2.lieux.length + " (" + s.genre2.lieux.map(l => def(l.id).label.toLowerCase() + (l.pris ? " ✓" : "")).join(", ") + ")"]]
  : [];

// Vue (BLOCKOUT), en coordonnées du monde : cadre, libellé, pastille tant que l'objet est là.
export function dessinerLieux(ctx, s) {
  const lieux = s.genre2?.lieux;
  if (!lieux) return;
  ctx.save();
  const h = LIEUX.half;
  for (const l of lieux) {
    const d = def(l.id);
    ctx.globalAlpha = l.pris ? .35 : 1;
    ctx.strokeStyle = d.couleur; ctx.lineWidth = 2; ctx.setLineDash(l.pris ? [4, 6] : []);
    ctx.strokeRect(l.x - h, l.y - h, h * 2, h * 2); ctx.setLineDash([]);
    ctx.fillStyle = "#10161ac0"; ctx.fillRect(l.x - h, l.y - h - 16, h * 2 + 28, 14);
    ctx.fillStyle = d.couleur; ctx.font = "bold 10px monospace"; ctx.textAlign = "left";
    ctx.fillText(d.label.toUpperCase(), l.x - h + 3, l.y - h - 5);
    if (!l.pris) { ctx.beginPath(); ctx.arc(l.x, l.y, 6 + (s.tick % 60 < 30 ? 1 : 0), 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
