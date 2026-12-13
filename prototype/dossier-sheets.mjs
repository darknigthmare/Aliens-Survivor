import {isEndless} from "./endless.mjs";
// Fiches des Dossiers (prototype v1.26, BL-COH-34 et BL-COH-06c). Une fiche par identifiant
// atteignable dans le jeu : ennemis, armes, évolutions, lieux (contrats, modules de secteur, galeries
// de la Chambre, mondes et zones de l'Exploration libre).
//
// CLASSEMENT (bible 03, 06) : `canon` qualifie le SUJET (canon_film, licensed_game, extended, ori) ;
// `layout` qualifie l'agencement de jeu d'un lieu (toujours « ori » : aucun plan de décor n'est
// reproduit). La revue documentaire ciblée v1.27 corrige les attributions démontrables localement
// (data/dossier-review.v127.json). La revue des références primaires et des images fiche par fiche
// reste à faire (`review: "à revoir"`), rien ici n'est une validation de fidélité.
import {WEAPON_DEFS, MISSION_DEFS} from "./core.mjs";
import {ROSTER} from "./franchise-roster.mjs";
import {WEAPON_SOURCES} from "./franchise-arsenal.mjs";
import {SECTOR_MODULES} from "./survival-sector.mjs";
import {FILM_SECTORS} from "./film-sectors.mjs";
import {CHAMBER_MODULES} from "./queen-chamber.mjs";

export const CANON_CLASSES = Object.freeze(["canon_film", "licensed_game", "extended", "ori"]);
export const SOURCE_LABELS = Object.freeze({
  F79: "Alien (1979)", F86: "Aliens (1986)", F92: "Alien 3 (1992)", F97: "Alien Resurrection (1997)", P12: "Prometheus (2012)",
  C17: "Alien: Covenant (2017)", F24: "Alien: Romulus (2024)", G13: "Aliens: Colonial Marines (2013)", G14: "Alien: Isolation (2014)",
  G21: "Aliens: Fireteam Elite (2021)",
  EXT: "Univers étendu (à vérifier)", ORI: "Création originale du projet"
});
export const canonOfSource = code => /^(F|P|C)\d\d$/.test(code) ? "canon_film" : /^G\d\d$/.test(code) ? "licensed_game" : code === "EXT" ? "extended" : "ori";

// Ennemis historiques du prototype (hors registre fr_).
const CORE_ENEMIES = Object.freeze({
  drone: {name: "Drone xénomorphe", source: "F86", text: "Adulte de la ruche, rapide au contact. Base des vagues de Hadley's Hope."},
  warrior: {name: "Guerrier xénomorphe", source: "F86", text: "Adulte d'assaut, annonce sa griffe avant de frapper."},
  hugger: {name: "Facehugger", source: "F79", text: "Bondit depuis l'œuf ; un saut raté le laisse vulnérable."},
  egg: {name: "Ovomorphe", source: "F79", text: "S'ouvre à l'approche et libère un facehugger. Le détruire avant éclosion."},
  chestburster: {name: "Chestburster", source: "F79", text: "Jeune créature fuyante ; ne blesse pas, grandit si on la laisse partir."},
  queen: {name: "Reine xénomorphe", source: "F86", text: "Boss de la Chambre : charges et coups de queue télégraphiés, grande zone de contact."},
  spitter: {name: "Cracheur", source: "G13", text: "Projette de l'acide à distance après une visée lisible."},
  working_joe: {name: "Working Joe", source: "G14", text: "Androïde de service de Seegson ; lent, résiste aux coups, vulnérable à l'IEM."},
  security_synth: {name: "Synthétique de sécurité", source: "ORI", text: "Garde synthétique générique du prototype, tir télégraphié, neutralisé par l'IEM."},
  elite: {name: "Élite", source: "ORI", text: "Contact renforcé des paliers de Survie ; entre en frénésie sous 50 % de PV."}
});
const ORI_ENEMY_TEXT = "Variante originale du prototype (ORI), créée pour un lieu ou un rôle de jeu ; aucune source de film.";

// Lieux des contrats (sujet) ; l'agencement de jeu est toujours ORI.
const MISSION_PLACES = Object.freeze({
  mission_seegson_lockdown: "G14", mission_queen_lv426: "F86", mission_queen_operation: "F86", mission_hunt_lv426: "F86", mission_betty_route: "F97",
  mission_survival: "F86", mission_survival_apc: "F86", mission_extract: "F86", mission_salvage: "ORI", mission_hangar_patrol: "F86",
  mission_egg_drill: "F86", mission_sentry_drill: "F86", mission_warrior_drill: "F86", mission_containment: "F86",
  mission_survival_f79: "F79", mission_survival_f92: "F92", mission_survival_f97: "F97", mission_survival_p12: "P12",
  mission_survival_c17: "C17", mission_survival_f24: "F24"
});
// v1.44 (bible 181 §22 et §23, décision 70) : fiche du lieu du contrat propre du Derelict. Classée
// « Création du jeu » : le plan est inventé ; seule la fonction des lieux est reprise du sujet.
export const DERELICT_PLACE_TEXT = "Création du jeu. Plan de Survie inventé pour le prototype sur le sujet de LV-426 et de l'épave extraterrestre posée sur la planète. "
  + "Deux quartiers dehors, le plateau du point de pose et les abords rocheux, puis trois dans l'épave : des galeries, la salle du pilote et une soute où dorment des œufs. "
  + "Ils s'ouvrent à heure fixe ou par une commande de sas. Seule la fonction de chaque lieu est reprise ; formes, dimensions, lumière et emplacements sont des choix de jeu, "
  + "sans reproduction de décor. La horde, l'horloge et l'extraction sont celles de la Survie de Hadley's Hope.";
