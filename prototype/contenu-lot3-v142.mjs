import {drawIndividualWeapon,drawIndividualSprite,individualSpriteDefinition} from "./individual-sprites-v145.mjs";
import {contextProjection} from "./mission-projection.mjs";
import {npcObliqueArtwork,drawNpcObliqueBody,drawNpcReadout} from "./npc-art-v162.mjs";
// Troisième lot de contenu v1.42 (BL-LORE-22 et 23, bible 178 §7 point 4) : castes et armes encore
// absentes, et premier registre de PNJ non hostiles. Registre : data/content-lot3.v142.json (comparé par
// contenu-lot3-v142.test.mjs et contrôlé par scripts/validate_content_lot3_v142.py).
//
// MÊMES RÈGLES QUE LES DEUX PREMIERS LOTS :
//   - nom et source viennent de l'œuvre indiquée, rappelés de mémoire : `verification` vaut toujours
//     « à vérifier sur l'œuvre » et `sourceStatus` vaut « to_verify » ;
//   - comportement, motif de tir et statistiques sont une ADAPTATION DE JEU ;
//   - statut de règles « tested » seulement si un test Node exerce l'entrée, sinon « specified » ;
//   - statut visuel « BLOCKOUT » : formes géométriques originales tracées par code. Aucune apparence de
//     créature, de personnage, d'arme ou de décor n'est reproduite ; aucun dialogue n'est cité.
// Aucun comportement d'ennemi et aucun motif de tir nouveau. SEUL MÉCANISME NOUVEAU : le PNJ à secourir
// (partie C), parce que core.mjs n'en avait aucun ; les sauvetages de world-civilians.mjs appartiennent
// au moteur d'expédition et ne s'appliquent pas aux contrats de core.mjs.
// Ce module ne dépend d'aucun autre : la règle d'époque est dans contenu-lot3-v142-epoque.mjs.

export const LOT3_VERIFY = "à vérifier sur l'œuvre";
export const LOT3_VISUAL = "BLOCKOUT";
export const LOT3_SOURCES = Object.freeze({
  F79: "Alien (1979)",
  F86: "Aliens (1986)",
  F92: "Alien 3 (1992)",
  F97: "Alien Resurrection (1997)",
  C17: "Alien: Covenant (2017)",
  F24: "Alien: Romulus (2024)",
  G13: "Aliens: Colonial Marines (2013)",
  G14: "Alien: Isolation (2014)",
  G21: "Aliens: Fireteam Elite (2021)",
  G23: "Aliens: Dark Descent (2023)",
  ORI: "Création originale du projet"
});
const canonOf = source => /^[FPC]\d\d$/.test(source) ? "canon_film" : /^G\d\d$/.test(source) ? "licensed_game" : source === "EXT" ? "extended" : "ori";

// ---- A. Castes ----------------------------------------------------------------------------------------
// Même forme que LOT2_CASTES. Archétypes : tous existants (franchise-roster.mjs).
const c = (id, def) => Object.freeze({id: "fr_" + id, canon: canonOf(def.source), sourceStatus: "to_verify", verification: LOT3_VERIFY,
  rulesStatus: "tested", visualStatus: LOT3_VISUAL, ...def, look: Object.freeze({...def.look, blockout: true})});

