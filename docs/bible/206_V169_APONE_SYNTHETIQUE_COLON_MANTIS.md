# 206 — V1.69 : Apone, synthétique de bord, colon et Mantis

## Livraison et portée

Sept PNG complètent quatre identités déjà présentes : les flancs est et ouest d’Apone, du synthétique de bord de 2122 et du colon survivant, puis le flanc ouest de la Mantis NECA 2016. Les deux opérateurs utilisent leurs corps avec l’équipement qui y est dessiné. Le colon conserve son parcours de secours et la Mantis ses apparitions dans les Archives.

Cette livraison est reconstruite depuis le commit vérifié `1e7af1d78674fe41b3b3af18d73e1fb4721b2d95`, arbre `d8d287b19663dd13b0319fe533c6695169d6c52b`. Une annonce V169 antérieure ne disposait plus de fichiers récupérables ; aucun de ses résultats annoncés n’est utilisé comme preuve. Les générations, mesures, tests et builds de ce chapitre sont ceux de la présente reprise du 15 décembre 2026.

Le [manifeste](../../data/individual-sprites-v169.json), le [registre compilé](../../prototype/individual-sprite-registry-v169.mjs), le [rapprochement d’inventaire](../../data/art-runtime-reconciliation.v169.json) et l’[atelier V169](../../prototype/galerie-individuels.html?lot=169) décrivent les mêmes sept fichiers. Le catalogue atteint **266 entrées, 253 fichiers individuels distincts et 176 sujets**, pour **831 PNG d’assets**. Il n’y a aucune nouvelle identité de gameplay.

La couverture individuelle trois quarts atteint **6 PNJ sur 16** et **4 héros sur 25**, ces derniers sous condition de kit. Elle reste à **40 ennemis sur 94** : la Mantis avait déjà sa vue est. Ces nombres mesurent la présence de vues ; ils ne sont pas un pourcentage d’achèvement artistique. Les sept exports restent `GENERATED_REVIEW_PENDING`, `artisticallyApproved:false` et `completeAnimationCycle:false`.

## Sujets et conditions d’utilisation

| Sujet | Ajout | Identité visible | Utilisation réelle |
| --- | --- | --- | --- |
| `sergeant_apone` | Est et ouest | Visage inspiré d’Al Matthews, moustache, casque et armure camouflés, M41A porté à deux mains | Corps réservé au kit `weapon_m41a` dans le moteur des contrats |
| `arch_synth_2122` | Est et ouest | Personnage ORI, combinaison gris bleu, deux écussons de manches, aiguillon et boîtier à la hanche gauche | Corps réservé au kit `weapon_cattle_prod` ; orientation vers la décharge primaire pendant sa durée |
| `pnj_colon_survivant` | Est et ouest | Civil ORI aux cheveux grisonnants, tenue de travail bleue, mains vides et badge textile à gauche | Attente, accompagnement, perte et extraction dans Extraction et Archives |
| `fr_mantis_neca_2016` | Ouest | Variante de collection NECA : couronne ajourée, grands avant-bras en faucille, membres verts, queue segmentée | Vue complémentaire dans les Archives, éligibilité existante à partir de 300 s |

Les quatre dorsaux et la Mantis est historiques restent présents. Les vues ouest sont de nouvelles générations depuis des références ordonnées, avec `mirrorSafe:false` ; aucune image n’est retournée localement pour fabriquer son autre flanc. Les caps nord et sud conservent le choix de flanc prévu par le moteur, sans prétendre fournir leurs propres vues.

## Références, reconstitution et limites de fidélité

### Apone et son M41A

