# Créatures de film — calage et cycles v1.29

Ce lot utilise les neuf PNG déjà produits en v1.28. **Aucune image générée, modifiée ou réexportée.** Il améliore le calage des poses et le suivi du mouvement sans homologuer leur anatomie. Le [manifeste](../../data/film-creature-motion.v129.json) conserve les références, les mesures, le protocole et les limites.

## Cycles de travail

| Créature | Séquence automatique | Images conservées pour inspection seulement |
| --- | --- | --- |
| Runner | alert → stalk_a | Aucune autre image disponible |
| Protomorphe | alert → passing → stalk_a → passing | stalk_b |
| Xénomorphe d’Isolation | alert → stalk_a | stalk_b |
| Big Chap | Aucune image | Aucune |

Les poses `stalk_b` du Protomorphe et d’Isolation montrent encore la même phase de jambe que leur `stalk_a`. Elles ne prouvent pas un appui opposé. Leur exclusion du cycle automatique évite de répéter deux grandes extensions similaires ; elles restent chargées et sélectionnables dans une inspection forcée. Ces séquences sont des **cycles provisoires incomplets**, pas des cycles de marche validés. Les images manquantes après refus du générateur restent manquantes.

## Points d’appui

Le Protomorphe utilisait un point commun `[0.52,0.81]`, malgré quatre estimations d’appui différentes dans son [manifeste v1.28](../../data/protomorph-art.v128.json). Le rendu utilise désormais le point enregistré pour chaque pose :

| Pose | Pivot normalisé | Écart antérieur de l’estimation d’appui dans la cellule 768 px |
| --- | --- | --- |
| alert | `[0.5393170913,0.8183593750]` | `[+14.84,+6.42]` px |
| stalk_a | `[0.5219205851,0.8001302083]` | `[+1.48,-7.58]` px |
| passing | `[0.5136659679,0.7968750000]` | `[-4.86,-10.08]` px |
| stalk_b, inspection | `[0.4956764307,0.8033854167]` | `[-18.68,-5.08]` px |

La soustraction du point propre à chaque pose ramène cette **estimation moyenne des pieds** sur le point de l’acteur. Ce résultat est arithmétique : l’incertitude anatomique de 24 px du manifeste source demeure. Le point d’un pied réellement planté ne peut pas être déduit d’une moyenne des deux extrémités, notamment lorsqu’un pied est levé.

Les points communs du Runner `[0.36,0.74]` et d’Isolation `[0.55,0.75]` sont conservés : le bas d’une boîte alpha seul ne suffit pas à prouver un nouvel appui anatomique. La glissade physique des pieds **n’est pas résolue**. Entre deux poses, le raster se déplace toujours avec l’acteur ; il manque encore des appuis opposés et une trajectoire du bassin pour produire une marche complète.

## Pause, reprise et chargement

Le suivi se fonde sur la distance parcourue, sans ajouter de champ aux acteurs sauvegardés. Un même tick redessiné conserve la pose. L’immobilité au tick suivant choisit `alert` sans augmenter la phase, ce qui empêche une marche contre un mur. Les rafraîchissements ordinaires à 30 ou 60 images/s conservent la même phase de distance, avec une tolérance numérique autour des limites de pose.

Une reprise avec un nouvel objet d’acteur repart au repos. Un tick qui recule, plus de 12 ticks sans échantillonnage, un changement d’unité/largeur ou un déplacement d’au moins une largeur d’image réinitialisent aussi la phase. Une réapparition après un long masquage ne joue donc pas l’ancien appui sur la nouvelle position. Un masquage court conserve la distance parcourue.

Les effets réduits affichent `alert`, tout en échantillonnant la distance pour reprendre une phase cohérente au changement de préférence. Une texture pas encore décodée remplace seulement la pose choisie par `alert`, avec le pivot d’`alert`. La séquence n’est plus réordonnée selon l’ordre des réponses de chargement.

