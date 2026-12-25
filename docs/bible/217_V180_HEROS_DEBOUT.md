# 217 — Héros debout, arme en main, dessinés par code (V1.80)

Statut : **INTEGRATED**, testé, vu sur planche et en jeu simulé, pas encore jugé par une personne. Aucun appel payant, aucune image générée.

## Ce qui change

Dans la vue de trois quarts, la plupart des héros gardaient leur sprite vu de dessus, aplati au sol. Les 32 ont maintenant un corps debout.

- **Trois vues** : profil gauche et droit, face quand la visée vient vers la caméra, dos quand elle s'en éloigne.
- **Une tenue par personnage**, relevée sur les sprites vus de dessus du jeu : bandeau et harnais de Vasquez, boucles et débardeur de Ripley, casque et camouflage des Marines, scaphandre de l'archétype d'expédition, blouse du scientifique de la Compagnie.
- **Arme en main**, pour toutes les armes du jeu : elle suit la visée, recule au tir, et les armes de mêlée frappent. Quatre tenues : à l'épaule, au poing, au corps à corps, à l'outil.
- **Dotation de base** : les 13 armes qui n'avaient pas de profil (M41A, M56, M240, pistolet, détecteur, tourelle repliée, etc.) en ont un, réservé à cette vue.
- **Tir** : la flamme part du canon ; les balles quittent le canon, puis rejoignent leur trajectoire au sol. Collisions inchangées.

Un corps peint avec son arme de départ passe toujours avant ce dessin, dès que son image est prête. La vue de dessus, les missions d'expédition, les dégâts et les sauvegardes sont inchangés.

## Fidélité

Tracés originaux (**ORI**), sans photogramme copié. Les couleurs viennent des sprites du jeu, pas d'une comparaison image par image avec les films. Les visages sont stylisés et ne cherchent pas la ressemblance des interprètes.

## Limites

- De face et de dos, l'arme est raccourcie et en partie cachée par les bras.
- Aucune animation de recharge ni de mort.
- Coût mesuré : environ 0,35 ms par héros et par image dans un navigateur logiciel.

Code : `prototype/heros-debout-v180.mjs` ; tests : `prototype/heros-debout-v180.test.mjs`.
