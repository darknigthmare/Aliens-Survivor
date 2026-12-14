# V165 — revue des quatre états ORI de coffre et de mallette

Les quatre PNG sont retenus pour ce raccordement, avec leurs limites de perspective et de mesure. Aucun défaut visuel bloquant n'a été relevé dans les six planches natives inspectées. Cette acceptation porte sur les images reçues, leurs appuis et leur lisibilité en jeu ; elle ne constitue pas une certification artistique 1:1. Le statut global `artisticallyApproved:false` et la revue artistique générale en attente restent justifiés.

La revue des sorties est indépendante de leur génération. Son auteur a également réalisé le raccordement des props et les tests associés : les preuves runtime sont donc une validation de cette implémentation, pas un second audit de code indépendant. Aucun appel de génération ni modification des pixels n'a été effectué par ce reviewer.

## Identité et références

Les références sont des dessins ORI déjà présents dans le jeu, inspectés avant le choix des états : `assets/environment/colony_hangar/v113/evolution_chest.png`, `masters/hangar_v113/archive_case.png`, les deux PNG de `assets/equipment/field_case/`, et `masters/v120/field-case/states.webp`. Le JSON de cette revue enregistre leurs empreintes exactes. Le master d'archives intervient pour les charnières et l'intérieur ajusté ; ses bandes bleues ne remplacent pas les bandes ocre du coffre d'évolution.

| État reçu | Constat visuel |
| --- | --- |
| Coffre fermé | Coque olive usée, deux bandes ocre, deux nervures longitudinales, quatre protections métalliques et deux loquets avant. Objet isolé et entier. |
| Coffre ouvert | Identité ocre conservée, couvercle relevé, deux charnières visibles et deux alvéoles vides. Aucun contenu de récompense inventé. |
| Mallette fermée | Boîtier médical olive, bande bleue, croix blanche, deux loquets, poignée noire et panneaux renforcés. |
| Mallette ouverte | Trois rangées de bandages maintenues à gauche, trois sachets argentés au centre, deux rouleaux à droite et tube ou câble cyan dans le couvercle. La vue est légèrement plus frontale que l'état fermé. |

Le périmètre props a demandé cinq appels réels, cinq sorties et quatre exports retenus, sans refus. La première mallette fermée a été remplacée par la correction reçue. Cette revue ne prétend pas avoir mesuré l'alpha natif de cette première sortie écartée. Les détails et les références ordonnées restent dans le journal de génération V165.

## Appuis et échelle

Les contacts sont relevés sur la coque, hors loquets pendants et poignée. L'ancre représente un centre d'emprise estimé en 2D ; ce n'est pas une calibration 3D ni une mesure de caméra. Les deux états de chaque sujet utilisent une mise à l'échelle uniforme, avec des ancres distinctes. Les PNG restent inchangés.

| État | Canevas source | Largeur du canevas en jeu | Ancre source en pixels |
| --- | --- | ---: | --- |
| Coffre fermé | 1254 × 1254 | 44,0429268293 | 600 ; 822 |
| Coffre ouvert | 1254 × 1254 | 47,0232752613 | 584,1549295775 ; 968,5211267606 |
| Mallette fermée | 1536 × 1024 | 37,2432035268 | 727,5 ; 626 |
| Mallette ouverte | 1536 × 1024 | 43,8155335610 | 694,375 ; 762,25 |

La largeur utile initiale est de 36 px pour le coffre fermé et 33 px pour la mallette fermée. Les états ouverts sont recalés sur le même segment avant de coque, plutôt que sur la largeur totale du couvercle ou des loquets. Les contacts gardent les mêmes abscisses et le même milieu ; le résidu vertical vaut ±0,137054832 px pour le coffre, et ±0,981285387 px pour la mallette. Les seuils de contrôle sont respectivement 0,2 et 1,1 px. Root a inspecté et accepté cette calibration ainsi que la légère différence de perspective médicale.

Les coordonnées détaillées, les contacts de coque, l'incertitude de relevé et les empreintes des quatre PNG sont conservés dans [prop-placements.json](prop-placements.json). La planche [placement-pairs.png](placement-pairs.png) montre les contacts et les centres retenus, avec un agrandissement uniforme ×6. Aucune identité pixel à pixel des deux coques n'est revendiquée.

## Alpha : aperçu RGB et composition réelle

L'aperçu RGB de la mallette fermée retenue laisse voir des couleurs diffuses dans les zones presque transparentes. La composition RGBA native tranche ce point : aucun halo visible n'est observé sur damier, sol clair ou sol sombre, à la taille de jeu et à ×8. Le PNG est utilisé sans détourage ni retouche.

Au-delà des bornes alpha ≥ 4, avec une marge d'un pixel destination, deux pixels changent d'un seul niveau RGB à la taille de jeu sur damier et sol clair ; à ×8, 68 pixels changent au plus d'un niveau. Aucun changement extérieur n'est mesuré sur sol sombre. L'alpha maximal de cette mallette est 254. Ces faibles traces ne doivent pas être décrites comme un fond opaque. Les quelques pixels lointains alpha ≤ 1 du coffre fermé ne forment pas non plus de tache visible à la taille native inspectée.

Voir [medical-alpha-native-probe.json](medical-alpha-native-probe.json) et [medical-alpha-native-probe.png](medical-alpha-native-probe.png).

## Lecture en mission et limites

Les planches Extraction, Archives et Survie montrent les quatre états, des acteurs de part et d'autre de la profondeur et les éléments de lecture séparés du corps. Le volume est dessiné après l'acteur arrière et avant l'acteur avant. Le cartouche BOSS reste au-dessus de la silhouette ; la jauge de soin reste dessous, avec une épaisseur non aplatie. Le coffre ouvert est également lisible aux deux tailles de son aperçu de choix, 96 × 80 et 72 × 60.

Ces images restent des états statiques. Le léger changement de vue de la mallette ouverte est accepté pour cette intégration, sans prétendre une animation continue de charnières. Les références ne sont pas des accessoires de tournage mesurés. Les scènes utilisent de vrais plans et de vraies fonctions d'interaction, mais des positions préparées pour l'inspection ; elles ne certifient ni une partie normale complète ni l'ergonomie navigateur ou téléphone. Les cartouches restent soumis aux chevauchements possibles avec d'autres acteurs dans des situations non montrées.

La preuve complète se trouve dans [interactive-props-runtime-review.json](interactive-props-runtime-review.json) et sa [synthèse runtime](interactive-props-runtime-review.md). Les assertions natives ont réussi : 12 scènes, 12 traces d'interaction, 48 parités exactes avec V164 dans les modes de secours et la vue du dessus, cinq conditions d'aperçu et six compositions alpha. Les 17 tests ciblés ont également réussi. Aucune correction supplémentaire n'est demandée pour ce périmètre.
