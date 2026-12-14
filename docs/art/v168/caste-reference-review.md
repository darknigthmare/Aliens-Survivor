# V168 — Références des compléments de castes

Revue du 14 décembre 2026, sur la base `54d2b6fbed0decd1283f8351cc45505bf17fffab`.

## Décision

Les vues **trois quarts ouest** de `fr_snake_neca_2019` et `fr_rhino_neca_2020` disposent de références primaires suffisantes pour une reconstruction contrôlée. Les deux identités possèdent déjà des vues est, déclarées `mirrorSafe: false`. Le complément ouest répond à une couverture manquante réelle. Les identités restent celles de sculptures de collection NECA déjà présentes dans le projet.

La revue concerne les sources et les contraintes de reconstruction. Elle ne vaut pas validation d'un nouveau PNG, d'une caméra mesurée à 35°, d'une taille diégétique, d'une animation ou d'une correspondance géométrique 1:1. L'approbation artistique des sorties reste distincte.

Le [registre JSON](caste-reference-review.json) conserve les URL exactes, chemins locaux de recherche, SHA-256, tailles, dimensions, vues inspectées et limites de chaque référence. Les six photographies ont été téléchargées avec une réponse HTTP 200 puis inspectées visuellement pendant cette session. Leurs empreintes correspondent aux références historiques V156 et V160. Les pages NECA ont également été récupérées avec succès et contiennent les liens des photographies.

## Snake Alien — NECA Kenner Tribute Series 13, 2019

L'[annonce du fabricant du 18 février 2019](https://store.necaonline.com/blogs/news/shipping-this-week-aliens-series-13-godzilla-1963) identifie le Snake dans la série 13. La dimension commerciale de la queue décrit la figurine ; elle ne permet pas de fixer la taille d'un animal dans l'univers du jeu.

