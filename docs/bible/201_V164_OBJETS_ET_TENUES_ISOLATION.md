# V1.64 — Objets interactifs et tenues d’Isolation

## Périmètre du lot

La V164 retient **neuf PNG originaux après neuf appels réels** à `image_gen`, sans refus, échec technique ou image écartée. Quatre vues décrivent les états de deux objets ORI déjà présents dans les missions ; cinq vues complètent deux rôles existants d’*Alien: Isolation*. Les octets de chaque sortie sont conservés sans nettoyage, recadrage ou retouche locale. Le [journal](../../data/generation-individual-sprites-v164.json) conserve les prompts exacts, l’ordre des références, la filiation des états et les empreintes des retours outils.

Le lot part du commit V163 `eb86d7f5a494b55cf3ef288bfe9c80b32eb58b48`. Le [manifeste](../../data/individual-sprites-v164.json) distingue les neuf exports des quatre sujets. Le relais et la caisse deviennent deux sujets du catalogue individuel ; ils correspondent aux entités `colony_relay` et `archive_case` de V113, sans nouvelle entité de simulation. Le Joe et le Marshal gardent leurs identités, statistiques et conditions d’apparition. L’[atelier V164](../../prototype/galerie-individuels.html?lot=164) expose chaque état et chaque vue retenus.

L’[audit courant](../art/v164/runtime-audit-current.json) compte **234 entrées, 221 fichiers de catalogue distincts et 172 sujets**. Le [rapprochement des assets](../../data/art-runtime-reconciliation.v164.json) atteint **799 PNG**. Les 226 entrées admissibles au rendu, 7 réservées à l’inspection et 1 de briefing restent distinguées. Il existe 233 entrées avec destination, sans garantie de rencontre immédiate. La couverture individuelle trois quarts atteint **38 identités d’ennemis sur 94**, laissant **56 manques** ; ce compte porte sur le catalogue individuel et ne remplace pas celui des anciens rendus dédiés.

Le statut demeure `GENERATED_REVIEW_PENDING`, avec `artisticallyApproved:false` et `completeAnimationCycle:false`. La sélection pour intégration apporte des images vérifiées et des limites explicites ; elle ne certifie ni une reproduction 1:1, ni une animation complète.

## Objets ORI : continuité des formes et états réels

| Sujet individuel | Entité V113 conservée | États dessinés | Missions déclarées |
| --- | --- | --- | --- |
| `prop_colony_relay` | `colony_relay` | `standby`, `online` | Extraction, Archives, Patrouille du hangar |
| `prop_archive_case` | `archive_case` | `sealed`, `open` | Extraction, Archives |

Les quatre [sources V113](../../data/hangar-props.v113.json) ont été inspectées avant génération. Les masters sont `masters/hangar_v113/relay.png` et `masters/hangar_v113/archive_case.png`. Leur fonction générale appartient au contexte industriel de la colonie ; leurs boîtiers et dimensions sont des créations ORI. Les nouvelles vues n’en font pas des accessoires de film mesurés. Les sources anciennes, leurs masters et leur manifeste restent épinglés dans les [empreintes historiques](../art/v164/historical-pins.json).

Le relais conserve son capot boulonné, le CRT arrondi à trois traces en escalier, le voyant rond et le clavier de trois colonnes sur quatre rangées. L’état actif dérive directement du nouveau dessin en veille, avec une émission verte. La caisse garde ses bandes bleues, renforts, loquets et charnières ; son état ouvert dérive de la vue scellée et révèle ses logements de mousse. La [revue indépendante](../art/v164/independent-prop-art-review.json) relève de petites différences de contour et de texture entre états. Aucune géométrie complète identique au pixel près n’est revendiquée.

| Export | Dimensions | Bornes alpha ≥ 32, exclusives | Ancre source | Largeur du canevas dessiné | Hauteur utile |
| --- | --- | --- | --- | ---: | ---: |
| Relais veille | 1254 × 1254 | `[56,143,1193,1111]` | `[630,1010]` | 45,2190 px | 34,9059 px |
| Relais actif | 1254 × 1254 | `[54,141,1195,1111]` | `[630,1010]` | 45,2190 px | 34,9780 px |
| Caisse scellée | 1254 × 1254 | `[159,578,1093,1190]` | `[625,1040]` | 52,3619 px | 25,5546 px |
| Caisse ouverte | 1254 × 1254 | `[159,44,1079,1210]` | `[625,1024.5]` | 52,3619 px | 48,6874 px |

