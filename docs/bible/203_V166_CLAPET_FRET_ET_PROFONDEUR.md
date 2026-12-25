# 203 — V1.66 : clapet au sol, fret et profondeur

## Livraison et portée

Le périmètre retient les deux états du clapet de confinement ORI et une vue sud de la pile de fret ORI déjà utilisée sur le quai. Ces deux objets existent dans le jeu depuis V109 et V114. Leur ajout au catalogue individuel ne crée ni entité de simulation, ni collision, ni règle d’interaction.

La base est le commit V165 `4a279841348671de91d5dac0db514aa0b61aa743`, arbre `d0cd480612714376b49e0db3ae459afc6ad09104`. Le [manifeste](../../data/individual-sprites-v166.json), le [registre compilé](../../prototype/individual-sprite-registry-v166.mjs) et l’[atelier V166](../../prototype/galerie-individuels.html?lot=166) séparent chaque état et chaque sujet. Les sorties sélectionnées sont copiées sans recadrage, nettoyage d’alpha ni retouche locale.

Le [journal de génération](../../data/generation-individual-sprites-v166.json) conserve **six appels exécutés, six sorties, trois PNG retenus et trois écartés pour leur projection**, sans refus de service ni panne technique. Le [contrôle indépendant des retours outils](../art/v166/source-output-verification.json) vérifie les six retours, leurs prompts exacts, leurs **neuf références ordonnées** et les trois copies sélectionnées. Le guide de projection et les recherches de personnages ne sont pas comptés comme des sorties imagegen.

L’[audit courant](../art/v166/runtime-audit-current.json) compte **247 entrées, 234 fichiers individuels distincts et 176 sujets**. Le [rapprochement des assets](../../data/art-runtime-reconciliation.v166.json) atteint **812 PNG**. Les **239 entrées admissibles au rendu, 7 réservées à l’inspection et 1 de briefing** restent distinguées ; 246 entrées disposent d’une destination. Tous les choix génériques de vues historiques sont conservés.

Les vues conservent `GENERATED_REVIEW_PENDING`, `artisticallyApproved:false` et `completeAnimationCycle:false`. L’acceptation d’une image et de son placement dans ce lot ne certifie ni un cycle complet ni une reproduction 1:1 de la franchise.

## Deux objets, deux passes de rendu

| Sujet et IDs des vues | Références historiques | État réel | Passe de dessin | Destinations proposées dans l’atelier |
| --- | --- | --- | --- | --- |
| `prop_containment_vent__three_quarter_closed` et `prop_containment_vent__three_quarter_open` | Masters et exports `outpost_containment_vent`, [V109](../../data/containment-vent-art.v109.json) | `run.containment.shutterClosed` | Corps affleurant dans la passe du sol ; textes en surimpression | Confinement |
| `prop_freight_stack__three_quarter_south` | Master et export `freight_stack`, [V114](../../data/outpost-fixtures-art.v114.json) | Pile fixe, `propState:fixed` | Volume dans la profondeur des acteurs, trié au bord sud de la palette | Extraction, Archives, Patrouille du hangar |

Le [helper V166](../../prototype/environment-prop-art-v166.mjs) exige un sujet, un état, un usage, des dimensions décodées, une ancre, une largeur et des bornes alpha cohérents. Les deux usages sont `authored_floor_prop_state` et `authored_static_obstacle`. Toutes les vues sont `projectionDefault:false`, face au sud, `mirrorSafe:false` et `directionCoverage:[south_authored]` : leur renderer choisit explicitement leur ID. Aucun faux export dorsal ou défaut générique trois quarts n’est ajouté.

Les PNG comportent déjà leur projection. Leur ratio natif est conservé ; le dessin compense une seule fois la compression du sol. Il n’applique ni transformation projective à quatre coins ni étirement séparé de la hauteur. Cette compensation permet au clapet de rester horizontal et au fret de conserver le volume peint.

### Clapet : état, cadre et profondeur du sol

