// Archétypes jouables et factions humaines par rôle (prototype v1.42, BL-LORE-22, bible 176 §1 et §4).
//
// Registre de données : data/content-archetypes.v142.json (mêmes identifiants, mêmes valeurs ; contrôlé par
// scripts/validate_content_archetypes_v142.py et par archetypes-v142.test.mjs).
//
// CLASSEMENT. Chaque entrée est un ARCHÉTYPE au nom générique : aucun personnage nommé d'une œuvre.
//   `source` : code de l'œuvre dont l'archétype porte l'époque (F79, F86, F92, F97, P12, C17, F24, G13, G14,
//              EXT, ORI, et G23 = Aliens: Dark Descent, 2023, code ajouté ici).
//   `canon`  : canon_film | licensed_game | extended | ori (comme franchise-roster.mjs).
//   `sourceStatus` : "to_verify" (fait rappelé de mémoire, à vérifier sur l'œuvre) ou "original".
//                    Aucune entrée ne porte "film_seen" : rien n'a été revu sur image.
// Passifs, capacités, statistiques, armes de départ et conditions de déblocage sont des RÈGLES ORIGINALES
// DU JEU (ADAPTED_GAMEPLAY) : aucune n'est un fait d'une œuvre.
// VISUEL : BLOCKOUT. Les héros réutilisent le dessin de Marine existant ; les factions réutilisent la forme
// « humanoid » de franchise-art.mjs avec deux couleurs. Aucune apparence d'œuvre n'est reproduite.
//
// Ce module n'importe rien : heroes.mjs, meta.mjs, franchise-roster.mjs et core.mjs le lisent.
// Unités : pixels et ticks (60 par seconde), comme core.mjs.

export const ARCHETYPES_VERSION = "1.42";
export const VISUAL_STATUS = "BLOCKOUT";
const TO_VERIFY = "à vérifier sur l'œuvre";

// Codes d'œuvre ajoutés par ce lot (les autres sont définis en bible 02 et 06).
export const NEW_SOURCE_CODES = Object.freeze({
  G23: "Aliens: Dark Descent (jeu sous licence, 2023)"
});

// ---- A. Archétypes jouables ------------------------------------------------------------------------
// passive : multiplicateurs permanents. active.mods : multiplicateurs pendant la capacité ; `radius` borne
// les effets `damage` et `enemySpeed` aux ennemis proches. active.effect : effet instantané déjà codé dans
// core.mjs (« sweep » = balayage du détecteur, « medkit » = soin).
// unlock : règle lue par archetypeUnlocks (mission + durée de survie, victoire, ou rang de l'arme principale).
const hero = def => Object.freeze({...def, verification: TO_VERIFY, visual: VISUAL_STATUS,
  passive: Object.freeze(def.passive), active: Object.freeze({...def.active, mods: Object.freeze(def.active.mods ?? {})}),
  unlock: Object.freeze(def.unlock)});