| Photo primaire inspectée | Vue utile | Détails établis | Ce qu'elle ne résout pas |
| --- | --- | --- | --- |
| [Snake-Alien1.jpg](https://eadn-wc04-13179453.nxedge.io/wp-content/uploads/2018/02/Snake-Alien1.jpg) | Face, corps entier | Éventail squelettique, surfaces ventrales vert sombre/noires, défenses pâles, corps serpentiforme et lame caudale | Longueur du crâne en raccourci ; surface dorsale cachée ; superposition de certains crochets |
| [Snake-Alien2.jpg](https://eadn-wc04-13179453.nxedge.io/wp-content/uploads/2018/02/Snake-Alien2.jpg) | Trois quarts avant, corps entier | Longueur crânienne, crête cuivre, ouvertures des côtes, profondeur de l'éventail et courbure de la queue | Racines de crochets éloignées masquées ; pose articulée de la figurine |
| [Snake-Alien3.jpg](https://eadn-wc04-13179453.nxedge.io/wp-content/uploads/2018/02/Snake-Alien3.jpg) | Dos, corps entier | Dos de l'éventail et colonne **cuivre brun**, membranes sombres, queue segmentée complète | Face et dessous cachés ; angle photographique non calibré |

La nouvelle vue doit conserver la distinction entre **avant vert/noir et dos cuivre brun**, les défenses latérales, les éléments recourbés de l'éventail, la longueur serpentiforme et l'extrémité caudale. Aucun bras ou pied humain ne doit être ajouté. Les positions des articulations et les racines cachées demeurent interprétées ; les photos ne constituent pas une rotation orthographique.

La vue est V156 est un élément de cohérence avec le jeu, pas une source anatomique indépendante. Un premier aperçu brut avait fait suspecter un large halo coloré. **Cette assertion est retirée après vérification : le halo large n'apparaît pas lorsque le PNG est composé correctement avec son alpha sur un fond bleu.** Des valeurs RGB peuvent subsister dans les pixels entièrement transparents et être montrées par l'aperçu brut ; elles ne constituent pas un défaut rendu. La même vérification a été faite sur les trois essais ouest V168, sans halo large visible. Les PNG originaux restent inchangés. Le nouveau cadrage doit inclure toute la queue et tout l'éventail, avec des marges suffisantes.

### Couverture existante vérifiée

Les deux entrées de `data/individual-sprites-v156.json` portent `directionCoverage: ["east_authored"]` et `mirrorSafe: false`. La vue est oblique est `assets/enemies/individual_v156/fr_snake_neca_2019__three_quarter_east.png`, 1536 × 1024, empreinte `ce2e8416685b8faa0c323369b71558d145da597909bd3067bdd9509213f69c50`.

Le facteur de largeur existant, 12, est une valeur de présentation du jeu. Il ne certifie pas une échelle physique et ne transforme pas le large éventail en volume de collision exact. Une vue ouest nouvellement dessinée doit rester distinguée d'un simple miroir horizontal.

## Rhino Alien — NECA Kenner Tribute, édition originale 2020

La [page officielle du produit](https://necaonline.com/2019/10/aliens-7-scale-action-figure-rhino-alien-kenner-tribute/) donne le numéro **51692** et une sortie en avril 2020. Les références montrent la matière **orange/ambre** de cette édition, distincte de la version 2 grise/verte. L'outil de lecture Web a d'abord échoué sur la page ; son téléchargement HTTP ordinaire a ensuite réussi. Les images ci-dessous sont liées dans le HTML récupéré.

| Photo primaire inspectée | Vue utile | Détails établis | Ce qu'elle ne résout pas |
| --- | --- | --- | --- |
| [516922.jpg](https://eadn-wc04-13179453.nxedge.io/wp-content/uploads/2019/10/516922.jpg) | Trois quarts, tête dirigée vers la gauche | Voûte crânienne, corne, profondeur des épaules, quatre membres et courte queue en lame | Avant-bras devant une partie du thorax ; racines de tubes et membres éloignés superposés |
| [516923.jpg](https://eadn-wc04-13179453.nxedge.io/wp-content/uploads/2019/10/516923.jpg) | Face, corps entier | **Trois paires de tubes dorsaux**, bouclier crânien, mâchoires externe/interne, quatre membres | Corne et longueur du crâne en raccourci ; queue cachée |
| [516924.jpg](https://eadn-wc04-13179453.nxedge.io/wp-content/uploads/2019/10/516924.jpg) | Côté opposé, tête dirigée vers la droite | Profil de la voûte, corne, queue courte et proportions épaules/hanches | Surface dorsale complète et certaines racines éloignées masquées |

La photo 516922 fournit déjà une silhouette tête vers la gauche. La photo 516924 contraint l'autre côté et la queue. Les six tubes appartiennent à l'anatomie documentée ; leur visibilité à un angle donné dépend de l'occlusion par le crâne et les tubes proches. Il faut conserver quatre membres griffus, la grande voûte crânienne, la corne antérieure, les deux niveaux de mâchoire et la queue courte. Une longue queue de Warrior ne correspondrait pas à ces photos.

Aucune vue fabricant strictement dorsale ou orthographique n'a été inspectée. Les surfaces cachées et la projection à 35° restent des reconstructions. Les matériaux de plastique translucide photographiés ne donnent pas une mesure biologique ni une réponse d'éclairage canonique.

### Couverture existante vérifiée

Les entrées de `data/individual-sprites-v160.json` portent `directionCoverage: ["east_authored"]` et `mirrorSafe: false`. Le manifeste indique explicitement que l'ouest manque et utilise le rendu tactique de repli. La vue est oblique est `assets/enemies/individual_v160/fr_rhino_neca_2020__three_quarter_east.png`, 1402 × 1122, empreinte `fa9e12ca885c0ac6999e00b6212b83e0d76a3c63d4a3df28144daca3bd586698`.

Dans cette ancienne sortie, cinq tubes sont individuellement visibles et la région du sixième est masquée ; la vue du dessus V160 en distingue six. Cette observation ne permet pas d'inventer une implantation différente. Les marges alpha de la vue est ne sont que de 9 pixels en haut et 11 en bas : le nouveau cadrage ouest doit laisser davantage d'espace aux tubes, à la corne et aux pieds.

## Crusher — Fireteam Elite 2021 : toujours reporté

`fr_fte_crusher` reste distinct du Crusher de *Colonial Marines* et des identités de *Dark Descent*. Cette revue ne crée aucun refus nouveau et n'autorise aucun renommage d'un sujet refusé. Le problème actuel est la preuve visuelle : la revue V151 signalait déjà une capture floue, partiellement masquée par un Marine, et l'absence de détails dorsaux établis.

Une [image attribuée à Vertell](https://www.deviantart.com/vertell/art/Xenomorph-Crusher-Aliens-Fireteam-Elite-1114533591) a pu être téléchargée et inspectée. Elle présente un quadrupède entier dans un décor de studio, un bouclier crânien bilobé, des épaules massives et une queue segmentée relevée. Le JPEG fait 1280 × 960 pixels, 161302 octets, SHA-256 `4f03bd0545e12c8e315c63824fc0fda22afe63f255fbb086874d130d6eef1945`.

La page de l'auteur est restée inaccessible. **Ni la date 2024 suggérée initialement, ni un crédit Cold Iron, ni l'absence de modification du modèle ne sont vérifiés.** Ces mentions ne sont donc pas retenues comme preuve. Une seule vue tierce ne suffit pas à certifier le modèle de l'édition 2021 ou les parties cachées.

| Piste nouvelle ou revérifiée | Résultat effectif |
| --- | --- |
| [Art Bully — Fireteam Elite](https://www.artbully.co/aliens-fireteam-elite) | Page primaire HTTP 200 ; aucun asset Crusher attribué ou lisible établi dans les travaux présentés |
| [Site officiel du jeu](https://www.aliensfireteamelite.com/en/) | Page HTTP 200 ; liens de captures génériques identifiés, sans image Crusher inspectée |
| [AVP Galaxy — galerie concept art](https://www.avpgalaxy.net/games/aliens-fireteam/gallery/concept-art/) | Galerie indexée ; accès HTTP 403, aucun nouveau média inspecté |
| [SFMlab — page historique](https://sfmlab.com/project/b51489f9-2275-4a75-a546-81a758dca245/) | Protection anti-bot ; aucun contournement ni modèle téléchargé. La vignette publique trouvée dans l'index renvoie 404 |
| [GamePressure — capture V151](https://www.gamepressure.com/aliens-fireteam-elite/gfx/word/632463031.jpg) | HTTP 403 cette session ; les limites historiques de lisibilité restent ouvertes |
| [GameSpot — guide de 2021](https://www.gamespot.com/articles/aliens-fireteam-elite-xenomorph-enemy-guide-every-type-and-how-to-kill-them/1100-6495612/) | Article lu ; comportement décrit, aucune photographie Crusher permettant une seconde vérification morphologique |
| [Gameplay AcidGlow, 23 août 2021](https://www.youtube.com/watch?v=XcDO-pvweAQ) | Piste indexée avec passages Crusher ; aucune image extraite ou inspectée, donc aucune corroboration visuelle comptée |

Les résultats concernant *Fireteam Elite 2* en 2026 et les modèles d'autres jeux sont exclus de ce candidat. Pour reprendre sa production, il faut une vue lisible attribuable au jeu de 2021 ou à son artiste de modèle, indépendante du seul rendu tiers, puis contrôler les volumes et les proportions qui sont encore cachés. **Aucune génération Crusher n'a été demandée par cette revue.**

## Traçabilité et limites

La vérification des exclusions locales s'appuie sur le registre V167 ; le rafraîchissement central et la revue des alias du lot courant sont consignés séparément dans `source-screening.json`. Les références photographiques et les pages téléchargées restent dans le répertoire de recherche temporaire. Aucun de ces médias protégés n'est ajouté au dépôt. Le JSON enregistre leurs reçus et la correspondance URL/fichier/empreinte.

Les sorties générées doivent faire l'objet d'une revue indépendante après réception : orientation, identité, anatomie visible, queue et extrémités complètes, transparence, cadrage et cohérence avec les autres vues. Cette revue de sources ne déclare aucune sortie nouvelle approuvée et ne prétend pas compléter un cycle d'animation.