Le dessin reprend le cadre métallique chanfreiné, les quatre boulons, le voyant ambre et les deux plaques nervurées du master ORI. Dans l’état ouvert, les plaques sont rétractées dans les rails latéraux ; le conduit intérieur est un creux peint sombre, pas un trou transparent révélant le sol. Le pourtour extérieur reste transparent.

Le [rendu de confinement](../../prototype/containment.mjs) dessine le corps avant les acteurs. Le cercle d’interaction reste au sol. Seuls les textes sont reportés dans la passe des indications, avec une compensation qui les garde droits. La grille de ventilation V114 au même emplacement est exclue pour éviter une doublure.

Le booléen ne simule pas une nouvelle mécanique de porte. Au départ, le clapet est ouvert et le plateau attend l’interaction. Libérer le sujet existant fait passer le confinement de `ready` à `fleeing`. L’interaction près du conduit ferme le clapet ; l’arrivée du sujet mène à `trapped`, puis une dernière interaction à `secured` et à l’éligibilité à l’extraction. Laisser le conduit ouvert conserve la branche `escaped` et la défaite. Aucune créature n’est incluse dans les nouvelles images ni dans leurs références de génération.

Les deux dessins mesurent **1647 × 955 px** et partagent l’ancre **`[830,488]`**, soit `[0.50394656952034,0.5109947643979058]`, ainsi qu’une largeur de canevas de **53,5878933452 px**. Les [placements](../art/v166/prop-placements.json) relient ce repère au centre 2D de l’enveloppe du cadre. La largeur utile fermée vaut **46,72265625 px** ; l’ouverture garde la même échelle, avec une largeur utile de **46,78772959 px**.

| Vue | Bornes alpha ≥ 32, exclusives | Hauteur utile à l’échelle de jeu | Appui |
| --- | --- | ---: | --- |
| Clapet fermé | `[112,114,1548,862]` | 24,33742819 px | Centre du cadre au sol |
| Clapet ouvert | `[111,111,1549,862]` | 24,43503819 px | Même centre et même largeur |

Le recouvrement des silhouettes alpha ≥ 32 atteint **0,995738843**. Les quatre boulons et le voyant restent à **0,03254 px de jeu au plus** entre états pour les repères retenus. Ce calcul repose sur une sélection visuelle des points avec une incertitude source de 8 px ; il ne signifie pas que les cadres sont identiques au pixel près. Le léger élargissement de la face avant et environ **1,68 px de profondeur utile en moins** que l’ancien dessin zénithal projeté sont explicitement acceptés. L’image n’est pas déclarée optiquement calibrée à 35°.

### Fret : emprise existante et vue construite

La référence ORI comporte quatre caisses basses en disposition deux par deux sur une palette, une petite caisse au nord-est et deux sangles ocre nord-sud. Les couleurs, les renforts et les nervures proviennent de ce design existant. Son influence industrielle ne suffit pas à en faire un accessoire précis du film.

Trois sorties de fret ont été écartées pour leur projection : une première trop zénithale, une correction devenue trop basse, puis un raffinement de nouveau trop zénithal. Ces sorties réussies restent dans le journal ; elles ne sont ni des refus de service ni des échecs techniques. L’apparence du RGB d’un aperçu ne suffit pas à qualifier de halo opaque des pixels presque transparents.

Pour le quatrième essai, le [guide géométrique](../art/v166/freight-projection-guide.png) fournit une construction ORI orthographique : emprise 96 × 96, caméra à 35°, sans yaw, quatre caisses principales et une petite. Son [générateur](../art/v166/freight-projection-guide.mjs) et ses [paramètres](../art/v166/freight-projection-guide.json) sont conservés. Le calcul utilise `screenY = originY + (y × sin(35°) − z × cos(35°)) × scale`. Les hauteurs choisies servent la construction du jeu ; elles ne sont pas déduites d’une mesure canonique. Le guide est un diagramme numérique, pas un sprite final, un appel imagegen ou une édition d’un PNG retourné.

