// Lot « Castes » v1.42 (BL-LORE-22, bible 176 §2) : castes et créatures manquantes des films, des jeux
// sous licence et des comics. Registre : data/content-castes.v142.json (synchronisé par test).
//
// Deux statuts SÉPARÉS par entrée (bible 176 §1) :
//   rulesStatus  — "coded" puis "tested" quand un test de castes-v142.test.mjs couvre l'entrée ;
//   visualStatus — toujours "BLOCKOUT" : silhouette géométrique originale dessinée par code, sans
//                  rapport voulu avec l'apparence de l'œuvre. Rien ici n'est une fidélité visuelle.
// Les noms, sources, époques et éditions sont rappelés de mémoire : chaque entrée porte
// `verification: "à vérifier sur l'œuvre"` et `sourceStatus: "to_verify"`.
// Rôle, PV, vitesse et attaques sont des adaptations de jeu (ADAPTED_GAMEPLAY), jamais un fait d'œuvre.
//
// Ce module ne dépend d'aucun autre : franchise-roster.mjs l'importe et fusionne ses listes.
// Unités : pixels et ticks (60 par seconde), comme core.mjs.

export const CASTE_PREFIX = "fr_";
export const VERIFY = "à vérifier sur l'œuvre";
export const RULES_STATUSES = Object.freeze(["coded", "tested"]);
export const VISUAL_STATUS = "BLOCKOUT";
export const CASTE_CANON = Object.freeze(["canon_film", "licensed_game", "extended", "ori"]);

// Codes d'œuvre. G23 est nouveau (bible 176 §2 : « code de continuité à créer ») ; les autres existent
// déjà dans le registre v1.25. Les comics gardent le code EXT et nomment la série dans `work`.
export const CASTE_SOURCES = Object.freeze({
  F97: "Alien Resurrection (1997)",
  P12: "Prometheus (2012)",
  F24: "Alien: Romulus (2024)",
  G13: "Aliens: Colonial Marines (2013)",
  G14: "Alien: Isolation (2014)",
  G21: "Aliens: Fireteam Elite (2021)",
  G23: "Aliens: Dark Descent (2023)",
  EXT: "Univers étendu : comics (série nommée par entrée)"
});

// Comportements. Les deux premiers sont NOUVEAUX (codés ici, testés) ; les autres réutilisent tels
// quels les archétypes de franchise-roster.mjs.
export const CASTE_ARCHETYPES = Object.freeze({
  layer: "Pondeuse : dépose des ovomorphes près d'elle, repousse au contact",
  skirmisher: "Frappe et repli : bond télégraphié, puis recule hors de portée avant de revenir"
});
export const REUSED_ARCHETYPES = Object.freeze(["chaser", "swarm", "stalker", "charger", "brute", "ranged"]);

export const CASTE_TIMINGS = Object.freeze({
  layer: Object.freeze({range: 420, cooldown: 420, nest: 130, cap: 3, lays: "egg"}),
  skirmisher: Object.freeze({min: 0, max: 84, windup: 18, ticks: 14, speed: 270, cooldown: 210, retreat: 70, retreatFactor: 1.3})
});

const c = (id, def) => Object.freeze({id: CASTE_PREFIX + id, sourceStatus: "to_verify", verification: VERIFY,
  rulesStatus: "tested", visualStatus: VISUAL_STATUS, ...def, look: Object.freeze({...def.look, blockout: true})});

