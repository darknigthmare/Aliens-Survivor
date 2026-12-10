# 162 — v1.29 : appuis, atelier des créatures et performance mesurée

**10 décembre 2026 — prototype, revue artistique ouverte.** Ce lot rend les neuf poses v1.28 plus faciles à inspecter, stabilise leur lecture et réduit le travail de simulation et de rendu. Aucun PNG n'est ajouté ou modifié. Les règles de combat, les graines, le format des sauvegardes et le plafond Survie de **260 ennemis** sont conservés.

## Atelier et animation — BL-COH-38

Dans la mission, **Inspecter les créatures** ouvre l'[atelier](../../prototype/galerie-creatures.html) dans un autre onglet. Il propose la pose figée, la lecture du cycle provisoire, la pose suivante, le zoom ×1 à ×5, le miroir ouest, l'ancrage au sol et une planche de toutes les poses disponibles. Les commandes HTML sont accessibles au clavier, au toucher et par navigation à la manette. L'export autonome est `Aliens-Survivor-Creatures.html`.

| Œuvre et créature | PNG présents | Cycle automatique v1.29 | À produire ou revoir |
| --- | ---: | --- | --- |
| *Alien³* — Runner | 2 | alerte → premier appui | Passage, appui opposé, projection et autres directions |
| *Alien* — Big Chap | 0 | Aucun | Les quatre poses ; aucune autre créature ne lui est substituée dans l'atelier |
| *Covenant* — Protomorphe | 4 | alerte → passage → premier appui → passage | `stalk_b` à corriger, appuis opposés et autres directions |
| *Isolation* — Xénomorphe | 3 | alerte → premier appui | Passage, `stalk_b` à revoir et autres directions |

Les deux `stalk_b` écartés du cycle restent consultables. Leur présence dans le dossier ne prouve pas une phase de jambe opposée. Les pivots par pose du Protomorphe reprennent les estimations v1.28, avec une incertitude de 24 px sur la source ; ils ne prouvent pas la disparition du glissement des pieds. Le miroir ne constitue pas une deuxième vue peinte.

La phase suit la distance réellement parcourue, s'arrête au repos et demeure indépendante de l'ordre de décodage des images. Reprise, recul du tick, longue absence de rendu, téléportation et changement d'échelle réinitialisent le suivi cosmétique. Aucun état d'animation n'est ajouté aux sauvegardes. Le [rapport artistique et technique](../art/FILM_CREATURE_MOTION_V129.md) et le [manifeste](../../data/film-creature-motion.v129.json) détaillent cycles, pivots, sources et tests.

Les liens documentaires de l'atelier distinguent la figurine NECA du Runner, le costume conservé par l'Academy Museum, les travaux MPC de *Covenant* et les explications de Creative Assembly pour *Isolation*. Ce sont des pistes identifiées par œuvre ; leur affichage n'homologue ni anatomie, ni projection, ni animation. Aucun média audiovisuel de référence n'est empaqueté.

## Simulation et rendu — BL-COH-04 / 22 / 37

Le tri des escouades est partagé par tick, tout en relisant les positions et morts actuelles. Les quatre coins de collision partagent leurs calculs et la boucle IA évite une copie du tableau d'ennemis. **17 scénarios** comparés à v1.28 gardent des sauvegardes identiques ; une revue indépendante retrouve **1 005 733 collisions** et **25 000 requêtes d'escouade** identiques. Les ordres, le RNG et l'attente des nouveaux spawns jusqu'au tick suivant sont conservés.

Sur Node 24, la simulation seule à 1 500 contacts demandés passe d'un p95 de **4,03–4,35 ms à 3,11–3,18 ms**, sur deux paires de mesures. Les allocations attribuées au module des créatures passent d'environ 174 483 à 8 039 octets par image de 500 acteurs dans un banc à Canvas vide. Ces mesures isolées ne donnent aucun FPS navigateur. [Protocole, population réelle et oracles](../../data/simulation-performance.v129.json).

Le rendu évite de redessiner les corps hors écran avec une marge conservatrice, sans retirer leurs télégraphies proches, leur IA ou leur signal radar. Le cache de terrain conserve un seul raster à résolution native, limité à **3 000 000 pixels**, soit environ 12 Mo RGBA au maximum. Grille, textures, état de scène, viewport et fraction de caméra participent à son invalidation. Il attend deux images stables ; une caméra qui change continuellement de fraction emploie la voie directe. Les éléments animés restent dessinés en direct. `?terrain=direct` permet la comparaison.