Le PNG retenu mesure **1448 × 1086 px**, avec des bornes alpha ≥ 32 `[173,83,1279,1054]`. L’ancre est `[726,1052]`, soit `[0.5013812154696132,0.9686924493554327]`. Sa largeur de canevas vaut **125,9130434783 px** ; elle applique uniformément la largeur d’emprise de 96 aux repères latéraux `[174,1278]` de la palette. Ces repères définissent l’enveloppe de pose, pas les extrémités des seuls pieds peints. La largeur opaque utile atteint **96,17391304 px** et la hauteur utile **84,43478261 px**.

Les trois segments de support au bord sud sont relevés à y=1052. Le tri s’appuie sur leur ligne basse et le milieu de l’enveloppe, pas sur les couvercles. Le rapport haut/largeur estimé sur les plans de dessus se situe entre **0,583 et 0,599**, face à la cible `sin(35°) ≈ 0,574`. L’équivalent projeté sur 96 unités donne 56 à 57,48 px, pour une cible de 55,06 px : environ **0,94 à 2,41 px d’écart** selon les repères visuels. Ce calcul indicatif ne constitue pas une reconstruction métrique de l’objet. La composition native est acceptée avec cette approximation et un renfort nord-est légèrement différent du master ; les cinq corps de caisses restent distincts.

Le guide peut être régénéré avec un dossier de sortie explicite, par exemple `node docs/art/v166/freight-projection-guide.mjs /tmp/freight-guide-v166`. Son script original garde le chemin scratch de création comme défaut ; la reproductibilité ne dépend pas de la conservation de ce dossier.

Dans [drawOutpostFixtures et drawOutpostFreight](../../prototype/outpost-fixtures.mjs), la texture ancienne est omise seulement lorsque l’image nouvelle est prête et sa géométrie valide. Le volume entre ensuite dans le tri des acteurs aux points **(176,576)** et **(432,544)**, milieux des deux bords sud. Les deux rectangles bloqués de **96 × 96**, soit neuf cases chacun, restent inchangés.

L’audit de routage vérifie les piles dans Extraction, Archives, Patrouille du hangar, Confinement et les trois exercices Œuf, Tourelle et Warrior. La Survie de Hadley utilise son plan de quartiers et ne passe pas par ce dessin V114. Les trois liens de la galerie sont donc un sous-ensemble vérifié des accès ; ils n’annoncent pas une présence universelle sur toutes les cartes.

### Secours et chargement

Une image absente, en attente, en échec ou dotée de métadonnées invalides garde les dessins historiques V109/V114. La vue zénithale les conserve également. La sélection du fret fait partie des entrées suivies par le cache de terrain. Le renderer oblique complet conserve sa garde de dessin direct ; les changements en attente, prêt ou en échec restent effectifs à caméra immobile. Un test de cache à matrice identitaire vérifie séparément le renouvellement des entrées. Les autres grilles, sols, secteurs et acteurs gardent leurs voies de rendu.

## Provenance et candidats reportés

Le [screening V166](../art/v166/source-screening.json) lit **27 sources historiques** et garde la liste locale de **60 sujets refusés**. La [lecture centrale](../art/v166/central-refresh-check.json) retrouve le commit `b7aad70211333c4d71859cd3adf5756eae706e8f` de `alien_base`, où la dernière liste publiée sur `main` reste V10 : **15 sujets**, identiques octet pour octet au snapshot local V155. Ce snapshot n’est pas modifié ; aucune actualisation d’une branche non fusionnée ou d’un refus non enregistré n’est prétendue.

Le [rapport personnages](../art/v166/character-reference-review.json) et la [revue des équipements](../art/v166/equipment-refusal-review.json) expliquent les reports :

