# V1.52 — Facehuggers, Warden et terrain en trois quarts

Date : 13 décembre 2026. Base du lot : `f4c05b5a1ab45709127a1d207bea44e1bbac8f45`, branche `codex/v145-individual-sprites`, PR #121. Ce chapitre décrit la branche de travail ; il n’atteste pas une mise à jour du site public.

## Accès aux nouvelles vues

Trois PNG supplémentaires sont raccordés à **Vue de mission → Trois quarts**. Le choix reste disponible à l’accueil, dans la préparation des missions et dans la pause de Survie et d’Expédition. Il accompagne la sauvegarde. Les nouvelles vues utilisent les identités, statistiques, collisions et fenêtres d’apparition existantes.

L’[atelier V1.52](../../prototype/galerie-individuels.html?lot=152) permet d’inspecter chaque PNG, son ancre, son échelle et les deux projections. **Retrouver en jeu** propose les destinations établies par les registres de missions, avec leurs conditions d’accès, en conservant la projection choisie.

| Sujet | Présence réelle dans les pools | Rayon existant |
| --- | --- | ---: |
| Facehugger de l’Auriga | Archives · simulation, lot 3, dès 5 min | 6 |
| Facehugger de Romulus | Survie : Renaissance dès 10 min ; Archives · simulation dès 5 min | 6 |
| Synthétique Warden de Fireteam Elite | Archives · simulation, lot 2, dès 5 min | 12 |

Une fenêtre d’éligibilité ne garantit pas une apparition dans chaque partie. Auriga et Warden ne sont pas ajoutés à une horde de film qui ne les utilisait pas. Les scènes du contrôle visuel placent volontairement les sujets dans le renderer Expédition pour éprouver leurs appuis ; elles ne constituent pas une nouvelle mission canonique.

Le Facehugger de Romulus conserve son cycle dorsal historique **feel / pass / step** en vue zénithale. La pose statique V1.52 est sélectionnée en trois quarts. Les deux Facehuggers autorisent le miroir horizontal de leur pose Est. Le Warden tient son fusil avec une latéralité définie : sa vue Est ne prétend pas couvrir l’Ouest par miroir. Une direction non couverte conserve le secours tactique existant.

## Images réellement produites

**Quatre appels ont produit quatre PNG. Trois sont intégrés ; le premier essai Romulus est écarté en revue pour queue trop courte. Aucun refus de génération n’a été reçu dans ce lot. Trois autres cibles sont différées faute de références suffisantes, sans appel.**

Le registre passe de 179 à **182 entrées**, de 168 à **171 chemins distincts**, avec **162 sujets inchangés**. L’inventaire passe de 746 à **749 PNG**. Les lots V1.47–V1.52 totalisent **21 variantes de trois quarts utilisables**. Chaque export retenu conserve les octets du PNG original reçu.

| Export | Dimensions | Facteur de largeur | Ancre | Directions dessinées ou réutilisées |
| --- | --- | ---: | --- | --- |
| Facehugger Auriga | 1774 × 887 | 5,4 | [0,60 ; 0,60] | Est ; Ouest par miroir autorisé |
| Facehugger Romulus | 2172 × 724 | 5,0 | [0,76 ; 0,55] | Est ; Ouest par miroir autorisé |
| Warden FTE | 1024 × 1536 | 4,0 | [0,43 ; 0,93] | Est uniquement |

Les dimensions et facteurs règlent le dessin dans le moteur. Ils ne constituent pas des dimensions métriques canoniques. Les ancres correspondent au contact du corps ou des pieds avec le sol ; la longue queue de Romulus ne décale pas le pivot au centre géométrique de l’image.

### Auriga : reprise du rejet anatomique V1.51

V1.51 avait reçu deux véritables PNG du Facehugger de l’Auriga, puis les avait écartés car sept membres seulement restaient lisibles. V1.52 repart du second de ces fichiers, identifié par son nom et son empreinte dans le journal V1.51, pour ajouter le quatrième membre éloigné.

La revue indépendante retrouve **quatre membres proches et quatre éloignés**, avec des extrémités distinctes, ainsi qu’une seule queue continue. Deux membres éloignés se croisent en projection mais leurs racines et pointes restent traçables. La marge supérieure ne mesure que huit pixels au seuil alpha 32 ; aucune coupure opaque n’est constatée.

