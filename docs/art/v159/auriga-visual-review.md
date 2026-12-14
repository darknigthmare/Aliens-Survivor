# V159 — Revue indépendante des deux vues du soldat de l’Auriga

**Conclusion : le dorsal initial devait être écarté pour une prise de soutien ambiguë ; la correction inspectée lève ce défaut visuel. La vue ouest peut être intégrée avec l’ancre et l’échelle ci-dessous, en conservant le statut `GENERATED_REVIEW_PENDING`.** Aucun PNG n’a été retouché par cette revue et aucun appel de génération n’a été réalisé par le relecteur.

## Images inspectées

- Dorsal initial V159, SHA256 `050d4cb804cd2109af6e37c3885bd93646de1f5600a4070a21d4ac1108e4879f` : référence de comparaison uniquement, non recommandé à la sélection.
- Dorsal corrigé `assets/enemies/individual_v159/fr_f97_auriga_soldier__topdown.png` (original `exec-978d8f35-e65b-45e4-8676-5d1925954dfb.png`), SHA256 `b67eaa96e0dbb826a3529b2f618543891133cfb0c09058e00a4a148eb45c57b5` : original généré inspecté à sa pleine définition puis via Canvas natif.
- Ouest V159 `assets/enemies/individual_v159/fr_f97_auriga_soldier__three_quarter_west.png`, SHA256 `d6d9e7f5a8cb44128c9dae5528bbff5927b46f2987d39d65dc19577d5e5ae832`.
- Est V158 `assets/enemies/individual_v158/fr_f97_auriga_soldier__three_quarter_east.png`, SHA256 `8a9975b9c12ad984de33615e1326adba4bf0d849241838af02d8a94aafe2179e`.
- Photos de costume `costume-01.jpg`, `costume-02.jpg` et `costume-03.jpg` : face, dos et détail de la manche gauche, vues directement. Elles ne documentent ni le modèle précis de bottes ni le visage anonyme.

## Anatomie et prise de l’arme

Le dorsal initial superposait une forme de gant allongée au-dessus du canon et quatre doigts sous le garde-main, en plus de la main de détente. La lecture pouvait donner trois mains et la continuité du poignet de soutien n’était pas suffisamment claire : ce défaut a été signalé avant sélection.

Dans la correction, le bras gauche rejoint un seul poignet ; un pouce recourbé repose au-dessus du garde-main et les quatre doigts de soutien passent dessous. Avec la main de détente, **deux mains sont maintenant visuellement lisibles**. La paume est masquée par l’arme : il s’agit d’une prise statique reconstruite, pas d’une validation anatomique par modèle 3D ni d’un cycle animé de tir/rechargement.

La vue ouest montre deux mains connectées aux bras, la droite à la détente et la gauche sous l’avant de l’arme. Aucun membre supplémentaire, doigt isolé manifeste ou pied tronqué n’a été observé. Les deux bottes sont entièrement à l’intérieur du PNG.

## Tenue, asymétries et perspective

Le tissu gris-vert, les fermetures bordeaux, le col et les bords côtelés reprennent les repères des photos. Les deux vues gardent la casquette, les gants sombres et les bottes de la version est V158. La matière générée est plus mate et ses coutures/plis plus accusés que le nylon de la photo de costume ; l’identité visuelle est cohérente, sans certification de reproduction textile exacte.

Dans le dorsal, les écussons AURIGA/USM se trouvent sur le bras gauche, en haut de l’image pour un personnage tourné vers l’est. Dans la vue ouest, l’épaule droite proche de la caméra est dépourvue d’écussons ; la manche gauche est essentiellement occultée. Les fermetures asymétriques des cuisses suivent la nouvelle face au lieu d’être simplement retournées. La vue ouest ne doit donc pas être obtenue par miroir horizontal de l’est.

Le dorsal est visuellement zénithal : sommet de la casquette, épaules et dos dominent ; aucune présentation frontale oblique du visage. La vue ouest présente tête, torse et bottes tournés vers la gauche, avec le dessus de la casquette et des épaules visibles. Les élévations demandées de 90° et 35° ne sont pas mesurées depuis une caméra 3D. L’ouest présente davantage le profil que l’est ; l’azimut ne constitue pas un turnaround calibré. L’arme et la silhouette occupent donc des largeurs différentes malgré une hauteur d’affichage harmonisée.

## Ancre et échelle recommandées

| Vue | Bornes α≥32 dans 1254×1254 | Ancre normalisée | `widthFactor` à rayon 10 | Hauteur utile affichée |
| --- | --- | --- | --- | --- |
| Est V158 | `[245,16,1072,1249]` | `[0.425,0.958]` | `6.4` | `62.92822966507177 px` |
| Ouest V159 | `[215,39,903,1222]` | `[0.54,0.9380103739404546]` | `6.670498732037194` | `62.92822966507177 px` |
| Dorsal corrigé V159 | `[43,229,1213,1058]` | `[0.5,0.5]` | `3.553846153846154` | `23.4939271255 px` |

Le facteur ouest vaut `6.4 × 1233 / 1183`. L’ancre verticale vaut `(39 + (1254 × 0.958 − 16) × 1183 / 1233) / 1254`. Cela conserve la hauteur utile ainsi que le décalage entre le pivot et le bas des semelles de l’est : `2.4328165869 px` au zoom 1. Le x=0.54 place visuellement le pivot entre les deux appuis de l’ouest. Cette ancre est une estimation d’affichage inspectée, pas une dimension canonique.

Le dorsal corrigé a une largeur utile de 1170 pixels, **et non 1169 comme sa première tentative**. Le facteur `6 × 693 / 1170` conserve la largeur utile historique affichée (`33.1578947368 px` pour rayon 10). Les dimensions du PNG restent inchangées ; aucune réduction raster, découpe ou suppression d’alpha n’est appliquée à l’asset.

## Transparence et preuve de rendu

Deux planches diagnostiques ont été produites puis inspectées pendant cette revue. Elles restent dans le dossier de travail et ne sont pas redistribuées dans le dépôt :

- `independent-west-canvas.png` : est et ouest, fonds sombre et gris, vrai `drawIndividualResource`, rayon 10, zoom 6, compensation de la projection du sol, pivot et rayon visibles.
- `independent-topdown-canvas.png` : dorsal corrigé sur les deux fonds, taille de jeu au zoom1 et détail de la prise pour inspection.

Aucun fond opaque, halo clair notable, rectangle de découpe ou silhouette parasite n’est visible dans ces compositions natives. Les pixels de faible alpha existent toujours dans les originaux ; ils n’ont pas été supprimés. Les images source ont été chargées et dessinées telles quelles. Les détails agrandis et les repères appartiennent uniquement aux planches de diagnostic.

Les mesures et hashes sont enregistrés dans `independent-west-canvas.json`, `independent-topdown-canvas.json` et `independent-topdown-inspected.json`. Il s’agit d’un contrôle du rendu Canvas et des poses, **pas d’une partie navigateur, d’un test de sélection de direction, d’une validation de gameplay ni d’une homologation 1:1**. Cette revue visuelle ne valide pas à elle seule le routage est/ouest ou les sauvegardes. Ces points sont contrôlés séparément dans `prototype/individual-sprites-v159.test.mjs` et par l’audit runtime V159. La preuve native livrée avec le dépôt est [character-runtime.png](character-runtime.png), avec ses [mesures](character-runtime.json) et sa [revue](character-runtime-review.md) ; elle provient d’un contrôle distinct.
