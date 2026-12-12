import {ARCHETYPE_CREW_SOURCES} from "./archetypes-v142.mjs";
// Arsenal de la franchise (prototype v1.25) : armes manquantes des films et des jeux licenciés, et règle
// de continuité des armes et des héros par contrat (bible 06 « Un chapitre = une continuité »).
//
// Classement : l'OBJET (nom, silhouette) vient de la source indiquée ; la cadence, les dégâts, les rangs
// et l'évolution sont une ADAPTATION DE GAMEPLAY. `sourceStatus` "to_verify" = référence à revoir sur
// image avant toute production d'asset (aucun sprite n'est produit ici).
// Motifs de tir (`pattern`) : spread (gerbe), pierce (perforant), burst (rafale), rocket (projectile
// explosif), cone (flammes), melee (arc au contact, étourdit), zone (flaque persistante).

import {ARMES_V142_SOURCES, ARMES_V142_INCENDIARY} from "./armes-v142.mjs";
import {LOT2_ARMES_SOURCES} from "./contenu-lot2-v142.mjs";
import {LOT3_ARMES_SOURCES} from "./contenu-lot3-v142.mjs";
import {LOT4_ARMES_SOURCES} from "./contenu-lot4-v143.mjs";

export const NEW_WEAPON_DEFS = Object.freeze({
  weapon_ithaca37: {label: "Fusil à pompe Ithaca 37", source: "F86", canon: "canon_film", sourceStatus: "film_seen", pattern: "spread",
    mag: 4, interval: 46, reload: 150, range: 210, damage: 7, bonus: 2, pellets: 5, arc: .5, passive: "passive_precision", passiveLabel: "Précision", evolution: "Chevrotine lourde"},
  weapon_u1_launcher: {label: "Lance-grenades U1", source: "F86", canon: "canon_film", sourceStatus: "film_seen", pattern: "rocket",
    mag: 4, interval: 80, reload: 180, range: 300, damage: 20, bonus: 5, blast: 46, passive: "passive_magazine", passiveLabel: "Chargeur tactique", evolution: "Salve U1"},
  weapon_m42a: {label: "Fusil à lunette M42A", source: "EXT", canon: "extended", sourceStatus: "to_verify", pattern: "pierce",
    mag: 6, interval: 70, reload: 150, range: 560, damage: 26, bonus: 6, pierce: 2, passive: "passive_precision", passiveLabel: "Précision", evolution: "Tir traversant"},
  weapon_m83_sadar: {label: "Lance-roquettes M83 SADAR", source: "EXT", canon: "extended", sourceStatus: "to_verify", pattern: "rocket",
    mag: 1, interval: 210, reload: 240, range: 420, damage: 48, bonus: 10, blast: 78, passive: "passive_magazine", passiveLabel: "Chargeur tactique", evolution: "Ogive thermobarique"},
  weapon_m41ae2: {label: "Fusil lourd M41A-E2", source: "G13", canon: "licensed_game", sourceStatus: "game_seen", pattern: "burst",
    mag: 40, interval: 22, reload: 120, range: 360, damage: 6, bonus: 2, burst: 3, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Rafale lourde"},
  weapon_nostromo_incinerator: {label: "Incinérateur du Nostromo", source: "F79", canon: "canon_film", sourceStatus: "film_seen", pattern: "cone",
    mag: 24, interval: 16, reload: 110, range: 150, damage: 9, bonus: 3, half: .45, passive: "passive_fuel", passiveLabel: "Réservoir", evolution: "Torche de coursive"},
  weapon_cattle_prod: {label: "Aiguillon électrique", source: "F79", canon: "canon_film", sourceStatus: "film_seen", pattern: "melee",
    mag: 1, interval: 40, reload: 1, range: 64, damage: 12, bonus: 3, half: 1.1, stun: 30, passive: "passive_circuits", passiveLabel: "Circuits", evolution: "Décharge en arc"},
  weapon_fiorina_lead: {label: "Plomb en fusion de la fonderie", source: "F92", canon: "canon_film", sourceStatus: "film_seen", pattern: "zone",
    mag: 4, interval: 70, reload: 120, range: 260, damage: 9, bonus: 3, zoneR: 48, zoneTicks: 150, passive: "passive_phosphor", passiveLabel: "Phosphore", evolution: "Coulée de la fonderie"},
  weapon_johner_gun: {label: "Fusil de Johner", source: "F97", canon: "canon_film", sourceStatus: "to_verify", pattern: "spread",
    mag: 2, interval: 24, reload: 60, range: 210, damage: 9, bonus: 3, pellets: 5, arc: .42, passive: "passive_precision", passiveLabel: "Précision", evolution: "Double détente"},
  weapon_auriga_pistol: {label: "Pistolet de l'équipage du Betty", source: "F97", canon: "canon_film", sourceStatus: "to_verify", pattern: "pierce",
    mag: 10, interval: 22, reload: 70, range: 320, damage: 12, bonus: 4, pierce: 0, passive: "passive_precision", passiveLabel: "Précision", evolution: "Tir de contrebandier"},
  weapon_prometheus_flamethrower: {label: "Lance-flammes de l'expédition Prometheus", source: "P12", canon: "canon_film", sourceStatus: "film_seen", pattern: "cone",
    mag: 22, interval: 18, reload: 140, range: 160, damage: 10, bonus: 3, half: .38, passive: "passive_fuel", passiveLabel: "Réservoir", evolution: "Purge stérile"},
  weapon_covenant_rifle: {label: "Fusil d'assaut du Covenant", source: "C17", canon: "canon_film", sourceStatus: "to_verify", pattern: "burst",
    mag: 30, interval: 20, reload: 100, range: 360, damage: 6, bonus: 2, burst: 2, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Rafale de colon"},
  weapon_seegson_revolver: {label: "Revolver de Sévastopol", source: "G14", canon: "licensed_game", sourceStatus: "game_seen", pattern: "pierce",
    mag: 6, interval: 40, reload: 130, range: 340, damage: 22, bonus: 5, pierce: 1, passive: "passive_precision", passiveLabel: "Précision", evolution: "Balle magnum"},
  weapon_bolt_gun: {label: "Pistolet à goujons", source: "G14", canon: "licensed_game", sourceStatus: "game_seen", pattern: "pierce",
    mag: 3, interval: 60, reload: 140, range: 380, damage: 30, bonus: 6, pierce: 3, passive: "passive_magazine", passiveLabel: "Chargeur tactique", evolution: "Goujon traversant"},
  weapon_molotov: {label: "Cocktail Molotov", source: "G14", canon: "licensed_game", sourceStatus: "game_seen", pattern: "zone",
    mag: 2, interval: 120, reload: 180, range: 250, damage: 8, bonus: 3, zoneR: 48, zoneTicks: 180, passive: "passive_fuel", passiveLabel: "Réservoir", evolution: "Mur de flammes"},
  weapon_pipe_bomb: {label: "Bombe artisanale", source: "G14", canon: "licensed_game", sourceStatus: "game_seen", pattern: "rocket",
    mag: 2, interval: 140, reload: 200, range: 260, damage: 30, bonus: 6, blast: 60, passive: "passive_magazine", passiveLabel: "Chargeur tactique", evolution: "Charge à clous"}
});

// Source de chaque arme déjà présente (bible 07, 06).
export const WEAPON_SOURCES = Object.freeze({
  weapon_m41a: ["F86"], weapon_m56: ["F86"], weapon_m240: ["F86"], weapon_pistol: ["F86"], weapon_grenades: ["F86"],
  weapon_sentry: ["F86"], weapon_motion_tracker: ["F86", "F79"], weapon_apc_support: ["F86"],
  weapon_flare: ["ORI"], weapon_mines: ["ORI"], weapon_em_pulse: ["ORI"], weapon_acid_neutralizer: ["ORI"],
  weapon_f44aa: ["F24"],
  ...Object.fromEntries(Object.entries(NEW_WEAPON_DEFS).map(([id, w]) => [id, [w.source]])),
  ...ARMES_V142_SOURCES,
  ...LOT2_ARMES_SOURCES,
  ...LOT3_ARMES_SOURCES,
  ...LOT4_ARMES_SOURCES
});
export const INCENDIARY_WEAPONS = Object.freeze(Object.keys(WEAPON_SOURCES).filter(id => id === "weapon_m240" || NEW_WEAPON_DEFS[id]?.pattern === "cone" || id === "weapon_molotov" || ARMES_V142_INCENDIARY.includes(id)));

// Héros : source de chaque personnage ou classe (bible 07 §5).
export const CREW_SOURCES = Object.freeze({
  marine: "ORI", dwayne_hicks: "F86", jenette_vasquez: "F86", mark_drake: "F86", william_hudson: "F86", ellen_ripley: "F86",
  sergeant_apone: "F86", robert_frost: "F86", cpl_dietrich: "F86", lieutenant_gorman: "F86", cpl_ferro: "F86", bishop: "F86",
  rain_carradine: "F24", annalee_call: "F97", walter: "C17", class_scout: "ORI", class_tech: "ORI",
  carter_burke: "F86", spunkmeyer: "F86", wierzbowski: "F86", crowe: "F86",
  ...ARCHETYPE_CREW_SOURCES // BL-LORE-22 : chaque archétype reste dans les contrats de son époque.
});

// L'univers d'Aliens (1986) : film, manuel technique (EXT) et jeux qui le prolongent (G13, G21).
export const F86_SPHERE = Object.freeze(new Set(["F86", "EXT", "G13", "G21", "ORI"]));

// Arme de départ proposée par Survie de film (la première arme létale du film).
export const FILM_STARTERS = Object.freeze({
  F79: "weapon_nostromo_incinerator", F92: "weapon_fiorina_lead", F97: "weapon_johner_gun",
  P12: "weapon_prometheus_flamethrower", C17: "weapon_covenant_rifle", F24: "weapon_f44aa"
});