Le nouveau contrat `historical_generated_view` distingue ce cas d’un ancien export runtime : le fichier de départ avait été reçu mais jamais intégré. Le validateur contrôle le journal historique fixé, son résultat réel `generated`, le nom du PNG et son SHA-256. Il n’efface ni le rejet QA antérieur ni les refus historiques d’autres sujets.

Les références Auriga inspectées lors de V1.51 contraignent surtout le corps. L’élévation, les longueurs fines et cette pose de marche restent reconstruites ; l’image n’est pas déclarée conforme 1:1.

### Romulus : référence du fabricant et correction de la queue

Les photographies de fabrication proviennent de [Wētā Workshop, Alien: Romulus](https://www.wetaworkshop.com/projects/alien-romulus). Quatre images inspectées contraignent le relief dorsal, les membres, les poches et la longueur de la queue : `AlienRomulus_Manufacture_011`, `012`, `016` et `008`. Leurs URL exactes et empreintes sont conservées dans le journal.

La première génération présentait huit membres lisibles mais une queue trop courte. Une correction ciblée a produit le PNG retenu, avec une queue entière beaucoup plus proche de la marionnette complète. Les huit membres restent visibles et les compositions sur fond clair et sombre montrent un détourage utilisable.

Ces photographies montrent différentes positions de manipulation des marionnettes. La posture rampante en trois quarts est reconstruite ; aucune mesure photogrammétrique n’établit l’exactitude des proportions ou de l’angle demandé.

### Warden : apparence du jeu publié

La référence est la capture du jeu portant directement le libellé **SYNTH WARDEN**, reproduite dans le [guide des synthétiques de Fireteam Elite](https://www.gamespot.com/articles/aliens-fireteam-elite-synthetic-enemy-guide-every-type-and-how-to-kill-them/1100-6495625/). Le journal identifie le fichier exact `3872034-afesynths(2).jpg` et son empreinte.

La capture établit la casquette sombre, le visage pâle, les plaques claires du torse et des tibias, la tenue sombre et le fusil. Elle a été l’unique entrée visuelle du générateur. L’attribution provisoire fondée sur une silhouette promotionnelle a été corrigée avant tout appel. En particulier, la mention d’une apparence rouge dans le commentaire V1.51 ne sert plus de référence au Warden final ; les documents historiques restent conservés comme historique.

La main droite tient la détente et la gauche soutient l’arme. Le corps, les pieds et le canon sont entiers. Le fond fumé visible dans les canaux RGB bruts disparaît lors du compositage alpha : les vérifications sur fond clair, sombre et dans le renderer n’ont pas justifié de nouvel appel. Les faces masquées de l’arme, les coutures et les emblèmes fins restent interprétés à partir d’une seule vue finale.

## Cache du terrain corrigé

Le cache du sol utilisait la même échelle sur les deux axes. En trois quarts, le renderer applique pourtant une échelle verticale différente. Le rectangle du cache couvrait donc une mauvaise portion du monde et le quai de Hadley pouvait disparaître sous la roche.

Le cache conserve désormais les deux échelles, déprojette ses limites verticales avec la bonne valeur et se reconstruit quand la projection change. Il reste réutilisé tant que cette projection et les autres paramètres restent identiques. Les collisions, le déplacement et la sauvegarde ne sont pas modifiés.

Sur la même scène Canvas, la différence RGB moyenne entre cache et rendu direct passe de **27,41 à 2,75** en trois quarts. La mesure zénithale reste à **0,19**. Ces valeurs démontrent la correction du placement du quai et de ses marquages ; des différences fines de rééchantillonnage demeurent. Aucune identité pixel ou amélioration de performance n’est revendiquée. Voir la [comparaison avant/après](../art/v152/ground-cache-comparison.png) et son [relevé](../art/v152/ground-cache-review.json).

## Manquants et audit de couverture

L’[audit exhaustif de départ](../art/v152/inventory-audit.json) porte sur les **91 ennemis runtime**, dont 73 avaient une entrée individuelle. Au début du lot, 18 avaient une vue trois-quarts utilisable et 73 en étaient encore dépourvus. Parmi ces derniers, 39 restaient éligibles à une recherche de référence après exclusion des refus historiques : quatre xénomorphes, un clone ambigu, treize synthétiques et vingt et un humains. Cette éligibilité ne suffit pas à autoriser une reconstruction sans image primaire inspectée.

| Cible non produite | Preuve encore nécessaire |
| --- | --- |
| Crusher FTE | Vue primaire complète et lisible du corps de cette variante ; pas de substitution par le Crusher d’ACM, de Dark Descent ou de FTE2. |
| Facehugger d’Isolation | Capture primaire suffisamment lisible de l’anatomie complète. Les captures candidates n’ont pas pu être inspectées ; une comparaison du laboratoire ne montre pas la créature. |
| Working Joe Hazard d’Isolation | Vue confirmant le costume complet de cette variante. Le portfolio du créateur est identifié, mais ses images n’ont pas été accessibles ; le Joe standard ou FTE ne remplace pas le Hazard. |

Ces trois résultats sont `deferred_reference_gap`, avec `path: null` et `attempted: false`. Ils ne sont comptés ni comme appels ni comme refus. Les anciens journaux recensent 69 événements de refus avant cette passe ; ils restent conservés et les sujets refusés ne sont pas réessayés sous un alias.

Après ce lot, 21 des 91 ennemis disposent d’une trois-quarts utilisable dans le registre. **Le reste du roster, les autres directions, les cycles complets et les décors adaptés à la profondeur restent ouverts.** Une seule vue statique supplémentaire ne termine pas une caste.

## Traçabilité et vérification

Le [manifeste](../../data/individual-sprites-v152.json), le [journal des appels](../../data/generation-individual-sprites-v152.json) et la [réconciliation du catalogue](../../data/art-runtime-reconciliation.v152.json) relient les prompts exacts, les entrées réellement soumises, les références, les empreintes et les décisions. Les photographies sources restent hors du dépôt. Les manifests, registres et PNG historiques sont préservés.

La [revue du code](../art/v152/code-review.json), la [revue artistique indépendante](../art/v152/independent-art-review.json) et les [25 cas du contrat de provenance](../art/v152/contract-validation.json) complètent les contrôles du renderer et des données. Les tests de terrain utilisent le véritable chemin de cache et vérifient la plateforme, la transition entre vues, la réutilisation et l’absence de mutation de l’état sérialisé.

Les planches [appuis et projections](../art/v152/projection-creatures.png), [scène Expédition](../art/v152/projection-world.png) et [galerie](../art/v152/gallery-oblique.png) proviennent du code du jeu exécuté dans Canvas natif. Elles ont été inspectées : silhouettes entières, contacts cohérents et transparence propre. La provenance du PNG réellement dessiné est vérifiée par son URL, y compris lorsque le cycle Romulus possède une autre instance d’image du même fichier historique.

Ces preuves ne constituent pas des captures de navigateur ni un playtest mobile. Les trois exports restent `GENERATED_REVIEW_PENDING`, `artisticallyApproved: false` et `completeAnimationCycle: false`. L’angle de 35° est une consigne de génération, pas une mesure certifiée. Les résultats complets des tests et constructions sont consignés dans le [rapport final local](../art/v152/validation-summary.json). Les contrôles GitHub sont suivis sur le commit publié de la PR, séparément de tout déploiement.

## Résultats finaux de validation locale

- **1 762 tests Node réussis sur 184 fichiers**, sans échec, test ignoré ou annulé.
- **Onze validateurs Python concernés réussis** : bible, expansion, lots V1.45–V1.52 et inventaire PNG.
- **Construction web et six pages autonomes réussies**. Les trois PNG sont conservés à l’identique dans le web, la Survie, l’Expédition et la galerie, soit **12 comparaisons SHA-256** réussies.
- **182 entrées et 217 destinations** vérifiées dans le module extrait de la galerie autonome : fichiers cibles existants, noms de pages corrects, projection conservée et lien verrouillé retiré avec un profil neuf. Les trois nouvelles poses couvrent quatre destinations : Auriga vers les Archives, Romulus vers sa Survie et les Archives, Warden vers les Archives.
- **Six sélections de galerie** contrôlées à deux largeurs ; trois planches de sprites et la comparaison de cache relues.

Les [résultats Node](../art/v152/node-validation.json), les [gates Python](../art/v152/python-validation.json) et les [contrôles des constructions](../art/v152/build-validation.json) conservent les mesures. Le premier passage du banc visuel Expédition comparait l’identité des objets `Image` et ne reconnaissait pas l’instance propre au cycle Romulus, pourtant chargée depuis le même PNG. Le banc V1.52 trace désormais l’URL source du fichier réellement composé, y compris à travers le cache de texture. Aucun changement de priorité du cycle en jeu n’a été nécessaire.