export const ARCHETYPE_HEROES = Object.freeze({
  // Colonial Marines : rôles d'équipage de bord (matériel de 2179).
  arch_apc_driver: hero({name: "Conducteur de blindé", classId: "conducteur", faction: "Colonial Marines", group: "marines",
    source: "F86", canon: "ori", sourceStatus: "original", era: 2179, weapon: "weapon_pistol",
    passive: {taken: .92}, active: {id: "armored_push", mods: {speed: 1.3, taken: .6}},
    unlock: {mission: "mission_survival_apc", seconds: 1200, label: "Survivre 20 min dans la Survie : convoi APC"}}),
  arch_ship_armorer: hero({name: "Armurier de bord", classId: "armurier", faction: "Colonial Marines", group: "marines",
    source: "F86", canon: "ori", sourceStatus: "original", era: 2179, weapon: "weapon_m41a",
    passive: {reload: .9}, active: {id: "ammo_run", mods: {interval: .75}},
    unlock: {rank: 8, label: "Porter l'arme principale au rang 8"}}),
  // Synthétiques, un par époque.
  arch_synth_2122: hero({name: "Synthétique de bord (2122)", classId: "synthetique_2122", faction: "Synthétiques", group: "synthetiques",
    source: "F79", canon: "canon_film", sourceStatus: "to_verify", era: 2122, weapon: "weapon_cattle_prod",
    passive: {taken: .9}, active: {id: "cold_analysis", effect: "sweep", mods: {damage: 1.15}},
    unlock: {mission: "mission_survival_f79", seconds: 600, label: "Survivre 10 min dans la Survie du Nostromo"}}),
  arch_synth_2093: hero({name: "Synthétique d'expédition (2093)", classId: "synthetique_2093", faction: "Synthétiques", group: "synthetiques",
    source: "P12", canon: "canon_film", sourceStatus: "to_verify", era: 2093, weapon: "weapon_prometheus_flamethrower",
    passive: {xp: 1.06}, active: {id: "survey_scan", effect: "sweep", mods: {enemySpeed: .6}, radius: 240},
    unlock: {mission: "mission_survival_p12", seconds: 600, label: "Survivre 10 min dans la Survie de LV-223"}}),
  arch_synth_2142: hero({name: "Synthétique de station (2142)", classId: "synthetique_2142", faction: "Synthétiques", group: "synthetiques",
    source: "F24", canon: "canon_film", sourceStatus: "to_verify", era: 2142, weapon: "weapon_f44aa",
    passive: {acidImmune: true}, active: {id: "directive_lock", mods: {taken: .5}},
    unlock: {mission: "mission_survival_f24", seconds: 600, label: "Survivre 10 min dans la Survie de Renaissance"}}),
  // Survivants, un archétype par époque.
  arch_inmate: hero({name: "Détenu de la fonderie", classId: "detenu", faction: "Survivants", group: "survivants",
    source: "F92", canon: "canon_film", sourceStatus: "to_verify", era: 2179, weapon: "weapon_fiorina_lead",
    passive: {speed: 1.06}, active: {id: "bait_run", mods: {speed: 1.5}},
    unlock: {mission: "mission_survival_f92", seconds: 300, label: "Survivre 5 min dans la Survie de Fiorina 161"}}),
  arch_tug_crew: hero({name: "Équipier de remorqueur", classId: "equipage_remorqueur", faction: "Survivants", group: "survivants",
    source: "F79", canon: "canon_film", sourceStatus: "to_verify", era: 2122, weapon: "weapon_nostromo_incinerator",
    passive: {interval: .94}, active: {id: "bulkhead_drill", mods: {enemySpeed: .5}, radius: 220},
    unlock: {mission: "mission_survival_f79", seconds: 300, label: "Survivre 5 min dans la Survie du Nostromo"}}),
  arch_expedition_scientist: hero({name: "Scientifique d'expédition", classId: "scientifique", faction: "Survivants", group: "survivants",
    source: "P12", canon: "canon_film", sourceStatus: "to_verify", era: 2093, weapon: "weapon_prometheus_flamethrower",
    passive: {xp: 1.1}, active: {id: "field_treatment", effect: "medkit"},
    unlock: {mission: "mission_survival_p12", seconds: 300, label: "Survivre 5 min dans la Survie de LV-223"}}),
  arch_scavenger: hero({name: "Récupérateur de station", classId: "recuperateur", faction: "Survivants", group: "survivants",
    source: "F24", canon: "canon_film", sourceStatus: "to_verify", era: 2142, weapon: "weapon_f44aa",
    passive: {range: 1.1}, active: {id: "jury_rig", mods: {damage: 1.25}},
    unlock: {mission: "mission_survival_f24", seconds: 300, label: "Survivre 5 min dans la Survie de Renaissance"}}),
  arch_colonist: hero({name: "Colon de l'expédition", classId: "colon", faction: "Survivants", group: "survivants",
    source: "C17", canon: "canon_film", sourceStatus: "to_verify", era: 2104, weapon: "weapon_covenant_rifle",
    passive: {regenEvery: 240}, active: {id: "camp_stand", mods: {taken: .7, damage: 1.15}, radius: 200},
    unlock: {mission: "mission_survival_c17", seconds: 300, label: "Survivre 5 min dans la Survie de Planète 4"}}),
  // Weyland-Yutani.
  arch_company_scientist: hero({name: "Scientifique de la Compagnie", classId: "scientifique_compagnie", faction: "Weyland-Yutani", group: "compagnie",
    source: "G13", canon: "licensed_game", sourceStatus: "to_verify", era: 2179, weapon: "weapon_pistol",
    passive: {damage: 1.06}, active: {id: "containment_protocol", mods: {enemySpeed: .55, damage: 1.1}, radius: 260},
    unlock: {mission: "mission_salvage", won: true, label: "Réussir la Récupération des archives"}})
});
export const ARCHETYPE_HERO_IDS = Object.freeze(Object.keys(ARCHETYPE_HEROES));
export const isArchetypeHero = crewId => Object.hasOwn(ARCHETYPE_HEROES, crewId);

