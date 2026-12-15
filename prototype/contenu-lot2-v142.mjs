import {drawIndividualWeapon} from "./individual-sprites-v145.mjs";
// Second lot de contenu v1.42 (BL-LORE-22 et 23, bible 178 §7 point 4) : familles que le premier lot a
// laissées de côté. Registre : data/content-lot2.v142.json (comparé par contenu-lot2-v142.test.mjs et
// contrôlé par scripts/validate_content_lot2_v142.py).
//
// MÊMES RÈGLES QUE LE PREMIER LOT (castes-v142.mjs, armes-v142.mjs, cartes-fermees-v142.mjs) :
//   - nom et source viennent de l'œuvre indiquée, rappelés de mémoire : `verification` vaut toujours
//     « à vérifier sur l'œuvre » et `sourceStatus` vaut « to_verify » ;
//   - comportement, motif de tir et statistiques sont une ADAPTATION DE JEU ;
//   - statut de règles « tested » (un test couvre l'entrée) et statut visuel « BLOCKOUT », séparés ;
//   - visuel : formes géométriques originales du premier lot (blk_*) et rectangles tracés par code.
//     Aucune apparence de créature, d'arme ou de décor n'est reproduite ; aucun dialogue n'est cité.
// Aucun comportement d'ennemi et aucun motif de tir nouveau : ce lot réutilise l'existant.
// Ce module ne dépend d'aucun autre (cartes-fermees-v142.mjs et franchise-roster.mjs l'importent) : la
// règle d'époque, qui lit le cadre de mission, est dans contenu-lot2-v142-epoque.mjs.

export const LOT2_VERIFY = "à vérifier sur l'œuvre";
export const LOT2_VISUAL = "BLOCKOUT";
export const LOT2_SOURCES = Object.freeze({
  F79: "Alien (1979)",
  F92: "Alien 3 (1992)",
  G13: "Aliens: Colonial Marines (2013)",
  G14: "Alien: Isolation (2014)",
  G21: "Aliens: Fireteam Elite (2021)",
  G23: "Aliens: Dark Descent (2023)"
});
const canonOf = source => /^[FPC]\d\d$/.test(source) ? "canon_film" : /^G\d\d$/.test(source) ? "licensed_game" : source === "EXT" ? "extended" : "ori";

// ---- A. Castes ----------------------------------------------------------------------------------------
// Même forme que CASTES (castes-v142.mjs). Archétypes : tous existants (franchise-roster.mjs).
const c = (id, def) => Object.freeze({id: "fr_" + id, canon: canonOf(def.source), sourceStatus: "to_verify", verification: LOT2_VERIFY,
  rulesStatus: "tested", visualStatus: LOT2_VISUAL, ...def, look: Object.freeze({...def.look, blockout: true})});

