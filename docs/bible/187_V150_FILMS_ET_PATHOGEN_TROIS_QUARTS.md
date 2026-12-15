# V1.50 — Films et Pathogen en trois quarts

Date : 13 décembre 2026. Base du lot : `1f3c228aaeb6bcf45ad38f04f455ee2707ccd3c9`, branche `codex/v145-individual-sprites`, PR #121. Ce chapitre décrit la branche de travail ; il ne constitue pas une attestation de mise à jour du site public.

## Accès en mission

Les nouvelles vues rejoignent le choix existant **Vue de mission → Trois quarts**, accessible depuis l’accueil, la préparation et la pause en Survie ou Expédition. Le choix reste enregistré dans les sauvegardes. Le [lot V1.50 de l’atelier](../../prototype/galerie-individuels.html?lot=150) permet d’inspecter chaque PNG, son point d’appui et son dessin aux différentes échelles.

Les six sujets existaient déjà dans le roster. Cette passe leur ajoute un angle de dessin. Les comportements, statistiques, rayons et fenêtres d’apparition restent ceux du jeu. Si un fichier n’est pas encore chargé ou si une direction n’est pas couverte, le secours existant reste disponible.

| Sujet | Présence de jeu existante | Rayon |
| --- | --- | ---: |
| Offspring | Pool lourd rare des Archives | 16 |
| Fifield infecté | Archives et Prometheus, dès 480 secondes | 13 |
| Brute Pathogen | Archives lot 2, dès 300 secondes | 14 |
| Stalker Pathogen | Archives lot 2, dès 300 secondes | 10 |
| Popper Pathogen | Archives lot 2, dès 300 secondes | 7 |
| Spore Pod | Archives et Covenant, dès 60 secondes | 8 |

Ces fenêtres décrivent l’éligibilité des pools, pas une apparition garantie à chaque partie. La composition de contrôle Expédition place volontairement les sujets pour éprouver le dessin ; elle ne prouve pas une apparition naturelle dans cette carte.

## Livraison réelle

**Six PNG de trois quarts sont sélectionnés après sept appels et sept images reçues, sans nouveau refus.** Le premier Offspring est rejeté en revue ; sa correction est celle intégrée. Le registre passe de 170 à **176 entrées**, de 159 à **165 chemins distincts**, avec **162 sujets inchangés**. L’inventaire passe de 737 à **743 PNG**. Les lots V1.47–V1.50 couvrent désormais **quinze variantes de trois quarts utilisables**.

| Export | Dimensions | Facteur de largeur | Ancre | Directions |
| --- | --- | ---: | --- | --- |
| Offspring corrigé | 1024 × 1536 | 4,4 | [0,545 ; 0,91] | Est, ouest par miroir |
| Fifield infecté | 1024 × 1536 | 4,0 | [0,50 ; 0,90] | Est ; secours à l’ouest |
| Brute | 1374 × 1145 | 6,0 | [0,45 ; 0,925] | Est, ouest par miroir |
| Stalker | 1536 × 1024 | 6,2 | [0,41 ; 0,875] | Est, ouest par miroir |
| Popper | 1536 × 1024 | 5,0 | [0,52 ; 0,71] | Est, ouest par miroir |
| Spore Pod | 1254 × 1254 | 3,6 | [0,50 ; 0,86] | Est, ouest par miroir |

Le costume de Fifield comporte des éléments latéralisés : le miroir n’est pas utilisé comme une vue opposée fidèle. Les cinq autres miroirs sont des adaptations du même dessin, sans création d’un second PNG. Les dimensions du tableau décrivent les fichiers, pas la taille canonique des organismes.

## Sources et décisions visuelles

### Offspring et Fifield