La silhouette et le visage sont comparés à un [photogramme du film hébergé par une source secondaire](https://blarp.org/astronauts/al-apone/). Les volumes de torse, dos et épaules viennent de la [fiche Propstore de l’armure attribuée à Apone](https://propstore.com/product/aliens-1986/lot-20-sergeant-apones-al-matthews-screen-matched-uscm-armour/). Le mannequin d’exposition rassemble aussi une veste de Frost, des jambières de Hudson et des éléments de réplique : sa tenue entière n’est donc pas traitée comme un costume d’Apone authentifié. Le photogramme prime pour son identité et sa tête.

Le M41A est rapproché de la [miniature officielle NECA](https://necaonline.com/wp-content/uploads/2017/05/51630-Arsenal-Pack.jpg) et d’un [accessoire de production en résine décrit par Propstore](https://propstore.com/product/aliens-1986/lot-8-m41a-pulse-rifle/). La première génération est contrôlée ensuite contre cette seconde source ; la photographie du côté opposé est aussi transmise à la génération ouest. La forme compacte du canon supérieur existe dans ces références. Aucun allongement arbitraire n’est appliqué.

La main droite reste à la poignée arrière, la gauche sous l’avant du fusil ; la montre reste au poignet gauche. La caméra de casque à droite est visible à l’est et occultée à l’ouest. Le microphone et la lampe suivent le côté anatomique demandé, avec une profondeur et des occultations reconstituées. Le camouflage, les petits marquages et le relief de l’armure ne constituent pas une copie photogrammétrique. Des différences fines de visage et de tissu subsistent entre les deux poses.

### Synthétique de bord de 2122

Le master ORI V145 reste l’identité de référence. Deux photographies du [costume d’Ash décrit par Propstore](https://propstore.com/product/alien-1979/lot-6-ashs-ian-holm-nostromo-flight-suit/) ont été inspectées ; une sert à la construction textile de la vue est. La combinaison de production documente notamment des poches zippées et des écussons sur les manches. Le personnage du jeu garde sa couleur gris bleu, son propre visage et ses détails antérieurs : il demeure un synthétique générique original, distinct d’Ash.

L’aiguillon suit l’asset d’arme existant. Le boîtier est placé à la hanche gauche pour permettre la pose ; son câble et les prises sont une adaptation du jeu. Deux premières vues ouest inversaient les mains et sont écartées. La troisième conserve la main droite à l’arrière et la gauche vers l’avant. Les petites différences de plis entre les deux flancs restent documentées.

### Colon survivant

Le civil reprend son master ORI : vêtements bleus, manches retroussées, ceinture et bottes brunes, cheveux grisonnants et mains vides. La [tenue de technicien provenant de la production d’Aliens](https://ukm.propstoreauction.com/lot-details/index/catalog/232/lot/56650/Lot-121-Alien-Aliens-Collection-Auction-Technician-Shirt-and-Trousers) fournit un contexte de vêtement de travail bleu, sans identifier ce personnage inventé à un acteur du film. Le [badge de colonie Acheron documenté par Propstore](https://propstore.com/product/aliens-1986/lot-651-harry-harris-collection-acheron-colony-badge/) est un accessoire acrylique ; le petit badge textile conservé sur la manche du sprite est une adaptation ORI, sans certification de cet accessoire.

### Mantis NECA 2016

Trois photographies de la sculpture sont rapprochées de l’[annonce officielle de la Series 10 par NECA](https://store.necaonline.com/blogs/news/shipping-this-week-aliens-series-10-freddy-s-revenge-1-4-scale-freddy-and-foam-space-jockey). La pose ouest garde deux bras, deux jambes, les grands avant-bras dentelés, la couronne perforée, les arches d’épaule et la queue entière. Le placement de la jambe lointaine diffère de l’est : ce n’est pas un miroir pixel à pixel.

La couleur, les petites dents, les pointes et les surfaces jusque-là cachées restent des approximations des photographies. Cette variante de collection demeure classée NECA/Kenner ; elle ne devient ni une nouvelle espèce créée pour le jeu ni une apparition attestée dans les films. Son angle oblique n’est pas calibré et reste `cameraElevation:null`, avec le libellé « angle non mesuré » dans l’atelier.

Les [références et leurs empreintes](../art/v169/references.json) distinguent images transmises, sources seulement inspectées et références générées antérieures. Les photographies de production et de figurines restent hors du dépôt.

## Appels et sélection

Le [journal de génération](../../data/generation-individual-sprites-v169.json) consigne **9 appels, 9 sorties, 7 sélections et 2 non-sélections de QA**, sans refus de service ni incident de génération. Les deux sorties écartées sont les essais ouest du synthétique dont les mains étaient inversées. Le journal conserve les prompts exacts et leurs références dans l’ordre ; les [comparaisons source/export](../art/v169/source-output-verification.json) consignent les empreintes, et la [revue de sélection](../art/v169/selection-review.json) explique les choix.

Les sept PNG sont identiques aux sorties retenues du générateur. Aucun recadrage, nettoyage local, inversion ou normalisation de l’alpha n’a été appliqué. Le colon et le synthétique ont un alpha maximal de 254 ; Apone et la Mantis atteignent 255. Les silhouettes utiles sont évaluées à alpha ≥ 32. Les aperçus RGB bruts peuvent montrer des couleurs sous alpha nul ; les contrôles de composition utilisent le vrai canal alpha.

## Taille, appuis et profondeur

| Vue | Dimensions source | Largeur du canevas en jeu ou facteur | Hauteur utile de référence |
| --- | --- | ---: | ---: |
| Apone est | 1254 × 1254 | `drawWidth` 66,20134228 | 62,92822967 px |
| Apone ouest | 1199 × 1312 | `drawWidth` 60,55453240 | 62,92822967 px |
| Synthétique est | 1024 × 1536 | `drawWidth` 45,60403905 | 62,92822967 px |
| Synthétique ouest | 1024 × 1536 | `drawWidth` 44,62500497 | 62,92822967 px |
| Colon est | 1024 × 1536 | `drawWidth` 45,44323496 | 62,92822967 px |
| Colon ouest | 1024 × 1536 | `drawWidth` 44,74896332 | 62,92822967 px |
| Mantis ouest | 1254 × 1254 | `widthFactor` 6,08887342 à `r=10` | Identique à son est V155 au même rayon |

La largeur des personnages est calculée depuis leur hauteur utile afin de conserver le repère humain établi par l’agent colonial. La Mantis reprend la hauteur utile de son est existant. Le ratio propre à chaque PNG reste intact ; aucune taille canonique en mètres n’est déduite de ce réglage.

Les ancres utilisent le milieu de deux points de contact des semelles ou griffes, estimés sur les images et consignés dans le manifeste. Leur incertitude est de 15 à 20 pixels source par appui. Les six vues humaines visent la caméra du jeu à 35°, sans mesure 3D de cet angle. Les marges demandées ne sont pas toutes atteintes, mais les silhouettes et leurs accessoires restent dans le cadre. De faibles franges d’alpha sont conservées.

Le rendu place les corps dans la profondeur existante des acteurs et compense une seule fois la compression du sol. Le pivot représente l’appui projeté ; le corps n’est pas ramené à plat sur le sol et n’est pas tourné comme une silhouette zénithale.

## Équipement, orientation et états

Le [sélecteur de héros V169](../../prototype/hero-art-v169.mjs) étend le contrat V168 avec deux couples explicites : Apone/M41A et synthétique/aiguillon. Les anciennes règles du technicien et de l’armurier restent les valeurs par défaut de leur helper historique. Une image absente, en attente ou en échec conserve un corps et un équipement de secours compatibles. Le corps complet du héros et son arme ne sont pas dessinés deux fois.

Pour Apone, les points visuels de bouche supérieure sont `(1051,355)` à l’est et `(147,347)` à l’ouest dans leurs canevas respectifs. Le flash primaire suit le point et le flanc au moment du tir. Un déplacement ou un retournement ultérieur n’entraîne pas ce flash passé. La balistique, les collisions et les dégâts restent calculés au sol par les règles existantes ; les deux poses statiques ne fournissent pas une visée articulée dans toutes les directions.

Le synthétique utilise une présentation d’arme de contact. L’effet réel d’aiguillon primaire reçoit une attribution visuelle temporaire dans une `WeakMap`, hors des données de sauvegarde. Pendant la décharge, son corps choisit le flanc de cette attaque ; à l’expiration ou au retrait de l’effet, il reprend son cap de déplacement. Un aiguillon de soutien, un effet sans attribution ou restauré depuis une sauvegarde ne reçoit pas un propriétaire supposé. Aucun flash de fusil n’est attaché à cet outil. La portée, la durée de l’arc, les dégâts et l’étourdissement gardent leurs valeurs existantes.

Le colon garde ses états d’attente, de suivi, de perte et de sauvetage. La récompense d’extraction n’est attribuée qu’une fois. La Mantis conserve son rayon, ses statistiques et son seuil d’éligibilité de 300 s dans les Archives. Le nouveau flanc n’ajoute aucune rencontre à un autre contrat.

Pour essayer le lot, choisir **Trois quarts** dans les paramètres de mission. Dans les Archives, sélectionner Apone avec son M41A ou le synthétique de bord avec l’aiguillon. L’atelier indique les destinations réelles, les conditions d’équipement et les limites des poses ; la présence d’un lien ne garantit pas une apparition immédiate de chaque PNJ ou créature. Le joueur d’expédition, qui ne porte pas la même identité d’équipage dans son état, n’est pas raccordé à ces deux nouveaux corps par ce lot.

## Contrôles de livraison

Les [preuves consolidées](../art/v169/validation-summary.json) distinguent tests de simulation, inspection visuelle, comparaison des PNG, build web et pages autonomes. Le [rapport de couverture](../art/v169/runtime-audit-current.json) donne la liste des vues, des routes et des manquants. Les [scènes natives](../art/v169/characters-runtime-review.json) utilisent le rendu Canvas du jeu avec des états explicitement préparés ; les preuves de galerie utilisent un DOM de test. Elles ne constituent pas un essai manuel sur téléphone ni une validation finale de qualité AAA.

Résultats finaux sur les sources figées :

| Contrôle | Résultat |
| --- | --- |
| Suite complète Node | **1 988 tests réussis**, aucun échec, 231 fichiers ; empreinte du prototype identique avant/après |
| Validations Python | **25 lots individuels + bible + expansion**, tous réussis |
| Rendu natif | **17 scènes**, 4 séquences de chargement, inspection des quatre planches |
| Galerie | **14 cas**, aux largeurs 620 et 350 px, 4 allers-retours entre projections |
| Construction | **1 web + 6 HTML autonomes**, 1 964 406 034 octets pour les HTML |
| Contenu embarqué | **42 comparaisons PNG** et **729 comparaisons de modules** à l’identique |
| Navigation empaquetée | **323 destinations**, dont les 314 historiques conservées |
| Préservation | **392 fichiers historiques** inchangés ; sept copies identiques aux sorties retenues |

Le premier contrôle documentaire avait rencontré le lien vers le résumé avant sa création ; la reprise passe. Une attente du test de navigation employait un mauvais identifiant pour les Archives : elle a été corrigée en `mission_salvage`, sans changement de route du jeu. Les résultats initiaux et leurs suites sont conservés dans les preuves. Les scènes de repos ont aussi été dégagées après inspection pour éviter qu’un figurant de test masque le héros ; le code du jeu et les builds n’ont pas changé.

Les éléments encore ouverts sont les vues nord/sud, les animations de marche, action, dégâts et mort, les pièces d’équipement séparées et l’approbation artistique finale des proportions et des détails. La publication de la branche et l’état du déploiement public sont contrôlés séparément des résultats locaux.