// Mondes de l'Exploration libre (expedition.html) : identifiant de monde → source du lieu.
export const WORLD_PLACES = Object.freeze({
  hadley: {name: "Hadley's Hope · LV-426", source: "F86"}, fury161: {name: "Fiorina « Fury » 161", source: "F92"},
  planet4: {name: "Planète des Ingénieurs", source: "C17"}, nostromo: {name: "USCSS Nostromo", source: "F79"},
  sevastopol: {name: "Station Sévastopol", source: "G14"}, lv223: {name: "LV-223", source: "P12"},
  auriga: {name: "USM Auriga", source: "F97"}, renaissance: {name: "Station Renaissance", source: "F24"}
});
// Zones visitables par monde (identifiants de world-*.mjs, tirets convertis en « _ »).
export const WORLD_ZONES = Object.freeze({
  hadley: ["lv426", "traffic", "block-a", "block-b", "block-c", "block-d", "block-e", "operations", "post", "billy", "casino", "service", "processor", "hive", "derelict-entry", "pilot", "eggs"],
  fury161: ["fury-coast", "fury-yard", "fury-ward", "fury-foundry"], planet4: ["p4-valley", "p4-city", "p4-wreck", "p4-cathedral"],
  nostromo: ["nostromo-a", "nostromo-b", "nostromo-c", "nostromo-shuttle"], sevastopol: ["sev-transit", "sev-med", "sev-synth"],
  lv223: ["prom-airlock", "prom-basin", "prom-gallery", "prom-chamber"],
  auriga: ["auriga-lab", "auriga-ward", "auriga-galley", "auriga-dock", "betty-cargo", "betty-cockpit"],
  renaissance: ["renaissance-cryo", "renaissance-passage", "renaissance-lift"]
});
export const zoneDossier = zoneId => "place:zone:" + zoneId.replaceAll("-", "_");
export const worldDossier = worldId => "place:world:" + worldId.replace(/-horde$/, "").replaceAll("-", "_");

const sheet = (id, title, source, text, extra = {}) => Object.freeze({id, title, canon: canonOfSource(source), source, sourceLabel: SOURCE_LABELS[source] ?? source, text, review: "à revoir", gameplayStatus: "adapted_gameplay", visualReview: "not_assessed", ...extra});
const sourceCaution = status => status === "to_verify" ? " Attribution à vérifier sur référence primaire avant production visuelle." : "";

