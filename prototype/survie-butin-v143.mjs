// v1.43 — Casiers de matériel cassables et ramassages de la Survie de 30 minutes (bible 179 §3,
// §4 points 1, 4, 5 et 7, §6). Casiers posés par la graine, ouverts au contact du joueur (comme une
// caisse commune) ou forcés par ses tirs, qui lâchent
// selon une table : soin, balise de collecte, plaque d'identité, rarement le signal de mitraillage
// (nettoyage d'écran annoncé, une seule fois par partie).
// Déterminisme : ce module ne tire JAMAIS dans le générateur de la partie (s.rng). Il porte son propre
// générateur, dérivé de la graine (s.butin.rng). Les casiers ne sont pas solides et n'arrêtent pas les
// projectiles : ni la navigation ni le combat existants ne sont modifiés par leur seule présence.
// TOUTES LES VALEURS SONT PROVISOIRES (jamais mesurées avec des joueurs). Visuel BLOCKOUT : formes
// géométriques originales. Textes originaux. Registre : data/gameplay-survie.v143.json.
import {survie30, purgeCreer, purgeAncienne, purgeStep, purgeValide} from "./survie-purge-v143.mjs";

import {grilleDe} from "./grille-v144.mjs"; // v1.44 : la grille fait 128 × 88 cases avec le plan en quartiers
const TICK = 60, TILE = 32, COLS = 64, ROWS = 44; // identiques à core.mjs (vérifié par le test du module)
export const BUTIN_GRILLE = Object.freeze({TICK, TILE, COLS, ROWS});

export const BUTIN = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  lockers: 12,          // casiers posés par partie
  lockerHits: 4,        // impacts de projectile pour forcer un casier
  lockerHalf: 13,       // demi-côté du casier, en pixels
  nearCells: 6,         // distance de marche minimale au départ, en cases
  spacing: 176,         // écart minimal entre deux casiers, en pixels
  clearance: 96,        // écart minimal au relais, au pad, aux caches
  contactOpen: true,    // un casier s'ouvre quand le joueur passe dessus (décision du propriétaire, bible 180 §6)
  reach: 26,            // portée de ramassage et d'ouverture au contact (comme les caisses communes)
  heal: 30,             // PV rendus par la trousse
  tagCredits: 12,       // crédits par plaque d'identité
  // Table de butin, en poids. Le signal ne sort qu'une fois par partie ; ensuite son poids revient à la plaque.
  table: Object.freeze({soin: 40, balise: 24, plaque: 30, signal: 6}),
  strikeDelayTicks: 180,   // annonce de 3 s avant le passage
  strikeHalfWidth: 520,    // « à l'écran » : rectangle centré sur le joueur (approximation de la vue)
  strikeHalfHeight: 300,
  strikeEliteRatio: .5,    // part des PV restants retirée aux élites et aux chefs (jamais mortel)
  strikeFlashTicks: 36
});
export const BUTIN_KINDS = Object.freeze(Object.keys(BUTIN.table));
export const SIGNAL_ETATS = Object.freeze(["aucun", "sol", "annonce", "fait"]);
const PROTEGES = new Set(["elite", "queen"]);
export const butinProtege = e => PROTEGES.has(e.type);
const LIBELLES = Object.freeze({
  soin: "trousse de soins", balise: "balise de collecte", plaque: "plaque d’identité", signal: "signal de mitraillage"
});

// Générateur dérivé : la graine est brassée par une constante propre au module, puis xorshift 32 bits.
export function butinGraine(seed) {
  let x = (Math.imul((seed >>> 0) ^ 0x9e3779b9, 0x85ebca6b) ^ 0x143b0715) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 13;
  return (x >>> 0) || 1;
}
function tirer(k) { let x = k.rng >>> 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; k.rng = (x >>> 0) || 1; return k.rng / 4294967296; }
const ecart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Création, après la construction du secteur et de la navigation (s.nav : distances de marche au joueur).
// `fits` est celui de core.mjs. Les casiers ne tombent que sur des cases atteignables et dégagées.
export function butinCreer(s, fits) {
  const k = {rng: butinGraine(s.seed), casiers: [], objets: [], credits: 0, signal: "aucun", frappeAt: 0};
  const {COLS, ROWS} = grilleDe(s), cases = [], repere = [s.exit, s.terminal, ...(s.cacheTerminals ?? []), ...(s.pnj?.type ? [s.pnj] : [])].filter(Boolean);
  for (let i = 0; i < COLS * ROWS; i++) {
    const x = (i % COLS + .5) * TILE, y = (Math.floor(i / COLS) + .5) * TILE;
    if ((s.nav?.[i] ?? -1) >= BUTIN.nearCells && fits(s.grid, x, y, BUTIN.lockerHalf + 2) && repere.every(r => ecart(r, {x, y}) >= BUTIN.clearance)) cases.push({x, y});
  }
  for (let essai = 0; essai < BUTIN.lockers * 60 && k.casiers.length < BUTIN.lockers && cases.length; essai++) {
    const c = cases.splice(Math.floor(tirer(k) * cases.length), 1)[0];
    if (k.casiers.every(o => ecart(o, c) >= BUTIN.spacing)) k.casiers.push({x: c.x, y: c.y, hp: BUTIN.lockerHits});
  }
  return k;
}