export const CASTES = Object.freeze([
  // ---- Films ---------------------------------------------------------------------------------------
  c("cloned_queen", {name: "Reine clonée de l'Auriga", family: "xeno", source: "F97", canon: "canon_film", work: "Alien Resurrection", era: "2381", edition: "sortie cinéma",
    archetype: "layer", heavy: true, hp: 240, r: 17, speed: 40, damage: 18, xp: 16, look: {shape: "blk_hex", body: "#3a2f4a", accent: "#b9a3e0"},
    behaviorNote: "Ponte d'ovomorphes : adaptation de jeu d'un rôle de reproductrice."}),
  c("failed_clone", {name: "Clone raté (série 1 à 7)", family: "clone", source: "F97", canon: "canon_film", work: "Alien Resurrection", era: "2381", edition: "sortie cinéma",
    archetype: "chaser", hp: 30, r: 9, speed: 52, damage: 5, xp: 2, look: {shape: "blk_square", body: "#7d6a70", accent: "#d8bcc4"},
    behaviorNote: "Hostilité inventée pour la simulation : de mémoire, ces sujets ne sont pas des adversaires dans le film."}),
  c("engineer", {name: "Ingénieur", family: "engineer", source: "P12", canon: "canon_film", work: "Prometheus", era: "2093", edition: "sortie cinéma",
    archetype: "brute", hp: 180, r: 14, speed: 60, damage: 18, xp: 12, look: {shape: "blk_pentagon", body: "#c9d2d6", accent: "#5f7078"},
    behaviorNote: "Réutilise l'archétype lourd existant."}),
  c("facehugger_swarm", {name: "Facehugger en essaim de Renaissance", family: "xeno", source: "F24", canon: "canon_film", work: "Alien: Romulus", era: "2142", edition: "sortie cinéma",
    archetype: "swarm", hp: 9, r: 6, speed: 112, damage: 3, xp: 1, look: {shape: "blk_cluster", body: "#c8b48a", accent: "#6e5a36"},
    behaviorNote: "Nuée au contact (archétype existant) ; pas de saisie, contrairement au facehugger de base."}),
  // ---- Jeux sous licence -----------------------------------------------------------------------------
  c("fte_drone", {name: "Drone (Fireteam Elite)", family: "xeno", source: "G21", canon: "licensed_game", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "skirmisher", hp: 44, r: 10, speed: 84, damage: 10, xp: 4, look: {shape: "blk_chevron", body: "#27323a", accent: "#7fb2c8"},
    behaviorNote: "Frappe puis repli : nouveau comportement."}),
  c("fte_spitter", {name: "Cracheur (Fireteam Elite)", family: "xeno", source: "G21", canon: "licensed_game", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "ranged", shot: "acid", shotDamage: 8, hp: 38, r: 10, speed: 60, damage: 6, xp: 4, look: {shape: "blk_triangle", body: "#39401f", accent: "#cfe05a"},
    behaviorNote: "Réutilise le tir à distance existant, projectile acide."}),
  c("fte_warrior", {name: "Guerrier (Fireteam Elite)", family: "xeno", source: "G21", canon: "licensed_game", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "brute", hp: 110, r: 13, speed: 64, damage: 14, xp: 7, look: {shape: "blk_diamond", body: "#22282c", accent: "#8f9da3"},
    behaviorNote: "Réutilise l'archétype lourd existant."}),
  c("dd_drone", {name: "Drone (Dark Descent)", family: "xeno", source: "G23", canon: "licensed_game", work: "Aliens: Dark Descent", era: "2198", edition: "jeu de base",
    archetype: "stalker", hp: 40, r: 10, speed: 82, damage: 9, xp: 4, look: {shape: "blk_chevron", body: "#1c2420", accent: "#6f9a80"},
    behaviorNote: "Réutilise l'embuscade existante."}),
  c("dd_warrior", {name: "Guerrier (Dark Descent)", family: "xeno", source: "G23", canon: "licensed_game", work: "Aliens: Dark Descent", era: "2198", edition: "jeu de base",
    archetype: "chaser", hp: 48, r: 11, speed: 76, damage: 10, xp: 4, look: {shape: "blk_diamond", body: "#1f2a26", accent: "#7fae92"},
    behaviorNote: "Réutilise la poursuite existante."}),
  c("dd_praetorian", {name: "Prétorien (Dark Descent)", family: "xeno", source: "G23", canon: "licensed_game", work: "Aliens: Dark Descent", era: "2198", edition: "jeu de base",
    archetype: "brute", guard: true, hp: 130, r: 15, speed: 56, damage: 15, xp: 9, look: {shape: "blk_hex", body: "#18211d", accent: "#86b89a"},
    behaviorNote: "Réutilise l'archétype lourd et la garde frontale existants."}),
  c("dd_charger", {name: "Chargeur (Dark Descent)", family: "xeno", source: "G23", canon: "licensed_game", work: "Aliens: Dark Descent", era: "2198", edition: "jeu de base",
    archetype: "charger", guard: true, hp: 100, r: 14, speed: 58, damage: 15, xp: 7, look: {shape: "blk_triangle", body: "#202b25", accent: "#9cc7ad"},
    behaviorNote: "Réutilise la charge et la garde frontale existantes."}),
  c("dd_cultist", {name: "Adepte de Darwin Era", family: "human", source: "G23", canon: "licensed_game", work: "Aliens: Dark Descent", era: "2198", edition: "jeu de base",
    archetype: "ranged", shot: "kinetic", shotDamage: 6, hp: 34, r: 9, speed: 62, damage: 5, xp: 3, look: {shape: "blk_square", body: "#5a3a2c", accent: "#e0a070"},
    behaviorNote: "Réutilise le tir d'escouade humaine existant."}),
  c("wy_heavy_pmc", {name: "Mercenaire lourd Weyland-Yutani", family: "human", source: "G13", canon: "licensed_game", work: "Aliens: Colonial Marines", era: "2179", edition: "jeu de base",
    archetype: "ranged", shot: "kinetic", shotDamage: 9, guard: true, hp: 80, r: 11, speed: 48, damage: 7, xp: 6, look: {shape: "blk_square", body: "#2a2a2a", accent: "#d6a83a"},
    behaviorNote: "Réutilise le tir d'escouade et la garde frontale existants. Nom de rôle exact à relever dans le jeu."}),
  c("joe_hazard", {name: "Working Joe en combinaison de protection", family: "synthetic", source: "G14", canon: "licensed_game", work: "Alien: Isolation", era: "2137", edition: "jeu de base",
    archetype: "brute", hp: 95, r: 11, speed: 54, damage: 16, xp: 6, look: {shape: "blk_disc", body: "#b8862c", accent: "#f2e6c8"},
    behaviorNote: "Réutilise l'archétype lourd existant ; la résistance aux étourdissements du jeu n'est PAS codée."}),
  // ---- Comics (univers étendu) -----------------------------------------------------------------------
  c("rogue_king", {name: "Roi (Aliens: Rogue)", family: "xeno", source: "EXT", canon: "extended", work: "Aliens: Rogue (comics)", era: "non datée ici", edition: "série d'origine",
    archetype: "brute", guard: true, heavy: true, hp: 260, r: 17, speed: 50, damage: 20, xp: 16, look: {shape: "blk_pentagon", body: "#3b1f1f", accent: "#d98a6a"},
    behaviorNote: "Réutilise l'archétype lourd et la garde frontale existants."}),
  c("red_warrior", {name: "Guerrier rouge (Aliens: Genocide)", family: "xeno", source: "EXT", canon: "extended", work: "Aliens: Genocide (comics)", era: "non datée ici", edition: "série d'origine",
    archetype: "chaser", hp: 36, r: 10, speed: 78, damage: 8, xp: 3, look: {shape: "blk_diamond", body: "#7a2420", accent: "#f0a090"},
    behaviorNote: "Réutilise la poursuite existante."})
]);

