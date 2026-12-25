# V1.53 — Working Joe, Ash et extraction en trois quarts

Passe des 13–14 décembre 2026, heure de Paris. Base : `6e3bda5b148c92f16dc982c5b607467e2b2706c8`, branche `codex/v145-individual-sprites`, PR #121. Ce chapitre décrit la livraison sur la branche de travail.

## Résultat et accès en jeu

Deux PNG individuels ajoutent les vues de trois quarts du **Working Joe de Fireteam Elite** et d’**Ash dans Alien (1979)**. Le texte de la plateforme d’extraction conserve désormais sa taille à l’écran quand le terrain est projeté en trois quarts.

Choisir **Vue de mission → Trois quarts** à l’accueil, dans la préparation ou dans la pause de Survie/Expédition. La sauvegarde conserve cette projection. L’[atelier V1.53](../../prototype/galerie-individuels.html?lot=153) propose les deux images, leurs pivots, la comparaison avec les dorsaux et **Retrouver en jeu**.

| Sujet | Destination et première éligibilité | Rayon existant | Direction couverte |
| --- | --- | ---: | --- |
| Working Joe — Fireteam Elite | Archives · simulation, dès 5 min | 10 | Est dessiné, Ouest par miroir autorisé |
| Ash — Alien (1979) | Survie : Nostromo, dès 10 min ; Archives · simulation, dès 45 s | 10 | Est dessiné ; miroir interdit |

Ces fenêtres viennent des pools déjà présents. Elles ne garantissent pas une apparition dans chaque partie. Les statistiques, tirages, collisions, conditions de progression et identités de sauvegarde sont conservés. Une direction non dessinée d’Ash utilise le secours tactique existant : l’écusson du Nostromo ne change pas artificiellement de bras.

La scène Expédition du contrôle visuel place les deux sujets à des coordonnées choisies pour comparer les rendus. Elle n’ajoute pas le Working Joe FTE à une mission du Nostromo et ne prouve pas une apparition naturelle dans cette pièce.

## Exports et fidélité

**Deux appels réels ont produit deux PNG, tous deux retenus après revue. Aucun refus et aucun rejet QA dans ce lot.** Les cinq autres cibles examinées restent différées sans appel faute de référence suffisamment lisible. Les sorties retenues conservent exactement les octets reçus.

| Export | Dimensions | Facteur de largeur | Ancre au sol | Pose |
| --- | --- | ---: | --- | --- |
| Working Joe FTE | 1024 × 1536 | 4,0 | [0,455 ; 0,965] | Attente de maintenance, mains vides |
| Ash | 1024 × 1536 | 4,0 | [0,49 ; 0,95] | Attente debout, mains vides |

Les deux rayons de jeu valent 10. Le facteur 4 donne un rectangle d’image de 40 × 60 unités de présentation avant le zoom du renderer ; il ne définit pas la taille canonique en mètres. L’ancre se situe entre les appuis et non au centre géométrique du PNG. La vue demandée est orthographique, élevée de 35° au-dessus du sol. Ce nombre décrit le prompt et le contrat du moteur, sans prétendre mesurer un modèle 3D extrait.

### Working Joe : tenue du jeu publié