- Le mercenaire lourd G13 recoupe, dans sa référence conceptuelle, le M56 déjà refusé ; son apparence et son équipement finaux ne sont pas suffisamment établis.
- Le garde de sécurité Seegson G14 visible dans les références porte le Model 37-12 déjà présent dans le refus local. Aucune composition ne retire, ne masque ou ne remplace cette arme pour relancer le sujet.
- Le survivant Sevastopol est un rôle de contact non armé, mais les vues finales inspectées ne suffisent pas à établir son costume complet.

Ces trois candidats ont **zéro appel et zéro nouveau refus**. Ils ne deviennent pas des sujets bloqués supplémentaires. V166 n’ajoute aucun ennemi et ne modifie aucun choix de costume historique. La couverture reste **40 identités ennemies sur 94**, avec **54 identités sans vue individuelle trois quarts** ; cela ne signifie pas que leurs rendus dédiés sont absents du jeu.

Les [163 empreintes historiques](../art/v166/historical-pins.json) couvrent les anciens manifestes, registres figés, journaux et sources d’art nécessaires. Les modules runtime modifiés ne sont pas artificiellement épinglés comme historiques. La [provenance des références](../art/v166/reference-provenance.json) distingue les masters et exports inspectés des pièces réellement jointes à chaque appel, ainsi que du guide construit neuf. Aucun média tiers protégé n’est publié dans ce lot.

## Vérifications et limites

Le [validateur V166](../../scripts/validate_individual_sprites_v166.py) et le [compilateur en mode vérification](../../scripts/build_individual_sprite_registry_v166.py) passent : mesures PNG, provenance des sorties, filiations des corrections, screening et 163 pins historiques. Les [trois tests du registre](../../prototype/individual-sprites-v166.test.mjs) passent et vérifient les définitions historiques, l’absence de faux défaut générique et les destinations réelles.

L’[audit runtime](../art/v166/runtime-audit-current.json) a exécuté **19 dessins**, **5 transitions ou branches de confinement** et **8 cas de mission**. Il utilise de vrais états et fonctions de rendu avec un contexte Canvas d’enregistrement ; il ne se substitue pas à la preuve native du renderer complet. Le comptage des 812 assets et la couverture ennemie inchangée sont recalculés depuis les sources.

La [galerie native](../art/v166/gallery-dom-checks.json) valide **six cas**, soit les trois PNG à 620 et 350 px de largeur, les liens, le cadrage, les libellés, les contrôles de direction et le refus du miroir. Les [deux planches inspectées](../art/v166/gallery-visual-review.json) montrent les silhouettes complètes sans chevauchement de leurs titres. Il s’agit du vrai module de galerie, d’un DOM déclaré et d’un Canvas natif ; aucun essai de CSS, de navigateur ou de téléphone n’est revendiqué.

La [passe native finale](../art/v166/environment-props-runtime-review.json) exécute le vrai `view.mjs` avec les PNG décodés : **8 scènes, 5 checkpoints d’interaction, 29 comparaisons de pixels identiques à V165 et 7 transitions de disponibilité à caméra immobile**. Les [17 tests ciblés](../art/v166/environment-props-runtime-review.md), comprenant le helper et les contrôles historiques du confinement et des éléments d’avant-poste, passent également. Les scènes utilisent les plans réels et des positions préparées pour inspecter les superpositions ; deux copies de Bishop servent de repères de profondeur du fret, sans constituer un test d’équilibrage.

La comparaison historique charge le `view.mjs` V165 et ses anciens modules de confinement et d’éléments d’avant-poste, avec les autres helpers inchangés du client courant. Elle prouve les parités consignées, sans revendiquer une exécution intégrale de tout le client historique. La garde de dessin direct de la caméra oblique reste explicitement distinguée du test de cache à matrice identitaire.