export const CASTE_IDS = Object.freeze(CASTES.map(x => x.id));
export const CASTE_BY_ID = Object.freeze(Object.fromEntries(CASTES.map(x => [x.id, x])));
export const isCaste = type => Object.hasOwn(CASTE_BY_ID, type);

// ---- Comportements nouveaux -------------------------------------------------------------------------
// Même contrat que stepRoster : retourne true si l'ennemi a agi (pas de déplacement standard).
// N'utilisent que les champs déjà sauvegardés (rWindup, rTicks, rAngle, rReady), dans leurs bornes.
function contactHit(s, e, d, ctx, cooldown, push) {
  const p = s.p;
  if (!(d < e.r + p.r + 3 && s.tick >= e.nextHit && ctx.clearLine(e, p))) return false;
  ctx.damage(Math.max(1, e.damage - p.armor), e); e.nextHit = s.tick + cooldown;
  if (push) ctx.push(e, push);
  return true;
}

// Pondeuse : un ovomorphe toutes les `cooldown` ticks tant que le Marine est à portée et que le nid
// (rayon `nest` autour d'elle) compte moins de `cap` œufs. L'œuf est l'ennemi de base « egg ».
function stepLayer(s, e, d, ctx) {
  const t = CASTE_TIMINGS.layer;
  if (d < t.range && s.tick >= e.rReady) {
    e.rReady = s.tick + t.cooldown;
    let nest = 0;
    for (const x of s.enemies) if (x.type === t.lays && !x.dead && Math.hypot(x.x - e.x, x.y - e.y) < t.nest) nest++;
    if (nest < t.cap) ctx.spawnNear(t.lays, e, s.tick % 2);
  }
  return contactHit(s, e, d, ctx, 60, 22);
}

// Phase de repli : dérivée de rReady (posé au déclenchement), sans champ supplémentaire.
export function skirmisherRetreating(s, e) {
  const t = CASTE_TIMINGS.skirmisher, since = t.cooldown - (e.rReady - s.tick);
  return e.rReady > s.tick && e.rWindup === 0 && e.rTicks === 0 && since > t.windup + t.ticks && since <= t.windup + t.ticks + t.retreat;
}

