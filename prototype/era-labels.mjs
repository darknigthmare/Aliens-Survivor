// BL-LORE-04 (bible 175 §4, LORE-05) : héros selon le contexte dans une Survie de film.
// Quand le chapitre a un héros jouable, il est proposé en premier. Sinon le héros par défaut garde
// l'identifiant « marine », ses statistiques et son dessin ; seul son nom affiché prend le libellé d'époque.
// Fonctions pures : aucune sauvegarde ni aucun profil n'est modifié.
import {filmOf} from "./franchise-roster.mjs";
import {COLONIAL_CREW} from "./smartgun-crew.mjs";

export const ERA_LABELS = Object.freeze({
  F79: "Membre d’équipage",
  F86: "Marine colonial",
  F92: "Détenu",
  F97: "Mercenaire",
  P12: "Membre de l’expédition",
  C17: "Colon",
  F24: "Récupérateur",
  G14: "Technicienne"
});

// Héros jouables rattachés à un chapitre. Ripley reste rattachée à Aliens (1986) dans le prototype :
// la Survie du Nostromo n'a donc pas encore de héros de film.
export const FILM_HEROES = Object.freeze({F97: "annalee_call", C17: "walter", F24: "rain_carradine"});

export const filmHero = missionId => FILM_HEROES[filmOf(missionId)] ?? null;
export const eraLabel = missionId => ERA_LABELS[filmOf(missionId)] ?? ERA_LABELS.F86;

// Nom affiché d'un opérateur pour un contrat donné.
export function crewDisplayName(missionId, crewId) {
  if (!crewId || crewId === "marine") return eraLabel(missionId);
  return COLONIAL_CREW[crewId] ?? ERA_LABELS.F86;
}

// Ordre de proposition : le héros du film d'abord, le reste dans l'ordre d'origine.
export function orderCrew(missionId, crewIds) {
  const hero = filmHero(missionId);
  return hero && crewIds.includes(hero) ? [hero, ...crewIds.filter(id => id !== hero)] : [...crewIds];
}