function buildSheets() {
  const out = new Map(), add = s => out.set(s.id, s);
  for (const [type, d] of Object.entries(CORE_ENEMIES)) add(sheet("enemy:" + type, d.name, d.source, `Dans le prototype : ${d.text} Ces comportements sont des adaptations de jeu.`));
  for (const type of ORI_TYPES) add(sheet("enemy:" + type, type.slice(4).replaceAll("_", " "), "ORI", ORI_ENEMY_TEXT));
  for (const r of ROSTER) {
    // Les copies ORI du registre ne deviennent pas « vues au cinéma » par héritage de sourceStatus.
    const sourceStatus = r.source === "ORI" ? "original" : r.sourceStatus;
    add(sheet("enemy:" + r.id, r.name, r.source,
      `Dans le prototype : ${ARCHETYPE_TEXT[r.archetype] ?? r.archetype}. ${r.hp} PV, vitesse ${r.speed} px/s. Rôle hostile, attaques et statistiques adaptés pour le jeu ; ils ne décrivent pas une scène de l'œuvre.${sourceCaution(sourceStatus)}`,
      {canon: r.canon, sourceStatus}));
  }
  for (const [id, w] of Object.entries(WEAPON_DEFS)) {
    const src = (WEAPON_SOURCES[id] ?? ["ORI"])[0];
    const sourceStatus = src === "ORI" ? "original" : w.sourceStatus ?? "documentary_link";
    add(sheet("weapon:" + id, w.label, src, `Dans le prototype : ${w.label}${w.pattern ? " — motif « " + w.pattern + " »" : ""}. Rangs, dégâts et évolution (${w.evolution}) sont des adaptations de jeu.${sourceCaution(sourceStatus)}`, {sourceStatus}));
    if (w.evolution) add(sheet("evolution:" + id, w.evolution, "ORI", `Évolution de jeu de ${w.label} (rang 8 + passif associé). Mécanique originale, non canonique.`));
  }
  for (const [id, m] of Object.entries(MISSION_DEFS)) {
    // v1.42 (BL-LORE-23) : pas encore de fiche de lieu pour les cartes fermées ; les décomptes de Dossiers
    // des registres v1.26 à v1.31 sont verrouillés par empreinte.
    if (id.startsWith("mission_carte_")) continue;
    if(isEndless(id))continue; // Infini grants score only; no unreachable Dossier sheet.
    const src = MISSION_PLACES[id] ?? "ORI";
    const text = id === "mission_betty_route"
      ? "L'Auriga et la Betty viennent d'Alien Resurrection (1997). Le parcours, les objectifs et la horde Aliens (1986) de cette Opération sont une adaptation originale ; ce mélange ne représente pas une scène du film."
      : id === "mission_salvage"
        ? "Simulation Archives : contrat et carte originaux, avec mélange de continuités. Aucun film unique n'est la source de cette mission."
        : `Contrat de jeu original « ${m.label} », inspiré du cadre de ${SOURCE_LABELS[src] ?? src}. L'agencement, les objectifs et les règles de la mission sont des adaptations de jeu.`;
    if (id === "mission_survival_derelict") { add(sheet("place:" + id, m.label, "ORI", DERELICT_PLACE_TEXT, {layout: "ori", frame: "creation", subject: "F79", sourceLabel: "Création du jeu · sujet : LV-426, " + SOURCE_LABELS.F79})); continue; }
    add(sheet("place:" + id, m.label, src, text, {layout: "ori", ...(id === "mission_betty_route" ? {encounterSource: "F86"} : {})}));
  }
  for (const [id, m] of Object.entries(SECTOR_MODULES))
    add(sheet("place:module:" + id, m.label, "ORI", "Module de secteur de Survie autour de Hadley's Hope (agencement original, bible 18).", {layout: "ori"}));
  for (const [mission, def] of Object.entries(FILM_SECTORS))
    for (const [id, m] of Object.entries(def.modules))
      add(sheet("place:module:" + id, m.label, def.film, `Module du secteur de ${def.place} : pièce inspirée du lieu du film, agencement original (v1.26).`, {layout: "ori", mission}));
  for (const [id, m] of Object.entries(CHAMBER_MODULES))
    add(sheet("place:chamber:" + id, m.label, "ORI", "Galerie tirée de la Chambre de l'Opération (agencement original, v1.24).", {layout: "ori"}));
  for (const [world, w] of Object.entries(WORLD_PLACES)) {
    add(sheet(worldDossier(world), w.name, w.source, `Monde de l'Exploration libre (mode bonus, ni XP ni crédits). Lieu de ${SOURCE_LABELS[w.source]} ; carte originale.`, {layout: "ori"}));
    for (const zone of WORLD_ZONES[world])
      add(sheet(zoneDossier(zone), zone, w.source, `Zone de ${w.name} parcourue en Exploration libre ; agencement original.`, {layout: "ori", world}));
  }
  return out;
}
const ARCHETYPE_TEXT = Object.freeze({
  chaser: "poursuite directe", swarm: "nuée rapide et fragile", leaper: "bond télégraphié", stalker: "embuscade dissimulée",
  charger: "charge télégraphiée", brute: "masse au contact, repousse le Marine", ranged: "tir à distance télégraphié",
  exploder: "éclate au contact", spawner: "invoque des créatures", pod: "nacelle fixe qui libère des spores"
});
const ORI_TYPES = Object.freeze(["ori_hatchling_cluster", "ori_pressure_hunter", "ori_hive_sentinel", "ori_resin_worker", "ori_acid_ambusher",
  "ori_brine_runner", "ori_slag_bulwark", "ori_coolant_stalker", "ori_chamber_guardian", "ori_ash_guard", "ori_flood_warrior", "ori_drain_skimmer",
  "ori_thermal_scout", "ori_freight_runner", "ori_duct_stalker", "ori_conduit_lurker", "ori_tunnel_burster", "ori_scaffold_crawler",
  "ori_rail_climber", "ori_vacuum_stowaway"]);

let cache;
export const DOSSIER_SHEETS = () => (cache ??= buildSheets());
export const dossierSheet = id => DOSSIER_SHEETS().get(id) ?? null;
// v1.42 : les armes BLOCKOUT du lot BL-LORE-22 ont une fiche, mais restent hors de ce décompte, figé par les
// registres v1.26 à v1.31 (scripts/validate_prototype_v121.py). À rouvrir avec un registre v1.42.
export const reachableDossiers = () => [...DOSSIER_SHEETS().keys()].filter(id => WEAPON_DEFS[id.replace(/^(weapon|evolution):/, "")]?.visual !== "BLOCKOUT");
