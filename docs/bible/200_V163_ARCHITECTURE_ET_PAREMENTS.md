# V1.63 — Architecture, parements et profondeur

## Livraison du lot

La V163 ajoute **trois PNG originaux** pour les faces sud de trois éléments de terrain existants : pilier Engineer, niche Engineer et paroi nervurée du Derelict. Cinq appels réels à `image_gen` ont produit cinq images : trois retenues, deux sorties intermédiaires non retenues, aucun refus et aucun échec technique. Les octets des trois sorties choisies sont conservés sans retouche locale. Le [journal de génération](../../data/generation-individual-sprites-v163.json) contient les prompts exacts, l’ordre des références, les empreintes des cinq résultats et la filiation des corrections.

Le lot part du commit V162 `87998f5f96b0b1ed9849f9bbd7855f77a2f130ed`. Le [manifeste](../../data/individual-sprites-v163.json) ajoute trois vues de sujets historiques, sans nouvelle identité. Le [catalogue audité](../art/v163/runtime-audit-current.json) atteint **225 entrées, 212 fichiers de catalogue distincts et 170 sujets** ; le [rapprochement des assets](../../data/art-runtime-reconciliation.v163.json) compte **790 PNG**. Les 217 entrées admissibles au rendu, 7 d’inspection et 1 de briefing restent distinguées. Les 224 entrées avec destination incluent les éléments routés d’inspection : ce total ne signifie pas 224 rencontres garanties.

La disponibilité reste partielle : face sud dessinée, autres normales et coins sans face sud conservant les chemins historiques. Les deux sols restent leurs textures planaires existantes dans les deux caméras. L’[atelier V163](../../prototype/galerie-individuels.html?lot=163) expose les nouvelles élévations et leur couverture. Les ennemis restent à **36 identités sur 94** avec une vue individuelle trois quarts ; les **58 manques** correspondants ne sont pas modifiés par ce lot d’architecture.

## Identités et sources

| Sujet | Source de conception conservée | Attribution historique | Destination |
| --- | --- | --- | --- |
| `prop_engineer_pillar` | [Cap modulaire V145](../../assets/props/individual_v145/prop_engineer_pillar.png) | Prometheus / Covenant Engineer architecture modular adaptation | LV-223 et Planète 4 |
| `prop_engineer_niche` | [Niche modulaire V145](../../assets/props/individual_v145/prop_engineer_niche.png) | Prometheus / Covenant Engineer architecture modular adaptation | LV-223 et Planète 4 |
| `prop_derelict_wall` | [Parement V145](../../assets/props/individual_v145/prop_derelict_wall.png) | Alien (1979) Derelict ribs — modular adaptation | Survie du Derelict |

Les [prompts V145](../art/V145_HERO_PROP_PROMPTS.md) décrivent des adaptations modulaires. Les caps établissent palette, rainures et silhouette en vue du dessus ; ils ne donnent pas une hauteur de plateau mesurée. La V163 conserve leurs attributions et le statut `GENERATED_REVIEW_PENDING`, avec `artisticallyApproved:false`. L’acceptation pour intégration documentée ne vaut pas certification artistique ou reproduction 1:1.