// Crochet de création du moteur : état de butin et de purge pour la Survie de 30 minutes seulement.
export function survieV143Creer(s, fits) {
  if (!survie30(s.missionId)) return;
  s.butin = butinCreer(s, fits);
  s.purge = purgeCreer();
}

// Tirage du butin d'un casier forcé (générateur dérivé).
export function butinTirage(k) {
  const poids = {...BUTIN.table};
  if (k.signal !== "aucun") { poids.plaque += poids.signal; poids.signal = 0; }
  let r = tirer(k) * BUTIN_KINDS.reduce((n, id) => n + poids[id], 0);
  for (const id of BUTIN_KINDS) { if (r < poids[id]) return id; r -= poids[id]; }
  return "plaque";
}

// Crochet de la boucle des projectiles : un projectile qui ENTRE dans un casier lui porte un impact.
// Il n'est pas arrêté (le combat existant reste identique). `event` est celui de core.mjs.
export function butinImpact(s, b, event) {
  const k = s.butin, h = BUTIN.lockerHalf + 2;
  if (!k.casiers.length) return;
  const px = b.x - b.vx / TICK, py = b.y - b.vy / TICK, mx = (b.x + px) / 2, my = (b.y + py) / 2;
  for (let i = 0; i < k.casiers.length; i++) {
    const c = k.casiers[i], dans = (x, y) => Math.abs(x - c.x) < h && Math.abs(y - c.y) < h;
    if (dans(px, py) || !(dans(b.x, b.y) || dans(mx, my))) continue;
    if (--c.hp > 0) return;
    butinOuvrir(s, i, event, "Casier forcé : ");
    return;
  }
}
// Ouverture d'un casier : il disparaît et laisse un ramassage tiré dans le générateur dérivé.
function butinOuvrir(s, i, event, annonce) {
  const k = s.butin, c = k.casiers.splice(i, 1)[0], kind = butinTirage(k);
  if (kind === "signal") k.signal = "sol";
  k.objets.push({x: c.x, y: c.y, kind});
  event(s, annonce + LIBELLES[kind] + ".");
}
// Ouverture au contact : le joueur passe sur un casier, à portée de ramassage et sans mur entre eux.
// Le ramassage tombe sur place et suit ses règles habituelles dès ce même pas.
export function butinContact(s, api) {
  const k = s.butin, p = s.p;
  if (!BUTIN.contactOpen) return;
  for (let i = k.casiers.length - 1; i >= 0; i--) {
    const c = k.casiers[i];
    if (ecart(c, p) <= BUTIN.reach + p.r && api.clearLine(s.grid, p, c)) butinOuvrir(s, i, api.event, "Casier ouvert : ");
  }
}

const aLEcran = (p, e) => Math.abs(e.x - p.x) <= BUTIN.strikeHalfWidth && Math.abs(e.y - p.y) <= BUTIN.strikeHalfHeight;

// Passage de mitraillage : les ennemis ordinaires à l'écran sont éliminés ; élites et chefs perdent une
// part de leurs PV restants, sans jamais en mourir. Renvoie {elimines, touches}.
export function butinFrappe(s, api) {
  let elimines = 0, touches = 0;
  for (const e of [...s.enemies]) {
    if (e.dead || !aLEcran(s.p, e)) continue;
    if (butinProtege(e)) { e.hp = Math.max(1, e.hp - Math.ceil(e.hp * BUTIN.strikeEliteRatio)); touches++; }
    else { api.hurt(s, e, 1e9); if (e.dead) elimines++; }
  }
  return {elimines, touches};
}

