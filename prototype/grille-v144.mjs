// v1.44 — Dimensions de grille (bible 181 §8 : « cinq quartiers ne tiennent pas dans 64 × 44 cases »).
// Deux grilles existent : la grille historique de core.mjs (64 × 44) et celle du plan en quartiers
// (128 × 88). Ce module n'importe rien : le moteur, la sauvegarde, la vue et les modules de Survie
// y lisent la taille de la grille d'une partie, sans dépendre les uns des autres.
// La taille 128 × 88 est PROVISOIRE (jamais jouée, coût en performance non mesuré).
export const GRILLE_BASE = Object.freeze({COLS: 64, ROWS: 44});
export const GRILLE_QUARTIERS = Object.freeze({COLS: 128, ROWS: 88});
const GRANDE = GRILLE_QUARTIERS.COLS * GRILLE_QUARTIERS.ROWS;
// Taille de la grille d'une partie ou d'une sauvegarde : celle des quartiers si l'état existe.
export const grilleDe = etat => etat?.quartiers ? GRILLE_QUARTIERS : GRILLE_BASE;
// Nombre de colonnes d'un tableau de cases (grille ou champ de navigation), lu sur sa longueur.
export const colonnesDe = grille => grille.length === GRANDE ? GRILLE_QUARTIERS.COLS : GRILLE_BASE.COLS;
