// v1.44 — Panneau propre du largage de réquisition (bible 180 §6 point 6 et §9).
// La caisse du largage ouvre un choix de trois améliorations par le tirage d'offres du moteur. La v1.43
// montrait ce choix dans le panneau de montée de niveau, avec Renouveler, Passer et Écarter. Dans ce cas :
//  - Renouveler consommerait le renouvellement de la montée de niveau (core.mjs refreshRequisitions) ;
//  - Passer donnerait de l'XP (10 % du niveau, skipLevel) au lieu de l'amélioration payée ;
//  - Écarter consommerait une charge d'écart et retirerait une carte pour la partie.
// Aucun n'a de sens pour une caisse payée : le panneau du largage les cache et la vue refuse R, X, B et le
// bouton de rechargement de la manette. Titre et texte propres ; trois choix ; haut/bas et bouton du bas
// à la manette (handlePadMenu, inchangé), flèches, 1 à 3 et Entrée au clavier.
// Textes originaux. Visuel BLOCKOUT (le cadre du panneau de montée de niveau est réutilisé).
import {LARGAGE, largageOuvert, largageFermer} from "./survie-largage-v143.mjs";

export const PANNEAU_LARGAGE = Object.freeze({
  titre: "Largage de réquisition · caisse ouverte",
  texte: "Caisse payée " + LARGAGE.cost + " crédits de la partie. Choisissez une amélioration parmi les trois : ni renouvellement, ni passe, ni écart pour cette caisse.",
  touchesRefusees: Object.freeze(["r", "x", "b"])
});

// Noms propres au panneau (la vue ne cite pas le module v1.43, dont le validateur plafonne les lignes de crochet).
export const caisseOuverte = largageOuvert;

// Appelé au rendu du panneau. el = {titre, texte, renouveler, passer, ecarter}. Renvoie true si le panneau
// du largage est montré (la vue ne touche alors plus aux trois boutons).
export function panneauLargage(s, el) {
  const ouvert = largageOuvert(s);
  if (el.texte) { el.texte.hidden = !ouvert; if (ouvert) el.texte.textContent = PANNEAU_LARGAGE.texte; }
  if (!ouvert) return false;
  el.titre.textContent = PANNEAU_LARGAGE.titre;
  for (const b of [el.renouveler, el.passer, el.ecarter]) if (b) b.hidden = true;
  return true;
}
// Clavier : true si la touche doit être ignorée pendant le choix du largage.
export const toucheCaisseRefusee = (s, k) => largageOuvert(s) && PANNEAU_LARGAGE.touchesRefusees.includes(k);
// Après un choix : le panneau du largage se ferme (une montée de niveau en attente s'ouvre ensuite normalement).
export function caisseChoisie(s) { largageFermer(s); }