L’inversion reste est/ouest autour du même point d’appui. Elle ne représente pas huit directions peintes. Une pose forcée d’inspection conserve l’image source 768 px, même lorsqu’une version de rendu plus petite est en cache.

## Coût mesuré

Le module créait des listes de poses, filtres et résultats d’échantillonnage à chaque dessin. Les correspondances d’identité et cycles sont désormais calculés une fois ; chaque acteur conserve un seul résultat d’échantillonnage réutilisé dans un `WeakMap`. Le résultat retourné par `sampleFilmCreature` est une **vue empruntée** : lire immédiatement ou copier si un historique est nécessaire.

Profil Node v24.22.3 sur cette machine Cloud, 500 acteurs, 100 images de chauffe puis 240 images mesurées, échantillonnage des allocations à 512 octets avec collecte des objets libérés :

| Mesure attribuée au module | Avant, commit 6faec6e | Après |
| --- | --- | --- |
| Allocation estimée par image de 500 acteurs | 174 483 octets | 8 039 octets |
| Allocation estimée par dessin d’acteur | 349 octets | 16 octets |
| CPU moyen avec le profileur actif | 0,917 ms | 0,123 ms |
| CPU p95 avec le profileur actif | 1,935 ms | 0,243 ms |

Soit environ 95,4 % d’allocations échantillonnées en moins dans ce scénario. Le Canvas était remplacé par des méthodes vides : **aucune conclusion de FPS navigateur, de coût GPU ou de performance sur appareil cible**. Les trois espèces alternaient avec les quatre clés de poses présentes pour couvrir le chemin complet de l’ancien module. `getTransform()` peut encore produire une allocation native de `DOMMatrix` dans le vrai Canvas.

Le protocole utilisait `node:inspector`, `HeapProfiler.startSampling` avec `samplingInterval:512`, `includeObjectsCollectedByMajorGC:true` et `includeObjectsCollectedByMinorGC:true`, puis 240 passages de 500 appels à `drawFilmCreature`. Chaque acteur avance de 0,09 unité par image pour une largeur de 4. Les fonctions du Canvas sont vides ; `getTransform` renvoie un même objet fixe. La somme `selfSize` des nœuds de profil dont l’URL contient `film-creatures` fournit les estimations attribuées. Le module précédent est reproductible par `git show 6faec6e:prototype/film-creatures.mjs` ; les empreintes exactes des deux modules sont consignées dans le manifeste.

## Vérifications réellement effectuées

- `node prototype/film-creatures.test.mjs` : **11 tests réussis**, aucun échec. Identités, états sauvegardés inchangés, pause/mur, masquage/reprise/téléportation, phases à 30/60 images/s, chargements tardifs, poses exclues, points du manifeste, inversion, effets réduits et neuf fichiers du chargeur.
- `python3 scripts/build_web.py` puis `node scripts/check_film_creature_render.cjs http://127.0.0.1:8765 /usr/bin/chromium /tmp/film-creatures-v129-motion` : planche des neuf poses et quatre scènes d’expédition, aucune erreur JavaScript/HTTP ; sérialisation des quatre scènes inchangée par leur rendu. Le script porte encore son étiquette historique v1.28 ; le module contrôlé est celui de ce lot.
- Planche des neuf poses inspectée visuellement en Chromium 156.0.8078.79 sans écran, à 1440 × 900. Ce contrôle statique ne remplace ni une approbation d’animation, ni un playtest humain.

## API de la galerie

`FILM_CREATURE_MOTION[id]` expose les tableaux immuables `cycle`, `excluded`, les `pivots` par pose et un statut de travail. `filmCreaturePivot(id,pose)` renvoie le point normalisé. `resetFilmCreatureMotion(body)` permet une remise à zéro cosmétique explicite. `filmCreaturePose(moving,stride,reduced,id?)` conserve la compatibilité des trois arguments précédents ; l’identifiant optionnel sélectionne la séquence de l’espèce. `drawFilmCreature` conserve sa signature, dont l’option `pose` pour examiner une image hors du cycle automatique.
