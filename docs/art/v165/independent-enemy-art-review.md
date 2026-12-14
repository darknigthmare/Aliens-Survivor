# V165 — revue indépendante des ennemis

**Résultat :** six vues retenues techniquement exploitables, trois essais ouest écartés pour incohérence d’asymétrie ou de prise. Les six PNG conservés restent `GENERATED_REVIEW_PENDING` : la réussite technique ne vaut pas certification artistique 1:1.

## Six vues retenues

| Sujet / vue | Dimensions | Ancre | Largeur Canvas | Facteur × rayon |
|---|---:|---|---:|---:|
| `fr_lethe_cultist__three_quarter` | 1045 × 1505 | 0.417464, 0.953821 | 45.351724 | 5.039080 |
| `fr_lethe_cultist__three_quarter_west` | 1045 × 1505 | 0.581100, 0.952824 | 45.133837 | 5.014871 |
| `fr_lethe_cultist__topdown_revised` | 1536 × 1024 | 0.500000, 0.500000 | 40.571103 | 4.507900 |
| `fr_wy_pmc__three_quarter` | 1024 × 1536 | 0.445068, 0.944987 | 44.471019 | 4.447102 |
| `fr_wy_pmc__three_quarter_west` | 1024 × 1536 | 0.518066, 0.963867 | 43.687124 | 4.368712 |
| `fr_wy_pmc__topdown_revised` | 1536 × 1024 | 0.500000, 0.500000 | 50.784366 | 5.078437 |

Les quatre obliques ont une hauteur alpha utile de **62,9282 px**, identique à la référence humaine V160. Les rayons de collision restent 9 pour Lethe et 10 pour le PMC. Les dorsaux préservent leurs largeurs utiles historiques respectives : **30,4019 px** et **35,3110 px**. Leur changement de pose est volontaire ; aucune mise à l’échelle anisotrope n’est appliquée.

## Revue des costumes et des flancs

Le cultiste conserve calot brun, lunettes, tenue olive, deux ceintures, pioche, poche à droite anatomique et bande à gauche. Les deux premières vues ouest ont été écartées : la première inversait aussi les accessoires et le logo ; la seconde avait corrigé ces accessoires mais gardait la prise inversée. La vue finale conserve la main droite au bas du manche et la gauche près de la tête. Le haut du bras éloigné est partiellement occulté par le torse.

Le PMC conserve casquette claire, cagoule, écharpe orange, armure grise, manches retroussées, voyant gauche et holster droit. Sa première vue ouest tenait l’arme à gauche ; la vue finale remet la droite à la gâchette et la gauche sous l’avant. Les deux dorsaux sont cohérents avec leurs asymétries et utilisent de nouveaux fichiers.

Les RGB de fond de plusieurs fichiers donnent une impression de halo dans certains aperçus bruts. La composition des PNG inchangés ne montre pas de halo sur damier et fond sombre, y compris à taille de jeu. Aucun détourage supplémentaire n’a été nécessaire. Aucun pixel alpha>=32 ne touche un bord ; les marges modestes, notamment 13 px sous le cultiste est, restent consignées.

## Preuves réellement exécutées

- **7 tests ciblés réussis**, aucun échec ni test sauté : sélection est/ouest, chargement/erreur/hydratation, angle d’attaque, dorsaux additifs, sauvegardes, RNG et routes existantes.
- **2 scènes natives** de `mission_salvage`, graine 5, temps posé à 60 s, avec médecin et poste à leurs coordonnées natives. Les ennemis sont placés sur des cellules praticables pour vérifier les deux ordres de profondeur ; ce n’est pas un enregistrement d’apparition aléatoire.
- **22 comparaisons de pixels identiques** au baseline 607a8c6 : huit secours obliques, quatre secours dorsaux, quatre inspections des anciens dorsaux, quatre orientations du dorsal Darwin Era inchangé et deux secours obliques de cet alias.
- Les deux nouveaux dorsaux diffèrent volontairement des anciens tout en conservant leurs largeurs utiles. Le PNG partagé historique du cultiste reste inchangé, SHA-256 `ae33d3d6ad6b4c1ba9b6d1481d18fa603e0f4d9b29526c9ab276ab92a1105c07`.

## Reproduction et livrables

```sh
node --test prototype/enemy-art-v165.test.mjs
node scripts/render_enemy_v165.mjs
```

Le script utilise `@napi-rs/canvas` depuis le runtime disponible ou les dépendances locales. Sa sortie par défaut est `docs/art/v165/` ; un argument permet de choisir un autre dossier. Le baseline historique est épinglé à `607a8c64649855f79eeccdd66ef9d6f4439d8c60`.

- `enemy-salvage-east.png` et `enemy-salvage-west.png` : scène ×1, détails ×2, étiquettes et profondeur.
- `enemy-pose-review.png` : appuis, quatre flancs, dorsaux anciens/nouveaux et secours.
- `enemy-alpha-review.png` : transparence des six PNG sur damier et fond sombre.
- `enemy-runtime-review.json` : traces, empreintes, contrôles et limites.
- `character-reference-review.json/.md` : références, attributions, SHA et historique de refus.

## Limites

**Aucun essai du jeu par un humain ni parcours navigateur n’a été effectué.** Les preuves portent sur le passage réel terrain/acteurs/annotations exécuté en Canvas natif, avec quelques effets et interfaces sans activité neutralisés. Le cache terrain est contourné dans ces captures obliques. Les modules historiques principaux sont épinglés ; leurs autres dépendances restent celles du dépôt courant, comme indiqué dans le rapport.

Les détails du revers des costumes et des semelles ne disposent pas tous d’une source finale complète. Les ancres sont des estimations aux appuis, tolérance 15 px source, environ0,65px à l’échelle de jeu. Deux flancs fixes ne constituent pas une animation de marche ou d’attaque. Aucune nouvelle mission G13/G23, règle de combat, collision ou donnée de sauvegarde n’est introduite.