export const LOT2_CASTES = Object.freeze([
  // ---- Films : stades jeunes ---------------------------------------------------------------------------
  c("f79_chestburster", {name: "Chestburster du Nostromo", family: "xeno", source: "F79", work: "Alien", era: "2122", edition: "sortie cinéma",
    archetype: "swarm", hp: 10, r: 6, speed: 104, damage: 3, xp: 1, look: {shape: "blk_triangle", body: "#b9a48c", accent: "#5e4a3a"},
    behaviorNote: "Nuée au contact (archétype existant). De mémoire, le film le montre en fuite : l'hostilité est une adaptation de jeu."}),
  c("f92_young_runner", {name: "Jeune coureur de Fiorina (stade naissant)", family: "xeno", source: "F92", work: "Alien 3", era: "2179", edition: "sortie cinéma ; l'hôte diffère dans l'édition longue (F92-AC)",
    archetype: "chaser", hp: 14, r: 7, speed: 98, damage: 4, xp: 1, look: {shape: "blk_chevron", body: "#8a6a4a", accent: "#e2c79c"},
    behaviorNote: "Réutilise la poursuite existante."}),
  // ---- Jeux sous licence -------------------------------------------------------------------------------
  c("wy_pmc_shotgunner", {name: "Mercenaire Weyland-Yutani au fusil à pompe", family: "human", source: "G13", work: "Aliens: Colonial Marines", era: "2179", edition: "jeu de base",
    archetype: "ranged", shot: "kinetic", shotDamage: 8, hp: 50, r: 10, speed: 70, damage: 7, xp: 5, look: {shape: "blk_square", body: "#2c2c30", accent: "#c79a36"},
    behaviorNote: "Réutilise le tir d'escouade humaine existant (une balle par tir). Nom de rôle exact à relever dans le jeu."}),
  c("sevastopol_looter", {name: "Pillard armé de Sévastopol", family: "human", source: "G14", work: "Alien: Isolation", era: "2137", edition: "jeu de base",
    archetype: "ranged", shot: "kinetic", shotDamage: 7, hp: 32, r: 9, speed: 62, damage: 5, xp: 3, look: {shape: "blk_square", body: "#5a5046", accent: "#c8b69a"},
    behaviorNote: "Réutilise le tir d'escouade humaine existant. Complète le survivant hostile au contact du registre v1.25."}),
  c("fte_working_joe", {name: "Working Joe (Fireteam Elite)", family: "synthetic", source: "G21", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "chaser", hp: 52, r: 10, speed: 58, damage: 11, xp: 4, look: {shape: "blk_disc", body: "#9aa3a8", accent: "#f0ead8"},
    behaviorNote: "Réutilise la poursuite existante."}),
  c("fte_synth_warden", {name: "Synthétique de combat Warden", family: "synthetic", source: "G21", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "brute", guard: true, hp: 120, r: 12, speed: 50, damage: 14, xp: 8, look: {shape: "blk_hex", body: "#3c4650", accent: "#e8eef2"},
    behaviorNote: "Réutilise l'archétype lourd et la garde frontale existants. Nom de rôle à relever dans le jeu."}),
  c("fte_synth_sniper", {name: "Synthétique de combat tireur d'élite", family: "synthetic", source: "G21", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "ranged", shot: "kinetic", shotDamage: 12, hp: 36, r: 9, speed: 52, damage: 5, xp: 5, look: {shape: "blk_diamond", body: "#46505a", accent: "#f2d06a"},
    behaviorNote: "Réutilise le tir à distance existant ; la portée longue du jeu n'est PAS codée."}),
  c("fte_pathogen_popper", {name: "Popper du pathogène", family: "pathogen", source: "G21", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "swarm", hp: 12, r: 7, speed: 100, damage: 5, xp: 1, look: {shape: "blk_cluster", body: "#6a5a70", accent: "#d9c2e6"},
    behaviorNote: "Nuée au contact (archétype existant) ; l'éclatement à la mort du jeu n'est PAS codé."}),
  c("fte_pathogen_stalker", {name: "Stalker du pathogène", family: "pathogen", source: "G21", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "stalker", hp: 42, r: 10, speed: 84, damage: 9, xp: 4, look: {shape: "blk_chevron", body: "#4c4456", accent: "#c7b0e0"},
    behaviorNote: "Réutilise l'embuscade existante."}),
  c("fte_pathogen_brute", {name: "Brute du pathogène", family: "pathogen", source: "G21", work: "Aliens: Fireteam Elite", era: "2202", edition: "extension Pathogen (2022)",
    archetype: "brute", hp: 125, r: 14, speed: 56, damage: 15, xp: 8, look: {shape: "blk_pentagon", body: "#3e3848", accent: "#b9a2d6"},
    behaviorNote: "Réutilise l'archétype lourd existant."}),
  c("dd_runner", {name: "Coureur (Dark Descent)", family: "xeno", source: "G23", work: "Aliens: Dark Descent", era: "2198", edition: "jeu de base",
    archetype: "chaser", hp: 26, r: 9, speed: 100, damage: 7, xp: 3, look: {shape: "blk_chevron", body: "#26302a", accent: "#a8d0b8"},
    behaviorNote: "Réutilise la poursuite existante."}),
  c("dd_crusher", {name: "Crusher (Dark Descent)", family: "xeno", source: "G23", work: "Aliens: Dark Descent", era: "2198", edition: "jeu de base",
    archetype: "charger", guard: true, hp: 140, r: 15, speed: 54, damage: 17, xp: 9, look: {shape: "blk_hex", body: "#1c2622", accent: "#b4dcc4"},
    behaviorNote: "Réutilise la charge et la garde frontale existantes."})
]);
export const LOT2_CASTE_IDS = Object.freeze(LOT2_CASTES.map(x => x.id));
export const LOT2_CASTE_BY_ID = Object.freeze(Object.fromEntries(LOT2_CASTES.map(x => [x.id, x])));
export const isLot2Caste = type => Object.hasOwn(LOT2_CASTE_BY_ID, type);
export const LOT2_ARCHETYPES = Object.freeze(["chaser", "swarm", "stalker", "charger", "brute", "ranged"]);