Les largeurs visées pour l’emprise utile sont 41 px pour le relais et 39 px pour la caisse scellée. Une seule échelle est utilisée dans chaque paire ; la hauteur du couvercle ouvert reste donc plus grande. Le centre de pose vient d’une estimation 2D de la coque et de sa profondeur visible. Les loquets pendants de la caisse ouverte ne servent pas d’appui. Son ancre est remontée de 15,5 pixels source, ce qui aligne les contacts avant de coque à **±0,0209 px de jeu** dans les scènes natives, avec une tolérance de preuve de 0,1 px. Cette précision décrit l’application numérique de repères estimés, sans prétendre à une mesure 3D de cet objet.

### Raccordement au rendu

Les IDs comportent le sujet et l’état : `__three_quarter_standby`, `__three_quarter_online`, `__three_quarter_sealed`, `__three_quarter_open`. Le contrat utilise `runtimeUse:authored_interactive_prop_state`, `projectionDefault:false`, `facing:south`, `mirrorSafe:false` et `directionCoverage:[south_authored]`. Les images sont prévues pour leur scène fixe. Elles n’ajoutent aucun faux alias dorsal au catalogue individuel ; la vue du dessus continue d’utiliser les sources V113.

Le [helper d’objets](../../prototype/interactive-prop-art-v164.mjs) vérifie identité, état, dimensions, bornes alpha, ancre et largeur avant d’accepter une vue prête. Les fonctions [drawRelay et drawArchive](../../prototype/hangar-art.mjs) lisent toujours `terminal.activated` et `cache.claimed`. Le nouveau corps entre dans la file de profondeur de `view.mjs` avec les acteurs, conserve ses proportions et compense l’écrasement du sol. Une image absente, en cours de chargement, en erreur ou invalide conserve le dessin V113. Les règles de jeu, les collisions, la sauvegarde et le générateur aléatoire ne sont pas modifiés par l’affichage.

Le texte BALISE est dessiné droit après les corps, avec son fond terminé huit pixels au-dessus de la silhouette du relais. La [preuve native](../art/v164/interactive-props-runtime-review.json) montre dix vues des trois missions, cinq transitions réalisées avec les vraies fonctions d’interaction et vingt parités de pixels exactes avec V163 pour la vue du dessus et les secours. Les planches [Extraction](../art/v164/interactive-props-extract.png), [Archives](../art/v164/interactive-props-salvage.png) et [Patrouille](../art/v164/interactive-props-hangar_patrol.png) ont été inspectées.

Une limite reste visible dans la scène de stress : BALISE peut croiser le torse d’un acteur placé immédiatement derrière le relais. Le texte reste lisible et séparé du prop ; aucun déplacement dynamique du libellé n’est introduit dans ce lot.

## Working Joe de protection et Marshal

| Rôle existant | Exports ajoutés | Source de continuité | Apparition réellement déclarée |
| --- | --- | --- | --- |
| `fr_joe_hazard` | Trois quarts est et ouest, vue du dessus révisée | G14 — *Alien: Isolation* | Archives seulement, dès 300 s |
| `fr_seegson_marshal` | Trois quarts est et ouest | G14 — *Alien: Isolation* | Archives seulement, après 45 s |

Ces deux rôles n’appartiennent pas à la horde du contrat Sévastopol. Le [contrôle de routes](../art/v164/character-routes-baseline.json) et le [routeur de présence](../../prototype/individual-sprite-missions-v151.mjs) conservent leurs conditions réelles. Un lien de galerie ouvre le contrat avec la caméra choisie ; il ne garantit pas une rencontre au lancement. Le Joe garde son rayon de 11 et son rôle de brute synthétique ; le Marshal garde son rayon de 10 et son rôle humain à distance.

### Références inspectées et écarts de source