// Frappe et repli : visée (rWindup), bond (rTicks), puis recul `retreat` ticks à l'opposé du Marine.
function stepSkirmisher(s, e, d, ctx) {
  const t = CASTE_TIMINGS.skirmisher, p = s.p;
  if (e.rTicks > 0) {
    e.rTicks--;
    const ox = e.x, oy = e.y, step = t.speed / 60;
    ctx.move(e, Math.cos(e.rAngle) * step, Math.sin(e.rAngle) * step);
    if (Math.hypot(e.x - ox, e.y - oy) < step * .3) e.rTicks = 0;
    if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r + 3 && s.tick >= e.nextHit && ctx.clearLine(e, p)) {
      ctx.damage(Math.max(1, e.damage - p.armor), e); e.nextHit = s.tick + 50; e.rTicks = 0;
    }
    return true;
  }
  if (e.rWindup > 0) { if (--e.rWindup === 0) e.rTicks = t.ticks; return true; }
  if (skirmisherRetreating(s, e)) {
    const q = Math.atan2(e.y - p.y, e.x - p.x), step = e.speed * t.retreatFactor / 60;
    ctx.move(e, Math.cos(q) * step, Math.sin(q) * step);
    return true;
  }
  if (d > t.min && d < t.max && s.tick >= e.rReady && ctx.clearLine(e, p)) {
    e.rAngle = Math.atan2(p.y - e.y, p.x - e.x); e.rWindup = t.windup; e.rReady = s.tick + t.cooldown;
    return true;
  }
  return false;
}

export const CASTE_STEPS = Object.freeze({layer: stepLayer, skirmisher: stepSkirmisher});
export const stepCaste = (s, e, d, ctx) => CASTE_STEPS[e.archetype](s, e, d, ctx);

// ---- Présence en jeu ---------------------------------------------------------------------------------
// Survie de film : une caste de film ne rejoint que la horde de SON film (bible 176 §7.3), tard dans
// la partie et à faible poids. Ajoutées en fin de composition : les tirages antérieurs sont inchangés.
export const CASTE_FILM_HORDE = Object.freeze({
  // Décision du propriétaire : le clone raté n'est pas un adversaire dans le film ; il ne sort que dans les
  // Archives (cadre « Simulation »), plus dans la Survie du film.
  F97: Object.freeze([{type: "fr_cloned_queen", from: 1200, weight: .01}]),
  P12: Object.freeze([{type: "fr_engineer", from: 900, weight: .04}]),
  F24: Object.freeze([{type: "fr_facehugger_swarm", from: 600, weight: .08}])
});
export const casteFilmHorde = film => CASTE_FILM_HORDE[film] ?? [];
// Types qu'une caste peut faire naître (œufs de la pondeuse) : à autoriser là où elle apparaît.
export const casteOffspring = type => CASTE_BY_ID[type]?.archetype === "layer" ? [CASTE_TIMINGS.layer.lays] : [];

// Archives (simulation mixte) : toutes les castes, à partir de `from` secondes. Avant ce seuil la
// simulation garde exactement son tirage v1.25. Le tirage ne consomme aucun aléa supplémentaire :
// il relit les deux tirages déjà faits par core.mjs.
export const CASTE_ARCHIVE = Object.freeze({from: 300, heavyShare: .02, share: .32});
export const CASTE_ARCHIVE_HEAVY = Object.freeze(CASTES.filter(x => x.heavy).map(x => x.id));
export const CASTE_ARCHIVE_LIGHT = Object.freeze(CASTES.filter(x => !x.heavy).map(x => x.id));
// `band` : second tirage, déjà diminué de la part des colosses v1.25. Retourne un id ou null.
export function casteArchiveType(roll, band, seconds) {
  if (!(seconds >= CASTE_ARCHIVE.from) || band < 0) return null;
  const pick = list => list[Math.min(list.length - 1, Math.floor(roll * list.length))];
  if (band < CASTE_ARCHIVE.heavyShare) return pick(CASTE_ARCHIVE_HEAVY);
  if (band < CASTE_ARCHIVE.share) return pick(CASTE_ARCHIVE_LIGHT);
  return null;
}

