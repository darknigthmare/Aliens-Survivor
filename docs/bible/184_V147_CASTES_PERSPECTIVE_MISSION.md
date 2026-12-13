# V1.47 — Castes supplémentaires et perspective de mission

Date : 13 décembre 2026. Base du lot : `13eab81d4fd3263e7996b5a1880abb58d3623800`, branche `codex/v145-individual-sprites`, PR #121. Ce chapitre décrit le contenu de la branche ; il ne certifie pas son déploiement sur le site public.

## Choisir la vue

Le choix **Vue de mission** propose **Zénithale** et **Trois quarts** dans l’accueil et la préparation des missions. Il est aussi accessible en pause, en Survie comme en Expédition. Le choix peut être changé pendant une mission ; la sauvegarde conserve la perspective. La reprise utilise le réglage de la partie sauvegardée et les anciennes sauvegardes sans ce champ reprennent en vue zénithale. Les nouvelles sorties de campagne conservent le choix courant.

La projection de trois quarts vise une caméra à **35° au-dessus du sol**. Le sol et les coordonnées de rendu sont projetés ; la simulation, les vitesses de monde, les collisions et les rayons de dégâts gardent leurs unités. Le curseur et la direction des commandes utilisent la transformation inverse. Les acteurs compatibles sont ordonnés selon leurs appuis au sol. Les textes, le radar et les informations de mission restent dans le repère de l’écran.

Les nouveaux dessins obliques sont de véritables PNG distincts. Ils sont placés debout par leur point d’appui ; ils ne pivotent pas à plat pour imiter huit directions. Un miroir horizontal est/ouest est autorisé pour les quatre modèles bilatéraux examinés. Les directions frontales et arrière restent à dessiner. Le « 35° » est le contrat de caméra demandé au générateur ; ce n’est pas une valeur mesurée à partir d’un modèle 3D.

## Sept nouveaux PNG, trois sujets supplémentaires couverts

| Sujet | Vue zénithale | Vue de trois quarts | Raccordement et réserve |
| --- | --- | --- | --- |
| Crusher — Dark Descent | Nouvelle | Refusée | Sprite raccordé à l’ennemi existant ; grande crête, quatre tubes, deux bras et deux jambes. Pose encore accroupie, orientation des pieds à reprendre. |
| Facehugger — Dark Descent | Nouvelle | Nouvelle | Variante de jeu existante. Dorsal corrigé à huit pattes puis fond nettoyé avec image_gen. Dans la vue oblique, une patte éloignée est masquée : comptage exact encore en réserve. |
| Burster — Fireteam Elite | Nouvelle | Nouvelle | Compartiments verts du crâne, squelette bronze/charbon, queue à lame. Quelques articulations conservent l’influence de la figurine. |
| Deacon — Prometheus | V1.46 conservée | Nouvelle | Bipède sans queue ni tubes dorsaux ; appui entre les pieds. |
| Newborn — Alien Resurrection | V1.46 conservée | Nouvelle | Bipède ivoire, longs bras, visage et proportions spécifiques ; appui entre les pieds. |

Les trois nouveaux sujets disposaient déjà d’identités de gameplay dans les registres de franchise fusionnés. Cette passe leur apporte des dessins. Elle ne crée pas une nouvelle caste pour chaque angle.

Le Facehugger et le Crusher de Dark Descent utilisent leurs tirages existants dans **Archives · simulation**, à partir de 300 secondes. Leurs identités et rayons sont conservés à la reprise. Ils ne remplacent pas les créatures des survies de films. Le Facehugger Dark Descent conserve actuellement l’archétype de nuée au contact ; sa prise au visage spécifique reste à implémenter.

Le **Chargeur de Dark Descent** réutilise explicitement le PNG du Crusher. Cette équivalence de production était déjà consignée dans `individual-sprite-coverage-v145.json`, section `blockedDependencies`. Les identifiants de gameplay sont conservés et l’alias ne compte pas comme un nouveau PNG. Le manifeste contient donc **huit entrées pour sept fichiers** : trois dorsaux et quatre obliques.

Le total contrôlé des PNG de jeu passe de **724 à 731**. Les lots V1.45 et V1.46 restent inchangés. Aucun cycle d’animation complet n’est ajouté ; les poses ne sont pas certifiées 1:1.

## Sources et décisions visuelles

