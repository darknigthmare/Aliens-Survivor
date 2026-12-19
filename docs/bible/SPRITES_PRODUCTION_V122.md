# Production des sprites v1.22

## Xénomorphes en attente

Les quatre images de base distinctes, une pour chacune des créatures ci-dessous, ont reçu un résultat explicite `moderation_blocked`. Le lot prévoit quatre poses par créature, soit seize PNG indépendants. Les douze poses dérivées restent au statut `not_attempted`.

| Créature | Secteur existant | Poses prévues | État |
| --- | --- | --- | --- |
| Runner d’*Alien³* | Côte et fonderie de Fiorina 161 | `alert`, `stalk_a`, `passing`, `stalk_b` | Image de base bloquée |
| Big Chap | Pont B du Nostromo | Les quatre mêmes poses | Image de base bloquée |
| Protomorph de *Covenant* | Vallée de Planète 4 | Les quatre mêmes poses | Image de base bloquée |
| Xénomorphe d’*Alien: Isolation*, « Stompy » | Secteur médical de Sévastopol | Les quatre mêmes poses | Image de base bloquée |
| Guerrier d’*Aliens* | Contrats de survie | `fall`, `collapse`, `grounded` | Trois poses au statut `not_attempted` |

Les nouvelles ressources disponibles pour ces cinq lots totalisent **zéro PNG**. Le jeu utilise actuellement les sprites du Guerrier dans les quatre expéditions concernées. Les chemins attendus, les secteurs précis et les contrôles de production figurent dans le registre. [Registre des manquants](../../data/sprite-production-gaps.v122.json)

## Modules d’environnement

| Famille | Fichiers indépendants | État de production |
| --- | --- | --- |
| Ruche — six modules | `resin_floor`, `wall_straight`, `wall_corner`, `resin_column`, `cocoon`, `resin_patch` | PNG intégrés et contrôlés en jeu |
| Portes — deux pièces | `door_frame`, `door_leaf` | PNG intégrés et contrôlés en jeu |
| Sol industriel — deux tuiles | `deck_plate`, `deck_grate` | PNG intégrés et contrôlés en jeu |

Les six modules de ruche disposent de fichiers sources dans `masters/hive_modular/v122` et de PNG de jeu dans `assets/environment/hive_modular/v122`. Les quatre éléments industriels sont intégrés dans `assets/environment/colony_hangar/v122`, avec leurs masters dans `masters/colony_hangar/v122`. Les dix prompts, exports et empreintes SHA-256 sont conservés dans le [manifeste de production](../../data/environment-modules.v122.json).

Le cadre et le vantail partagent le centre de l’ouverture. Les murs, colonnes et cocons s’ancrent à leur contact au sol. Le sol de résine est opaque. Les autres modules de ruche disposent d’une transparence extérieure à leur silhouette. Les tuiles sont répétées dans des coordonnées fixes du monde. Le raccord de leurs quatre bords n’est pas certifié mathématiquement.

## Échelle et fidélité

Les seize poses de créatures sont prévues sur un canevas de 768 × 768 px, avec un pivot initial normalisé de x = 0,5 et y = 0,68. Les trois chutes du Guerrier sont prévues en 640 × 512 px, avec un pivot de x = 0,5 et y = 398/512. Ces valeurs restent des paramètres de travail à ajuster aux images effectivement produites.

La validation 1:1 reste ouverte. Elle exige la comparaison des silhouettes, matières, appendices, proportions et appuis avec les références de chaque œuvre, puis un contrôle au zoom de jeu. Les vues avant et arrière, les directions supplémentaires et les transitions d’animation restent à auditer. Les tests de simulation réussis couvrent les comportements et sauvegardes déjà disponibles. Le contrôle artistique des créatures attend leurs images. Les dix modules d’environnement ont été contrôlés dans la chambre de la Reine, la ruche de Hadley et le hangar. La certification artistique 1:1 reste ouverte.

## Références primaires

- L’Academy Museum documente la tête du costume d’*Alien* et ses matériaux. [Tête d’*Alien* conservée au musée](https://www.academymuseum.org/collection/alien-headpiece)
- NECA présente les variantes sous licence Dog Alien et Big Chap. Les figurines servent de références complémentaires aux éléments du film. [Présentation du fabricant](https://store.necaonline.com/blogs/san-diego-comic-con/sdcc-2019-day-3-ultimate-alien-3-dog-alien-ultimate-alien-big-chap-and-1-4-scale-big-chap)
- MPC décrit les proportions et le travail d’animation du xénomorphe de *Covenant*. [Compte rendu du studio de production](https://www.mpcvfx.com/en/filmography/alien-covenant/)
- Simon Ridge et Tobias Kleanthous, de Creative Assembly, expliquent la locomotion et l’articulation de l’Alien d’*Isolation*. [Présentation des créateurs](https://blog.playstation.com/archive/2014/10/07/creative-assembly-brought-iconic-monster-life-alien-isolation)
- Les archives de Stan Winston présentent les marionnettes et costumes d’*Aliens*, ainsi que la fabrication de la Reine. [Créature adulte](https://www.stanwinstonschool.com/blog/aliens-movie-the-making-of-a-xenomorph-drone) · [Reine](https://www.stanwinstonschool.com/blog/aliens-alien-queen-full-size-puppet)

Les pages ont été relues le 4 décembre 2026. La topographie des modules et leur projection oblique sont des reconstitutions pour le jeu.

## Vérifications de livraison

- Parcours studio → titre → menu → contrat M56 → pause et reprise, ainsi que l’expédition Hadley : contrôlé en navigateur à 1440 × 900, 390 × 844 et 844 × 390. Aucune exception JavaScript ni réponse HTTP en erreur observée dans ces parcours.
- Volume persistant, coupure audio, simulation figée pendant la pause et maintien du plein écran entre menu et jeu contrôlés.
- Les six pièces de ruche ont été examinées dans les deux scènes. Les limites des obstacles de Hadley sont habillées de parois de résine; les collisions existantes restent la source de navigation.
- Le cadre et le vantail de porte ont été contrôlés ouverts et fermés dans les deux orientations. L’ouverture transparente correspond au passage.
- Les formats PNG indépendants conservent les proportions et la transparence des masters. Les fichiers d’origine sont conservés sans altération; le script d’export ne fait que le redimensionnement et l’encodage RGBA.
- Régression du moteur : **239 tests Node réussis**, aucun échec.
- Inventaire de production : **570 PNG vérifiés**, dont les 10 nouveaux exports; tailles, pivots, empreintes et masters contrôlés. Les anciens Marines remplacés restent inclus dans ce total historique.
- `validate_bible.py` et `validate_expansion.py` réussis. Ces deux scripts contrôlent la cohérence documentaire, sans certifier la fidélité artistique.
- Les quatre HTML autonomes ont été reconstruits. L’entrée hors ligne a passé le parcours menu → plein écran → expédition → pause/reprise aux trois formats, réseau bloqué, sans requête externe ni exception JavaScript.

## Suivi du 10 décembre 2026 — Guerrier v1.27

Les trois poses de chute du Guerrier, initialement non tentées, ont été générées et intégrées dans le prototype. Les résultats historiques ci-dessus restent ceux du 4 décembre. Le [suivi artistique v1.27](../art/WARRIOR_DEATH_V127.md) et le [manifeste des trois PNG](../../data/warrior-death-art.v127.json) décrivent la provenance, la dépouille cosmétique temporisée, les contrôles et les écarts. Une vue oblique seulement ; fidélité 1:1 et anatomie entre poses encore à approuver. Les seize poses des quatre créatures des expéditions restent manquantes.
