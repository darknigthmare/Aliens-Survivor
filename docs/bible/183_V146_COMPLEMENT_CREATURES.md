# 183 — V1.46 : cinq créatures supplémentaires

Date : 13 décembre 2026. Base : `240a069abbe65514be1c07a6b1f925a5caa57aa3`, branche `codex/v145-individual-sprites`, PR nº 121. Cette livraison reprend la génération après les 137 PNG V1.45.

## Résultat livré

**Cinq PNG individuels sont ajoutés et raccordés au rendu des créatures existantes.** Chaque original mesure **1 254 × 1 254 pixels**, en RGBA 8 bits avec transparence réelle. Le dossier `assets/enemies/individual_v146/` contient exactement ces cinq fichiers. Le total de l'inventaire d'art passe de **719 à 724 PNG** ; le registre individuel courant passe de 151 à **156 identités**, utilisant 146 chemins distincts.

| Créature | Identifiant du jeu | Version retenue | Réserve principale |
|---|---|---|---|
| Deacon — *Prometheus* | `fr_deacon` | Première génération dorsale | Pose très basse et dessus du crâne reconstruit |
| Newborn — *Alien: Resurrection* | `fr_newborn` | Correction de caméra | Mains/épaules trop épaisses ; visage non visible dans cet angle |
| Xénomorphe de Renaissance — *Alien: Romulus* | `fr_romulus_warrior` | Correction du raccord crâne/épaules | Arrière du dôme très effilé ; adulte intact, pas Scorched fissuré |
| Guerrier — *Aliens: Dark Descent* | `fr_dd_warrior` | Première génération dorsale | Crâne trop avancé, arête médiane trop plate, tubes très réguliers |
| Prétorien — *Aliens: Dark Descent* | `fr_dd_praetorian` | Première génération dorsale | Étendue du front ocre et régularité des nervures à revoir |

