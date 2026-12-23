# 216 — Silhouettes des 50 armes dessinées par code (V1.79)

Statut : **INTEGRATED**, testé, vu sur planche et en jeu simulé, pas encore jugé par une personne. Aucun appel payant, aucune image générée.

Ces dessins servent aux armes sans sprite peint pour la caméra choisie : les 50 en trois quarts, 16 en vue de dessus. Les sprites peints passent toujours en premier.

## Ce qui change

- **Silhouette propre à chaque arme**, en polygones et cylindres au lieu de rectangles : crosse pleine ou repliable, poignée, pontet, chargeur droit, courbe, tambour ou barillet, canon, frein de bouche, lunette, rail, bipied, réservoirs, tuyaux.
- **Matière** : arêtes biseautées éclairées par le haut, cylindres à cinq tons, veines du bois, fentes, vis, lentilles, lueurs des flammes, de l'arc électrique et du plasma.
- **Sens** : l'arme n'est plus à l'envers quand le porteur vise à gauche.
- **Taille** : ×1,5, soit la largeur des sprites d'armes peints (30 à 40 px pour un fusil).
- **Trois quarts** : l'arme suit la direction au sol, sans être écrasée en hauteur ; affichage lissé.

Portée, dégâts, cadence et sauvegardes sont inchangés.

## Fidélité

Tracés originaux (**ORI**), sans photogramme ni modèle copié. Les traits distinctifs viennent du [chapitre 213](213_V176_FIDELITE_FRANCHISE.md) ; les détails ajoutés ici (vis, fentes, rails, proportions fines) sont une interprétation, non vérifiée image par image.

## Limites

- Arme vue de profil dans les deux caméras, sans face ni dos.
- Aucune animation de recharge ou de culasse.
- En trois quarts, la plupart des héros gardent leur sprite vu de dessus, aplati : seuls deux ont un corps debout avec leur arme de départ.

Code : `prototype/silhouettes-v176.mjs` ; tests : `prototype/silhouettes-v176.test.mjs`.