Le cache n'est pas strictement identique pixel par pixel : sur **110 comparaisons** (11 contrats, deux formats, cinq caméras), 25 sont exactes, 85 présentent de faibles écarts de rasterisation ; RMSE maximal **0,193 sur 255**, écart maximal d'un canal **9**. La suppression des corps hors écran a, séparément, laissé **zéro canal différent** dans un scénario de 360 corps, dont 180 écartés. [Données du terrain](../../data/terrain-pixel-qa.v129.json).

## Correction du banc historique

Le banc de densité historique ouvrait la horde derrière la pause de déploiement. **Les FPS publiés jusqu'à v1.28 pour ce banc décrivent un rendu figé, pas une simulation et un rendu actifs.** Les valeurs brutes sont conservées et leur portée est corrigée dans le [rapport v1.28](../../data/density-franchise-render.v128.json). Cette erreur ne remet pas en cause les bancs Node de simulation, les tests de gameplay ni les parcours longs simulés.

La v1.29 contourne cette pause initiale uniquement dans le banc de densité. La pause demandée par le joueur fonctionne toujours ; le banc ne distribue pas de progression de profil. Les scripts refusent désormais un échantillon dont les ticks n'avancent pas.

La nouvelle comparaison utilise Chromium 156 sans écran, un viewport 1280 × 900 DPR1 et une machine Cloud à quota de quatre CPU. Chaque densité est mesurée deux fois par variante, en ordre alterné AB puis BA, après deux secondes de chauffe et pendant quatre secondes. Le témoin est le commit `6faec6e`, muni des mêmes compteurs et de la même correction de pause ; le reste de sa logique est conservé.

| Contacts demandés / scénario | Avant, FPS moyens des deux passages | Après, FPS moyens des deux passages |
| --- | --- | --- |
| 100, stationnaire | 59,8 / 59,3 | 58,8 / 59,0 |
| 260, stationnaire | 40,3 / 46,1 | 51,4 / 50,1 |
| 500, stationnaire | 31,1 / 30,6 | 33,2 / 32,1 |
| 1 500, stationnaire | 9,4 / 9,4 | 9,8 / 8,9 |
| 500, entrées diagonales alternées | 28,5 / 26,6 | 28,7 / 27,3 |

Le bénéfice est surtout visible à caméra stable. Le p95 des intervalles RAF à 260 contacts reste de **33,4 ms** après modification : les 60 images/s ne sont pas acquises. À 500 contacts stationnaires, le p95 reste à 50 ms : une cadence stable de 30 images/s n’est pas acquise. À 1 500 contacts, aucun gain de cadence n'est établi. Les entrées diagonales provoquent majoritairement la voie directe ; elles ne garantissent pas un trajet de caméra continu. La population réelle et l'avancement des ticks sont consignés par passage. Les chronomètres JavaScript autour du dessin mesurent la soumission des commandes, avec du travail de rasterisation potentiellement différé ; les métriques CDP complètent la cadence RAF. Le [rapport brut des 20 passages](../../data/render-comparison.v129.json) garde les données et limites. Machine cible et playtest humain restent à faire ; **le plafond n'est pas relevé**.

Reproduction : `CHROMIUM_PATH=/usr/bin/chromium node scripts/compare_render.cjs`, avec les deux builds servis sur les URL `BEFORE_URL` et `AFTER_URL`. La référence doit recevoir l'instrumentation et le correctif de pause décrits ci-dessus. `node scripts/test_density_bench.cjs <origine> <chromium>` vérifie l'activité, la pause et la reprise.

## Vérifications et tâches ouvertes

- Galerie : commandes et quatre espèces aux formats 1440 × 900, 390 × 844 et 844 × 390 ; changement d'espèce, sélection figée, cycles, zoom, miroir, débordement horizontal et revisite d'une image en échec contrôlés. [Résultats](../../data/creature-gallery.v129.json).
- Motion : 11 tests ciblés, planche de neuf poses et quatre scènes d'expédition contrôlées ; aucune erreur JavaScript/HTTP et sauvegardes inchangées par le rendu.
- **413 tests Node et 49 validateurs Python réussis**, zéro échec. Entrée, plein écran et pause vérifiés aux trois formats. Les cinq HTML autonomes sont construits et contrôlés aux trois formats après chargement HTTP local puis coupure réseau : 15 parcours sans requête externe ni erreur. L’ouverture directe `file://` n’est pas déclarée testée. [Rapport des exports](../../data/offline-bundle.v129.json).

BL-COH-38 demeure **partiel** : Big Chap et plusieurs appuis sont manquants, les directions et l'approbation artistique restent ouvertes. BL-COH-27 et la part humaine de BL-COH-37 demeurent ouverts. Les trois playtests filmés, l'équilibrage humain, le design sonore et la revue primaire des Dossiers ne sont pas clos par cette livraison. Aucune certification 1:1 n'est attribuée.