Le [manifeste de livraison](../../data/individual-sprites-v146.json) enregistre pour chaque fichier les dimensions mesurées, octets, SHA-256, alpha, limites visibles, pivot, facteur de taille, références et réserves artistiques. La [réconciliation de l'inventaire](../../data/art-runtime-reconciliation.v146.json) distingue les cinq ajouts du précédent lot.

## Fidélité, perspective et proportions

Le contrat de cette passe reprend la caméra V1.45 : **vue dorsale orthographique à 90°, personnage orienté vers l'est, fond transparent**. Les poses sont toutes basses ou accroupies. Elles ne représentent ni une posture debout ni une animation de marche terminée.

Les images de référence disponibles montrent surtout des profils et des trois quarts. La projection supérieure est donc une reconstruction. Aucune image n'est étiquetée « reproduction 1:1 validée » : le statut reste `GENERATED_REVIEW_PENDING`, avec les écarts propres à chaque créature. Le style, les silhouettes et les appendices sont comparés aux sources ; une référence authentique du dessus manque encore.

| Créature | Sources utilisées | Nature et limites des sources |
|---|---|---|
| Deacon | [NECA, Prometheus Series 2](https://store.necaonline.com/blogs/news/shipping-now-prometheus-series-2-figures-check-out-the-action-shots) ; trois photographies | Figurine sous licence, vues obliques ; pas une mesure du modèle numérique du film |
| Newborn | [NECA, Deluxe Newborn](https://necaonline.com/2019/02/alien-resurrection-7-scale-action-figure-deluxe-newborn/) ; trois photographies | Face, profil et dos obliques ; crâne supérieur et pose basse reconstruits |
| Romulus | [Legacy Effects, Alien: Romulus](https://www.legacyefx.com/alien-romulus) ; corps entier et détail du dôme | Photographies du travail de fabrication ; la fissure de Scorched n'est pas appliquée à cet adulte intact |
| Guerrier Dark Descent | [Tamás Kerti, Warrior](https://tomycurti.artstation.com/projects/9EKqaN) ; trois rendus | Rendus de présentation du créateur du modèle, pas des captures de combat ; proportions pensées pour la lecture RTS |
| Prétorien Dark Descent | [Tamás Kerti, Praetorian](https://tomycurti.artstation.com/projects/39GyG2) ; trois rendus | Rendus du modèle sous plusieurs angles ; dessus et articulation de la pose reconstruits |

Les URL exactes des images et les prompts effectivement envoyés figurent dans le [journal de génération](../../data/generation-individual-sprites-v146.json). Les photographies externes servent de références locales ; elles ne sont pas redistribuées dans les assets du jeu.

### Corrections effectuées et versions écartées

Le premier Newborn présentait un angle trop oblique. Sa version corrigée rétablit une lecture dorsale, deux bras et deux jambes, sans queue ni tubes dorsaux parasites. Le visage reste masqué par le crâne et ne peut pas être validé depuis cette vue.

La première version de Romulus projetait trop le crâne en avant. La correction retenue augmente son recouvrement sur le cou et les épaules, en conservant les quatre tubes, les membres et la queue entière.

La correction du Guerrier améliorait ce recouvrement, mais inclinait visuellement le crâne sur le côté alors que le corps restait dorsal. Elle est écartée. Une dernière tentative de correction dorsale a été bloquée par le générateur sans produire d'image. La première version, plus cohérente avec la caméra, est conservée avec ses écarts explicitement ouverts.

## Génération : résultats exacts

Cette passe comprend **10 appels**, donnant **8 images** et **2 refus sans fichier**. Sur les huit images, cinq sont sélectionnées et trois sont remplacées ou écartées pour leur caméra/anatomie. Ces trois variantes ne sont pas comptées comme des exports supplémentaires ni comme des frames d'animation.

**Big Chap reste manquant.** L'appel consacré à `fr_big_chap` a renvoyé `moderation_blocked`, catégorie `other`, sans image. Aucun motif plus précis n'a été fourni. Le deuxième refus concerne la dernière correction du Guerrier déjà illustré. Les réponses et identifiants de requête sont conservés dans le journal ; aucun fichier vide ou sprite d'une autre créature ne tient lieu de résultat.

Les quatre poses historiques de Big Chap sous `assets/enemies/xeno_big_chap/alien_1979/` restent absentes. Le lot n'ajoute **aucun cycle complet d'animation**.

## Raccordement au jeu

Le registre `individual-sprite-registry-current.mjs` compose V1.45 et V1.46. Un contrôle interdit d'écraser un ID déjà illustré. Le chargeur utilisé par `drawFranchiseEnemy` demande les nouvelles images lorsque les cinq identités existantes sont rencontrées. Pendant le chargement ou en cas d'échec, le rendu de secours existant reste disponible. Les frames dédiées déjà présentes gardent leur priorité.

Les rayons de collision et les règles de combat existants sont conservés. Les pivots se placent sur le tronc plutôt qu'au milieu de l'image complète, afin que la longueur de la queue ne décale pas la rotation. Les facteurs d'affichage sont des réglages de lecture à l'échelle du jeu ; ils ne constituent pas une certification de taille métrique issue du film.

| Créature | Rayon existant | Pivot normalisé | Largeur du canevas affiché |
|---|---:|---|---:|
| Deacon | 11 | `[0.40, 0.50]` | `rayon × 6.4` |
| Newborn | 15 | `[0.43, 0.50]` | `rayon × 5.6` |
| Romulus | 10 | `[0.54, 0.52]` | `rayon × 6` |
| Guerrier Dark Descent | 11 | `[0.53, 0.50]` | `rayon × 6` |
| Prétorien Dark Descent | 15 | `[0.57, 0.48]` | `rayon × 6` |

L'[atelier individuel, filtre V1.46](../../prototype/galerie-individuels.html?lot=146), permet de parcourir les cinq exports, voir leur ancrage et leur rendu aux différentes échelles, et tourner leur image. **La rotation moteur d'une pose ne constitue pas huit directions dessinées.** Les PNG originaux sont conservés sans recadrage ni redimensionnement destructif.

## Préservation de l'historique

Les manifestes, résultats de génération, empreintes et PNG V1.45 restent inchangés. Leur statut décrit le lot historique ; le complément V1.46 porte le résultat actualisé de ces six identités planifiées. Les 719 fichiers précédents restent exigés par l'inventaire, auquel s'ajoutent uniquement les cinq chemins du nouveau manifeste. Les anciennes preuves de performance ne sont pas réécrites pour faire croire à une nouvelle mesure.

## Vérification de livraison

Résultats exécutés et conservés dans le [rapport de validation](../art/v146/validation-results.json) :

| Contrôle | Résultat |
|---|---|
| Tests Node V1.45/V1.46 ciblés | **12 réussis, zéro échec** : registre courant, véritable rendu de franchise, chargement/échec et absence des poses Big Chap |
| Inventaire d'art et empreintes | **724 PNG vérifiés**, dont cinq ajouts V1.46 ; historique conservé |
| Contrôles V1.45, créatures V1.28 et preuves V1.29 | Réussis ; aucune ancienne mesure de performance remplacée |
| Construction web | Réussie ; les cinq copies PNG correspondent exactement aux fichiers source |
| Galerie autonome hors ligne | Réussie : **5 modules, 146 ressources** ; les cinq PNG embarqués correspondent octet pour octet aux originaux |
| Bible et expansion | Réussies ; le validateur de liens accepte maintenant les paramètres de l'URL de galerie |
| Rendu natif des modules du jeu | Cinq créatures décodées et dessinées avec leurs rayons réels, aux échelles ×1/×2/×3 et à quatre orientations ; aucun changement de pivot nécessaire |
| Galerie interactive dans Chromium | **Bloquée par l'environnement** : le lanceur existe, mais son exécutable manque ; aucune capture navigateur ni validation d'interaction n'est revendiquée |

Les preuves comprennent la [comparaison des tailles et pivots](../art/v146/renderer-creatures-scale.png), les [rotations](../art/v146/renderer-creatures-rotations.png), la [revue visuelle](../art/v146/visual-review.json), le [contrôle des ressources embarquées](../art/v146/build-checks.json) et le [blocage navigateur](../art/v146/gallery-browser-checks.json). Les planches proviennent du rendu Canvas natif des modules réels ; elles ne sont pas des captures d'une partie complète.

Le contrôle automatique des fichiers et du chargement ne valide pas à lui seul la fidélité artistique, les animations, une partie complète ou la fluidité sur téléphone réel.

## Travail encore ouvert

Big Chap et ses quatre poses restent à produire. Les cinq nouvelles créatures demandent encore des poses debout ou de marche cohérentes avec leur locomotion, leurs attaques et réactions, ainsi qu'une revue plus fine des écarts recensés. Les autres manquants de la couverture V1.45 restent ouverts hors de ces cinq identités. Cette livraison clôt un lot de génération et son raccordement, pas l'intégralité de la production d'art du jeu.