La [galerie de l’éditeur Focus](https://www.focus-entmt.com/fr/games/aliens-fireteam-elite) contient une capture montrant deux Joes dans leurs stations de rangement à l’arrière-plan droit. La [capture originale du test Ars Technica](https://arstechnica.com/gaming/2021/08/aliens-fireteam-elite-review-finally-co-op-action-worthy-of-this-franchise/) apporte un second angle de ces unités. Les deux fichiers réellement inspectés et soumis au générateur sont identifiés par leurs URL, taille et SHA-256 dans le journal.

Ils contraignent la capuche et les manches orange, le visage pâle sans cheveux, les larges bretelles et la salopette sombre. La nouvelle pose garde les mains vides, comme les unités en attente des références. Elle ne constitue pas une animation d’attaque à la clé.

Les jambes, bottes, coutures et côtés du vêtement sont partiellement cachés sur les captures : leur détail est reconstruit. Le dorsal V145 possède des épaulières, une grande lettre S et un outil interprétés. Il a été inspecté pour constater cet écart, mais n’a pas servi de référence canonique à la nouvelle génération. La cohérence parfaite du costume entre projections reste à reprendre ; l’ancien fichier et son historique sont préservés.

La silhouette complète est à l’intérieur de l’image, malgré des marges verticales étroites de 13 et 8 pixels au seuil alpha 32. Le fond brun visible dans les canaux RGB bruts est transparent lors du compositage. La revue des originaux et des rendus n’a pas justifié de retouche des octets.

### Ash : photogrammes du studio et complément pour les jambes

Deux images de la [galerie officielle de 20th Century Studios](https://www.20thcenturystudios.com/movies/alien), à la console et autour de la table, identifient Ash et fixent le visage et le haut de l’uniforme. Les jambes sont cachées. Une [photographie de la figurine NECA publiée par OAFE](https://www.oafe.net/yo/necaalash.php), déjà référencée dans V145, complète les indications de pantalon, genoux et chaussures. Cette source secondaire reste distinguée des photogrammes.

Trois images ont réellement été soumises : le photogramme de la console, la photographie entière de la figurine et le dorsal V145 pour la continuité de palette et de matériaux. Le dorsal généré n’est pas considéré comme une source canonique. Le photogramme du repas et la seconde photographie de figurine ont été inspectés, sans être soumis.

Le corps, les deux mains et les chaussures restent entiers. L’écusson du bras droit impose `mirrorSafe: false`. La ressemblance exacte, les inscriptions fines et les faces cachées du vêtement restent en revue. Les deux exports sont `GENERATED_REVIEW_PENDING`, avec `artisticallyApproved: false` et `completeAnimationCycle: false`.

## Lisibilité de l’extraction corrigée

Le cartouche de la plateforme héritait de la compression verticale du terrain. Sa police nominale de 11 pixels était réduite à environ **6,31 pixels** en trois quarts ; l’écart de 20 pixels entre l’ellipse de portée et le centre du cartouche était lui aussi comprimé.

Le renderer compense maintenant la projection pour le cartouche et garde cet écart en pixels écran. Le cercle de portée continue d’être projeté en ellipse, en accord avec les distances du monde. Sa marge de visibilité tient compte de la hauteur du texte : un cartouche encore partiellement visible au bord du champ n’est plus supprimé trop tôt.

Trois tests régressifs échouaient avant la correction et passent après. Ils couvrent le vrai `drawHordeSignals`, son appel par le vrai `drawScene`, plusieurs échelles, les deux côtés du cartouche et le bord du champ. L’état sérialisé reste identique. Le panneau zénithal de la scène native avant/après ne présente aucun canal RGBA différent.

La valeur 6,31/11 désigne la taille nominale de la police après transformation Canvas, pas la hauteur d’encre d’une lettre. Le contrôle pixel porte sur cette scène de plateforme, sans prétendre comparer toutes les images du jeu. Voir la [comparaison](../art/v153/extraction-label-comparison.png) et le [relevé détaillé](../art/v153/extraction-label-review.json).

## Références encore insuffisantes

| Cible | Résultat de la passe et preuve manquante |
| --- | --- |
| Crusher FTE | L’identité est confirmée dans le correctif officiel 1.0.5.109340 du 26 avril 2023. Il manque toujours une vue primaire complète du corps, de la crête et de la queue. Les références Dark Descent ne sont pas substituées. |
| Facehugger d’Isolation | Il manque une capture complète et lisible du modèle final, avec membres et queue. Les photos NECA génériques sans attribution précise ne suffisent pas. |
| Working Joe Hazard d’Isolation | Costume exact, capuche, gants et bottes restent insuffisamment documentés. Le Joe FTE nouvellement produit ne sert pas de remplacement. |
| Synthétique Sniper FTE | Les descriptions et silhouettes promotionnelles ne donnent pas une attribution visuelle finale assez sûre. Le fusil L33 Pike n’est pas attribué automatiquement. |
| Synthétique Incinerator FTE | La capture de synthétique lourd disponible est identifiée comme Heavy ; elle ne permet pas de fabriquer une variante Incinerator certifiée. |

Le [journal officiel FTE](https://www.aliensfireteamelite.com/en/releasenotes/) a été relu pour le Crusher. Les échecs d’accès aux autres pages et les images hors sujet sont conservés dans les audits. Les cinq résultats sont `deferred_reference_gap`, `attempted: false`, `path: null`.

La recherche a aussi porté sur le dépôt central `darknigthmare/alien_base`, au commit `b7aad70211333c4d71859cd3adf5756eae706e8f`, arbre `79f02271ade1ed1c117e49882fd7e83c1f65a558`. Les quatre manifestes visuels couvrent les **663 chemins d’images** de l’arbre complet de 2 099 entrées. Ce contrôle documentaire des attributions n’est pas une inspection visuelle des 663 images. Il ne révèle aucune référence finale admissible supplémentaire pour les cinq cibles. Le [rapport central](../art/v153/alien-base-reference-audit.json) conserve les pins et les exclusions.

## Catalogue et vérification

Le catalogue passe à **184 entrées, 173 chemins distincts et 162 sujets**, avec **751 PNG** sous `assets`. Les 184 entrées ont une destination documentée : 177 sont admissibles au renderer sous leurs conditions de projection et de chargement, six servent à l’inspection et une au briefing. L’[audit courant](../art/v153/runtime-audit-current.json) vérifie chaque chemin et chaque destination.

**23 des 91 ennemis runtime disposent maintenant d’une vue de trois quarts utilisable.** Les 68 autres vues, les directions supplémentaires, les cycles complets et la profondeur des décors restent à produire. Deux nouvelles poses d’identités existantes ne sont pas comptées comme deux nouvelles castes.

Le [manifeste](../../data/individual-sprites-v153.json), le [journal de génération](../../data/generation-individual-sprites-v153.json) et la [réconciliation](../../data/art-runtime-reconciliation.v153.json) relient les prompts exacts, les entrées réellement fournies, les sources et les empreintes. Les photographies sources restent hors du dépôt. Les historiques V145–V152 sont fixés et vérifiés.

La suite complète exécute **1 768 tests Node sur 186 fichiers**, sans échec, annulation ni test ignoré. Les 22 tests ciblés incluent l’utilisation du PNG par le renderer réel, l’ancrage, la compensation de perspective, le miroir autorisé du Joe, le secours Ouest d’Ash et la conservation des identités dans la sauvegarde. Les 27 cas du contrat contrôlent notamment l’absence d’export et de tentative pour les cinq lacunes. Les **12 validateurs Python concernés** passent : bible, expansion, neuf lots individuels et inventaire complet.

La construction web et les six pages autonomes réussissent. Huit comparaisons SHA-256 vérifient les deux nouveaux PNG dans le web et les bundles Survie, Expédition et galerie individuelle. La galerie autonome couvre les 184 entrées et **220 destinations**, dont les trois liens des nouvelles poses ; projection choisie, noms de pages et verrou de progression restent corrects. Le [rapport de validation](../art/v153/validation-summary.json) rassemble les résultats réels, les validateurs Python et le contrôle de navigation du bundle.

Les planches [projections et appuis](../art/v153/projection-creatures.png), [scène Expédition](../art/v153/projection-world.png) et [galerie](../art/v153/gallery-oblique.png) utilisent les vrais modules dans Canvas natif. La galerie est exercée à 620 et 350 pixels de largeur, jusqu’au zoom demandé de 6, avec adaptation de cadrage. La [revue artistique](../art/v153/independent-art-review.json) et la [revue du code](../art/v153/code-review.json) précisent leur portée.

Ces contrôles ne constituent pas une partie jouée dans un navigateur ou sur téléphone. Aucune mesure de performance nouvelle, certification de fidélité métrique 1:1, animation complète, fusion ou mise à jour du site public n’est revendiquée par ce chapitre.
