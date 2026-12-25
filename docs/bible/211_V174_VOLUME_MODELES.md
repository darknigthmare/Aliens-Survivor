# 211 — Volume des modèles et eau à pleine résolution (v1.74)

Demande du propriétaire (22 décembre 2026) : améliorer l'eau et tous les modèles possibles, sans rien payer.

Aucune image nouvelle, aucun appel payant. Tout est calculé à partir des sprites et textures déjà dans le dépôt, en Canvas 2D et en **dessin seul** : collisions, dégâts, rayons et sauvegardes ne changent pas. Création ORIGINALE, valeurs PROVISOIRES. Les modèles restent des images 2D : il n'y a pas de géométrie 3D.

## Défauts constatés

- Rochers, toits, cuves et ruines étaient posés sur une plaque verte, celle de leur mur de collision.
- Aucun prop de campagne n'avait d'ombre portée.
- Les murs intérieurs étaient plats. Les tertres de LV-223 étaient des rectangles unis.
- Les sols extérieurs montraient des rosaces, parce que leurs tuiles sont en miroir.
- Vue à taille réelle, la mer de la v1.73 était floue et pixelisée.

## Eau — `prototype/liquides-v173.mjs`

- **Couche fine** sur la mer et le lac : deux tuiles défilent à pleine résolution, l'une de ridules et d'éclats, l'autre d'écume en dentelle.
- **Lit visible** près du bord : pierres immobiles, déformées par la houle, effacées par la profondeur.
- L'écume de rive suit des filaments au lieu d'un ourlet uni.
- La surface est calculée par quarts sur quatre images.

## Modèles — `prototype/relief-v174.mjs`

| Effet | Où |
|---|---|
| Ombre portée tirée de la silhouette du sprite | props de campagne, props illustrés des Survies |
| Relief accroché par la lampe du joueur | props de campagne, à moins de 13 m |
| Ombre de contact | joueur et créatures de campagne, hors horde vue de dessus |
| Murs en volume : dessus éclairé, face sud, ombre au sol | intérieurs de campagne, cartes de Survie sauf la ruche de la Reine |
| Massifs rocheux fracturés | murs extérieurs sans modèle (LV-223, Fiorina, Planète 4) |
| Sol sans répétition visible | extérieurs, Hadley compris |
| Chaussée usée, dalles anciennes | routes sans texture ; dalles pour la cité de Planète 4 |

La lumière du décor vient du nord-ouest partout. Les objets au ras du sol n'ont pas d'ombre portée. Les massifs remplissent leur mur à plus de 80 %, pour que le joueur ne bute pas sur du vide.

Sans toile hors écran, ou si le navigateur interdit de lire les images (fichier local), le dessin d'avant est gardé.

## Coût

Mesure du 22 décembre, Chromium **sans GPU**, 1280 × 720. Le bruit est fort : un même code donne de 19,0 à 22,8 ms sur la mer.

| Durée moyenne d'image | v1.73 | v1.74 (deux mesures) |
|---|---|---|
| Mer | 17,5 ms | 19,0 et 22,8 ms |
| Lac | 18,3 ms | 19,4 et 19,6 ms |
| Auriga | 20,4 ms | 24,2 et 19,7 ms |

Le 95e centile reste à 33,4 ms. Aucune mesure sur matériel réel.

## Vérifications

- `prototype/relief-v174.test.mjs` : sens de l'éclairage, arêtes entre murs accolés, remplissage des massifs, murs habillés, proportion d'écume, repli sans toile.
- Vu en captures fixes : Fiorina (côte et cour), Planète 4 (lac, vallée, cité), LV-223, Nostromo, Sévastopol, Auriga, Hadley, Renaissance, Survie, avant-poste, confinement, cartes fermées de la fonderie et du Sulaco.
- **Non vu :** le mouvement en continu, les Survies de film, la station Seegson et la Betty.

## Reste à faire

- Mesurer sur un vrai GPU et sur mobile.
- Relief de lampe pour les props des Survies et pour les créatures.
- Les tuiles de basalte gardent quelques motifs circulaires peints dans l'image d'origine.