Pour le Crusher et le Facehugger de Dark Descent, les références sont les modèles présentés par leur créateur, Tamás Kerti : [Crusher](https://tomycurti.artstation.com/projects/Xg6rLa) et [Facehugger](https://tomycurti.artstation.com/projects/rJrm3O). Leurs rendus de présentation ne doivent pas être confondus avec des captures exactes du jeu final. Le Crusher est traité comme le modèle bipède de cette œuvre, sans reprendre la morphologie quadrupède d’une autre interprétation.

Le Burster s’appuie sur trois vues du [modèle licencié NECA de Fireteam Elite](https://store.necaonline.com/products/aliens-fireteam-elite-burster-alien-7-inch-scale-action-figure). La vue dorsale absente de ces photographies est une reconstruction ; ses mesures ne sont pas présentées comme des dimensions officielles. Deacon et Newborn reprennent les références NECA multi-vues consignées dans le [lot V1.46](183_V146_COMPLEMENT_CREATURES.md).

Le Prowler a été documenté avec [NECA](https://store.necaonline.com/products/aliens-fireteam-elite-7-scale-action-figure-prowler-alien) et [Prime 1 Studio](https://www.prime1studio.com/alf-prowler/CMALFE-01.html). Le Boiler a été documenté par la [réplique Hiya nommée chez BBTS](https://www.bigbadtoystore.com/product/aliens-colonial-marines-alien-boiler-1-18-scale-action-figure-5174?variation=71082), distributeur indiqué par [Hiya](https://www.hiyatoys.com/pages/agents). Ces dernières références sont des photographies commerciales d’une réplique, pas un modèle natif du jeu.

Les photos de référence ont été inspectées localement. Le dépôt reçoit leurs URL, les prompts et les métadonnées ; il ne republie pas ces photographies. Les sept PNG intégrés sont les sorties originales d’image_gen, copiées sans modification de pixels. La correction de transparence du Facehugger a également été réalisée par image_gen.

## Vues encore indisponibles

| Sujet | Vue | État réel |
| --- | --- | --- |
| Guerrier de Romulus | Trois quarts | Sortie refusée par image_gen, aucun fichier |
| Guerrier de Dark Descent | Trois quarts | Sortie refusée, aucun fichier |
| Prétorien de Dark Descent | Trois quarts | Sortie refusée, aucun fichier |
| Crusher de Dark Descent | Trois quarts | Sortie refusée, aucun fichier |
| Prowler de Fireteam Elite | Zénithale | Sortie refusée, aucun fichier |
| Boiler de Colonial Marines | Zénithale | Sortie refusée, aucun fichier |
| Prowler et Boiler | Trois quarts | Non tentées après le refus de leur vue dorsale |

Le journal compte **16 appels**, **10 images retournées**, **6 sorties refusées**, **7 PNG sélectionnés** et **3 images écartées après correction**. Deux vues planifiées n’ont pas été demandées après le refus du même sujet. Aucun changement de fournisseur ni relance reformulée d’une sortie refusée. Les identifiants de requête et les résultats exacts sont conservés dans le journal.

## Couverture de la caméra et limites

La sélection de perspective est fonctionnelle avec une couverture graphique partielle. Pour une vue manquante, le moteur conserve son secours tactique ou un dessin historique compatible. Le Marine, son équipement et une partie du fonds historique ne possèdent pas encore de nouvelle paire oblique complète. Les décors de sol existants sont projetés ; leurs murs, façades et hauteurs ne sont pas une reconstruction 3D intégrale.

L’atelier distingue la **projection**, le **sujet**, la **variante de vue**, l’alias et les états de disponibilité. Les angles obliques se comparent avec le miroir est/ouest, sans rotation plane trompeuse. Les proportions relatives et les pivots sont réglés pour la lisibilité avec les rayons de jeu existants ; les contrôles de rendu ne remplacent pas une validation artistique ou des mesures officielles de la franchise.

## Traçabilité et contrôles

- [Manifeste V1.47](../../data/individual-sprites-v147.json) : fichiers, empreintes, pivots, projection, sources, alias et limites.
- [Journal de génération](../../data/generation-individual-sprites-v147.json) : prompts exacts, références, sorties, corrections, refus et sélection.
- [Réconciliation d’inventaire](../../data/art-runtime-reconciliation.v147.json) : sept nouveaux PNG, checkpoints historiques et vues encore manquantes.
- `validate_individual_sprites_v147.py` vérifie les PNG, leurs empreintes, les identités de vue, l’alias, les sorties effectivement reçues et la concordance du module compilé.
- `validate_hatchery_art.py` contrôle l’inventaire complet, y compris les anciens exports conservés.

La revue indépendante a identifié puis fait corriger quatre régressions : perte de perspective au remplacement d’une sortie de campagne, accès au stockage pouvant lever une exception, écrasement vertical de certains textes HUD et disparition de l’anneau d’élite en trois quarts. Les contrôles ciblés couvrent la transformation inverse, les sauvegardes, le tri sans mutation de simulation et le choix des fichiers selon la projection.

Le navigateur Chromium n’est pas utilisable dans cet environnement et son téléchargement officiel a renvoyé HTTP 403. Les essais de cette passe utilisent donc les tests Node et le rendu Canvas natif. Aucun résultat de navigateur réel, de téléphone ou de performance humaine n’est revendiqué. Les résultats finaux et les preuves de rendu sont consignés dans la section de validation du lot.

## Preuves de rendu

- [Comparaison des cinq sujets dans les deux vues](../art/v147/projection-creatures.png), avec les rayons réels du mode Survie et la silhouette de secours du Crusher en trois quarts.
- [Même composition dans le moteur Expédition](../art/v147/projection-world.png), avec les quatre variantes obliques. Il s’agit d’une scène de contrôle, pas d’une mission canonique réunissant ces organismes.
- [Quatre aperçus du module galerie](../art/v147/gallery-four-oblique.png), rendus sur Canvas natif avec les interfaces DOM de test.
- [Contrôles de galerie](../art/v147/gallery-dom-checks.json) : seize sélections, huit entrées à deux largeurs ; dimensions, liens, filtres, miroir et conservation du sujet.
- [Revue artistique indépendante](../art/v147/independent-art-review.json) et [contrôles de projection](../art/v147/projection-code-checks.json).

## Résultats finaux de validation locale

- **1 721 tests Node réussis sur 175 fichiers**, zéro échec, lors de la suite globale finale.
- **80 validateurs Python réussis** ; deux anciens contrôles structurels du HUD ont été adaptés à l’argument de projection, sans réécrire les registres historiques.
- **Construction web et six pages autonomes hors ligne réussies**.
- Les **sept PNG** sont identiques octet pour octet dans la sortie web et les pages autonomes Survie, Expédition et galerie individuelle.
- Galerie : **164 entrées, 153 fichiers distincts, 160 identités de sujet**. L’alias du Chargeur ne gonfle pas le nombre de fichiers.
- Les trois preuves Canvas ont été relues ; aucun contrôle interactif Chromium ni certification de performance n’est ajouté.

[Rapport détaillé de validation locale](../art/v147/validation-summary.json). Les contrôles GitHub sont suivis séparément sur la PR, pour le commit réellement publié.
