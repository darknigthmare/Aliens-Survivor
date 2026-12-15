# V1.61 — Générateurs en trois quarts et profondeur

## Résultat et accès

Le générateur principal de la campagne et les générateurs des quartiers disposent désormais d’un corps dessiné en trois quarts. Le générateur principal conserve deux états distincts, intact et détruit. Le voyant suit le verre du carter ; les étiquettes restent au-dessus de la silhouette. Le corps rejoint la file de profondeur des acteurs, ce qui permet aux personnages de passer devant ou derrière selon leur position au sol.

Dans les réglages, choisir **Vue de mission → Trois quarts**. Le générateur principal se trouve à l’ouest de la plateforme dans la campagne de Hadley. L’[atelier V161](../../prototype/galerie-individuels.html?lot=161) permet d’inspecter les deux états et de retrouver la campagne avec la projection choisie. Les générateurs des quartiers emploient l’état intact et conservent leurs phases de remise en service.

Le lot prolonge la V160 publiée au commit `2161bcb61d6d17383de5e30ccb95bd47f513083f`, dans la même [PR #121](https://github.com/darknigthmare/Aliens-Survivor/pull/121). Il ne modifie pas les règles de la campagne, les dégâts, les réparations, les collisions, les tirages ou les sauvegardes.

## Images et provenance

| État | Export ajouté | Référence de conception |
| --- | --- | --- |
| Intact | [PNG trois quarts](../../assets/props/individual_v161/prop_base_generator__three_quarter.png) | [Dorsal V145](../../assets/props/individual_v145/prop_base_generator.png) |
| Détruit | [PNG trois quarts](../../assets/props/individual_v161/prop_base_generator_destroyed__three_quarter.png) | [Dorsal détruit V145](../../assets/props/individual_v145/prop_base_generator_destroyed.png), puis géométrie oblique de l’intact |

Ces machines sont des créations **ORI du jeu**. Les dorsaux existants constituent leur référence de conception. Aucune photographie de film, taille canonique ou machine de production précise n’est revendiquée pour ce lot.

Les deux nouveaux exports conservent le couvercle octogonal en acier gris-vert, le verre et sa bague centrale, quatre flexibles d’angle, trois grandes ailettes par côté, les panneaux de service, les évents et les deux bandes de sécurité opposées. La version détruite reprend la vitre sombre fendue, les fractures du carter, les ailettes déformées et les petites ouvertures avec fils du dorsal historique. Les parois verticales auparavant invisibles sont une reconstruction originale.

Le [journal de génération](../../data/generation-individual-sprites-v161.json) enregistre **trois appels réels et trois sorties**. La première vue intacte a été écartée, car la caméra montrait trop le dessus. Un second appel a corrigé uniquement cette demande d’angle. Le troisième a produit l’état détruit en utilisant l’intact retenu pour sa géométrie et l’ancien détruit pour ses dégâts. **Deux PNG sont retenus**, sans recadrage, recoloration, miroir, retouche ou modification des pixels générés.

La [revue artistique](../art/v161/generator-art-review.json) et la [revue indépendante](../art/v161/generator-independent-review.md) distinguent les pièces vérifiées, les mesures et les réserves. Les images restent `GENERATED_REVIEW_PENDING`, sans approbation artistique finale.

## Géométrie, voyant et échelle

Les deux fichiers mesurent **1 312 × 1 199 pixels**. Ils partagent l’ancre `[0,5 ; 0,63]`, estimée au centre de l’emprise au sol. Leur facteur de largeur compense les marges afin de conserver la largeur utile du dorsal intact dans les deux usages du jeu. Le rayon de collision du générateur principal reste **1,2 m dans la simulation** ; cette valeur n’est pas une dimension de film.

L’ellipse du voyant est placée dans le verre à partir de coordonnées normalisées du PNG. Son centre correspond à `[638 ; 492]` pixels, ses rayons à `88 × 46` pixels. Ces repères appartiennent au rendu et ne créent aucun champ dans les sauvegardes. Le verre détruit ne reçoit pas de voyant allumé.

Le générateur de base utilise les couleurs de son état existant : intact, endommagé ou critique. Son battement s’arrête avec la réduction des effets. Les générateurs des quartiers gardent leur indicateur de remise en service et leur cercle de progression au sol. Le corps et le voyant suivent la même projection ; les étiquettes annulent l’écrasement vertical du terrain.

Les deux silhouettes ont des contours proches et gardent le même support lors d’un changement d’état. La mesure d’intersection des masques d’alpha sert uniquement à contrôler cette stabilité ; elle ne mesure pas la fidélité à une œuvre.

## Profondeur et chargement

Dans l’expédition, le générateur de base est classé à son ordonnée au sol avec les personnages, ennemis et véhicules déjà inscrits dans la file de profondeur. Dans les Survies, les générateurs des quartiers utilisent la file des acteurs du rendu principal. Les étiquettes sont dessinées ensuite pour rester lisibles. Chaque nouveau corps est peint une seule fois.

Les vues dorsales utilisent les PNG et la branche de rendu historiques. Si une nouvelle image est en attente, en erreur ou possède des bornes invalides, le décor procédural reste visible. Une image oblique ne peut plus être reprise par la branche de secours avec les anciens offsets dorsaux. Les entrées du registre, les paramètres d’ancrage et les points du voyant restent séparés de la simulation.

Le correctif vise les files d’acteurs existantes. Certains accessoires de secours — notamment le brancard libre, les éléments de soutien du convoi et la récupération — sont encore dessinés immédiatement par leurs modules historiques. Leur tri commun avec tous les décors obliques reste à traiter ; cette livraison ne revendique pas un tri exhaustif de chaque accessoire du monde.

## Vérifications et inventaire

Le [bilan de validation](../art/v161/validation-summary.json) regroupe les résultats et les empreintes des preuves enregistrées avec les sources livrées :

- [Suite Node complète](../art/v161/node-validation.json) : **1 883 tests réussis dans 212 fichiers**, sans échec, annulation ou test ignoré. L’empreinte des modules est identique avant et après l’exécution.
- [Validations Python](../art/v161/python-validation.json) : **20 contrôles réussis**, couvrant la bible, l’expansion, les manifestes V145 à V161 et l’inventaire global des PNG.
- [Validations du terrain V144](../art/v161/terrain-validation.json) : **six contrôles supplémentaires réussis**, soit **26 validateurs Python** au total. Les [trois contrôles négatifs du branchement](../art/v161/terrain-hook-negative-controls.json) confirment qu’un appel absent, un corps envoyé à la mauvaise file ou une étiquette débranchée sont toujours rejetés.
- [Galerie à deux largeurs](../art/v161/gallery-dom-checks.json) : quatre sélections à 620 et 350 pixels, passage entre les deux projections et conservation des liens de campagne.
- [Construction web et autonome](../art/v161/build-validation.json) : six pages autonomes, huit comparaisons d’empreintes des nouveaux PNG et contrôle des modules de rendu exportés.
- [Navigation du code empaqueté](../art/v161/navigation-bundled.json) : **254 destinations vérifiées**, dont les 252 historiques et les deux nouveaux liens avec projection et paramètre de campagne.
- [Rendu natif des générateurs](../art/v161/generator-runtime-review.json) : **sept scènes préparées** emploient les vrais PNG et les passages de rendu du jeu. **Quinze comparaisons de pixels** avec la V160 sont strictement identiques pour les vues dorsales et les rendus de secours contrôlés.
- [Audit courant](../art/v161/runtime-audit-current.json) : catalogue, anciennes définitions et couverture du roster.

Les planches de [la base en expédition](../art/v161/generator-base-runtime.png) et des [quartiers en Survie](../art/v161/generator-district-runtime.png) montrent les états, le voyant, les étiquettes et deux acteurs placés de part et d’autre du générateur. Le [script de reproduction](../../scripts/render_generator_v161.mjs) épingle la V160 de comparaison. Ces scènes n’exécutent aucun tick de simulation et ne constituent pas un essai dans un navigateur. Les états de sauvegarde comparés avant et après le rendu restent identiques.

| Mesure | Après V161 |
| --- | ---: |
| Entrées du catalogue individuel | 217 |
| PNG distincts du catalogue | 204 |
| Sujets distincts | 170 |
| PNG de toutes les ressources | 782 |
| Nouveaux PNG dans ce lot | 2 |
| Identités d’ennemis couvertes par une vue individuelle trois quarts | 35 / 94 |
| Identités d’ennemis encore sans cette vue dans ce catalogue | 59 |
| Nouveaux cycles complets / assets certifiés 1:1 | 0 / 0 |

Le lot ajoute des vues à deux sujets déjà présents. Il n’ajoute aucune caste et ne modifie pas le traitement du Panther, qui reste réservé à l’inspection. Les trois rendus historiques de Runner, Protomorphe et Isolation restent distincts du compteur individuel, comme documenté en V160.

L’assertion historique du test V160 porte maintenant sur le catalogue assemblé jusqu’à V160. Elle continuait auparavant à considérer toute nouvelle vue future comme une modification de V160. Les contrôles d’identité des anciennes définitions restent actifs ; les nouvelles vues et leur sélection sont vérifiées par les tests V161.

Le [premier passage CI V161](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49241687595) a signalé un crochet absent dans le validateur historique du terrain V144 après réussite de la suite Node et de la construction autonome. Ce validateur cherchait littéralement `dessinerTerrain(ctx,s)`. L’appel V161 ajoute les deux fonctions de dessin différé ; sa forme exacte est maintenant acceptée dans la liste d’évolutions de rendu, comme celle de V147 l’était déjà. Le registre historique, les limites de crochets et les contrôles de simulation restent actifs. Le correctif ne change aucun module du jeu ni aucun PNG.

Le [second passage CI](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49243258637) a validé le terrain et les lots historiques, puis a révélé l’absence de Pillow dans le runner. La [dépendance de validation](../../scripts/requirements-art-validation.txt) épingle désormais **Pillow 13.0.0**, identique à la version locale testée ; le workflow prépare Python 3.12 et l’installe avant les contrôles. Le validateur V161 et son audit passent au début du workflow pour détecter immédiatement un problème de cet environnement. Le [rapport de dépendance](../art/v161/ci-dependency-validation.json) distingue la vérification locale avec la version déjà présente de l’installation réelle sur GitHub. Les mesures d’alpha restent calculées depuis les PNG décodés.

## Limites et suite

L’angle de 35° est une consigne de production, pas une calibration depuis un modèle 3D. L’ancrage au sol et les parois cachées restent des choix de reconstruction. Les marges utiles latérales mesurent environ 5,7 à 6,2 %, sous les 8 % demandés, sans silhouette utile coupée. Quelques pixels d’alpha 1 atteignent le bord du canevas ; aucun pixel d’alpha au moins 32 ne touche ce bord. Ces pixels sont conservés dans les exports d’origine.

Les images couvrent deux états statiques. Les transitions de destruction, autres orientations, sons dédiés supplémentaires et l’animation des pièces ne font pas partie de cette passe. Les contrôles Canvas/DOM sont des preuves logicielles préparées, sans partie humaine ou essai physique sur téléphone. L’essai local de Chromium n’a pas pu démarrer : le lanceur était présent, son exécutable manquait. La PR demeure un brouillon ; une publication de branche ne constitue pas un déploiement du site public.