// Classes des archétypes (les classes USCM restent dans heroes.mjs).
export const ARCHETYPE_CLASSES = Object.freeze(Object.fromEntries(ARCHETYPE_HERO_IDS.map(id => [ARCHETYPE_HEROES[id].classId, id])));

// Tables lues par smartgun-crew.mjs (arme de départ) et franchise-arsenal.mjs (continuité par contrat).
export const ARCHETYPE_EQUIPMENT = Object.freeze(Object.fromEntries(ARCHETYPE_HERO_IDS.map(id => [id, ARCHETYPE_HEROES[id].weapon])));
export const ARCHETYPE_CREW_SOURCES = Object.freeze(Object.fromEntries(ARCHETYPE_HERO_IDS.map(id => [id, ARCHETYPE_HEROES[id].source])));

// Multiplicateur d'une statistique pour un opérateur. `active` : capacité en cours ; `distance` : distance de
// l'ennemi visé (les effets à rayon ne s'appliquent qu'en deçà). Retourne 1 pour tout autre opérateur.
export function archetypeFactor(stat, crewId, active = false, distance = 0) {
  const h = ARCHETYPE_HEROES[crewId];
  if (!h) return 1;
  let f = typeof h.passive[stat] === "number" ? h.passive[stat] : 1;
  const m = h.active.mods[stat];
  if (active && typeof m === "number" && (!h.active.radius || !["damage", "enemySpeed"].includes(stat) || distance < h.active.radius)) f *= m;
  return f;
}
export const archetypeAcidImmune = crewId => ARCHETYPE_HEROES[crewId]?.passive.acidImmune === true;
export function archetypeRegen(crewId, tick) {
  const every = ARCHETYPE_HEROES[crewId]?.passive.regenEvery;
  return every && tick % every === 0 ? 1 : 0;
}
// Effet instantané d'une capacité d'archétype : nom d'un effet déjà codé dans core.mjs, ou null.
export function archetypeEffect(crewId) { return ARCHETYPE_HEROES[crewId]?.active.effect ?? null; }

// Déblocages (meta.mjs). Conditions ORIGINALES du jeu.
export const ARCHETYPE_UNLOCKS = Object.freeze(ARCHETYPE_HERO_IDS.map(id => Object.freeze({
  id: "crew:" + id, label: ARCHETYPE_HEROES[id].name, condition: ARCHETYPE_HEROES[id].unlock.label})));
export function archetypeUnlocks(s) {
  const got = [];
  for (const id of ARCHETYPE_HERO_IDS) {
    const u = ARCHETYPE_HEROES[id].unlock;
    if (u.mission && s.missionId !== u.mission) continue;
    if (u.seconds && !(s.tick >= u.seconds * 60)) continue;
    if (u.won && s.state !== "won") continue;
    if (u.rank && !((s.p?.rank ?? 0) >= u.rank)) continue;
    got.push("crew:" + id);
  }
  return got;
}
// Le verrou d'un archétype vaut aussi dans la Survie de son époque : sans cela un archétype hors de la
// sphère d'Aliens (1986) ne serait jamais verrouillé, puisque les Survies de film ne le sont pas.
export const archetypeLockMission = (crewId, missionId) => isArchetypeHero(crewId) && /^mission_survival_[a-z]\d\d$/.test(missionId);

// ---- B. Factions humaines par rôle -----------------------------------------------------------------
// Mêmes champs que franchise-roster.mjs. Famille « human » + archétype « ranged » = comportement d'escouade
// existant (human-squad.mjs : couverture, contournement, salve commandée). Tous hostiles, et seulement dans
// la simulation mixte des Archives : aucune de ces rencontres n'est un événement d'une œuvre.
const foe = (id, def) => Object.freeze({id: "fr_" + id, family: "human", verification: TO_VERIFY, visual: VISUAL_STATUS,
  stance: "hostile_simulation", ...def, look: Object.freeze({shape: "humanoid", ...def.look})});