export const LOT3_CASTES = Object.freeze([
  // ---- Films : stades jeunes (Archives seulement : leur hostilité est une adaptation de jeu) -----------
  c("f97_chestburster", {name: "Chestburster de l'Auriga", family: "xeno", source: "F97", work: "Alien Resurrection", era: "2381", edition: "sortie cinéma",
    archetype: "swarm", hp: 11, r: 6, speed: 102, damage: 3, xp: 1, look: {shape: "blk_triangle", body: "#a8927a", accent: "#4e3c30"},
    behaviorNote: "Nuée au contact (archétype existant). L'hostilité de ce stade est une adaptation de jeu."}),
  c("c17_chestburster", {name: "Stade naissant du Covenant", family: "xeno", source: "C17", work: "Alien: Covenant", era: "2104", edition: "sortie cinéma",
    archetype: "swarm", hp: 10, r: 6, speed: 106, damage: 3, xp: 1, look: {shape: "blk_triangle", body: "#c2b8a6", accent: "#5a5248"},
    behaviorNote: "Nuée au contact (archétype existant). L'hostilité de ce stade est une adaptation de jeu."}),
  c("f24_chestburster", {name: "Chestburster de Renaissance", family: "xeno", source: "F24", work: "Alien: Romulus", era: "2142", edition: "sortie cinéma",
    archetype: "swarm", hp: 10, r: 6, speed: 104, damage: 3, xp: 1, look: {shape: "blk_triangle", body: "#9c8a80", accent: "#3e3430"},
    behaviorNote: "Nuée au contact (archétype existant). L'hostilité de ce stade est une adaptation de jeu."}),
  // ---- Jeux sous licence -------------------------------------------------------------------------------
  c("acm_soldier", {name: "Soldat (Colonial Marines)", family: "xeno", source: "G13", work: "Aliens: Colonial Marines", era: "2179", edition: "jeu de base",
    archetype: "chaser", hp: 34, r: 10, speed: 88, damage: 8, xp: 3, look: {shape: "blk_chevron", body: "#20262c", accent: "#9fb4c4"},
    behaviorNote: "Réutilise la poursuite existante."}),
  c("iso_facehugger", {name: "Facehugger de Sévastopol", family: "xeno", source: "G14", work: "Alien: Isolation", era: "2137", edition: "jeu de base",
    archetype: "swarm", hp: 8, r: 6, speed: 110, damage: 4, xp: 1, look: {shape: "blk_cluster", body: "#c9b99a", accent: "#6a5a44"},
    behaviorNote: "Nuée au contact (archétype existant) ; la prise au visage du jeu n'est PAS codée pour cette entrée."}),
  c("fte_crusher", {name: "Crusher (Fireteam Elite)", family: "xeno", source: "G21", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "charger", guard: true, hp: 135, r: 15, speed: 54, damage: 16, xp: 9, look: {shape: "blk_hex", body: "#262a34", accent: "#c4cce0"},
    behaviorNote: "Réutilise la charge et la garde frontale existantes."}),
  c("dd_facehugger", {name: "Facehugger (Dark Descent)", family: "xeno", source: "G23", work: "Aliens: Dark Descent", era: "2198", edition: "jeu de base",
    archetype: "swarm", hp: 8, r: 6, speed: 108, damage: 4, xp: 1, look: {shape: "blk_cluster", body: "#b4c4b0", accent: "#4a5c4c"},
    behaviorNote: "Nuée au contact (archétype existant) ; la prise au visage du jeu n'est PAS codée pour cette entrée."})
]);
export const LOT3_CASTE_IDS = Object.freeze(LOT3_CASTES.map(x => x.id));
export const LOT3_CASTE_BY_ID = Object.freeze(Object.fromEntries(LOT3_CASTES.map(x => [x.id, x])));
export const isLot3Caste = type => Object.hasOwn(LOT3_CASTE_BY_ID, type);
export const LOT3_ARCHETYPES = Object.freeze(["chaser", "swarm", "charger"]);

// Archives (cadre « Simulation ») : toutes les castes du lot, à partir de `from` secondes, sur une bande
// du second tirage laissée libre par le premier lot (< 0,36), le second (0,5 à 0,62) et les escouades de
// faction (≥ 0,8). Aucun tirage ajouté : relit les deux nombres déjà tirés par core.mjs.
// Aucune caste de ce lot n'entre dans une Survie de film (décision du 12 décembre sur le clone raté).
export const LOT3_ARCHIVE = Object.freeze({mission: "mission_salvage", from: 300, bandFrom: .62, bandTo: .72});
export function lot3ArchiveType(missionId, roll, band, seconds) {
  if (missionId !== LOT3_ARCHIVE.mission || !(seconds >= LOT3_ARCHIVE.from) || !(band >= LOT3_ARCHIVE.bandFrom && band < LOT3_ARCHIVE.bandTo)) return null;
  return LOT3_CASTE_IDS[Math.min(LOT3_CASTE_IDS.length - 1, Math.max(0, Math.floor(roll * LOT3_CASTE_IDS.length)))];
}

