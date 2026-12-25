# 202 — V1.65 : coffres, soins et escouades en trois quarts

## Livraison et portée

Le lot ajoute **dix PNG originaux** : quatre états de deux objets ORI déjà jouables, puis six vues de deux ennemis existants. Le coffre d’évolution et la mallette de terrain gagnent chacun une vue fermée et ouverte. Le cultiste de Léthé au contact et le PMC léger Weyland-Yutani reçoivent chacun deux flancs trois quarts dessinés séparément et un dorsal corrigé. Les octets des sorties retenues sont conservés sans nettoyage, recadrage ni retouche locale.

La base est le commit V164 `607a8c64649855f79eeccdd66ef9d6f4439d8c60`, arbre `06ddf63e4aa9d494b781b69dead4deeae670a237`. Le [manifeste](../../data/individual-sprites-v165.json), le [registre compilé](../../prototype/individual-sprite-registry-v165.mjs) et l’[atelier V165](../../prototype/galerie-individuels.html?lot=165) distinguent les dix vues des quatre sujets. Les deux nouveaux sujets du catalogue sont des objets déjà présents dans le jeu ; aucune entité de simulation, statistique, collision ou règle d’apparition n’est ajoutée.

Le [journal de génération](../../data/generation-individual-sprites-v165.json) conserve **quatorze appels exécutés, quatorze sorties, dix images retenues et quatre écartées**, sans refus de service ni échec technique. Les requêtes préparées puis annulées avant tout appel ne sont pas comptées. Le [contrôle indépendant des retours outils](../art/v165/source-output-verification.json) vérifie les quatorze PNG, les prompts exacts et **35 références ordonnées** ; les dix fichiers du dépôt correspondent aux sorties originales sélectionnées.

L’[audit courant](../art/v165/runtime-audit-current.json) compte **244 entrées, 231 fichiers distincts et 174 sujets**. Le [rapprochement des assets](../../data/art-runtime-reconciliation.v165.json) atteint **809 PNG**. Les 236 entrées admissibles au rendu, 7 réservées à l’inspection et 1 de briefing restent distinguées ; 243 entrées possèdent une destination. La couverture individuelle trois quarts atteint **40 identités d’ennemis sur 94**, laissant **54 manques**. Ce dénominateur concerne le catalogue individuel et ne remplace pas l’inventaire des anciens rendus dédiés.

Les dix vues restent `GENERATED_REVIEW_PENDING`, avec `artisticallyApproved:false` et `completeAnimationCycle:false`. Leur sélection technique et leurs preuves de rendu ne certifient ni une reproduction 1:1, ni une animation complète.

## Deux objets ORI et leurs vrais états

| Sujet individuel | Source existante | Vue fermée | Vue ouverte | Accès proposé dans l’atelier |
| --- | --- | --- | --- | --- |
| `prop_evolution_chest` | Coffre `evolution_chest`, V113 | Membre de `s.chests`, y compris après annulation d’un choix | `pendingChest` réel pendant l’état `upgrade` | Extraction, Archives, Survie ; après un drop d’élite ou de boss |
| `prop_field_case` | Mallette V120, dessins `closed` et `open` | Posée depuis moins de 18 ticks, ou réserve épuisée | Posée depuis au moins 18 ticks, avec réserve positive | Extraction, Archives, Survie ; déploiement par H ou l’action médicale |

### Références et identité

Le coffre reprend le [dessin V113](../../assets/environment/colony_hangar/v113/evolution_chest.png) : coque olive, deux bandes ocre, deux renforts longitudinaux, quatre protections métalliques de coin et deux loquets avant. Le master `masters/hangar_v113/archive_case.png` n’est utilisé pour l’état ouvert que comme référence de charnières et d’intérieur à mousse. Ses bandes bleues n’appartiennent pas à l’identité du coffre d’évolution. Les deux évidements restent vides ; aucune récompense physique supplémentaire n’est inventée dans l’image.

La mallette suit les [sources V120](../../data/field-case.v120.json) et leur master `masters/v120/field-case/states.webp` : coque basse olive, bande bleue, croix claire, poignée avant noire et deux loquets. L’état ouvert conserve le tube cyan dans le couvercle, les bandages et les sachets de l’intérieur existant. La réserve demeure numérique ; les consommables peints ne disparaissent pas un à un. Les dessins, masters, métadonnées et le script d’export V120 sont conservés dans les [empreintes historiques](../art/v165/historical-pins.json).