Les [scènes de confinement](../art/v166/environment-props-containment.png), de [fret](../art/v166/environment-props-freight.png) et de [quartiers](../art/v166/environment-props-quartiers.png), ainsi que la [paire de clapets](../art/v166/shutter-placement-pair.png), le [placement de la palette](../art/v166/freight-placement-review.png) et la [composition alpha](../art/v166/freight-alpha-native-probe.png), ont été inspectés après la passe finale. Le [candidat de fret trop bas](../art/v166/freight-camera-rejection.json) conserve sa preuve de rejet de QA ; il n’est pas un export runtime.

La [revue artistique des props](../art/v166/independent-prop-art-review.json) compare les sorties générées par root, les références ORI et les repères mesurés. Son auteur a aussi intégré le renderer ; la [relecture indépendante du code](../art/v166/runtime-independent-review.json), réalisée par un autre agent, ne relève aucun blocage et épingle 14 fichiers pour 13 contrôles. La revue distingue acceptation technique et approbation artistique globale toujours en attente. Une passe intermédiaire des preuves a été terminée avec le code 137 pendant des tâches simultanées ; sa reprise séquentielle réussie, sans changement du jeu ou des tests, est tracée dans le rapport artistique.

Les contrôles globaux portent sur le prototype gelé d’empreinte `3e2c397c88b6d83a03ccb23fce1c0412d2c134c389b6f95afa39fc7f4af54731`, identique avant et après les validations et les builds.

| Contrôle | Résultat acquis | Preuve |
| --- | --- | --- |
| Ensemble Node | 1 951 cas validés dans 224 fichiers, zéro cas restant en échec ou ignoré | [Rapport agrégé](../art/v166/node-validation.json) |
| Python | 25 commandes réussies : bible, expansion, validateurs V145–V166 et inventaire hatchery | [Rapport Python](../art/v166/python-validation.json) |
| Packaging | Un build web et six pages autonomes complètes, 1 808 925 707 octets HTML | [Rapport des builds](../art/v166/build-validation.json) |
| Fichiers empaquetés | 12 comparaisons SHA de PNG, 10 modules web et 2 sources d’interface exacts | [Vérificateur borné](../../scripts/verify_art_builds_v166.py) et rapport des builds |
| Navigation empaquetée | 302 destinations, dont 297 historiques préservées et 5 nouveaux liens | [Navigation réelle des modules produits](../art/v166/navigation-bundled.json) |

Le premier passage Node a validé 1 936 cas, mais le worker historique `castes-v142.test.mjs` a reçu `SIGKILL`. Ses 15 tests ont ensuite réussi en reprise isolée sur les mêmes sources. Le [reçu initial](../art/v166/node-initial-run.json) conserve l’exit 1 ; le rapport final explicite cette agrégation et ne transforme pas le premier passage en succès. Le premier build Accueil a également été interrompu pendant des processus simultanés ; le [reçu de cet essai](../art/v166/build-interrupted-attempt.json) est conservé. Les six exports complets ont ensuite été construits et vérifiés séquentiellement. Une pression mémoire est plausible dans ce contexte, sans diagnostic noyau qui la prouve ; aucun défaut d’assertion n’a justifié de changement de code.

Les lectures de vérification restent bornées. Pour le HTML de galerie de **331 020 666 octets**, seuls **949 985 octets** d’ancres et d’importmap sont décodées par le contrôle de navigation. Les six pages complètes existaient lors de ce contrôle. Les copies temporaires de build peuvent être supprimées après comparaison de leurs empreintes ; les sources et les reçus restent conservés. Le writer par flux existant n’a pas été modifié dans ce lot.

La navigation utilise les modules réellement incorporés, conserve le paramètre de caméra et les conditions du profil déclaré, et laisse l’entrée d’inspection Panther sans faux lien jouable. Le rapport garde `browserValidated:false` : ce contrôle n’est ni une session humaine de navigateur, ni un essai sur téléphone, ni un déploiement public.

La validation artistique globale, les transitions animées, l’essai humain dans un navigateur et les mesures de cadence sur appareils physiques restent ouverts. La livraison suit la branche de travail de la PR #121 ; les tests locaux et empaquetés ne prouvent pas une mise à jour du site public.