// ---- B. Armes -----------------------------------------------------------------------------------------
// Même forme que LOT2_ARMES_DEFS. Motifs existants seulement : spread, pierce, burst.
const w = def => Object.freeze({canon: canonOf(def.source), sourceStatus: "to_verify", visual: LOT3_VISUAL, ...def});
export const LOT3_ARMES_DEFS = Object.freeze({
  weapon_m37a2: w({label: "Fusil à pompe M37A2", source: "G13", pattern: "spread", mag: 8, interval: 46, reload: 150, range: 210, damage: 8, bonus: 2, pellets: 5, arc: .5, passive: "passive_magazine", passiveLabel: "Chargeur tactique", evolution: "Décharge de coursive", era: 2179}),
  weapon_m4a3: w({label: "Pistolet de service M4A3", source: "G13", pattern: "pierce", mag: 12, interval: 19, reload: 66, range: 300, damage: 11, bonus: 3, pierce: 0, passive: "passive_precision", passiveLabel: "Précision", evolution: "Riposte de ceinture", era: 2179}),
  weapon_m41a_mk2: w({label: "Fusil à impulsion M41A MK2", source: "G13", pattern: "burst", mag: 40, interval: 20, reload: 100, range: 380, damage: 6, bonus: 2, burst: 3, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Rafale réglementaire", era: 2179}),
  weapon_m41a2: w({label: "Fusil à impulsion M41A2", source: "G21", pattern: "burst", mag: 36, interval: 21, reload: 100, range: 370, damage: 6, bonus: 2, burst: 3, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Rafale d'escouade", era: 2202})
});
export const LOT3_ARMES_BLOCKOUT = Object.freeze({
  weapon_m37a2: {forme: "bloc", longueur: 16, epaisseur: 5, teinte: "#70785e"},
  weapon_m4a3: {forme: "bloc", longueur: 8, epaisseur: 4, teinte: "#8c9296"},
  weapon_m41a_mk2: {forme: "bloc", longueur: 18, epaisseur: 5, teinte: "#66705a"},
  weapon_m41a2: {forme: "bloc", longueur: 18, epaisseur: 4, teinte: "#586470"}
});
export const LOT3_ARMES_IDS = Object.freeze(Object.keys(LOT3_ARMES_DEFS));
export const LOT3_ARMES_SOURCES = Object.freeze(Object.fromEntries(LOT3_ARMES_IDS.map(id => [id, Object.freeze([LOT3_ARMES_DEFS[id].source])])));
// Règle d'époque : voir contenu-lot3-v142-epoque.mjs (la MÊME que celle des deux premiers lots).
export const LOT3_ERA_RULE = Object.freeze({year: 2179, hadleySources: Object.freeze(["F86", "G13"])});
export const lot3MenuOptions = () => LOT3_ARMES_IDS.map(id => ({id, label: `${LOT3_ARMES_DEFS[id].label} · ${LOT3_ARMES_DEFS[id].source} · BLOCKOUT`}));

// Tracé BLOCKOUT : un rectangle plein devant le porteur.
export function drawLot3Arme(ctx, run) {
  const forme = LOT3_ARMES_BLOCKOUT[run?.weaponId], p = run?.p;
  if (!forme || !p) return false;
  const cap = Number.isFinite(p.marineHeading) ? p.marineHeading : Number.isFinite(p.angle) ? p.angle : 0;
  const depart = (p.r ?? 8) * .6, {longueur, epaisseur, teinte} = forme;
  if (drawIndividualWeapon(ctx,run)) return true;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(cap);
  ctx.fillStyle = teinte;
  ctx.fillRect(depart, -epaisseur / 2, longueur, epaisseur);
  ctx.strokeStyle = "#101418";
  ctx.lineWidth = 1;
  ctx.strokeRect(depart, -epaisseur / 2, longueur, epaisseur);
  ctx.restore();
  return true;
}

// ---- C. PNJ non hostiles ------------------------------------------------------------------------------
// Archétypes génériques : le RÔLE vient de l'œuvre indiquée (ou est ORI), l'INDIVIDU est toujours une
// création originale sans nom propre. Aucun personnage nommé d'un film n'est repris.
// Quatre familles (décision du propriétaire, 12 décembre) : survivants à secourir, alliés combattants,
// personnel de service, humains neutres ou ambigus.
// Comportements codés (`coded: true`, « tested ») : suit, se_cache, panique, soigne, combat.
// Comportements seulement inscrits (`coded: false`, « specified », absents du jeu) : repare,
// ravitaille, ambigu. Aucun mécanisme existant de core.mjs ne les porte à peu de frais.
// PNJ VULNÉRABLES (décision 48 du propriétaire) : dès qu'il suit le joueur, le PNJ a des points de vie ;
// une part des ennemis proches le prend pour cible et tout ennemi au contact le blesse. Mort, il ne
// rapporte plus sa prime. Tant qu'il attend le contact, il reste à l'abri (aucune cible, aucun dégât).
export const LOT3_PNJ_FAMILIES = Object.freeze({
  survivant: "Survivants à secourir",
  allie_combattant: "Alliés combattants",
  service: "Personnel de service",
  neutre: "Humains neutres ou ambigus"
});
export const LOT3_PNJ_BEHAVIORS = Object.freeze({
  suit: "Suit le joueur après le contact",
  se_cache: "Suit, mais reste immobile tant qu'un ennemi est proche : attire les ennemis de bien moins loin et encaisse moins",
  panique: "Suit, mais fuit l'ennemi proche, plus vite qu'il ne marche, et attire les ennemis de moins loin",
  soigne: "Suit et rend quelques points de vie au joueur à intervalle, à courte distance, tant qu'il vit",
  combat: "Suit et tire sur l'ennemi visible le plus proche, avec des dégâts modestes",
  repare: "Remettrait en état une sentinelle ou une porte, à poste fixe (non codé)",
  ravitaille: "Rendrait des munitions au joueur, à poste fixe (non codé)",
  ambigu: "Resterait neutre ou deviendrait hostile selon l'approche du joueur (non codé)"
});
export const LOT3_PNJ_CODED = Object.freeze(["suit", "se_cache", "panique", "soigne", "combat"]);
const n = (id, def) => Object.freeze({id: "pnj_" + id, canon: canonOf(def.source), individual: "ori", sourceStatus: "to_verify", verification: LOT3_VERIFY,
  hostile: false, coded: LOT3_PNJ_CODED.includes(def.behavior), rulesStatus: LOT3_PNJ_CODED.includes(def.behavior) ? "tested" : "specified",
  visualStatus: LOT3_VISUAL, ...def, contracts: Object.freeze([...def.contracts]), look: Object.freeze({...def.look, blockout: true})});

export const LOT3_PNJ = Object.freeze([
  // ---- Survivants à secourir ---------------------------------------------------------------------------
  n("colon_survivant", {name: "Colon survivant", role: "Colon à secourir", family: "survivant", source: "F86", work: "Aliens", era: "2179", behavior: "suit", bonusScore: 500,
    contracts: ["mission_extract", "mission_salvage"], look: {shape: "carre", body: "#c8b48a", accent: "#3c3424"},
    note: "Rôle de film (colons de la colonie) ; individu original."}),
  n("equipage_civil", {name: "Équipier civil de remorqueur", role: "Équipage civil à secourir", family: "survivant", source: "F79", work: "Alien", era: "2122", behavior: "se_cache", bonusScore: 500,
    contracts: ["mission_survival_f79", "mission_salvage"], look: {shape: "losange", body: "#b8a070", accent: "#4a3e28"},
    note: "Rôle de film (équipage commercial) ; individu original."}),
  n("survivant_sevastopol", {name: "Survivant neutre de Sévastopol", role: "Habitant de station à secourir", family: "survivant", source: "G14", work: "Alien: Isolation", era: "2137", behavior: "panique", bonusScore: 450,
    contracts: ["mission_salvage"], look: {shape: "cercle", body: "#7a6c5c", accent: "#d0c0a4"},
    note: "Rôle de jeu (habitants non hostiles de la station) ; individu original."}),
  // ---- Alliés combattants ------------------------------------------------------------------------------
  n("marine_isole", {name: "Marine isolé", role: "Fusilier allié", family: "allie_combattant", source: "F86", work: "Aliens", era: "2179", behavior: "combat", bonusScore: 300,
    contracts: ["mission_extract", "mission_salvage"], look: {shape: "carre", body: "#6a7458", accent: "#d8dcc8"},
    note: "Rôle de film (section de Marines) ; individu original. Allié simple : suit et tire, sans ordre ni équipement."}),
  n("garde_colonie", {name: "Garde armé de la colonie", role: "Colon armé allié", family: "allie_combattant", source: "ORI", work: "Création originale", era: "2179", behavior: "combat", bonusScore: 300,
    contracts: ["mission_salvage"], look: {shape: "losange", body: "#8a7a58", accent: "#e0d4b0"},
    note: "Rôle original. Même comportement d'allié simple que le Marine isolé."}),
  // ---- Personnel de service ----------------------------------------------------------------------------
  n("medecin_colonie", {name: "Médecin de colonie", role: "Personnel médical", family: "service", source: "ORI", work: "Création originale", era: "2179", behavior: "soigne", bonusScore: 600,
    contracts: ["mission_salvage"], look: {shape: "croix", body: "#e6ece8", accent: "#b03a3a"},
    note: "Rôle original. Codé comme accompagnant qui soigne ; le poste fixe n'est PAS codé."}),
  n("synthetique_service", {name: "Synthétique de service", role: "Synthétique d'entretien non armé", family: "service", source: "ORI", work: "Création originale", era: "2179", behavior: "suit", bonusScore: 400,
    contracts: ["mission_salvage"], look: {shape: "cercle", body: "#aab4ba", accent: "#f0ead8"},
    note: "Rôle original ; ne panique pas."}),
  n("technicien_colonie", {name: "Technicien de colonie", role: "Technicien de maintenance à poste fixe", family: "service", source: "ORI", work: "Création originale", era: "2179", behavior: "repare", bonusScore: 0,
    contracts: [], look: {shape: "carre", body: "#d0a040", accent: "#30281a"},
    note: "Rôle original. Non codé : dans aucun contrat."}),
  n("armurier_poste", {name: "Armurier de poste", role: "Armurier à poste fixe", family: "service", source: "ORI", work: "Création originale", era: "2179", behavior: "ravitaille", bonusScore: 0,
    contracts: [], look: {shape: "croix", body: "#707a84", accent: "#e0c060"},
    note: "Rôle original. Non codé : dans aucun contrat."}),
  // ---- Humains neutres ou ambigus ------------------------------------------------------------------------
  n("personnel_compagnie", {name: "Employé de la Compagnie", role: "Personnel administratif neutre", family: "neutre", source: "ORI", work: "Création originale", era: "2179", behavior: "se_cache", bonusScore: 450,
    contracts: ["mission_salvage"], look: {shape: "losange", body: "#5a6470", accent: "#d8b45a"},
    note: "Rôle original ; neutre, non armé. L'ambiguïté envers le joueur n'est PAS codée."}),
  n("detenu_fiorina", {name: "Détenu de la fonderie", role: "Détenu non armé", family: "neutre", source: "F92", work: "Alien 3", era: "2179", behavior: "panique", bonusScore: 500,
    contracts: ["mission_survival_f92", "mission_salvage"], look: {shape: "carre", body: "#8a6e52", accent: "#2e241c"},
    note: "Rôle de film (détenus du pénitencier) ; individu original."}),
  n("pillard_neutre", {name: "Pillard de station sur ses gardes", role: "Pillard neutre tant qu'il n'est pas menacé", family: "neutre", source: "G14", work: "Alien: Isolation", era: "2137", behavior: "ambigu", bonusScore: 0,
    contracts: [], look: {shape: "cercle", body: "#5c5048", accent: "#c0a078"},
    note: "Rôle de jeu (groupes armés de la station) ; individu original. Non codé : dans aucun contrat."})
]);
export const LOT3_PNJ_IDS = Object.freeze(LOT3_PNJ.map(x => x.id));
export const LOT3_PNJ_BY_ID = Object.freeze(Object.fromEntries(LOT3_PNJ.map(x => [x.id, x])));
// Valeurs de prototype, non équilibrées. Distances en pixels, durées en pas (60 par seconde).
// Vulnérabilité, TOUTES VALEURS PROVISOIRES : hp / hpCombat = points de vie (civil / allié combattant) ;
// share = un ennemi sur `share` (par identifiant, sans tirage aléatoire) peut viser le PNJ ; aggro,
// panicAggro, hideAggro = distance en deçà de laquelle cet ennemi le vise (normal, panique, caché) ;
// touch = marge de contact ; hitGap = pas entre deux blessures ; hurtFactor = part des dégâts de
// l'ennemi subie ; hideFactor = part subie en plus quand il est caché ; panicSpeed = allure de fuite ;
// shotRange, shotGap, shotDamage = tir de l'allié combattant.
export const LOT3_PNJ_RULES = Object.freeze({radius: 9, speed: 132, reach: 44, keep: 34, fear: 110, care: 70, period: 600, heal: 4, saveRange: 96, nearCells: 12, farCells: 40,
  hp: 60, hpCombat: 90, share: 3, aggro: 150, panicAggro: 100, hideAggro: 48, touch: 4, hitGap: 60, hurtFactor: .4, hurtMin: 2, hideFactor: .5, panicSpeed: 1.3,
  shotRange: 220, shotGap: 30, shotDamage: 4});
export const LOT3_PNJ_STATES = Object.freeze(["attente", "suit", "sauve", "mort", "absent"]);
export const lot3PnjMaxHp = def => def?.behavior === "combat" ? LOT3_PNJ_RULES.hpCombat : LOT3_PNJ_RULES.hp;
import {grilleDe} from "./grille-v144.mjs"; // v1.44 : la grille fait 128 × 88 cases avec le plan en quartiers
const TILE = 32, COLS = 64, ROWS = 44, TICK = 60;

export const lot3PnjFor = missionId => LOT3_PNJ.filter(x => x.coded && x.contracts.includes(missionId));
export const lot3PnjContract = missionId => lot3PnjFor(missionId).length > 0;
export const lot3PnjAbsent = () => ({type: null, x: 0, y: 0, state: "absent", next: 0});

// Création : UN PNJ par partie, dans les contrats de son registre, hors défi quotidien. Aucun nombre
// aléatoire n'est tiré : le type et la case viennent de la graine, pour ne décaler aucun tirage existant.
// `fits` est celui de core.mjs ; s.nav (distances à la case du joueur) borne l'éloignement.
export function lot3PnjCreate(s, fits, type) {
  const list = lot3PnjFor(s.missionId);
  if (!list.length || s.rules?.daily) return null;
  const seed = Number.isFinite(s.seed) ? Math.abs(Math.trunc(s.seed)) : 0, R = LOT3_PNJ_RULES, {COLS, ROWS} = grilleDe(s);
  const def = type ? list.find(x => x.id === type) : list[seed % list.length];
  if (!def) return null;
  const cells = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    const d = s.nav?.[i] ?? -1, x = (i % COLS + .5) * TILE, y = (Math.floor(i / COLS) + .5) * TILE;
    if (d >= R.nearCells && d <= R.farCells && fits(s.grid, x, y, R.radius + 3)) cells.push(i);
  }
  if (!cells.length) return s.pnj = lot3PnjAbsent();
  const i = cells[(seed * 7 + 3) % cells.length];
  return s.pnj = {type: def.id, x: (i % COLS + .5) * TILE, y: (Math.floor(i / COLS) + .5) * TILE, state: "attente", next: 0, hp: lot3PnjMaxHp(def), hit: 0};
}

// Cible d'un ennemi : renvoie le PNJ si CET ennemi le vise, sinon null (il poursuit alors le joueur).
// Une part seulement des ennemis (un identifiant sur `share`), jamais la Reine ni un Facehugger, et
// seulement de près : le joueur reste la cible principale. Se cacher ou paniquer réduit cette distance.
export function lot3PnjLure(s, e) {
  const k = s.pnj, def = LOT3_PNJ_BY_ID[k?.type], R = LOT3_PNJ_RULES;
  if (!def || k.state !== "suit" || e.dead || e.id % R.share !== 0 || e.type === "queen" || e.type === "hugger" || e.type === "chestburster") return null;
  const range = def.behavior === "se_cache" ? R.hideAggro : def.behavior === "panique" ? R.panicAggro : R.aggro;
  return Math.hypot(e.x - k.x, e.y - k.y) < range ? k : null;
}

// Un pas. `api` = {move, event, heal, hurt, clear} de core.mjs (hurt = dégâts à un ennemi, clear = ligne dégagée).
export function lot3PnjStep(s, api) {
  const k = s.pnj, def = LOT3_PNJ_BY_ID[k?.type];
  if (!def || (k.state !== "attente" && k.state !== "suit")) return;
  const R = LOT3_PNJ_RULES, p = s.p, d = Math.hypot(p.x - k.x, p.y - k.y);
  if (k.hp === undefined) { k.hp = lot3PnjMaxHp(def); k.hit = 0; } // sauvegarde antérieure à la vulnérabilité
  if (k.state === "attente") {
    if (d < R.reach) { k.state = "suit"; k.next = s.tick + (def.behavior === "combat" ? R.shotGap : R.period); api.event(s, def.name + " vous suit : menez cette personne jusqu'à l'extraction."); }
    return;
  }
  let threat = null, near = R.fear, foe = null, reach = R.shotRange, striker = null;
  for (const e of s.enemies) {
    if (e.dead) continue;
    const q = Math.hypot(e.x - k.x, e.y - k.y);
    if (q < near) { near = q; threat = e; }
    if (!striker && e.damage > 0 && q < e.r + R.radius + R.touch) striker = e;
    if (def.behavior === "combat" && q < reach && s.tick >= k.next && api.clear?.(s.grid, k, e)) { reach = q; foe = e; }
  }
  const hidden = !!threat && def.behavior === "se_cache";
  if (striker && s.tick >= k.hit) {
    k.hp = Math.max(0, k.hp - Math.max(R.hurtMin, Math.round(striker.damage * R.hurtFactor * (hidden ? R.hideFactor : 1))));
    k.hit = s.tick + R.hitGap;
    if (k.hp === 0) { k.state = "mort"; api.event(s, def.name + " est mort : la prime d'extraction est perdue."); return; }
  }
  if (foe) { k.next = s.tick + R.shotGap; api.hurt?.(s, foe, R.shotDamage); }
  let tx = null, ty = null, speed = R.speed;
  if (hidden) return;
  if (threat && def.behavior === "panique") { tx = k.x * 2 - threat.x; ty = k.y * 2 - threat.y; speed *= R.panicSpeed; }
  else if (d > R.keep) {
    tx = p.x; ty = p.y;
    const {COLS, ROWS} = grilleDe(s), i = Math.floor(k.y / TILE) * COLS + Math.floor(k.x / TILE), here = s.nav?.[i] ?? -1;
    if (here > 0) for (const j of [i - 1, i + 1, i - COLS, i + COLS]) {
      if (j >= 0 && j < COLS * ROWS && s.nav[j] >= 0 && s.nav[j] < here) { tx = (j % COLS + .5) * TILE; ty = (Math.floor(j / COLS) + .5) * TILE; break; }
    }
  }
  if (tx !== null) {
    const len = Math.hypot(tx - k.x, ty - k.y), pace = Math.min(len, speed / TICK);
    if (len > .5) api.move(s.grid, {get x() { return k.x; }, set x(v) { k.x = v; }, get y() { return k.y; }, set y(v) { k.y = v; }, r: R.radius}, (tx - k.x) / len * pace, (ty - k.y) / len * pace);
  }
  if (def.behavior === "soigne" && d < R.care && s.tick >= k.next) { k.next = s.tick + R.period; api.heal(s, R.heal); }
}

// Extraction : un PNJ qui suit et se tient près du point d'extraction est sauvé ; sa prime rejoint les
// « données de score » des coffres (s.chestRewards.score), mécanisme existant lu par le bilan de partie.
// Un PNJ mort ne rapporte rien : la prime est perdue.
export function lot3PnjExtract(s, event) {
  const k = s.pnj, def = LOT3_PNJ_BY_ID[k?.type];
  if (def && k.state === "mort") { event?.(s, def.name + " n'a pas survécu : aucune prime d'extraction."); return 0; }
  if (!def || k.state !== "suit" || !s.exit || Math.hypot(s.exit.x - k.x, s.exit.y - k.y) > LOT3_PNJ_RULES.saveRange) return 0;
  k.state = "sauve";
  if (s.chestRewards && Number.isSafeInteger(s.chestRewards.score)) s.chestRewards.score += def.bonusScore;
  event?.(s, def.name + " : extraction réussie, prime de " + def.bonusScore + " points.");
  return def.bonusScore;
}

// Ligne du bilan de fin de partie : [libellé, valeur], ou null sans PNJ dans la partie.
export function lot3PnjBilan(s) {
  const k = s?.pnj, def = LOT3_PNJ_BY_ID[k?.type];
  if (!def) return null;
  return ["Personne à secourir", def.name + " : " + (k.state === "sauve" ? "extraction réussie, prime de " + def.bonusScore + " points"
    : k.state === "mort" ? "mort en mission, prime d'extraction perdue"
    : k.state === "suit" ? "resté hors du point d'extraction, aucune prime" : "jamais rejoint, aucune prime")];
}

// Sauvegarde : forme stricte, type admis par le contrat, position dans la carte.
export function lot3PnjValid(k, missionId, etat) {
  // Deux formes admises : l'ancienne (sans points de vie, antérieure à la vulnérabilité) et l'actuelle.
  const keys = k && typeof k === "object" && !Array.isArray(k) ? Object.keys(k).sort().join() : "";
  if (keys !== "next,state,type,x,y" && keys !== "hit,hp,next,state,type,x,y") return false;
  const old = keys === "next,state,type,x,y";
  if (old && k.state === "mort") return false;
  if (!old) {
    const max = lot3PnjMaxHp(LOT3_PNJ_BY_ID[k.type]);
    if (k.state === "absent" || !Number.isSafeInteger(k.hp) || k.hp < 0 || k.hp > max || !Number.isSafeInteger(k.hit) || k.hit < 0 || (k.hp === 0) !== (k.state === "mort")) return false;
  }
  if (!LOT3_PNJ_STATES.includes(k.state) || !Number.isSafeInteger(k.next) || k.next < 0 || !Number.isFinite(k.x) || !Number.isFinite(k.y)) return false;
  if (k.state === "absent") return k.type === null && k.x === 0 && k.y === 0 && k.next === 0;
  const {COLS, ROWS} = grilleDe(etat);
  return lot3PnjFor(missionId).some(x => x.id === k.type) && k.x > 0 && k.y > 0 && k.x < COLS * TILE && k.y < ROWS * TILE;
}

// Tracé BLOCKOUT : forme pleine simple, anneau de contact tant que le PNJ attend, jauge de vie quand il
// suit, trait de tir de l'allié combattant, croix grise à l'endroit où il est mort.
// v1.44 (défaut D4) : jauge de vie du PNJ qui suit. BLOCKOUT ; valeurs PROVISOIRES (dessin seul, aucun effet de jeu).
export const LOT3_PNJ_JAUGE = Object.freeze({largeur: 34, hauteur: 5, seuilBas: 1 / 3, seuilMoyen: 2 / 3, couleurs: Object.freeze({haut: "#5fe07a", moyen: "#f2c14e", bas: "#ff5a3c"})});
export function jaugePnj(hp, max) {
  const J = LOT3_PNJ_JAUGE, ratio = max > 0 && Number.isFinite(hp) ? Math.max(0, Math.min(1, hp / max)) : 0;
  return {largeur: J.largeur, hauteur: J.hauteur, ratio, couleur: ratio < J.seuilBas ? J.couleurs.bas : ratio < J.seuilMoyen ? J.couleurs.moyen : J.couleurs.haut};
}
export function drawLot3Pnj(ctx, s, paintOverlay) {
  const k = s?.pnj, def = LOT3_PNJ_BY_ID[k?.type];
  if (!def || (k.state !== "attente" && k.state !== "suit" && k.state !== "mort")) return false;
  const r = LOT3_PNJ_RULES.radius, L = def.look;
  ctx.save();
  ctx.translate(k.x, k.y);
  if (k.state === "mort") {
    ctx.beginPath(); ctx.moveTo(-r, -r); ctx.lineTo(r, r); ctx.moveTo(r, -r); ctx.lineTo(-r, r);
    ctx.strokeStyle = "#8a9096"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#8a9096"; ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillText("PERDU", 0, -r - 6);
    ctx.restore();
    return true;
  }
  let aimTarget = s.p;
  if (def.behavior === "combat" && k.state === "suit" && Number.isFinite(s.tick) && k.next - s.tick > LOT3_PNJ_RULES.shotGap - 5) {
    let foe = null, best = LOT3_PNJ_RULES.shotRange;
    for (const e of s.enemies ?? []) { const q = Math.hypot(e.x - k.x, e.y - k.y); if (!e.dead && q < best) { best = q; foe = e; } }
    if (foe) { aimTarget = foe; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(foe.x - k.x, foe.y - k.y); ctx.strokeStyle = L.accent; ctx.lineWidth = 1; ctx.stroke(); }
  }
  const heading = Math.atan2(aimTarget.y-k.y,aimTarget.x-k.x);
  const art=npcObliqueArtwork(ctx,k.type,heading);
  if(art){
    if(k.state==="attente"){
      ctx.beginPath();ctx.arc(0,0,LOT3_PNJ_RULES.reach,0,Math.PI*2);ctx.strokeStyle=L.accent;ctx.lineWidth=2;ctx.stroke();
    }
    drawNpcObliqueBody(ctx,art);
    const label=k.state==="attente"?"À SECOURIR":def.behavior==="combat"?"ALLIÉ":"PNJ";
    const gauge=k.state==="suit"&&Number.isFinite(k.hp)?jaugePnj(k.hp,lot3PnjMaxHp(def)):null;
    ctx.restore();
    const readout=()=>drawNpcReadout(ctx,art,k.x,k.y,label,gauge);
    if(paintOverlay)paintOverlay(readout);else readout();
    return true;
  }
  if (contextProjection(ctx)==="three-quarter"||!drawIndividualSprite(ctx,k.type,{x:0,y:0,heading,width:individualSpriteDefinition(k.type)?.drawWidth ?? 48})) {
  ctx.beginPath();
  if (L.shape === "cercle") ctx.arc(0, 0, r, 0, Math.PI * 2);
  else if (L.shape === "losange") { ctx.moveTo(0, -r * 1.2); ctx.lineTo(r, 0); ctx.lineTo(0, r * 1.2); ctx.lineTo(-r, 0); ctx.closePath(); }
  else if (L.shape === "croix") { ctx.rect(-r, -r / 3, r * 2, r * 2 / 3); ctx.rect(-r / 3, -r, r * 2 / 3, r * 2); }
  else ctx.rect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = L.body; ctx.fill();
  ctx.strokeStyle = L.accent; ctx.lineWidth = 2; ctx.stroke();
  }
  const uiRadius = individualSpriteDefinition(k.type) ? Math.max(r,(individualSpriteDefinition(k.type).drawWidth ?? 48) * .5) : r;
  if (k.state === "attente") { ctx.beginPath(); ctx.arc(0, 0, LOT3_PNJ_RULES.reach, 0, Math.PI * 2); ctx.strokeStyle = L.accent; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.fillStyle = "#e8eef2"; ctx.font = "9px monospace"; ctx.textAlign = "center";
  ctx.fillText(k.state === "attente" ? "À SECOURIR" : def.behavior === "combat" ? "ALLIÉ" : "PNJ", 0, -uiRadius - 6);
  if (k.state === "suit" && Number.isFinite(k.hp)) {
    // v1.44 (défaut D4) : jauge plus large et plus haute que la silhouette, sur fond noir cerclé, en trois couleurs.
    const j = jaugePnj(k.hp, lot3PnjMaxHp(def)), x = -j.largeur / 2, y = uiRadius + 4;
    ctx.fillStyle = "#05080a"; ctx.fillRect(x - 1, y - 1, j.largeur + 2, j.hauteur + 2);
    ctx.fillStyle = "#3a2422"; ctx.fillRect(x, y, j.largeur, j.hauteur);
    ctx.fillStyle = j.couleur; ctx.fillRect(x, y, Math.round(j.largeur * j.ratio), j.hauteur);
    ctx.strokeStyle = "#e8eef2"; ctx.lineWidth = 1; ctx.strokeRect(x - 1.5, y - 1.5, j.largeur + 3, j.hauteur + 3);
  }
  ctx.restore();
  return true;
}

// ---- Registre : forme exacte de data/content-lot3.v142.json -------------------------------------------
export function lot3Registry() {
  return {
    version: "1.42", tickets: ["BL-LORE-22", "BL-LORE-23"], lot: "troisième lot de contenu",
    notes: "Castes et armes encore absentes, premier registre de PNJ non hostiles. Noms, sources et époques rappelés de mémoire : à vérifier sur l'œuvre. Statistiques, comportements et motifs = adaptation de jeu. Visuel = formes géométriques originales BLOCKOUT ; aucune fidélité visuelle n'est déclarée.",
    balance_status: "not_measured_with_players", productionReady: false,
    sources: LOT3_SOURCES,
    castes: {
      newArchetypes: {}, reusedArchetypes: LOT3_ARCHETYPES,
      presence: {filmSurvivals: {}, archives: LOT3_ARCHIVE},
      entries: LOT3_CASTES.map(x => ({
        id: x.id, name: x.name, family: x.family, source: x.source, work: x.work, era: x.era, edition: x.edition,
        canon: x.canon, sourceStatus: x.sourceStatus, verification: x.verification,
        behavior: {archetype: x.archetype, new: false, status: "ADAPTED_GAMEPLAY", note: x.behaviorNote, ...(x.guard ? {guard: true} : {})},
        stats: {hp: x.hp, r: x.r, speed: x.speed, damage: x.damage, xp: x.xp},
        rules_status: x.rulesStatus, visual_status: x.visualStatus, look: x.look, productionReady: false
      }))
    },
    armes: {
      newPatterns: [], eraRule: LOT3_ERA_RULE,
      entries: LOT3_ARMES_IDS.map(id => {
        const {label, source, canon, sourceStatus, pattern, era, visual, passive, passiveLabel, evolution, ...stats} = LOT3_ARMES_DEFS[id];
        return {id, name: label, source, work: LOT3_SOURCES[source], era, canon, sourceStatus, verification: LOT3_VERIFY,
          pattern: {id: pattern, new: false, status: "ADAPTED_GAMEPLAY"}, stats, passive, passiveLabel,
          evolution: {weaponId: id, passiveId: passive, name: evolution},
          rules_status: "tested", visual_status: visual, blockout: LOT3_ARMES_BLOCKOUT[id], productionReady: false};
      })
    },
    pnj: {
      mechanism: {new: true, module: "prototype/contenu-lot3-v142.mjs", status: "ORI_GAMEPLAY",
        note: "Un PNJ par partie, placé par la graine sans tirage aléatoire. Contact, suite, extraction, prime de score. Vulnérable dès qu'il suit : points de vie, une part des ennemis proches le vise, tout ennemi au contact le blesse ; mort, la prime est perdue et le bilan le dit. Tant qu'il attend le contact, il reste à l'abri. Valeurs provisoires."},
      families: LOT3_PNJ_FAMILIES, behaviors: LOT3_PNJ_BEHAVIORS, codedBehaviors: LOT3_PNJ_CODED, rules: LOT3_PNJ_RULES,
      entries: LOT3_PNJ.map(x => ({
        id: x.id, name: x.name, role: x.role, family: x.family, hostile: x.hostile, source: x.source, work: x.work, era: x.era,
        canon: x.canon, individual: x.individual, sourceStatus: x.sourceStatus, verification: x.verification,
        behavior: {id: x.behavior, coded: x.coded, status: "ORI_GAMEPLAY"}, contracts: x.contracts, bonusScore: x.bonusScore, note: x.note,
        rules_status: x.rulesStatus, visual_status: x.visualStatus, look: x.look, productionReady: false
      }))
    }
  };
}
