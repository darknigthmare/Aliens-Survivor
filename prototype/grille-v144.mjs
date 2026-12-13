// v1.44 — Dimensions de grille (bible 181 §8 : « cinq quartiers ne tiennent pas dans 64 × 44 cases »).
// Plusieurs grilles existent : la grille historique de core.mjs (64 × 44), celle du plan en quartiers
// de Hadley (128 × 88) et une par carte fermée en quartiers (quartiers-cartes-v144.mjs). Ce module
// n'importe rien : le moteur, la sauvegarde, la vue et les modules de Survie y lisent la taille de la
// grille d'une partie, sans dépendre les uns des autres.
// Toutes ces tailles sont PROVISOIRES (jamais jouées, coût en performance non mesuré). Les longueurs
// (colonnes × lignes) sont toutes différentes : colonnesDe lit la largeur sur la longueur du tableau.
export const GRILLE_BASE = Object.freeze({COLS: 64, ROWS: 44});
export const GRILLE_QUARTIERS = Object.freeze({COLS: 128, ROWS: 88});
// Cartes fermées en quartiers : une taille par lieu.
export const GRILLES_CARTES = Object.freeze({
  mission_carte_sulaco: Object.freeze({COLS: 96, ROWS: 64}),    // Sulaco
  mission_carte_fonderie: Object.freeze({COLS: 104, ROWS: 70}), // Fiorina 161
  mission_carte_betty: Object.freeze({COLS: 96, ROWS: 58}),     // Betty et Auriga
  mission_carte_navette: Object.freeze({COLS: 88, ROWS: 58})    // Nostromo
});
// Survies de film et cartes sans fin en quartiers (quartiers-survies-v144.mjs) : une taille par lieu. Nostromo,
// Fiorina 161 et Auriga reprennent le plan, donc la taille, de la carte fermée du même lieu.
export const GRILLES_SURVIES = Object.freeze({
  mission_survival_f79: GRILLES_CARTES.mission_carte_navette,   // Nostromo
  mission_survival_f92: GRILLES_CARTES.mission_carte_fonderie,  // Fiorina 161
  mission_survival_f97: GRILLES_CARTES.mission_carte_betty,     // Auriga
  mission_survival_p12: Object.freeze({COLS: 112, ROWS: 64}),   // LV-223
  mission_survival_c17: Object.freeze({COLS: 102, ROWS: 64}),   // Planète 4
  mission_survival_f24: Object.freeze({COLS: 116, ROWS: 64})    // Renaissance
});
const LARGEURS = new Map([GRILLE_QUARTIERS, ...Object.values(GRILLES_CARTES), ...Object.values(GRILLES_SURVIES)].map(g => [g.COLS * g.ROWS, g.COLS]));
// Taille de la grille d'une partie ou d'une sauvegarde : celle de son plan en quartiers si l'état existe.
export const grilleDe = etat => !etat?.quartiers ? GRILLE_BASE : Object.hasOwn(GRILLES_CARTES, etat.missionId) ? GRILLES_CARTES[etat.missionId] : Object.hasOwn(GRILLES_SURVIES, etat.missionId) ? GRILLES_SURVIES[etat.missionId] : GRILLE_QUARTIERS;
// Nombre de colonnes d'un tableau de cases (grille ou champ de navigation), lu sur sa longueur.
export const colonnesDe = grille => LARGEURS.get(grille.length) ?? GRILLE_BASE.COLS;