Ces deux objets sont des créations ORI du projet. Les références ne sont pas des accessoires de film mesurés. L’élévation demandée à 35° guide le dessin ; elle ne constitue pas une calibration optique de la sortie.

### Taille, appuis et écarts de perspective

Les [placements approuvés](../art/v165/prop-placements.json) utilisent des repères de coque. Les loquets pendants et la poignée ne définissent pas seuls le point de pose. Les ancres sont des estimations 2D de l’emprise visible et de sa profondeur, distinctes d’une mesure métrique de l’objet. La [revue artistique des quatre props](../art/v165/independent-prop-art-review.json) consigne les observations, les limites et l’acceptation technique ; son auteur a aussi intégré leur renderer, ce qui est déclaré dans le rapport. La [relecture indépendante du runtime](../art/v165/runtime-independent-review.json) et le [contrôle visuel final](../art/v165/root-final-visual-review.json) complètent cette revue.

| Export | Dimensions | Bornes alpha ≥ 32, exclusives | Ancre source | Largeur du canevas dessiné | Hauteur utile |
| --- | --- | --- | --- | ---: | ---: |
| Coffre fermé | 1254 × 1254 | `[120,216,1145,1027]` | `[600,822]` | 44,0429 px | 28,4839 px |
| Coffre ouvert | 1254 × 1254 | `[151,62,1100,1156]` | `[584.1549,968.5211]` | 47,0233 px | 41,0235 px |
| Mallette fermée | 1536 × 1024 | `[92,139,1453,867]` | `[727.5,626]` | 37,2432 px | 17,6517 px |
| Mallette ouverte | 1536 × 1024 | `[220,31,1321,947]` | `[694.375,762.25]` | 43,8155 px | 26,1296 px |

Les largeurs utiles de départ sont **36 px** pour le coffre fermé et **33 px** pour la mallette fermée. Les dessins ouverts ont des coques plus petites dans leur canevas. Leur échelle uniforme est donc multipliée respectivement par **1,067669** et **1,176471** pour retrouver la largeur entre les contacts de coque. Le ratio propre de chaque PNG reste intact ; aucun étirement séparé de la hauteur ou de la largeur n’est appliqué.

Après recalage, les contacts avant diffèrent de **±0,1371 px de jeu** pour le coffre et de **±0,9813 px** pour la mallette. La mallette ouverte conserve un léger écart de perspective par rapport à la fermée ; les deux corps ne sont pas déclarés identiques au pixel près. Ces résidus sont acceptés pour l’intégration et visibles dans la [planche des paires](../art/v165/placement-pairs.png). Les chiffres décrivent l’application numérique de repères estimés, pas une précision 3D certifiée.

### Corps, sol, indications et choix de récompense

Le [helper V165](../../prototype/interactive-prop-art-v165.mjs) exige un ID, un sujet, un état, une catégorie, des dimensions, des bornes alpha, une ancre et une largeur cohérents avant d’accepter une image prête. Le contrat utilise `runtimeUse:authored_interactive_prop_state`, `projectionDefault:false`, `facing:south`, `mirrorSafe:false` et `directionCoverage:[south_authored]`. Les vues fixes sont choisies par leur état ; elles n’ajoutent aucun faux défaut générique trois quarts ou dorsal.

Dans [drawEvolutionChest](../../prototype/hangar-art.mjs) et [drawFieldCase](../../prototype/field-case.mjs), le nouveau corps entre dans la file de profondeur des acteurs et compense l’écrasement du sol. Le cercle de portée des soins reste dans la passe du sol et conserve sa projection en ellipse. Le label BOSS et la jauge de soins sont dessinés droits, hors de la silhouette utile. Le rendu ne modifie ni la sauvegarde ni le générateur aléatoire.