// Survie de film : une caste de film ne rejoint que la horde de SON film, tard et à faible poids, en
// fin de composition (les tirages antérieurs à `from` sont inchangés).
export const LOT2_FILM_HORDE = Object.freeze({
  // Le stade jeune de F79, hostile par invention de jeu, ne sort que dans les Archives (décision du propriétaire).
  F92: Object.freeze([Object.freeze({type: "fr_f92_young_runner", from: 420, weight: .1})])
});
export const lot2FilmHorde = film => LOT2_FILM_HORDE[film] ?? [];

// Archives (cadre « Simulation ») : toutes les castes du lot, à partir de `from` secondes, sur une bande
// du second tirage que ni les colosses (< 0,04), ni le premier lot (< 0,36), ni les escouades de faction
// (≥ 0,8) n'emploient. Aucun tirage ajouté : relit les deux nombres déjà tirés par core.mjs.
export const LOT2_ARCHIVE = Object.freeze({mission: "mission_salvage", from: 300, bandFrom: .5, bandTo: .62});
export function lot2ArchiveType(missionId, roll, band, seconds) {
  if (missionId !== LOT2_ARCHIVE.mission || !(seconds >= LOT2_ARCHIVE.from) || !(band >= LOT2_ARCHIVE.bandFrom && band < LOT2_ARCHIVE.bandTo)) return null;
  return LOT2_CASTE_IDS[Math.min(LOT2_CASTE_IDS.length - 1, Math.max(0, Math.floor(roll * LOT2_CASTE_IDS.length)))];
}