// Un pas de butin. `api` = {event, heal, hurt, clearLine, sync} de core.mjs.
export function butinStep(s, api) {
  const k = s.butin, p = s.p;
  if (k.casiers.length) butinContact(s, api);
  if (k.objets.length) k.objets = k.objets.filter(o => {
    if (ecart(o, p) > BUTIN.reach + p.r || !api.clearLine(s.grid, p, o)) return true;
    if (o.kind === "soin") {
      if (p.hp >= p.maxHp) return true;
      api.heal(s, BUTIN.heal); api.event(s, "Trousse de soins utilisée.");
    } else if (o.kind === "balise") {
      if (!s.drops.length) return true;
      let xp = 0; for (const d of s.drops) xp += d.xp;
      p.xp += xp; s.drops.length = 0;
      api.event(s, "Balise de collecte : tous les échantillons du secteur sont rapatriés.");
    } else if (o.kind === "plaque") {
      k.credits += BUTIN.tagCredits; api.event(s, "Plaque d’identité récupérée : " + BUTIN.tagCredits + " crédits au bilan.");
    } else {
      if (k.signal !== "sol") return true;
      k.signal = "annonce"; k.frappeAt = s.tick + BUTIN.strikeDelayTicks;
      api.event(s, "Signal de mitraillage transmis : passage dans " + BUTIN.strikeDelayTicks / TICK + " s.");
    }
    return false;
  });
  if (k.signal === "annonce" && s.tick >= k.frappeAt) {
    k.signal = "fait"; k.frappeAt = s.tick;
    const {elimines, touches} = butinFrappe(s, api);
    // Le moteur a déjà retiré ses morts à ce point du pas : on retire ici ceux du passage, pour qu'une
    // sauvegarde prise juste après reste valide (aucun ennemi mort, aucune riposte vers un mort).
    s.enemies = s.enemies.filter(e => !e.dead); api.sync?.(s);
    api.event(s, "Passage de mitraillage : " + elimines + " contacts éliminés" + (touches ? ", " + touches + " élite(s) touchée(s)." : "."));
  }
}

// Crochet du pas du moteur : butin, puis purge. Si l'onde tue, le moteur finit son pas par le chemin de mort.
export function survieV143Step(s, api) {
  if (s.butin) butinStep(s, api);
  if (s.purge) purgeStep(s, api);
}

// Crédits des plaques d'identité, ajoutés au bilan (meta.mjs les ajoute après ses propres règles).
export const butinCredits = s => s.butin?.credits ?? 0;
// Lignes de bilan pour la vue.
export const butinLignes = s => s.butin ? [["Plaques d’identité", s.butin.credits / BUTIN.tagCredits + " (" + s.butin.credits + " crédits)"],
  ["Passage de mitraillage", s.butin.signal === "fait" ? "utilisé" : "non utilisé"]] : [];

// Sauvegarde : forme stricte et bornes. Une ancienne sauvegarde sans cet état reste lisible : elle
// reçoit un état vide (aucun casier, donc aucun ramassage) et la purge « sans » (comportement d'avant).
export function survieV143Reprise(d) {
  if (!survie30(d.missionId)) return d;
  if (!Object.hasOwn(d, "butin")) d.butin = {rng: butinGraine(d.seed), casiers: [], objets: [], credits: 0, signal: "aucun", frappeAt: 0};
  if (!Object.hasOwn(d, "purge")) d.purge = purgeAncienne();
  return d;
}
const entier = v => Number.isSafeInteger(v) && v >= 0;
const surGrille = ({COLS, ROWS}) => v => v !== null && typeof v === "object" && !Array.isArray(v) && Number.isFinite(v.x) && Number.isFinite(v.y) &&
  v.x >= 0 && v.x < COLS * TILE && v.y >= 0 && v.y < ROWS * TILE;