export const FACTION_ROSTER = Object.freeze([
  // Union des Peuples Progressistes, par rôle (le soldat de base est fr_upp_soldier, registre v1.25).
  foe("upp_officer", {name: "Officier de l'UPP", faction: "upp", role: "chef d'escouade", source: "EXT", canon: "extended", sourceStatus: "to_verify", era: 2179,
    archetype: "ranged", shot: "kinetic", shotDamage: 8, hp: 52, r: 10, speed: 62, damage: 6, xp: 6, look: {body: "#3f4426", accent: "#d9463f"}}),
  foe("upp_gunner", {name: "Mitrailleur de l'UPP", faction: "upp", role: "tir de suppression", source: "EXT", canon: "extended", sourceStatus: "to_verify", era: 2179,
    archetype: "ranged", shot: "kinetic", shotDamage: 5, burst: 3, hp: 60, r: 11, speed: 54, damage: 6, xp: 5, look: {body: "#555a30", accent: "#8f2b2f"}}),
  // Weyland-Yutani : force privée et équipes de récupération.
  foe("wy_pmc_officer", {name: "Officier de la force privée Weyland-Yutani", faction: "wy_pmc", role: "chef d'escouade", source: "G13", canon: "licensed_game", sourceStatus: "to_verify", era: 2179,
    archetype: "ranged", shot: "kinetic", shotDamage: 8, hp: 56, r: 10, speed: 64, damage: 6, xp: 6, look: {body: "#1c1c1c", accent: "#f0c04a"}}),
  foe("wy_recovery_lead", {name: "Chef d'équipe de récupération", faction: "wy_recovery", role: "chef d'escouade", source: "F92", canon: "canon_film", sourceStatus: "to_verify", era: 2179,
    archetype: "ranged", shot: "kinetic", shotDamage: 7, hp: 48, r: 10, speed: 60, damage: 6, xp: 5, look: {body: "#d8dcd6", accent: "#c9a23a"}}),
  foe("wy_recovery_tech", {name: "Technicien d'équipe de récupération", faction: "wy_recovery", role: "soutien", source: "F92", canon: "canon_film", sourceStatus: "to_verify", era: 2179,
    archetype: "ranged", shot: "kinetic", shotDamage: 5, hp: 34, r: 9, speed: 66, damage: 5, xp: 3, look: {body: "#c3c9c2", accent: "#6f8f9a"}}),
  // Seegson.
  foe("seegson_security", {name: "Agent de sécurité de Seegson", faction: "seegson", role: "garde", source: "G14", canon: "licensed_game", sourceStatus: "to_verify", era: 2137,
    archetype: "ranged", shot: "kinetic", shotDamage: 7, hp: 40, r: 10, speed: 60, damage: 6, xp: 4, look: {body: "#2f4a52", accent: "#e8e2c8"}}),
  // Mercenaires indépendants.
  foe("merc_gunner", {name: "Mercenaire indépendant (tireur)", faction: "mercenaires", role: "tireur", source: "F97", canon: "canon_film", sourceStatus: "to_verify", era: 2381,
    archetype: "ranged", shot: "kinetic", shotDamage: 6, burst: 2, hp: 46, r: 10, speed: 68, damage: 6, xp: 5, look: {body: "#5a4632", accent: "#b9783a"}}),
  foe("merc_smuggler", {name: "Mercenaire indépendant (contrebandier)", faction: "mercenaires", role: "éclaireur", source: "F97", canon: "canon_film", sourceStatus: "to_verify", era: 2381,
    archetype: "ranged", shot: "kinetic", shotDamage: 8, hp: 36, r: 9, speed: 76, damage: 5, xp: 4, look: {body: "#4a3b46", accent: "#d6b48a"}}),
  // Secte de la lune Lethe (Aliens: Dark Descent).
  foe("lethe_cult_gunner", {name: "Adepte armé de la secte de Lethe", faction: "secte_lethe", role: "tireur", source: "G23", canon: "licensed_game", sourceStatus: "to_verify", era: 2198,
    archetype: "ranged", shot: "kinetic", shotDamage: 6, hp: 38, r: 10, speed: 62, damage: 6, xp: 4, look: {body: "#3a2f3f", accent: "#9fb86a"}}),
  foe("lethe_cultist", {name: "Adepte de la secte de Lethe", faction: "secte_lethe", role: "assaut au contact", source: "G23", canon: "licensed_game", sourceStatus: "to_verify", era: 2198,
    archetype: "chaser", hp: 30, r: 9, speed: 78, damage: 7, xp: 3, look: {body: "#463848", accent: "#7f9a52"}}),
  // Administration coloniale : rôle armé inventé pour le jeu.
  foe("colonial_agent", {name: "Agent de l'administration coloniale", faction: "administration_coloniale", role: "garde", source: "ORI", canon: "ori", sourceStatus: "original", era: 2179,
    archetype: "ranged", shot: "kinetic", shotDamage: 6, hp: 40, r: 10, speed: 60, damage: 6, xp: 4, look: {body: "#4b5560", accent: "#b9c4cc"}})
]);
export const FACTION_IDS = Object.freeze(FACTION_ROSTER.map(f => f.id));
export const isFactionType = type => FACTION_IDS.includes(type);