Ouvrir un coffre retire immédiatement son entrée de `s.chests`. Si une récompense est accordée sans choix, le coffre disparaît : aucune carcasse ouverte persistante n’est ajoutée. Si une décision est nécessaire, le vrai `pendingChest` fournit la position du corps ouvert en trois quarts. Annuler replace le même coffre fermé. La fenêtre opaque de récompense pouvant masquer le corps au sol, un petit aperçu non interactif de la vue ouverte est ajouté dans son en-tête. Il exige un vrai choix de coffre et une ressource prête, se masque après annulation ou récompense, et n’apparaît pas pour un simple choix de niveau. Cet aperçu d’interface est distinct du corps au sol et ne change pas les boutons ni les règles de récompense.

La mallette portée n’a aucun corps au sol. Après déploiement, son ouverture suit le seuil existant de 18 ticks et sa réserve réelle. Les soins consomment toujours jusqu’à quatre unités après 60 ticks continus de traitement, selon la santé manquante. Une mallette épuisée se ferme au sol ; la reprendre conserve sa réserve. Le lot conserve également ses usages préexistants dans les Survies Derelict, APC, Infini, la Chasse LV-426 et les six Survies de films ; les trois liens de galerie sont des accès de découverte, pas une liste exhaustive de ces usages.

La vue zénithale et les ressources absentes, en chargement, en erreur ou invalides gardent les dessins V113/V120. Le corps d’un coffre ouvert n’existait pas dans ces anciens chemins ; son secours reste donc l’absence de ce corps, sans fabriquer une vue fermée au moment du choix. L’aperçu dépend lui aussi de la disponibilité de l’image ouverte.

## Cultiste de Léthé et PMC léger

| Sujet | Source de continuité | Rôle préservé | Rayon | Apparition réellement déclarée |
| --- | --- | --- | ---: | --- |
| `fr_lethe_cultist` | G23 — *Aliens: Dark Descent* | Assaut au contact, `chaser` | 9 | Archives, escouades aléatoires après 45 s |
| `fr_wy_pmc` | G13 — *Aliens: Colonial Marines* | Tir cinétique, rafale de trois | 10 | Archives, escouades aléatoires après 45 s |
| `fr_dd_cultist`, inchangé | G23 — *Aliens: Dark Descent* | Rôle séparé à distance | 9 | Archives, pool distinct dès 300 s |

Les deux sujets du lot conservent leurs statistiques, leur rayon et leurs conditions de tirage. Ils ne sont pas ajoutés à une horde de film. Un lien de galerie ouvre les Archives avec la caméra choisie ; il ne garantit pas une rencontre au lancement. Le [routeur de présence](../../prototype/individual-sprite-missions-v151.mjs) lit les escouades existantes.

Le dorsal V145 de `fr_lethe_cultist` partageait le PNG de `fr_dd_cultist` par `reuseOf`. Ce lien historique reste consultable, mais les nouveaux dessins appartiennent uniquement au rôle de contact. Le PNG partagé et l’ID du rôle à distance ne sont pas remplacés ; son seuil de 300 secondes et sa sélection dorsale restent inchangés. Cette séparation évite de présenter la pioche comme une nouvelle preuve visuelle du tir à distance de l’autre rôle.

### Références inspectées et limites de fidélité

