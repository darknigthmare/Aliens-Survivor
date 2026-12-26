# 176 — Gestes et terrain

## Essayer la mise à jour

Dans **Solo · Escouade — Exploration libre**, recrutez les trois premiers équipiers à pied avec **E**. Sur la plateforme de Hadley, ouvrez **Escouade** avec **R** et choisissez **Appeler les renforts**. Observez le groupe sur une traversée de piste, puis à couvert face à une menace. L’appui des bottes suit la distance parcourue. Le bras se replie pendant le changement de chargeur.

Dans **Secours** avec **L**, lancez une intervention et restez près du blessé. Le geste suit le temps de soin. Interrompez-le, puis reprenez la prise en charge jusqu’au portage. Approchez de l’APC ou de la navette et embarquez. Au poste de secours, les verrous s’ouvrent à la dépose.

Dans **Pause → Fluidité de l’appareil**, faites un premier relevé, changez **Résolution allégée**, puis refaites le même trajet sans changer de secteur ni tourner l’écran. La ligne de comparaison apparaît après au moins une seconde mesurée. Un tiret indique qu’une mesure manque. **Effacer les mesures** supprime les deux colonnes.

## Périmètre et provenance

Les identifiants des lots et les mesures sont dans le [registre v1.43](../../data/prototype-v143.json). Les [tickets d’exécution](14_BACKLOG_EXECUTION.md#suivi-v143) suivent leur état. Le point de comparaison est la v1.42 au commit `6e1c9a9`. Les cartes, calques des personnages et textures proviennent du dépôt. Le mobilier, les accessoires articulés et les effets Canvas sont des créations originales. Les gestes interprètent les événements du moteur. Il reste à comparer les silhouettes, les proportions et les accessoires aux références de production autorisées, puis à les faire valider par un artiste. Aucune certification de fidélité aux films.

| Lot | Intégration | Contrôle et limites |
| --- | --- | --- |
| BL-COH-164 | Marine, médecin, éclaireur, ingénieur, synthétique et pilote ont chacun un cycle d’appui, de bascule, de recul et de recharge. | Deux planches de 48 cellules, huit instants puis huit caps par rôle, marge transparente minimale de 62 pixels. Le geste est calé sur la sixième salve du Marine ou la cinquième des autres rôles. Le compteur visuel disparaît à la reprise. Cadence, dégâts et inventaire inchangés. |
| BL-COH-165 | Tapis et éclairage de chevet, rangements et effets personnels dans les blocs A, B et D. Aire stérile commune, plateau d’instruments et circuits de refroidissement à Opérations. Échangeurs, rigoles et hydraulique à la fonderie de Fiorina. | Un équipier traverse 44 ouvertures et sept axes avec contrôle de visibilité et d’encombrement de la civière. Les sorties des cinq plans sont contrôlées. La mission de transport se joue encore dehors. |
| BL-COH-166 | La chaussée, les éboulis, l’herbe et les flaques modulent l’empreinte sur les extérieurs pris en charge. La pluie et la vitesse commandent les projections. Les flaques de Hadley restent ancrées au sol. | Comparaison des pas à 15, 30, 60 et 120 images/s. Le train arrière de l’APC suit deux pistes à 1,72 m de part et d’autre de l’axe, 3,08 m derrière le pivot. Limites de 11 empreintes par piéton, 16 par Loader et 34 paires par APC. Les traces expirent au plus tard après 5,2 s et restent hors sauvegarde. |
| BL-COH-167 | Poignées, couverture, sangles de bassin et de thorax, masque, relais, passage du seuil et dépose. Le véhicule masque progressivement la civière et son passager. | Seize gros plans issus d’états préparés, à différentes échelles. Tests des deux flancs et de huit caps en APC et navette, de l’annulation de soin, du relais et de la reprise du déplacement. Les effets réduits conservent les étapes fixes. |
| BL-COH-168 | Comparaison locale à pied, en Loader, en APC, en convoi, en navette et pendant la défense finale de la plateforme. | Deux profils distincts sur 30 secondes actives par situation. Les pauses sont exclues. Une nouvelle partie, une reprise, un changement de secteur, de format, de densité ou d’effets réduits effacent le comparatif. Seul le réglage de rendu est mémorisé par le navigateur. Essais de chauffe et de consommation sur appareils physiques encore à faire. |

## Temps de dessin

Le mode allégé plafonne la densité du terrain à 1. Il échantillonne la brume basse tous les sept pixels CSS, retire la couche haute et simplifie pluie et projections. Les mêmes ennemis restent visibles. Le plan et les jauges gardent leur résolution. Le mode **Effets réduits** reste indépendant et permet entre autres de supprimer les traces.

Chromium 156.0.8078.79 sans écran, Canvas 2D logiciel, lecture d’un pixel par image. Deux passages par profil, dans l’ordre standard, allégé, allégé, standard. Chaque passage comprend huit images de chauffe et 24 mesures. Les 27 combinaisons de scène, charge et format sont dans le registre. Les cellules ci-dessous indiquent la médiane puis le 95e centile, en millisecondes par image.

| Format CSS et densité initiale | Situation | Standard | Allégé |
| --- | --- | ---: | ---: |
| 390 × 844 à 2 | Convoi médical | 20,3 / 33,6 | 6,9 / 11,5 |
| 390 × 844 à 2 | Extraction, 100 contacts | 25,9 / 31,8 | 9,2 / 14,2 |
| 844 × 390 à 2 | Convoi médical | 20,0 / 25,2 | 7,0 / 9,0 |
| 844 × 390 à 2 | Extraction, 100 contacts | 27,8 / 38,9 | 10,9 / 14,3 |
| 1 440 × 900 à 1 | Convoi médical | 20,1 / 24,7 | 20,1 / 23,3 |
| 1 440 × 900 à 1 | Extraction, 100 contacts | 23,0 / 30,7 | 20,1 / 27,0 |

La comparaison porte sur les deux profils de la v1.43. La machine était partagée. Les trajectoires, la phase d’extraction et les contacts sont imposés. Les essais à 500 et 1 500 contacts dépassent le plafond de jeu de 110. Le test vérifie le nombre de sprites rendus et la stabilité du cache sur trois tours. Il exclut la simulation, les menus et le son. En densité 1, le mode allégé n’apporte aucun gain médian au convoi et le littoral passe de 7,0 à 10,1 ms dans cet essai. Conserver le réglage standard par défaut. Le comparateur de la pause mesure quant à lui les intervalles réels entre images du jeu.

## Reproduire les contrôles

Depuis la racine du dépôt avec Node, Playwright, Chromium, Python 3 et l’historique Git disponible, utiliser un dossier de travail vide pour les captures. La galerie compare 17 cadrages identiques entre les deux versions. La ruche sert de témoin et son PNG est identique à l’octet près.

```sh
node --test --test-isolation=none prototype/*.test.mjs
node scripts/test_materials_v142.cjs dist/prises143/avant 6e1c9a9 --motion
node scripts/test_materials_v142.cjs dist/prises143/apres --motion
node scripts/test_crew_v143.cjs dist/prises143/crew143
node scripts/test_rescue_v143.cjs dist/prises143/rescue143
python3 scripts/build_material_gallery_v142.py --motion dist/prises143 dist/comparatif143
STRESS=1 node scripts/bench_render_v142.cjs --profiles > dist/mesures143.json
python3 scripts/validate_bible.py
python3 scripts/validate_expansion.py
```

Pour les parcours, générer le site avec `python3 scripts/build_web.py` et le paquet avec `python3 scripts/package_offline.py dist/Aliens-Survivor-v1.43.zip`. Décompresser les cinq HTML dans `dist/offline/`. Servir `dist/` sur la boucle locale avec `python3 -m http.server 8765 --bind 127.0.0.1 --directory dist`. Dans un deuxième terminal, lancer les contrôles ci-dessous. Les parcours médicaux et les interventions emploient des sauvegardes de départ préparées. Les actions, les interruptions et les reprises passent par les commandes du jeu.

```sh
node scripts/test_field_density_v141.cjs http://127.0.0.1:8765 /usr/bin/chromium
node scripts/test_offline_bundle.cjs http://127.0.0.1:8765 /usr/bin/chromium
node scripts/test_response_v141.cjs http://127.0.0.1:8765 /usr/bin/chromium 1440
node scripts/test_response_v141.cjs http://127.0.0.1:8765 /usr/bin/chromium --offline 390
node scripts/test_expedition_v134.cjs http://127.0.0.1:8765 /usr/bin/chromium 1440
node scripts/test_expedition_v134.cjs http://127.0.0.1:8765 /usr/bin/chromium --offline 390
```
