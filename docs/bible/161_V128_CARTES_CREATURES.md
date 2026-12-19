# 161 — v1.28 : six plans de Survie et créatures par œuvre

**Date :** 10 décembre 2026. **Suite de :** [v1.27](160_V127_NAVIGATION_BISHOP_GUERRIER.md). Ce lot implémente BL-COH-44 et avance BL-COH-38 ; la fidélité artistique 1:1, les cycles complets et les playtests humains restent ouverts.

## Six architectures propres aux films — BL-COH-44

Les nouvelles Survies de film utilisent un plan `revision: 3`, avec une base entièrement propre au lieu au lieu du squelette de Hadley. Les six cartes de `film-layouts.mjs` définissent leurs salles, couloirs et boucles, deux sas, point de départ, relais, extraction, caches, conduits, sites d'apparition, mobilier et écologie. Le rendu et les comportements consultent ce même site dérivé de la révision sauvegardée. Les identifiants de mission restent stables.

| Film | Cadre de la carte | Architecture de gameplay |
| --- | --- | --- |
| Alien (1979) | Nostromo | Soute, cuisine, infirmerie, machines, Narcissus, passerelle |
| Alien³ (1992) | Fiorina 161 | Cour, cellules, infirmerie, cantine, fonderie, moule à plomb |
| Resurrection (1997) | Auriga | Détention, clones, laboratoires, cuisine inondée, quai de la Betty |
| Prometheus (2012) | LV-223 | Accès, ampoules, tête, galeries, orrery et pilotes |
| Covenant (2017) | **Planète 4** | Vallée, blés, place, atelier de David, vaisseau, atterrisseur |
| Romulus (2024) | Renaissance | Cryogénie, laboratoire, gravité, jonction, ascenseur, quai |

**Classement : ORI.** Ces agencements sont conçus pour une horde de survivor ; ils ne reconstituent pas des plans de tournage. [Nostromo en jeu](../art/nostromo-survival-v128.png) · [Fiorina en jeu](../art/fiorina-survival-v128.png).

**Correction d'attribution.** Le monde visité dans Covenant est Planète 4 ; Origae-6 est la destination du Covenant. Les libellés actifs sont corrigés, `mission_survival_c17` et les anciens déblocages restent stables. Les anciens chapitres gardent leur historique.

**Compatibilité.** Sans révision explicite, le catalogue historique reste exact ; la révision 2 reprend ses grilles et sa simulation. Les tests comparent des empreintes des cartes et 600 ticks au commit `12dfa7e`. Hadley reste en révision 2. Une sauvegarde de film antérieure ne reçoit pas silencieusement le nouveau plan. Les contrôles incluent les deux sas, leur fermeture/réouverture et la reprise.

**Mesures.** [Rapport complet](../../data/film-layouts.v128.json) : 1 000 seeds par film, aucun repli sur 6 000 tirages, six modules employés dans chaque plan, graphe accessible aux grandes créatures de rayon 17. Douze simulations longues (deux seeds par film) atteignent 25:00 ; boss à 24:00, extraction à 25:00, aucun contact hors du film, niveaux 41–54, pic de 259–260 contacts. Le bot est invulnérable, active le relais et le boss est compté vaincu après trente secondes : ce contrôle prouve la structure, pas la difficulté ni la capacité réelle de tuer le boss.

## Neuf PNG intégrés — BL-COH-38 partiel

Les adultes des quatre expéditions n'empruntent plus le sprite côtelé du Guerrier de 1986. Le Runner, le Protomorphe et le xénomorphe d'Isolation emploient leurs dessins propres ; Big Chap et les textures encore en chargement emploient une silhouette procédurale de prototype, explicitement non homologuée.

| Sujet | Poses réellement produites | Manque / limite |
| --- | --- | --- |
| Runner, Alien³ | `alert`, `stalk_a` | `passing` refusée ; arrêt, `stalk_b` non tentée |
| Big Chap, Alien | Aucune | Image de base refusée ; pas de dérivées |
| Protomorphe, Covenant | `alert`, `stalk_a`, `passing`, `stalk_b` | `stalk_b` trop proche de `stalk_a` ; correction refusée, phase non validée |
| Xénomorphe d'Isolation | `alert`, `stalk_a`, `stalk_b` | `passing` refusée ; opposition des appuis imparfaite |

[Planche des neuf poses](../art/film-creature-poses-v128.png) · [Isolation à l'échelle du jeu](../art/stompy-in-game-v128.png) · [Manifeste d'intégration](../../data/film-creature-integration.v128.json).

Les masters sont conservés sans retouche anatomique ; les exports RGBA sont de 768 × 768. Références, prompts exacts, empreintes et refus sont tracés dans les quatre registres `*-art.v128.json`. Après chaque refus explicite, la production de ce sujet a été arrêtée sans reformulation ni nouvel essai. Les fichiers manquants ne sont pas simulés par des copies d'autres poses. Le registre v1.22 conserve les refus historiques et le suivi actuel : **12 PNG livrés sur les 19 prévus**, en comptant les trois dépouilles du Guerrier v1.27 ; sept PNG restent manquants.