L’Offspring est reconstruit depuis les photographies de production et la maquette de [Legacy Effects](https://www.legacyefx.com/alien-romulus). Les longs membres, la cage thoracique, les reliefs du crâne et les deux paires de courts tubes dorsaux sont les points de contrôle. Les photos du costume pratique n’établissent pas les dimensions exactes de la queue ajoutée en images de synthèse : cet élément reste une reconstruction non calibrée.

Le premier candidat présente un visage trop arrondi et trois tubes visibles alignés sur le même côté. La correction ciblée utilise cette image réellement reçue et les références inspectées. Le journal conserve les deux appels et leurs décisions de revue.

Fifield utilise le maquillage final montré par le [sculpteur M. Rezard](https://martinrezard.com/) et la présentation licenciée NECA de 2017 pour la combinaison entière. Le concept de créature abandonné n’est pas mélangé à cette version. La tête gonflée, la crête de cheveux, la barbe et la combinaison bleu-vert restent reconnaissables. La saturation des lésions, les coutures et les marquages ne constituent pas une copie mesurée du costume réel.

### Brute, Stalker et Popper

La Brute est contrôlée sur l’[article officiel Pathogen](https://www.aliensfireteamelite.com/en/community/pathogen-deep-dive-an-exhilarating-new-story/) et les images du modèle publiées dans le [portfolio d’Ashley Stegon](https://stegoneggs.com/professional-1). La tête longue, les épines et les deux massues d’avant-bras sont distinctes du Stalker. Son champ d’édition passe de « jeu de base » à **extension Pathogen (2022)** dans le registre lot 2 et son miroir JSON. Aucun autre champ de ces définitions n’est changé.

Stalker et Popper restent dans **le jeu de base de 2021**. Leurs références sont les images promotionnelles de Cold Iron, liées et relayées dans l’[annonce de juillet 2021](https://www.avpgalaxy.net/2021/07/22/pathogen-enemies-featured-in-aliens-fireteam-elite/). Le Stalker a six membres, dont deux relevés, et des tentacules autour de la bouche. Il n’est pas remplacé par le Blight de l’extension. Le petit Popper reprend la grande tête arrondie et les quatre membres fins visibles au premier plan du visuel promotionnel. Ses extrémités et les zones masquées restent interprétées.

### Spore Pod

Le sac fongique de Covenant est comparé aux images du film, dont le plan fourni avec l’[entretien direct du superviseur VFX Brendan Seals](https://vfxblog.com/2017/05/23/luma-ear-canal-alien-covenant-vfx/). Le sprite représente un seul sac compact gris-brun, couvert de filaments fins, avec une petite ouverture supérieure. Il est distinct du nuage de motes décrit dans l’entretien.

Les plans montrent le sac en partie caché par la végétation et fortement éclairé par une lampe. La base et l’éclairage neutre sont donc reconstruits. Sa taille à l’écran est une adaptation de lisibilité ; les dimensions du film ne sont pas déduites du rayon de collision.

## Cohérence entre les vues

Les dorsaux V1.45 restent présents et inchangés. Plusieurs sont plus interprétés que les nouvelles références : Stalker à quatre membres avec queue, grosse poche du Popper, sillons radiaux et racines du Spore Pod, Brute plus noueuse. Ils n’ont pas été utilisés comme autorité anatomique pour cette passe. Leur harmonisation reste à traiter explicitement ; le changement de projection ne constitue pas encore un ensemble de rotations parfaitement raccordées.

Chaque export retenu conserve les octets originaux du générateur. L’élévation de 35° est une consigne de caméra, sans mesure sur une géométrie 3D. Le ratio original est préservé dans le rendu ; les ancres suivent les appuis au sol. Le miroir horizontal est déclaré seulement lorsque le profil le permet. Une seule pose ne constitue ni un cycle d’animation ni un jeu complet de directions.

## Historique et traçabilité

L’[audit préalable](../art/v150/inventory-audit.json) trouve 60 refus de sécurité dans les journaux V1.45–V1.49, concernant 52 identités directes et deux dépendances explicitement bloquées. Aucun des six sujets de ce lot n’y figure, même après vérification des alias. Les refus précédents ne sont pas requalifiés en incidents techniques.

Le [manifeste V1.50](../../data/individual-sprites-v150.json) et le [journal des appels](../../data/generation-individual-sprites-v150.json) conservent les prompts exacts, les références réellement inspectées, les empreintes des fichiers, les décisions de revue et les résultats effectivement reçus. Les photos sources ne sont pas copiées dans le dépôt. La [réconciliation du catalogue](../../data/art-runtime-reconciliation.v150.json) prolonge le point de contrôle V1.49 sans le réécrire.

## Vérification du raccordement

Les tests ciblés appellent le vrai renderer de franchise : chargement différé et secours, choix du PNG oblique, ratio, ancre, compensation de projection, miroir autorisé et absence de mutation de l’acteur. Ils vérifient également la restauration d’une sauvegarde avec le choix de caméra et les identités existantes. Les tests V1.49 et V1.50 continuent à contrôler leur historique exact tout en acceptant de futurs lots déclarés.

Les preuves visuelles utilisent le code du jeu avec Canvas natif : [créatures et projections](../art/v150/projection-creatures.png), [composition Expédition](../art/v150/projection-world.png), [galerie](../art/v150/gallery-oblique.png). Le [rapport de revue artistique](../art/v150/independent-art-review.json) distingue les candidats reçus de ceux retenus. Le [rapport des validations](../art/v150/validation-summary.json) précise les commandes réellement exécutées et leurs résultats.

Ces contrôles ne sont pas un playtest dans un navigateur ou sur téléphone, ni une mesure de performance ou d’équilibrage. Les exports demeurent en revue artistique, sans certification de conformité 1:1. Les autres angles, les cycles complets, le Marine et les décors adaptés à la profondeur restent des travaux ouverts.

## Résultats finaux de validation locale

- **1 749 tests Node réussis sur 180 fichiers**, zéro échec ou test ignoré.
- **Dix gates Python concernés réussis**, incluant bible, expansion, lots V1.45–V1.50, inventaire PNG et données lot 2.
- **Construction web et six pages autonomes réussies** ; les six images conservent leurs octets dans le web et les pages Survie, Expédition et galerie, soit **24 comparaisons d’empreintes**.
- **Douze sélections de galerie contrôlées**, à deux largeurs, avec maintien du sujet, liens cohérents et respect du miroir interdit de Fifield.
- Trois planches Canvas relues ; silhouettes entières et séparées dans les compositions Expédition. Les scripts contrôlent la provenance du cache Canvas réellement dessiné.

Les commandes historiques restantes du workflow sont suivies sur le commit publié de la PR. Le rapport local détaille le périmètre et les limites de ces preuves.