// ---- B. Armes -----------------------------------------------------------------------------------------
// Même forme que ARMES_V142_DEFS. Motifs existants seulement : pierce, burst, rocket.
const w = def => Object.freeze({canon: canonOf(def.source), sourceStatus: "to_verify", visual: LOT2_VISUAL, ...def});
export const LOT2_ARMES_DEFS = Object.freeze({
  weapon_m4ra: w({label: "Fusil de combat M4RA", source: "G13", pattern: "pierce", mag: 15, interval: 22, reload: 105, range: 430, damage: 14, bonus: 4, pierce: 1, passive: "passive_precision", passiveLabel: "Précision", evolution: "Tir ajusté", era: 2179}),
  weapon_88mod4: w({label: "Pistolet de combat 88 Mod 4", source: "G13", pattern: "pierce", mag: 18, interval: 17, reload: 70, range: 300, damage: 10, bonus: 3, pierce: 0, passive: "passive_magazine", passiveLabel: "Chargeur tactique", evolution: "Double détente", era: 2179}),
  weapon_m5_rpg: w({label: "Lance-roquettes M5 RPG", source: "G13", pattern: "rocket", mag: 1, interval: 200, reload: 230, range: 400, damage: 44, bonus: 9, blast: 72, passive: "passive_magazine", passiveLabel: "Chargeur tactique", evolution: "Charge creuse", era: 2179}),
  weapon_kramer_magnum: w({label: "Magnum Kramer .50", source: "G21", pattern: "pierce", mag: 6, interval: 34, reload: 110, range: 340, damage: 24, bonus: 6, pierce: 1, passive: "passive_precision", passiveLabel: "Précision", evolution: "Balle lourde", era: 2202}),
  weapon_kramer_ar: w({label: "Fusil d'assaut Kramer", source: "G21", pattern: "burst", mag: 30, interval: 22, reload: 105, range: 360, damage: 6, bonus: 2, burst: 3, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Rafale de contrat", era: 2202}),
  weapon_type88_har: w({label: "Fusil d'assaut lourd Type 88", source: "G21", pattern: "burst", mag: 40, interval: 26, reload: 130, range: 380, damage: 8, bonus: 2, burst: 2, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Feu d'appui", era: 2202}),
  weapon_m42a3: w({label: "Fusil de précision M42A3", source: "G21", pattern: "pierce", mag: 5, interval: 70, reload: 150, range: 520, damage: 32, bonus: 7, pierce: 3, passive: "passive_precision", passiveLabel: "Précision", evolution: "Tir traversant", era: 2202})
});
export const LOT2_ARMES_BLOCKOUT = Object.freeze({
  weapon_m4ra: {forme: "bloc", longueur: 18, epaisseur: 4, teinte: "#6f7a64"},
  weapon_88mod4: {forme: "bloc", longueur: 9, epaisseur: 4, teinte: "#858c92"},
  weapon_m5_rpg: {forme: "tube", longueur: 20, epaisseur: 6, teinte: "#5c6650"},
  weapon_kramer_magnum: {forme: "bloc", longueur: 10, epaisseur: 5, teinte: "#9a8f80"},
  weapon_kramer_ar: {forme: "bloc", longueur: 17, epaisseur: 4, teinte: "#4e5660"},
  weapon_type88_har: {forme: "bloc", longueur: 19, epaisseur: 5, teinte: "#6a5848"},
  weapon_m42a3: {forme: "tube", longueur: 22, epaisseur: 3, teinte: "#7a8a70"}
});
export const LOT2_ARMES_IDS = Object.freeze(Object.keys(LOT2_ARMES_DEFS));
export const LOT2_ARMES_SOURCES = Object.freeze(Object.fromEntries(LOT2_ARMES_IDS.map(id => [id, Object.freeze([LOT2_ARMES_DEFS[id].source])])));

// Règle d'époque : voir contenu-lot2-v142-epoque.mjs (la MÊME que celle du premier lot). Les deux valeurs
// ci-dessous sont celles de armes-v142.mjs, comparées par test.
export const LOT2_ERA_RULE = Object.freeze({year: 2179, hadleySources: Object.freeze(["F86", "G13"])});
export const lot2MenuOptions = () => LOT2_ARMES_IDS.map(id => ({id, label: `${LOT2_ARMES_DEFS[id].label} · ${LOT2_ARMES_DEFS[id].source} · BLOCKOUT`}));

// Tracé BLOCKOUT : un rectangle plein devant le porteur ; « tube » finit par un trait d'embouchure.
export function drawLot2Arme(ctx, run) {
  const forme = LOT2_ARMES_BLOCKOUT[run?.weaponId], p = run?.p;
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
  if (forme.forme === "tube") { ctx.beginPath(); ctx.moveTo(depart + longueur, -epaisseur / 2 - 1); ctx.lineTo(depart + longueur, epaisseur / 2 + 1); ctx.stroke(); }
  ctx.restore();
  return true;
}

// ---- C. Quatrième carte fermée ------------------------------------------------------------------------
// Même forme exacte que CLOSED_MAPS (cartes-fermees-v142.mjs), qui fusionne cette entrée : trois balises
// à tenir, deux élites, un chef, puis l'extraction. LIEU de film (canon_film) ; PLAN de salles original,
// écrit de mémoire, ADAPTED et non fidèle ; SCÉNARIO ORI ; cadre « Simulation ». Arme de départ d'époque
// existante (incinérateur, F79) ; aucun héros imposé, comme les trois autres cartes. Horde : stade jeune
// en nombre, adulte plus rare (réglage de prototype). Palette existante « navire » : aucun décor nouveau.
const TILE = 32, TICK = 60;
const tile = (x, y) => Object.freeze({x: (x + .5) * TILE, y: (y + .5) * TILE});
const objective = (id, label, at, holdSeconds, done) => Object.freeze({id, label, point: tile(...at), hold: TICK * holdSeconds, done});
const zone = (label, rect) => Object.freeze({label, rect});
const deep = value => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.values(value).forEach(deep); Object.freeze(value); }
  return value;
};
export const LOT2_CARTE = "mission_carte_navette";
export const LOT2_CARTES = deep({
  // ---- Alien (1979) : les coursives du remorqueur et sa navette de secours ------------------------
  mission_carte_navette: {
    id: "mission_carte_navette", cardId: "carte_fermee_nostromo_navette", label: "Carte fermée : Nostromo, coursives et navette",
    place: "Nostromo · coursives et navette de secours Narcissus", source: "F79", starter: "weapon_nostromo_incinerator", palette: "navire",
    start: tile(7, 35), exit: tile(58, 16), exitLabel: "NAVETTE",
    zones: [zone("PONT INFÉRIEUR", [3, 30, 10, 10]), zone("SALLE COMMUNE", [18, 26, 12, 12]), zone("COURSIVES TECHNIQUES", [18, 6, 24, 12]),
      zone("SAS DE LA NAVETTE", [48, 8, 6, 10]), zone("NAVETTE NARCISSUS", [56, 10, 5, 8]), zone("RÉSERVE", [36, 30, 8, 6])],
    corridors: [[13, 33, 5, 3], [23, 18, 3, 8], [42, 11, 6, 3], [54, 12, 2, 3], [30, 32, 6, 3]],
    seals: [[23, 20, 3, 2], [42, 11, 2, 3]],
    cargo: [[21, 11, 2, 2], [32, 9, 2, 4], [37, 13, 3, 2], [21, 34, 2, 2], [26, 30, 2, 2], [6, 38, 2, 1]],
    mouths: [tile(4, 31), tile(11, 38), tile(19, 27), tile(28, 36), tile(38, 31), tile(42, 34), tile(19, 7), tile(40, 7),
      tile(19, 16), tile(40, 16), tile(29, 12), tile(49, 9), tile(52, 16), tile(59, 11)],
    objectives: [
      objective("alimentation", "Tableau d’alimentation", [24, 29], 40, "Alimentation rétablie : coursive technique ouverte."),
      objective("refroidissement", "Vanne de refroidissement", [22, 8], 50, "Circuit purgé : sas de la navette ouvert."),
      objective("amarres", "Pupitre des amarres", [51, 10], 60, "Amarres libérées : embarquez dans la navette.")
    ],
    horde: [{type: "hugger", from: 0, weight: 1}, {type: "fr_big_chap", from: 60, weight: .2}]
  }
});
export const LOT2_CARTE_IDS = Object.freeze(Object.keys(LOT2_CARTES));

// ---- Registre : forme exacte de data/content-lot2.v142.json (hors résultat du pilote) ----------------
export function lot2Registry() {
  return {
    version: "1.42", tickets: ["BL-LORE-22", "BL-LORE-23"], lot: "second lot de contenu",
    notes: "Familles laissées de côté par le premier lot (bible 178 §7 point 4). Noms, sources, époques et éditions rappelés de mémoire : à vérifier sur l'œuvre. Statistiques, comportements et motifs = adaptation de jeu. Visuel = formes géométriques originales BLOCKOUT ; aucune fidélité visuelle n'est déclarée.",
    balance_status: "not_measured_with_players", productionReady: false,
    sources: LOT2_SOURCES,
    castes: {
      newArchetypes: {}, reusedArchetypes: LOT2_ARCHETYPES,
      presence: {filmSurvivals: LOT2_FILM_HORDE, archives: LOT2_ARCHIVE, closedMaps: {}},
      entries: LOT2_CASTES.map(x => ({
        id: x.id, name: x.name, family: x.family, source: x.source, work: x.work, era: x.era, edition: x.edition,
        canon: x.canon, sourceStatus: x.sourceStatus, verification: x.verification,
        behavior: {archetype: x.archetype, new: false, status: "ADAPTED_GAMEPLAY", note: x.behaviorNote,
          ...(x.guard ? {guard: true} : {}), ...(x.shot ? {shot: x.shot, shotDamage: x.shotDamage} : {})},
        stats: {hp: x.hp, r: x.r, speed: x.speed, damage: x.damage, xp: x.xp},
        rules_status: x.rulesStatus, visual_status: x.visualStatus, look: x.look, productionReady: false
      }))
    },
    armes: {
      newPatterns: [], eraRule: LOT2_ERA_RULE,
      entries: LOT2_ARMES_IDS.map(id => {
        const {label, source, canon, sourceStatus, pattern, era, visual, passive, passiveLabel, evolution, ...stats} = LOT2_ARMES_DEFS[id];
        return {id, name: label, source, work: LOT2_SOURCES[source], era, canon, sourceStatus, verification: LOT2_VERIFY,
          pattern: {id: pattern, new: false, status: "ADAPTED_GAMEPLAY"}, stats, passive, passiveLabel,
          evolution: {weaponId: id, passiveId: passive, name: evolution},
          rules_status: "tested", visual_status: visual, blockout: LOT2_ARMES_BLOCKOUT[id], productionReady: false};
      })
    },
    cartes: LOT2_CARTE_IDS.map(id => {
      const d = LOT2_CARTES[id];
      return {id: d.cardId, missionId: id, name: d.label, place: d.place, source: d.source, work: LOT2_SOURCES[d.source],
        placeCanon: canonOf(d.source), scenarioCanon: "ori", layoutCanon: "ori", fidelity: "ADAPTED", faithful: false,
        sourceStatus: "to_verify", verification: LOT2_VERIFY, frame: "simulation", starterWeapon: d.starter, hero: null,
        objectives: d.objectives.map(o => ({id: o.id, label: o.label, holdSeconds: o.hold / TICK})),
        horde: d.horde, exitLabel: d.exitLabel, zones: d.zones.map(z => z.label),
        rules_status: "tested", visual_status: LOT2_VISUAL, productionReady: false};
    })
  };
}