// Escouades par faction : le premier membre naît le premier, donc porte le plus petit identifiant et
// commande l'escouade (human-squad.mjs). Les membres « fr_ » sans entrée ci-dessus viennent du registre v1.25.
export const FACTION_SQUADS = Object.freeze({
  upp: {label: "Escouade de l'UPP", members: ["fr_upp_officer", "fr_upp_gunner", "fr_upp_soldier"]},
  wy_pmc: {label: "Force privée Weyland-Yutani", members: ["fr_wy_pmc_officer", "fr_wy_pmc", "fr_wy_pmc"]},
  wy_recovery: {label: "Équipe de récupération de la Compagnie", members: ["fr_wy_recovery_lead", "fr_wy_recovery_tech", "fr_wy_commando"]},
  seegson: {label: "Sécurité de Seegson", members: ["fr_seegson_security", "fr_seegson_security"]},
  mercenaires: {label: "Mercenaires indépendants", members: ["fr_merc_gunner", "fr_merc_smuggler"]},
  secte_lethe: {label: "Secte de Lethe", members: ["fr_lethe_cult_gunner", "fr_lethe_cultist", "fr_lethe_cultist"]},
  administration_coloniale: {label: "Administration coloniale", members: ["fr_colonial_agent", "fr_colonial_agent"]}
});
export const FACTION_SQUAD_IDS = Object.freeze(Object.keys(FACTION_SQUADS));

// Rencontre dans les Archives (cadre « Simulation », seul contrat qui mélange les époques).
// Le tirage réutilise les deux nombres déjà tirés pour le registre de la franchise : aucun tirage ajouté.
export const FACTION_ENCOUNTER = Object.freeze({mission: "mission_salvage", from: .8});
export function factionSquadFor(missionId, roll, heavyRoll) {
  if (missionId !== FACTION_ENCOUNTER.mission || !(heavyRoll >= FACTION_ENCOUNTER.from)) return null;
  const i = Math.min(FACTION_SQUAD_IDS.length - 1, Math.max(0, Math.floor(roll * FACTION_SQUAD_IDS.length)));
  return FACTION_SQUAD_IDS[i];
}
// Fait naître une escouade. `spawnLeader(type)` place le chef sur un point de horde et le retourne (ou null) ;
// `spawnBeside(type, leader, k)` place le k-ième équipier à côté de lui et retourne true. L'escouade s'arrête
// au premier placement refusé (plafond de horde, mur). Retourne le nombre de contacts nés.
export function spawnFactionSquad(squadId, spawnLeader, spawnBeside) {
  const members = FACTION_SQUADS[squadId]?.members ?? [];
  if (!members.length) return 0;
  const leader = spawnLeader(members[0]);
  if (!leader) return 0;
  let born = 1;
  for (let k = 1; k < members.length; k++) {
    if (!spawnBeside(members[k], leader, k)) break;
    born++;
  }
  return born;
}