La [revue des références](../art/v165/character-reference-review.json) consigne **17 images inspectées**, leurs URLs, empreintes, attributions, usages possibles et exclusions. Le [portfolio de Raymond Sebastien](https://sebray.artstation.com/projects/JvgEP0) est une source primaire pour les concepts humains de Darwin Era. Le visuel `cultist.jpg` du [guide AVP Galaxy](https://www.avpgalaxy.net/games/aliens-dark-descent/enemies/) montre le costume final de face/trois quarts ; il est hébergé par une source secondaire et son auteur de capture n’est pas établi. Le concept Guardian V01 trop mutant est explicitement exclu.

Le cultiste conserve calot brun, lunettes rondes, T-shirt olive, vêtements de mineur, deux ceintures, poche sur la hanche droite anatomique, bande claire sur la cuisse gauche et pioche à manche noir et jaune. Les concepts complètent la famille de formes et les traits du visage ; ils n’autorisent pas à transférer les armes d’une autre variante. Aucun dos final complet n’est disponible.

Pour le PMC, les captures de jeu `PMCM39ACMSI`, `SidePMCM39ACMSI` et `PMCsM39sSI`, consultées dans la [galerie Xenopedia](https://avp.fandom.com/wiki/Weyland-Yutani_PMC), documentent la casquette claire sur cagoule, l’écharpe orange, l’armure grise segmentée, les avant-bras découverts, les poches et l’arme compacte. La planche de production WY GRUNT `ACMPMC4` est une aide de construction hébergée secondairement ; elle ne remplace pas la couleur de casquette établie par les captures finales. Les sources d’autres variantes ou d’autres œuvres restent exclues.

Le PMC garde sa lampe d’identification rouge à l’épaule gauche anatomique et sa prise droitière, avec la main gauche au support avant. Le revers des tenues, les semelles et certains petits détails restent des reconstructions documentées. La [revue des six vues ennemies](../art/v165/independent-enemy-art-review.json) accepte les poses et les accessoires dans ce périmètre, sans certification artistique globale. La [provenance des appels](../art/v165/reference-provenance.json) distingue les références réellement jointes, les anciennes sources du jeu et les images générées utilisées pour leurs dérivées. Aucune image tierce de recherche n’est copiée dans le dépôt.

### Flancs, dorsaux et échelles

Les vues est portent `__three_quarter` et `runtimeUse:original_character_view`. Les vues ouest portent `__three_quarter_west`, avec `runtimeUse:authored_character_direction` et `projectionDefault:false`. Chaque flanc a son fichier et ses propres appuis ; `mirrorSafe:false` interdit de retourner les accessoires anatomiques. Les directions sans fichier prêt conservent le secours tactique.

Les quatre flancs sont harmonisés à **62,9282 px de hauteur utile**, sur la référence de présentation V160. Les [placements ennemis approuvés](../art/v165/enemy-placements.json) utilisent les contacts mesurés des semelles et leurs tolérances visuelles. Les largeurs sont calculées à partir des dimensions natives et des bornes alpha, sans déformation. Cette harmonisation ne prétend pas attribuer une taille canonique en mètres.

| Export | Dimensions | Ancre source | Largeur du canevas dessiné | Facteur appliqué au rayon |
| --- | --- | --- | ---: | ---: |
| Léthé est | 1045 × 1505 | `[436.25,1435.5]` | 45,3517 px | 5,03908 × 9 |
| Léthé ouest | 1045 × 1505 | `[607.25,1434]` | 45,1338 px | 5,01487 × 9 |
| Léthé dorsal révisé | 1536 × 1024 | `[768,512]` | 40,5711 px | 4,50790 × 9 |
| PMC est | 1024 × 1536 | `[455.75,1451.5]` | 44,4710 px | 4,44710 × 10 |
| PMC ouest | 1024 × 1536 | `[530.5,1480.5]` | 43,6871 px | 4,36871 × 10 |
| PMC dorsal révisé | 1536 × 1024 | `[768,512]` | 50,7844 px | 5,07844 × 10 |

Les dorsaux déclarent explicitement `supersedesView` sur leur sujet exact et gardent un pivot central. Ils préservent les largeurs utiles du rendu historique : **30,4019 px pour Léthé** et **35,3110 px pour le PMC**, calculées avec le rayon réel et l’ancien facteur de rendu. Leurs nouvelles hauteurs utiles sont respectivement **20,3648 px** et **20,1352 px**. Les collisions restent indépendantes de ces silhouettes.

Le dessin dorsal orienté vers l’est tourne dans son plan. Le contrat `directionCoverage:[east_authored]` ne revendique pas huit vues dessinées. Les IDs et PNG précédents restent disponibles à l’inspection ; seule la sélection courante des deux sujets utilise leur dorsal révisé.

## Sélection, alpha et refus historiques

La première mallette fermée est remplacée par une correction reçue. Le jugement initial sur son aperçu RGB ne suffit pas à conclure à un halo opaque ; la sortie corrigée est retenue après sondes et [composition native de l’alpha](../art/v165/medical-alpha-native-probe.json). Les couleurs cachées de pixels à alpha 0–1 sont distinguées du fond effectivement visible.

Trois premières vues ouest sont écartées : le premier Léthé inverse poche, bande, marquage et mains ; sa première correction rétablit les accessoires mais garde une prise inversée ; le premier PMC ouest inverse aussi les rôles des mains. Les corrections finales ciblent la prise et conservent l’anatomie des accessoires. Ces quatre non-sélections au total sont des décisions de QA, sans refus du service ni échec de génération. Le [rapport de sélection](../art/v165/selection-review.json) conserve leurs empreintes et leurs motifs.

Les dix silhouettes à alpha ≥ 32 restent strictement à l’intérieur de leur canevas, même quand les marges demandées de 8 % ne sont pas atteintes. Plusieurs sorties ont un maximum d’alpha de 254 ; cette valeur est préservée et acceptée. Aucun filtre de nettoyage local ni miroir n’est appliqué aux PNG.

Le [screening V165](../art/v165/source-screening.json) vérifie **26 sources locales** et conserve **60 identités historiquement bloquées**. Il distingue le cultiste humain des castes xénomorphes refusées, le PMC humain G13 du soldat xénomorphe G13, et ce PMC du synthétique ORI dont la correction ouest avait été refusée. Le snapshot central reste v10 du 5 décembre 2026 ; aucun rafraîchissement distant n’est revendiqué. Les mentions d’anciens reports sans appel ne sont pas transformées en refus ou en réussite.

## Contrôles et preuves

Le validateur V165 relie les appels réels, leurs références ordonnées, les sorties sélectionnées, les mesures indépendantes, les dix chemins de packaging et **141 empreintes historiques**. Les manifestes et registres V145–V164 restent figés. Le workflow conserve la validation V164 comme contrôle historique ; son audit courant se déplace vers V165 après installation de Python 3.12 et Pillow 13.

Les trois tests d’addendum passent. L’[audit de routes et de rendus](../art/v165/runtime-audit-current.json) exécute **21 cas de corps d’objets, 27 transitions, trois aperçus de coffre en attente et les six vues ennemies**. Les coffres proviennent d’un chemin de mort d’élite réel dans une fixture contrôlée ; ouverture, annulation et récompense immédiate utilisent les fonctions du jeu. La mallette traverse déploiement, seuil 17/18 ticks, soin, épuisement et reprise. Ce contrôle enregistre les appels du renderer et l’invariance de sauvegarde ; ses images reposent sur les en-têtes PNG et ne constituent pas une preuve de pixels.

La [galerie native](../art/v165/gallery-dom-checks.json) passe **20 cas à 620 et 350 px**, les deux allers-retours entre caméras ennemies, les états explicites et l’inspection des anciens dorsaux. Les [planches large](../art/v165/gallery-oblique.png) et [étroite](../art/v165/gallery-oblique-narrow.png) ont été [inspectées](../art/v165/gallery-visual-review.json) : silhouettes complètes, outils et armes dans le cadre, couvercles entièrement visibles. Leur zoom s’adapte à chaque silhouette ; elles ne servent pas à comparer toutes les tailles à une échelle unique.

La [preuve native des ennemis](../art/v165/enemy-runtime-review.json) comprend deux scènes des Archives, est et ouest, sur le vrai terrain du seed 5 avec le médecin et le poste à leurs positions natives. Quatre ennemis sont placés sur des cellules praticables pour exercer les deux ordres de profondeur. Le tick est préparé à 60 secondes ; aucune partie jouée jusqu’à ce seuil n’est prétendue. Les [planches est](../art/v165/enemy-salvage-east.png), [ouest](../art/v165/enemy-salvage-west.png), [poses](../art/v165/enemy-pose-review.png) et [alpha](../art/v165/enemy-alpha-review.png) accompagnent **22 comparaisons de pixels** avec les chemins V164 épinglés. Les deux dorsaux courants sont intentionnellement différents ; l’inspection directe de leurs anciens fichiers, les secours et le rôle `fr_dd_cultist` restent couverts séparément.

La [preuve native des objets](../art/v165/interactive-props-runtime-review.json) comprend **12 scènes et 12 cas d’interaction** dans les vrais chemins de rendu d’Extraction, des Archives et de Survie, sur la graine 7. Les [planches Extraction](../art/v165/interactive-props-extract.png), [Archives](../art/v165/interactive-props-salvage.png) et [Survie](../art/v165/interactive-props-survival.png) montrent corps, profondeur, cercle de soins et indications. Un élite contrôlé est éliminé par le chemin normal pour produire le coffre ; les scènes préparent les positions, la santé et certains moments de réserve pour rendre les cas reproductibles. Elles ne représentent pas des parties humaines jouées intégralement.

Les **48 comparaisons de pixels** des objets couvrent les quatre états, les trois missions et quatre chemins historiques ou de secours : chargement, erreur, métadonnées invalides et image prête en vue zénithale. Elles sont toutes identiques aux chemins V164 épinglés. Avec les 22 comparaisons ennemies, le lot totalise **70 parités de pixels exactes et 14 scènes natives**. Les deux dorsaux remplacés intentionnellement ne sont pas déclarés identiques à leur prédécesseur.

L’[aperçu du choix de coffre](../art/v165/interactive-props-choice-preview.png) vérifie **cinq conditions** : image encore attendue, même coffre devenu prêt, ressource en erreur, annulation et choix de niveau sans coffre. Le contrôle réutilise le vrai helper et ses dimensions d’interface ; il ne constitue pas une capture de la fenêtre complète dans un navigateur. **Six compositions alpha** sur fonds alternés distinguent les pixels presque transparents d’un fond opaque ; le détail se trouve dans la [synthèse du runtime des objets](../art/v165/interactive-props-runtime-review.md). Les six planches props et les quatre planches ennemies ont été relues ; le contrôle final de coordination en inspecte séparément sept, sans défaut bloquant.

### Validation globale après gel

| Contrôle V165 exécuté | Résultat et preuve |
| --- | --- |
| Suite Node complète | [1 940 tests dans 222 fichiers](../art/v165/node-validation.json), tous réussis en 108,05 s ; zéro échec, annulation, saut ou test restant à faire |
| Validations Python | [24 contrôles réussis](../art/v165/python-validation.json) : bible, expansion, validateurs individuels V145–V165 et hatchery |
| Packaging | [Un build web et six pages autonomes complètes](../art/v165/build-validation.json), soit 1 769 562 551 octets pour les autonomes |
| Fidélité des exports | 40 vérifications SHA des dix PNG : web, jeu autonome, Expéditions et galerie individuelle ; dix modules web et deux sources d’interface vérifiés à l’identique |
| Navigation empaquetée | [297 destinations vérifiées](../art/v165/navigation-bundled.json) : les 279 historiques préservées et 18 nouvelles, soit douze accès pour les états d’objets et six pour les vues ennemies |

Les sources du prototype sont restées identiques avant et après Node et les builds, avec l’empreinte `85a8b971d582b099c54694c16eeb519122caab8cd24603be47ae7202f230d972`. Les dix PNG retenus, les métadonnées, les tests et les modules étaient gelés avant ces contrôles. Aucun résultat de suite complète, de build ou de navigation V164 n’est présenté comme un contrôle global V165.

Le writer autonome par flux introduit en V163 est conservé. Pour respecter le stockage disponible, le build web V165 a d’abord été vérifié intégralement ; seules ses copies temporaires d’assets ont ensuite été libérées. Les six HTML complets existaient simultanément lors du contrôle de navigation. Les vérifications utilisent des lectures bornées : pour la galerie individuelle de **323 147 366 octets**, **939 927 octets** d’ancres et d’importmap sont décodés, sans charger le document entier en Unicode. Le reçu web conserve les empreintes des fichiers vérifiés avant leur nettoyage. La suppression ultérieure des exports temporaires reproductibles ne touche ni les sources ni ces reçus. Aucune nouvelle comparaison avec l’ancien writer n’est revendiquée pour ce lot.

Le contrôle de navigation préserve la caméra, le profil d’accès et les paramètres des routes. L’entrée d’inspection Panther reste sans destination inventée. Il vérifie les vrais fichiers empaquetés au moment du contrôle, mais `browserValidated:false` demeure explicite : ni session humaine de navigateur, ni mesure sur téléphone, ni déploiement public ne sont déduits de ces tests.

La validation artistique finale, les animations, les directions supplémentaires, les détails de costume non photographiés, les essais humains dans un navigateur et les mesures de cadence sur appareils physiques restent ouverts. La livraison suit la branche de travail de la PR #121 ; elle n’atteste pas une mise à jour du site public.
