# Xénomorphe d’Alien: Isolation — poses v1.28

Le [manifeste](../../data/stompy-art.v128.json) livre **trois PNG réels** : `alert`, `stalk_a`, `stalk_b`. La pose `passing` reste manquante après un refus explicite du générateur. Aucun fichier de remplacement n’est présenté comme cette quatrième pose. Les [masters](../../masters/xeno_stompy/v128) conservent les images sans retouche et les prompts exacts ; les [exports](../../assets/enemies/xeno_stompy/isolation_2014) sont des PNG RGBA 768 × 768, redimensionnés uniformément depuis les masters carrés 1254 × 1254.

## Identité et référence

Le sujet est le modèle de jeu **Alien: Isolation (Creative Assembly, 2014)**, souvent surnommé « Stompy », et non le Guerrier côtelé du film de 1986. La [fiche locale `lead.0134`](../../data/franchise/external-research.v1.json) conserve cette identité distincte. L’article des créateurs [Simon Ridge et Tobias Kleanthous](https://blog.playstation.com/archive/2014/10/07/creative-assembly-brought-iconic-monster-life-alien-isolation) constitue la référence documentaire existante sur l’animation et la locomotion. Il avait été relevé dans le dépôt le 4 décembre 2026 ; cette passe n’a pas effectué de nouveau visionnage ni de comparaison image par image du modèle original.

Les images générées montrent un dôme lisse, quatre tubes dorsaux, une cage thoracique, de longues jambes digitigrades, de grands pieds et une queue segmentée entière. La caméra oblique et les trois poses sont des adaptations dessinées pour le jeu. Leur génération et leur inspection ne certifient pas une apparence 1:1.

## Production et ancrage

La génération de base a réussi. Une édition de cadrage a conservé le sujet en le réduisant dans la cellule ; cette image sert de référence aux trois demandes d’animation indépendantes. Deux de ces demandes ont réussi. `passing` a reçu `moderation_blocked` au contrôle de sortie (catégorie `other`, identifiant de requête conservé au manifeste). La production a alors été arrêtée sans reformulation ni nouvel essai. Les deux autres résultats provenaient du même lot déjà en attente. L’ancien échec du lot v1.22 reste un fait historique séparé.

Le pivot demandé `[0.5, 0.68]` n’a pas été respecté par le cadrage généré. Le point de travail mesuré est **`[0.55, 0.75]`**, près du milieu des appuis. La ligne des pieds varie approximativement de y = 0,73 à 0,75 entre les poses. Le corps d’alerte occupe environ 49 % de la hauteur de cellule ; une cellule de 5 m donne une stature visible d’environ 2,45 m. Cette proposition de taille relative ne prétend pas mesurer le modèle sous licence. Le paramètre initial de 3,65 m est conservé dans le manifeste pour comparaison.

## Contrôle effectué et limites

- Les trois images ont été inspectées à leur résolution source puis en export 768 × 768 : dôme, tubes, doigts, pieds et queue sont entièrement visibles.
- Les tailles, le mode RGBA, la présence de transparence, les trois empreintes distinctes, les masters et leurs empreintes sont contrôlés. L’export ne modifie ni couleurs ni anatomie.
- La pose `passing` n’existe pas et n’est pas simulée par duplication d’une autre image.
- Les deux foulées ne démontrent pas parfaitement l’opposition des appuis gauche/droite. Le mouvement des mains, du bassin et de la queue varie légèrement ; l’animation reste un brouillon à revoir au zoom du jeu.
- Un faible résidu d’alpha hors silhouette est conservé. Aucun nettoyage de contour n’a été effectué.
- Une seule vue oblique est dessinée. Les autres directions, attaques, blessures, mort, FX et parties détachées restent à produire.

**Statut : DRAWN, intégration et capture en jeu confiées au lot parent ; approbation artistique en attente.** Aucun statut `APPROVED` ou `VERIFIED_IN_GAME` n’est attribué dans cette livraison d’images.

## Suivi intégration

Les poses disponibles sont intégrées dans les rendus de jeu. Voir le [rapport v1.28](../bible/161_V128_CARTES_CREATURES.md) et la [planche des poses](film-creature-poses-v128.png). Le statut artistique reste brouillon, sans approbation 1:1.
