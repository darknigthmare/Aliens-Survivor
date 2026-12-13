// Cadre affiché à l'entrée d'une mission (bible 175 §3, BL-LORE-01/03/05).
// Fonction pure : aucun accès au document, à la sauvegarde ni au profil.
// « Le film » : missions de Hadley qui suivent Aliens (1986).
// « Avant le film » : campagne de Hadley, détachement original arrivé avant l'unité du film.
// « Simulation » : Survies de film, Route de la Betty, Archives et expéditions hors de Hadley.
// « Après le film » : campagne « Après » (période du jeu sous licence de 2013), escouade originale.

import {CLOSED_MISSIONS_ALL as CLOSED_MISSIONS} from "./cartes-fermees-v142.mjs";

export const FRAMES = Object.freeze({
  film: Object.freeze({id: "film", label: "Le film",
    detail: "Hadley’s Hope à l’arrivée de l’unité du film."}),
  before: Object.freeze({id: "before", label: "Avant le film",
    detail: "Détachement original, entre la perte de la colonie et l’arrivée de l’unité du film."}),
  after: Object.freeze({id: "after", label: "Après le film",
    detail: "Escouade originale, dans la période du jeu sous licence de 2013 : Hadley en ruine, Derelict, Sulaco."}),
  creation: Object.freeze({id: "creation", label: "Création du jeu",
    detail: "Lieu des films ; la Survie et son plan sont une création du jeu, pas un événement des œuvres."}),
  simulation: Object.freeze({id: "simulation", label: "Simulation",
    detail: "Exercice hors chronologie : ce n’est pas un événement des œuvres."})
});

// Contrats de Hadley et du processeur de LV-426 (index.html).
const HADLEY_MISSIONS = new Set([
  "mission_survival", "mission_survival_derelict", "mission_survival_endless", "mission_survival_apc", "mission_extract",
  "mission_hunt_lv426", "mission_queen_operation", "mission_queen_lv426",
  "mission_hangar_patrol", "mission_egg_drill", "mission_sentry_drill", "mission_warrior_drill", "mission_containment"
]);
// v1.42 (BL-LORE-23) : les cartes fermées jouent un scénario original, donc « Simulation ».
const SIMULATED_MISSIONS = new Set(["mission_betty_route", "mission_salvage", ...CLOSED_MISSIONS]);
const HADLEY_WORLDS = new Set(["hadley", "hadley-horde"]);

// mission : identifiant de contrat ; world : identifiant de monde ; campaign : campagne de Hadley.
// Retourne null quand aucun cadre n'est décidé (par exemple le Transit de Sévastopol, G14).
// lieu : « derelict » pour une partie jouée sur le plan du Derelict (v1.44, décision 62) : cadre « Création du jeu ».
export function missionFrame({mission = null, world = null, campaign = false, lieu = null} = {}) {
  if (lieu === "derelict") return FRAMES.creation;
  if (typeof world === "string" && world) {
    if (/^apres-[1-4]$/.test(world)) return FRAMES.after;
    if (!HADLEY_WORLDS.has(world)) return FRAMES.simulation;
    return campaign && world === "hadley" ? FRAMES.before : FRAMES.film;
  }
  if (typeof mission !== "string" || !mission) return null;
  if (HADLEY_MISSIONS.has(mission)) return FRAMES.film;
  if (SIMULATED_MISSIONS.has(mission) || /^mission_survival_[a-z]\d\d$/.test(mission)) return FRAMES.simulation;
  return null;
}

// Cadre d'un lien du menu (« ?contrat= » ou « ?monde= », avec « campagne=1 »).
export function frameOfLink(search) {
  const q = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  if (((q.get("lieu") === "derelict" && q.get("contrat") === "mission_survival") || q.get("contrat") === "mission_survival_derelict") && q.get("plan") !== "ancien") return FRAMES.creation; // Survie du Derelict, trois formes (v1.44)
  return missionFrame({mission: q.get("contrat"), world: q.get("monde"), campaign: q.get("campagne") === "1"});
}

// Texte du bandeau. Une Survie de film précise « Simulation de horde » (bible 175, LORE-11).
export function frameBanner(frame, mission = null) {
  if (!frame) return "";
  if (frame === FRAMES.simulation && typeof mission === "string" && /^mission_survival_[a-z]\d\d$/.test(mission))
    return "Simulation de horde";
  return frame.label;
}

// BL-LORE-02 : en campagne (cadre « Avant »), aucun lieu ne porte le nom d'un personnage du film.
// Les noms d'origine restent affichés dans le cadre « Le film ».
const CAMPAIGN_PLACES = Object.freeze({
  "Laboratoire de Bishop": "Laboratoire du Medlab",
  "Medlab · conduit de Bishop": "Conduit du Medlab"
});
export const placeLabel = (label, campaign) => campaign && Object.hasOwn(CAMPAIGN_PLACES, label) ? CAMPAIGN_PLACES[label] : label;

// Personnages du film Aliens (1986), pour le contrôle des textes de la campagne.
export const FILM_CHARACTER_NAMES = Object.freeze(["Ripley", "Hicks", "Hudson", "Vasquez", "Drake", "Apone", "Gorman",
  "Burke", "Newt", "Bishop", "Ferro", "Dietrich", "Frost", "Spunkmeyer", "Wierzbowski", "Crowe"]);
export const citesFilmCharacter = text => FILM_CHARACTER_NAMES.find(name => new RegExp("(?<![\\p{L}])" + name + "(?![\\p{L}])", "u").test(text)) ?? null;