export function butinValide(d) {
  if (!survie30(d.missionId)) return !Object.hasOwn(d, "butin");
  const k = d.butin, sur = surGrille(grilleDe(d));
  if (!k || typeof k !== "object" || Array.isArray(k) ||
      Object.keys(k).sort().join() !== "casiers,credits,frappeAt,objets,rng,signal") return false;
  if (!entier(k.rng) || k.rng < 1 || k.rng > 0xffffffff || !Array.isArray(k.casiers) || !Array.isArray(k.objets)) return false;
  if (k.casiers.length + k.objets.length > BUTIN.lockers) return false;
  if (!k.casiers.every(c => sur(c) && Object.keys(c).length === 3 && entier(c.hp) && c.hp >= 1 && c.hp <= BUTIN.lockerHits)) return false;
  if (!k.objets.every(o => sur(o) && Object.keys(o).length === 3 && BUTIN_KINDS.includes(o.kind))) return false;
  if (!entier(k.credits) || k.credits % BUTIN.tagCredits || k.credits > (BUTIN.lockers - k.casiers.length - k.objets.length) * BUTIN.tagCredits) return false;
  if (!SIGNAL_ETATS.includes(k.signal) || k.objets.filter(o => o.kind === "signal").length !== Number(k.signal === "sol")) return false;
  if (!entier(k.frappeAt)) return false;
  if (k.signal === "annonce") return k.frappeAt > 0 && k.frappeAt <= d.tick + BUTIN.strikeDelayTicks;
  if (k.signal === "fait") return k.frappeAt > 0 && k.frappeAt <= d.tick;
  return k.frappeAt === 0;
}
// Crochet de la sauvegarde : butin et purge.
export const survieV143Valide = d => butinValide(d) && purgeValide(d);

// Vue (BLOCKOUT), en coordonnées du monde : casiers, ramassages, annonce puis éclat du passage.
export function dessinerButin(ctx, s) {
  const k = s.butin;
  if (!k) return;
  ctx.save();
  const h = BUTIN.lockerHalf;
  for (const c of k.casiers) {
    ctx.fillStyle = "#1a2126"; ctx.fillRect(c.x - h - 1, c.y - h - 1, h * 2 + 2, h * 2 + 2);
    ctx.fillStyle = "#5d6f78"; ctx.fillRect(c.x - h, c.y - h, h * 2, h * 2);
    ctx.fillStyle = "#c9a646"; ctx.fillRect(c.x - h, c.y - 3, h * 2, 6);
    ctx.fillStyle = "#1a2126";
    for (let i = 0; i < BUTIN.lockerHits - c.hp; i++) ctx.fillRect(c.x - h + 3 + i * 6, c.y - h + 3, 4, 4); // impacts reçus
  }
  for (const o of k.objets) {
    ctx.fillStyle = "#10161a"; ctx.beginPath(); ctx.arc(o.x, o.y, 11, 0, Math.PI * 2); ctx.fill();
    if (o.kind === "soin") { ctx.fillStyle = "#7fe0a0"; ctx.fillRect(o.x - 2, o.y - 7, 4, 14); ctx.fillRect(o.x - 7, o.y - 2, 14, 4); }
    else if (o.kind === "balise") { ctx.strokeStyle = "#ffbf43"; ctx.lineWidth = 2; for (const r of [4, 8]) { ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2); ctx.stroke(); } }
    else if (o.kind === "plaque") { ctx.fillStyle = "#cfd6da"; ctx.fillRect(o.x - 7, o.y - 4, 14, 8); ctx.fillStyle = "#10161a"; ctx.fillRect(o.x - 5, o.y - 1, 3, 2); }
    else { ctx.fillStyle = "#ff8a5c"; ctx.beginPath(); ctx.moveTo(o.x, o.y - 8); ctx.lineTo(o.x + 8, o.y + 6); ctx.lineTo(o.x - 8, o.y + 6); ctx.closePath(); ctx.fill(); }
  }
  const p = s.p, w = BUTIN.strikeHalfWidth, v = BUTIN.strikeHalfHeight;
  if (k.signal === "annonce") {
    ctx.strokeStyle = s.tick % 20 < 10 ? "#ff8a5c" : "#ffd9c4"; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
    ctx.strokeRect(p.x - w, p.y - v, w * 2, v * 2); ctx.setLineDash([]);
    ctx.fillStyle = "#ffd9c4"; ctx.font = "bold 14px monospace"; ctx.textAlign = "center";
    ctx.fillText("MITRAILLAGE · " + Math.max(0, Math.ceil((k.frappeAt - s.tick) / TICK)) + " s", p.x, p.y - 46);
  } else if (k.signal === "fait" && s.tick - k.frappeAt < BUTIN.strikeFlashTicks) {
    const ratio = (s.tick - k.frappeAt) / BUTIN.strikeFlashTicks;
    ctx.strokeStyle = "rgba(255,217,196," + (1 - ratio).toFixed(3) + ")"; ctx.lineWidth = 4;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(p.x - w, p.y + i * v / 4.5); ctx.lineTo(p.x - w + ratio * w * 2, p.y + i * v / 4.5); ctx.stroke(); }
  }
  ctx.restore();
}