// ---- Silhouettes BLOCKOUT ----------------------------------------------------------------------------
// Formes géométriques originales, orientées vers +x, inscrites dans un cercle de 1,6 r. Une barre
// diagonale claire signale le statut BLOCKOUT. Aucune anatomie, aucun détail repris d'une œuvre.
const TAU = Math.PI * 2;
function polygon(ctx, r, sides, L, turn = 0, stretch = 1) {
  ctx.beginPath();
  for (let k = 0; k < sides; k++) {
    const a = turn + k * TAU / sides, x = Math.cos(a) * r * 1.25 * stretch, y = Math.sin(a) * r * 1.25;
    if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fillStyle = L.body; ctx.fill(); ctx.strokeStyle = L.accent; ctx.stroke();
}
function mark(ctx, r, L) {
  ctx.strokeStyle = L.accent; ctx.lineWidth = Math.max(1, r * .12);
  ctx.beginPath(); ctx.moveTo(-r * .6, r * .6); ctx.lineTo(r * .6, -r * .6); ctx.stroke(); // barre BLOCKOUT
  ctx.beginPath(); ctx.arc(r * 1.05, 0, r * .16, 0, TAU); ctx.fillStyle = L.accent; ctx.fill(); // repère d'orientation
}
export const CASTE_SHAPES = Object.freeze({
  blk_triangle(ctx, r, L) { polygon(ctx, r, 3, L); mark(ctx, r, L); },
  blk_square(ctx, r, L) { polygon(ctx, r, 4, L, TAU / 8); mark(ctx, r, L); },
  blk_diamond(ctx, r, L) { polygon(ctx, r, 4, L, 0, 1.15); mark(ctx, r, L); },
  blk_pentagon(ctx, r, L) { polygon(ctx, r, 5, L); mark(ctx, r, L); },
  blk_hex(ctx, r, L) { polygon(ctx, r, 6, L); mark(ctx, r, L); },
  blk_chevron(ctx, r, L) {
    ctx.beginPath(); ctx.moveTo(r * 1.4, 0); ctx.lineTo(-r * 1.1, r * 1.1); ctx.lineTo(-r * .3, 0); ctx.lineTo(-r * 1.1, -r * 1.1); ctx.closePath();
    ctx.fillStyle = L.body; ctx.fill(); ctx.strokeStyle = L.accent; ctx.stroke(); mark(ctx, r, L);
  },
  blk_disc(ctx, r, L) {
    ctx.beginPath(); ctx.arc(0, 0, r * 1.2, 0, TAU); ctx.fillStyle = L.body; ctx.fill(); ctx.strokeStyle = L.accent; ctx.stroke(); mark(ctx, r, L);
  },
  blk_cluster(ctx, r, L, t) {
    for (let k = 0; k < 3; k++) {
      const a = k * TAU / 3 + t * .05;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * .7, Math.sin(a) * r * .7, r * .55, 0, TAU);
      ctx.fillStyle = L.body; ctx.fill(); ctx.strokeStyle = L.accent; ctx.stroke();
    }
    mark(ctx, r, L);
  }
});

// Registre exporté : forme exacte de data/content-castes.v142.json.
export function casteRegistry() {
  return {
    version: "1.42", ticket: "BL-LORE-22", lot: "castes",
    notes: "Castes et créatures manquantes (bible 176 §2). Noms, sources, époques et éditions rappelés de mémoire : à vérifier sur l'œuvre. Statistiques et comportements = adaptation de jeu. Visuel = silhouettes géométriques originales BLOCKOUT ; aucune fidélité visuelle n'est déclarée.",
    balance_status: "not_measured_with_players", productionReady: false,
    sources: CASTE_SOURCES,
    newArchetypes: CASTE_ARCHETYPES, reusedArchetypes: REUSED_ARCHETYPES,
    presence: {filmSurvivals: CASTE_FILM_HORDE, archives: {...CASTE_ARCHIVE, heavy: CASTE_ARCHIVE_HEAVY, light: CASTE_ARCHIVE_LIGHT}},
    castes: CASTES.map(x => ({
      id: x.id, name: x.name, family: x.family, source: x.source, work: x.work, era: x.era, edition: x.edition,
      canon: x.canon, sourceStatus: x.sourceStatus, verification: x.verification,
      behavior: {archetype: x.archetype, new: Object.hasOwn(CASTE_ARCHETYPES, x.archetype), status: "ADAPTED_GAMEPLAY", note: x.behaviorNote,
        ...(x.guard ? {guard: true} : {}), ...(x.shot ? {shot: x.shot, shotDamage: x.shotDamage} : {}), ...(x.burst ? {burst: x.burst} : {})},
      stats: {hp: x.hp, r: x.r, speed: x.speed, damage: x.damage, xp: x.xp},
      rules_status: x.rulesStatus, visual_status: x.visualStatus, look: x.look, productionReady: false
    }))
  };
}