La [page officielle SEGA](https://alienisolation.sega.jp/story.html) fournit l’image du costume final de Waits utilisée pour le Marshal : veste sombre, chemise et cravate, insignes, casquette et arme. Les captures 061 et 066 consultées dans la [galerie AVP Galaxy](https://www.avpgalaxy.net/games/alien-isolation/gallery/screenshots/) sont des images de promotion réhébergées par un site secondaire ; elles restent distinctes de la source primaire SEGA. Le rôle du jeu demeure un Marshal générique, sans nouvelle identité de Waits ni certification du visage d’un acteur.

Les captures HazmatWJ1 et HazmatWJ2 de la [page Working Joe](https://alienisolation.fandom.com/wiki/Working_Joe) documentent la combinaison orange, la capuche couvrant le crâne, le joint sombre du visage, les gants et les deux raccords asymétriques. Ce sont des captures du jeu hébergées par une archive communautaire ; l’auteur initial et un timecode de capture ne sont pas établis. La planche du [créateur Jack Perry](https://sinhouse.artstation.com/projects/zlvVD) est une référence primaire pour le visage et les matériaux du Joe standard, pas une preuve du costume Hazard. Les bottes et certaines zones du dos restent reconstruites sobrement faute de vues complètes.

La [revue artistique indépendante des cinq vues ennemies](../art/v164/independent-enemy-art-review.json) confirme la capuche du Joe, la position anatomique opposée des raccords de combinaison, les insignes du Marshal et la prise droitière sur le flanc ouest. Elle accepte les placements techniques tout en maintenant les réserves sur les bottes, le dos et les détails fins reconstruits.

La [provenance](../art/v164/reference-provenance.json) conserve les URLs, empreintes et rôles exacts des références effectivement données aux appels. Les images tierces restent hors du dépôt. Le [rapport de sélection des candidats](../art/v164/character-source-audit.json) conserve également les autres pistes examinées ; le PMC n’est pas retenu dans V164.

Le [screening](../art/v164/source-screening.json) relit 25 sources locales et leurs empreintes, examine les aliases des quatre sujets et maintient les 60 sujets historiquement refusés. Les mentions de report du Joe en V152, V153 et V159 signalent une lacune de référence à l’époque, sans appel de génération refusé. Aucun refus n’est réécrit en réussite et aucune nouvelle interrogation distante du registre central n’est revendiquée.

### Vues et échelles

Les deux vues est portent `__three_quarter` avec `runtimeUse:original_character_view`. Les vues ouest portent `__three_quarter_west`, avec `runtimeUse:authored_character_direction` et `projectionDefault:false`. Chaque flanc possède son propre PNG et ses repères mesurés ; `mirrorSafe:false` interdit le retournement qui déplacerait les accessoires anatomiques. Les côtés sans dessin prêt gardent le secours tactique.

La cible de hauteur utile des quatre flancs est **62,9282 px de jeu**, comme les personnages de comparaison déjà intégrés. Les largeurs du canevas sont calculées depuis les dimensions natives et les bornes alpha ; le ratio original est conservé. Cette harmonisation rend les rôles lisibles à l’échelle de jeu sans déclarer une taille canonique en mètres. L’élévation de 35° est une consigne de caméra, pas une calibration optique de l’image générée.

Les [repères approuvés pour l’intégration](../art/v164/enemy-placements.json) conservent les contacts de semelles et leur tolérance visuelle de 15 pixels source. Les ancres des flancs sont les moyennes de leurs deux contacts, sans forcer une ancre commune entre dessins.

| Export ennemi | Dimensions | Ancre source | Largeur du canevas dessiné | Échelle relative au rayon |
| --- | --- | --- | ---: | ---: |
| Joe est | 1024 × 1536 | `[481.25,1496]` | 43,8059 px | 3,98236 × 11 |
| Joe ouest | 1024 × 1536 | `[491.5,1492.5]` | 43,7168 px | 3,97425 × 11 |
| Marshal est | 1216 × 1293 | `[551.25,1252]` | 61,1188 px | 6,11188 × 10 |
| Marshal ouest | 1216 × 1294 | `[634.25,1251.5]` | 60,5865 px | 6,05865 × 10 |
| Joe dorsal révisé | 1254 × 1254 | `[627,627]` | 51,6522 px | 4,69565 × 11 |

Le dorsal garde un pivot central et une largeur utile historique de **36 px**. Sa nouvelle pose occupe **38,3066 px** en hauteur utile, contre 25,5263 px pour le dessin précédent : l’attitude est plus écartée, sans étirement anisotrope ni changement des collisions. Ce changement de silhouette est documenté séparément de l’harmonisation des vues obliques.

`fr_joe_hazard__topdown_revised` déclare explicitement `supersedesView:fr_joe_hazard`. Il corrige la capuche et retire les accessoires du dorsal V145 que les nouvelles références n’établissent pas. L’ancien ID et son PNG restent consultables ; seule la sélection dorsale courante utilise la nouvelle tenue. Le dessin vu du dessus est orienté vers l’est et tourne dans son plan. Le champ `directionCoverage:[east_authored]` ne revendique pas huit vues dessinées.

Les neuf silhouettes utiles à alpha ≥ 32 restent dans leur canevas, même lorsque la marge demandée de 8 % n’est pas atteinte. Les deux Joe obliques ont un maximum d’alpha de 254, conservé tel quel. Les sondes de fond extérieur sont à 0–1 ; les faibles traces alpha et les RGB cachés ne sont pas décrits comme un fond opaque. Aucun filtre local n’est appliqué.

## Validation et limites

Les contrôles V164 relient les images originales, leur filiation, leurs états, les changements de sélection et les destinations réelles. Le validateur historique V163 reste en CI ; seul l’audit courant se déplace vers V164. Les 119 empreintes historiques restent contrôlées. Les vérifications de packaging utilisent des lectures bornées des images et de l’importmap ; l’écriture progressive des pages autonomes, introduite et comparée octet par octet en V163, reste en place.

Les trois tests d’addendum passent, ainsi que l’audit de routes et de rendus : dix dessins d’objets, cinq interactions réelles et quatre flancs ennemis observés dans leurs renderers. Les [contrôles de galerie](../art/v164/gallery-dom-checks.json) passent dix-huit cas à 620 et 350 pixels, deux allers-retours entre les caméras ennemies, les états explicites des objets et l’inspection de l’ancien Joe. Les [planches large](../art/v164/gallery-oblique.png) et [étroite](../art/v164/gallery-oblique-narrow.png) ont été inspectées ; les [observations](../art/v164/gallery-visual-review.json) rappellent que le zoom s’adapte à chaque silhouette. Ces planches ne sont donc pas une comparaison à échelle uniforme, ni une validation CSS sur téléphone.

La [suite Node complète](../art/v164/node-validation.json) passe **1 921 tests sur 219 fichiers**, sans échec, annulation, test ignoré ou à faire. Les empreintes des modules prototype avant et après sont identiques. Les [23 validations Python locales](../art/v164/python-validation.json) passent : bible, expansion, validateurs individuels V145 à V164 et inventaire hatchery. Les deux revues d’origine, les [neuf comparaisons des PNG et prompts contre les retours outils](../art/v164/source-output-verification.json) et les contrôles d’ancrage restent séparés de ces tests de code.

La [construction](../art/v164/build-validation.json) produit un build web et **six pages autonomes complètes**, pour 1 658 591 247 octets autonomes au total. Elle compare **36 empreintes PNG** : les neuf fichiers dans le web, puis les mêmes neuf images dans chacun des autonomes jeu, expédition et galerie individuelle. Les **neuf modules web** contrôlés sont identiques aux sources finales. Aucune nouvelle comparaison avec l’ancien writer n’est prétendue ; sa preuve V163 reste historique.

La [navigation empaquetée](../art/v164/navigation-bundled.json) exécute les modules réellement incorporés et vérifie **279 destinations** : **264 historiques conservées** et **15 routes ajoutées** aux neuf nouvelles vues. Les paramètres de caméra, accès et mission restent cohérents. La lecture par blocs décode seulement **913 969 octets** d’ancres et d’importmap dans la galerie de 300 960 031 octets. Ces résultats démontrent le packaging et les liens ; ils ne constituent pas une session de navigateur ou une mesure de fluidité du jeu.

La [preuve native des ennemis](../art/v164/enemy-runtime-review.json) comporte **deux scènes Archives**, est et ouest, avec quatre ennemis placés sur des cellules praticables autour du médecin et du poste à leurs positions natives. Le tick est préparé à 300 secondes, sans dérouler une partie jusqu’à ce seuil ; les pools et leurs horaires sont contrôlés séparément. Les [planches est](../art/v164/enemy-salvage-east.png), [ouest](../art/v164/enemy-salvage-west.png) et [poses](../art/v164/enemy-pose-review.png) ont été inspectées. L’ordre arrière → PNJ → avant → indications, la hauteur utile commune et l’absence de miroir sont visibles et enregistrés.

Les **16 comparaisons de pixels ennemis** sont exactement identiques aux chemins V163 épinglés pour les secours, le dorsal Marshal et l’inspection directe du Joe historique. Le dorsal Joe courant est intentionnellement différent ; sa largeur utile de 36 px et son rayon de collision 11 restent contrôlés. Cette comparaison porte sur les renderers, sélecteurs et cas nommés, sans reconstruire toute l’application historique. Avec les props, le lot possède **12 scènes natives préparées et 36 parités nommées**, ainsi que six tests ennemis, sept tests props et trois tests d’addendum compris dans la suite complète.

La validation artistique finale, les animations, les côtés supplémentaires, les détails de costume non photographiés, le contrôle dans un navigateur humain et les mesures de cadence sur appareils physiques restent ouverts. La livraison suit la branche de travail de la PR #121 ; elle n’atteste pas une mise à jour du site public.