Les photographies de plateau publiées par [Rob Sollis](https://www.robsollisceramics.co.uk/prometheus-film-set), fabricant des ampoules de *Prometheus*, ont été inspectées avant génération. La photo 13 apporte le vocabulaire des piliers cannelés et pieds évasés ; la photo 12 celui de l’encadrement monumental pour la niche. La photo 11 a été examinée pour le contexte des parois, sans être donnée aux appels retenus. Les images restent hors du dépôt ; leurs URLs, empreintes et rôles sont consignés dans la [provenance des références](../art/v163/reference-provenance.json).

Pour le Derelict, les quatre vues de la [maquette de production attribuée à H. R. Giger](https://natedsanders.com/LotDetail.aspx?inventoryid=47791) servent de référence secondaire aux côtes et conduits fossilisés. Le plan du jeu, la hauteur de coupe et l’assemblage ne reproduisent pas les mesures de cette maquette. La [page officielle de Giger](https://www.hrgiger.com/alien.htm) et les [concepts publiés par Walt Disney Archives](https://d23.com/prometheus-10th-anniversary-celebration/) documentent la famille de conception. Le lien Behance hérité de V145 est conservé comme provenance historique ; sa nouvelle accessibilité n’a pas été vérifiée.

Le [contrôle des refus](../art/v163/source-screening.json) relit les empreintes des 24 sources locales examinées, conserve les refus historiques et distingue les modules d’architecture de l’identité de créature `fr_engineer`. Aucun des trois sujets architecturaux ne correspond aux 60 sujets refusés recensés. Le registre central reste son instantané local épinglé, sans nouvelle consultation distante revendiquée.

## Sélection, alpha et dimensions

La [revue artistique indépendante](../art/v163/independent-art-review.json) et la [synthèse de sélection](../art/v163/architecture-art-review.json) acceptent les trois PNG comme adaptations documentées. Le pilier prolonge son cap lobé en fûts annelés ; la niche reste basse, avec trois bandes d’arc et deux pieds. Le Derelict initial comportait quatre travées trop comprimées dans une cellule de 32 unités. Une correction a isolé une travée, puis un dernier appel a repris l’alpha. La sortie intermédiaire est remplacée sans conclure à un halo visible à partir de son seul aperçu RGB. La transparence effective du résultat final a été contrôlée en composition Canvas.

| Export sud | Dimensions originales | Alpha utile ≥ 32, bornes exclusives | Repères de pose en pixels | Largeur du canevas dessiné | Hauteur visible au-dessus de l’appui |
| --- | --- | --- | --- | ---: | ---: |
| [Pilier](../../assets/props/individual_v163/prop_engineer_pillar__three_quarter_south.png) | 1060 × 1484 | `[183,73,878,1406]` | `[183,1403]` → `[877,1403]` | 48,8761 px | 61,3256 px |
| [Niche](../../assets/props/individual_v163/prop_engineer_niche__three_quarter_south.png) | 1312 × 1199 | `[76,99,1235,1105]` | `[76,1104]` → `[1234,1104]` | 36,2556 px | 27,7720 px |
| [Derelict](../../assets/props/individual_v163/prop_derelict_wall__three_quarter_south.png) | 1024 × 1536 | `[113,111,911,1422]` | `[195,1420]` → `[834,1420]` | 51,2801 px | 65,5524 px |

Ces largeurs décrivent tout le canevas transparent. Le segment de montage choisi occupe toujours 32 unités. Les hauteurs utiles brutes, avant découpage sous la ligne d’appui, valent respectivement 61,4640, 27,7997 et 65,6526 pixels. Pilier haut et niche basse forment une variation assumée du décor ; aucune hauteur commune de 42–48 pixels ou dimension de plateau en mètres n’est revendiquée.

La silhouette à alpha ≥ 32 ne touche aucun bord. Quelques pixels à alpha 1 et les franges faibles des sorties restent intacts. Le Derelict possède un maximum d’alpha **254**, conservé tel quel ; les sondes du fond extérieur atteignent seulement 0–1. La niche garde une sonde transparente `[540,720,770,970]`, elle aussi à alpha 0–1, reliée à la transparence extérieure par le bas. Il s’agit du vide du dessin ; la collision de la case demeure celle du mur historique, sans passage jouable.

## Présence réelle dans les quartiers

Les vues du dessus continuent d’utiliser `drawIndividualWall`. Les nouveaux volumes sud passent par `dessinerFacadesArt`, appelé par `dessinerArchitectureQuartiers` : ils sont ajoutés après le cache du sol dans la file de profondeur commune avec les acteurs. La sélection exige une cellule murale actuelle, un sol au sud et un bord sud prévu par le plan. Les portes originales sont exclues même lorsqu’elles sont fermées ; l’emprise illustrée du siège du pilote l’est également.

Les piliers et niches concernent l’habillage `ingenieur`. LV-223 l’utilise dans les Galeries, la Chambre du dôme et la Crypte ; Planète 4 dans la Citadelle et l’Atelier et nécropole. Les ouvertures normales suivent les seuils existants de 4, 10 et 16 minutes à LV-223, de 4 et 10 minutes à Planète 4. Le parement du Derelict appartient aux zones Entrée et galeries, Salle du pilote et Soute aux œufs ; plateau et abords restent rocheux. Le calendrier normal du Derelict demeure 4, 10, 16 et 22 minutes. Les sas, règles de parties courtes ou sans fin, quartiers fermés et masques de visibilité conservent leurs effets existants.

L’[audit courant](../art/v163/runtime-audit-current.json) crée réellement les trois missions avec leur arme de départ légitime et le seed 7, puis utilise une grille entièrement ouverte, explicitement préparée pour le contrôle. Le renderer y dessine 307 parements à LV-223 (105 piliers, 202 niches), 337 à Planète 4 (113 piliers, 224 niches) et 244 dans le Derelict après exclusions. Ce sont des comptes de la fixture ouverte, sans vue limitée, pas un nombre d’éléments visibles au lancement ou un parcours humain. Les états initiaux, calendriers, exemples de cellules et invariance de sauvegarde sont enregistrés séparément.

Les destinations restent celles des sujets historiques : `mission_survival_p12`, `mission_survival_c17` et `mission_survival_derelict`. Les liens de l’atelier conservent la caméra choisie. Le [routeur de présence](../../prototype/individual-sprite-missions-v151.mjs), les [plans de survie](../../prototype/quartiers-survies-v144.mjs) et le [plan du Derelict](../../prototype/quartiers-derelict-v144.mjs) font autorité pour ces accès.

## Contrat de montage sud

Les trois IDs portent le suffixe `__three_quarter_south`, avec `projection:three-quarter`, `facing:south`, `mirrorSafe:false`, `directionCoverage:[south_authored]`, `wallEdges:[4]` et `runtimeUse:authored_architecture_face`. `projectionDefault:false` laisse inchangées toutes les sélections génériques historiques. Le renderer architectural choisit explicitement ce parement ; aucune direction d’acteur n’est détournée pour sélectionner un mur.

Les points `groundSpanUV` sont **choisis à partir de repères mesurés** dans le canevas original. Ils représentent l’emprise de pose, pas systématiquement deux pixels opaques : appui peint continu pour le pilier ; enveloppe latérale extrapolée des pieds arrondis pour la niche ; axes des fûts supérieurs reportés à la ligne y=1420 pour le Derelict. Les contacts peints réels de la niche sont centrés en `[190.5,1104]` et `[1118.5,1104]`. Les pieds courbes du Derelict ont des centres proches de x=229,5 et 793,5 ; les prendre comme axes de montage amincirait excessivement les côtes du haut. La comparaison native de trois travées a retenu x=195 et 834.

L’ancre est le milieu du segment choisi. La largeur vaut `32 / (u1 - u0)` ; le rapport du PNG reste intact. Le dessin est découpé latéralement aux limites de la cellule et sous l’appui, avec toute sa hauteur au-dessus de cette ligne. Deux demi-côtes du Derelict se rejoignent ainsi aux travées voisines. Un parement terminal sud emploie aussi ce module découpé ; les autres normales et coins sans sud restent procéduraux.

Le volume est trié à la frontière sud, `y=(rangée+1)*32`. Le parement s’atténue à 32 % lorsqu’il recouvre le joueur placé derrière ; le cap de collision reste présent. Les géométries invalides et images absentes, en chargement ou en erreur gardent le rendu historique. La caméra 35° est une consigne visuelle : ni cette convention d’appui ni l’alpha ne prouvent une calibration optique 3D.

## Vérifications et limites

Les [103 fichiers historiques épinglés](../art/v163/historical-pins.json), dont les anciens manifestes, registres, journaux, trois dorsaux et plans, sont inchangés. Le contrôle V163 rapproche sorties retenues, alpha, dimensions, empreintes et filiation ; la niche est vérifiée par sonde et connexion transparente. L’inventaire vérifie les 790 PNG réels. Les deux tests d’addendum contrôlent la préservation des sélections, les dépendances PNG empaquetables et les destinations.

Le [contrôle de galerie](../art/v163/gallery-dom-checks.json) exécute le module réel dans un DOM préparé avec Canvas natif : six cas à 620 et 350 pixels, trois allers-retours entre dorsal et face sud, liens de mission et sélection ouest Auriga conservée. Les planches [large](../art/v163/gallery-oblique.png) et [étroite](../art/v163/gallery-oblique-narrow.png) ont été inspectées ; les [observations de galerie](../art/v163/gallery-visual-review.json) en donnent la portée. Ce contrôle ne constitue pas un test de CSS dans un navigateur ou sur téléphone. La [relecture indépendante du runtime](../art/v163/runtime-independent-review.json) distingue ses constats sur le code des résultats de scène.

Le [contrôle natif du rendu](../art/v163/architecture-runtime-review.json) comporte **12 vues préparées** des trois vrais plans au seed 7 et **24 comparaisons de pixels identiques à V162** pour les cas dorsaux stabilisés et les façades indisponibles ou invalides. Les planches [LV-223](../art/v163/architecture-lv223.png), [Planète 4](../art/v163/architecture-planet4.png), [Derelict](../art/v163/architecture-derelict.png) et [raccords du Derelict](../art/v163/architecture-derelict-joints.png) montrent profondeur, atténuation, appuis et portes. La preuve utilise le terrain réel et la file d’acteurs ; ses états sont préparés sans avancer la simulation. Elle omet HUD, obscurité et boucle de contrôle. Les sept tests de rendu ciblés passent.

La [suite Node complète](../art/v163/node-validation.json) passe **1 905 tests sur 216 fichiers**, sans échec, annulation ou test ignoré. L’empreinte des sources prototype est identique avant et après. Le contrôle historique des quartiers garde sa limite de **sept lignes de crochet** dans `view.mjs` ; un seul appel architectural V163 exact est reconnu séparément. Les [huit cas du garde-fou](../art/v163/hook-budget-validation.json) vérifient notamment le rejet d’un doublon, d’une signature modifiée et d’un crochet arbitraire supplémentaire.

La [navigation empaquetée](../art/v163/navigation-bundled.json) exécute les véritables modules de la page autonome : **264 destinations**, dont **259 historiques inchangées** et **5 routes ajoutées** aux vues de ces trois sujets. Les six fichiers de destination et les ancres du build web sont présents ; caméra et paramètres hérités sont conservés.

### Construction des pages autonomes

L’export Expéditions a été interrompu par `SIGKILL (-9)`. Le constructeur gardait simultanément plusieurs copies des grandes chaînes HTML et base64 ; l’épuisement mémoire est l’explication retenue, sans mesure système du pic. L’écriture progressive de `build_standalone.py` conserve le format et les octets : les **cinq pages complètes produites avant correction ont exactement les mêmes SHA-256**, et la sixième page Expéditions est désormais complète (335 426 562 octets). Le [rapport de construction](../art/v163/build-validation.json) vérifie un build web, six autonomes, **12 rapprochements d’images incorporées** et **9 modules web**.

Les outils de contrôle lisent désormais les portions nécessaires par blocs. La navigation décode 888 855 octets d’ancres et d’importmap dans la galerie de 282 689 466 octets, sans charger sa table d’images entière en texte. Le vérificateur de build lit les trois PNG intégrés de façon bornée. Cela réduit le besoin de mémoire des outils ; aucune performance de jeu sur appareil n’est déduite de ce correctif.

Le [bilan consolidé](../art/v163/validation-summary.json) lie les résultats à leurs empreintes. Les **30 validations Python passent** ; l’échec initial du budget de crochets et sa seule reprise ciblée restent consignés dans le [rapport Python](../art/v163/python-validation.json). Le format des autonomes, les nouvelles images, les modules web, les directions partielles et les 103 fichiers historiques ont été rapprochés des preuves finales. Les essais sur appareils physiques, la cadence en charge, les autres normales, les hauteurs canoniques et l’approbation artistique restent ouverts. La livraison suit la branche de travail de la PR #121 ; elle n’atteste pas une mise à jour du site public.