Les pivots de prompt n'ayant pas été respectés, des repères communs estimés sur les appuis sont utilisés : Runner `[.36,.74]`, Protomorphe `[.52,.81]`, Isolation `[.55,.75]`. Leur réglage est visible sur la planche et reste à revoir artistiquement. La cellule d'Isolation est portée à 5 m pour compenser le cadrage du corps à environ 49 % de la cellule ; c'est un réglage relatif de prototype, pas une dimension officielle.

**Intégration.** En Expédition, les identifiants `kind: warrior`, les statistiques et les sauvegardes sont conservés ; l'identité visuelle dépend du monde. Dans les Survies/Archives, `fr_runner` et `fr_protomorph`, ainsi que les élites correspondantes, utilisent ces images. Aucune autre caste n'hérite de leur apparence. Les télégraphies de charge et de bond restent tracées par-dessus le sprite. L'animation cosmétique suit le déplacement réel, s'arrête contre un mur ou en pause et n'ajoute aucun champ aux acteurs sauvegardés. Les cycles partiels emploient seulement les appuis disponibles et la pose d'alerte. Une vue est dessinée, l'ouest est un miroir ; les six autres directions restent absentes.

## Vérifications et limites

- **397 tests Node réussis**, zéro échec. Tests des nouveaux sites, sauvegardes, portes, boss/extraction, déplacement cosmétique, transparence logique de sauvegarde et télégraphie conservée.
- Les **48 validateurs Python** du dépôt passent ; inventaire de **582 PNG** vérifié ; validateur supplémentaire `validate_film_creatures_v128.py` pour les neuf exports, leurs masters, pivots, poses absentes et statuts non homologués.
- Chromium 156 : les six cartes aux formats 1440 × 900 et 390 × 844, pause/reprise et absence d'erreur JavaScript/HTTP ; quatre rendus d'Expédition et neuf poses contrôlés séparément. [Rapport des rendus](../../data/film-creatures-render.v128.json).
- HTML autonome construit ; simulation de coupure réseau après chargement local réussie aux formats 1440 × 900, 390 × 844 et 844 × 390, sans requête externe. L'ouverture directe `file://` reste bloquée par la politique du Chromium géré : elle n'est pas déclarée testée.
- Aucun playtest humain, aucune comparaison image par image aux films, aucune certification 1:1. L'angle de caméra des générations est plus latéral que la cible et les appuis restent imparfaits.

## Rendu : mesure et cache de textures — BL-COH-37

**Correction v1.29 :** le déploiement automatique du banc laissait la simulation en pause. Les valeurs ci-dessous décrivent donc un **rendu figé**, pas une charge de simulation et de rendu simultanés. Elles sont conservées comme historique. Le banc corrigé contrôle désormais l'avancement des ticks ; voir [la comparaison active v1.29](162_V129_MOTION_GALERIE_PERFORMANCE.md) et [ses données brutes](../../data/render-comparison.v129.json).

[Rapport brut et comparaisons](../../data/density-franchise-render.v128.json). Même moteur/scène, 1280 × 900 DPR 1, Chromium 156 sans écran, CPU Cloud partagé AMD EPYC, cinq processeurs visibles. Échantillon de huit secondes après deux secondes de chauffe, ennemis immortels. La référence procédurale remplace seulement `franchise-art.mjs` par sa version `12dfa7e` ; les autres systèmes restent identiques.

| Contacts placés | Procédural v1.27 (FPS moyens) | Sprites avant cache | Sprites avec cache | p95 final (ms) |
| --- | --- | --- | --- | --- |
| 100 | 32,2 | 26,4 | 33,4 | 33,4 |
| 500 | 29,2 | 20,3 | 25,8 | 50,1 |
| 1 500 | 12,6 | 11,6 | 12,2 | 100 |

Le cache rasterise une seule fois les petites textures en 256 × 256 et conserve la source HD pour les vues agrandies. Il n'altère ni les PNG livrés ni les acteurs. Ce passage observe un gain par rapport au rendu des PNG pleine taille, mais la charge partagée et l'ordre des mesures empêchent d'en déduire un gain universel. Le p95 de 500/1 500 reste au-dessus du budget 30 FPS ; **le plafond de jeu n'est pas relevé**. Ce n'est pas le banc de machine de référence et les performances réelles restent ouvertes.

Reproduction du banc : `CHROMIUM_PATH=<chromium> COUNTS=100,500,1500 node scripts/bench_render.cjs --franchise`. Pour comparer, fournir `FRANCHISE_ART_BASELINE=<fichier du rendu v1.27>`. Le script refuse un échantillon sans image et consigne les erreurs JavaScript.

Reproduction : `node --test-isolation=none --test prototype/*.test.mjs`, `python3 scripts/validate_film_creatures_v128.py`, `node scripts/check_film_creature_render.cjs <origine> <chromium>` ; serveur public local uniquement. Les mesures de rendu sont conservées séparément dans le rapport de performance v1.28.
