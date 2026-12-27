# Rejeu de la simulation complète — v1.52

Ce rapport reprend le protocole et les résultats fonctionnels consignés dans `/workspace/scratch/replay152/PROTOCOL.md`. Le baseline est `9bcba397415d75e2ccde1c323c6afd2af1393356`. Les trois traces fonctionnelles sont exécutées et la **paire réelle de dix minutes est terminée et validée** : 600,0094 s avant puis 600,0093 s après. Le [registre archivé](../../data/full-simulation-profile.v152.json) conserve les deux passages, leur comparaison et les empreintes des modules servis. Aucune valeur du banc de rendu v1.50 n’est utilisée comme mesure v1.52.

## Frontière de simulation

Le [modèle partagé](../../scripts/world_replay_model_v152.mjs) utilise `beginWorld`, `stepWorld`, `interact`, `mobilize`, `commandSquad`, `boardOrLeave`, les choix réels de carte/coffre et les commandes publiques de convoi/conducteur. Il ne réattribue aucune position, aucun PV, contact, compteur de temps ou résultat. Les destinations imposées sont des ordres validés par les API ; les acteurs se déplacent par la simulation et ses collisions.

Le [générateur et lecteur](../../scripts/replay_world_v152.mjs) extrait le code du baseline dans un dossier temporaire, exécute le pilote une fois et fige les entrées JSON. Chaque version lit ensuite exactement cette trace, sans pilotage adaptatif. Les mondes partent d’un `beginWorld` frais ; la graine native de la horde est `0x5eed`.

Les hooks ESM de Node enregistrent les empreintes des modules effectivement chargés. Le [banc Chromium](../../scripts/bench_world_replay_v152.cjs) calcule les empreintes sur les octets réellement servis au navigateur. Les traces d’entrée, le pilote commun, l’instrumentation et le navigateur doivent correspondre entre les deux passages ; les empreintes des modules de jeu peuvent différer puisque leur modification est l’objet de la comparaison.

## Trois traces fonctionnelles

Les durées de cette section sont celles de la simulation à pas fixe exécutée dans Node. Elles ne constituent pas des temps de rendu ou une preuve de session murale chronométrée. Pour chaque trace, les états finaux avant/après sont identiques et leurs sauvegardes se décodent correctement.

### Horde assistée par l’APC

Fichier : `/workspace/scratch/replay152/horde-600.json`.

SHA-256 de la trace : `9bd36fe0e28202e7b5865db3e0122e5d6a080888cbd4aa4ff3624b31b902c04f`.

Le pilote recrute trois rôles et mobilise trois renforts. Les vingt premières secondes se jouent à pied, avec tirs, formation Ligne puis Triangle et un vrai choix de carte. Il embarque ensuite dans l’APC par l’API, puis conduit et tire. Les 36 000 pas produisent 600 secondes actives, environ 6 100,25 m de trajet de l’acteur, 2 491 changements de `shotAt`, 11 éliminations, le niveau 2, 100 PV et 110 contacts maximum. Le trajet inclut le transfert légal de siège ; il ne s’agit pas uniquement d’une distance parcourue à pied. Le carburant final est de 8,87 %.

Les adversaires de la horde n’infligent pas leurs dégâts de mêlée aux passagers de l’APC. C’est une règle existante, utilisée ici, et non une invulnérabilité ajoutée par le banc. Cette trace ne mesure donc pas une survie vulnérable continue à pied.

Empreinte de l’état final avant/après Node : `07ebd355d0b746a13e75102dfe52b1266d5300397bf12018fd53c7c510ef8d19`.

Preuves : `horde-600.json.baseline.json`, `horde-before-node.json` et `horde-after-node.json`, dans le même dossier de captures.

### Convoi avec attente après arrivée

Fichier : `/workspace/scratch/replay152/convoy-600.json`.

SHA-256 de la trace : `65a1df018d176c805c65592b1f047dfb377e01c75d621ea27b1c3c76d358f3df`.

Le pilote part d’un Hadley frais, recrute et embarque six rôles, puis définit deux étapes d’itinéraire par API. Vale conduit ; un arrêt est demandé à 6 secondes et la reprise à 8 secondes, avant le retour au dépôt. Le résultat est `arrived`, avec environ 206,14 m et 1 367 pas comportant un déplacement.

Le monde avance pendant 600 secondes, mais une grande partie de cette durée est une attente après l’arrivée. Elle doit rester séparée d’un trajet de convoi continu et du nombre de pas mobiles.

Empreinte de l’état final avant/après Node : `6bba2ec8396fa3de391c299a71029b1eed7c5296fffc8c2c2f4add2793260904`.

Preuves : `convoy-600.json.baseline.json` et `convoy-after-node.json`, dans le dossier des captures.

### Tentative d’extraction et défaite réelle

Fichier : `/workspace/scratch/replay152/extraction-600.json`.

SHA-256 de la trace : `c79141f144c61a431f223b79ac7c1649acff9c2fff4b9877acb024d39b491231`.

Une préparation de 54 000 vrais pas, soit 900 secondes de simulation, précède la fenêtre étudiée. Le pilote reste d’abord en APC avec tir et choix légaux, puis sort, marche vers la plateforme et appelle l’extraction.

Le pilote meurt réellement après environ **11,9 secondes** de la fenêtre étudiée : 0 PV, résultat `lost`, 107 contacts maximum. Les **588,1 secondes** restantes conservent cet état terminal. Aucun reset, soin injecté ou succès forcé ne prolonge la partie. La préparation de 900 secondes n’est pas ajoutée au temps actif de la fenêtre de mesure. Ce cas couvre une tentative d’extraction et sa mort ; il ne démontre pas une extraction réussie ni dix minutes actives à pied.

Empreinte de l’état final avant/après Node : `db3aea706927125f91dfb2305634904584d7b679e802124760489097005d2209`.

Preuves : `extraction-600.json.baseline.json`, `extraction-before-node.json` et `extraction-after-node.json`, dans le dossier des captures.

## Contrôle court du branchement navigateur

Les smokes Chromium appliquent six secondes du préfixe de la même trace horde, avant/après. Aucune erreur JavaScript ou HTTP n’est signalée. Le préfixe Node/navigateur et l’état final avant/après sont identiques : `a3f2bf9c0b46c452b3e4d16076b0a4f7aa35be763cab936a263b36b5a5d09774`.

Les derniers rapports et captures de branchement sont conservés dans `/workspace/scratch/replay152/browser-before-smoke-final/` et `browser-after-smoke-final/`, avec `smoke-comparison-final.json`. Leurs quantiles ne sont pas publiés comme mesures de dix minutes ; ils servent à vérifier le harnais.

Les premiers essais restent archivés sous `horde-apc-only-600*`, `convoy-600-first-attempt*` et `extraction-600-first-attempt*`. Le premier pilote d’extraction réembarquait au cinquième tick : cette erreur de harnais est conservée et exclue de la couverture extraction. Aucune perte réelle n’a été effacée.

## Protocole chronométré de 600 + 600 secondes

Après gel du code, arrêter les rendus Blender, les exports et les autres tests lourds ou navigateurs. Le conteneur dispose d’un quota de quatre CPU (`cpu.max = 400000 100000`) et d’une limite mémoire de 16 Gio ; le nombre de CPU énumérés par `os.cpus()` décrit l’hôte et ne représente pas ce quota. Les deux passages emploient le même ordinateur, Chromium, la même trace, le même script et la même définition : viewport tactile simulé de 390 × 844, DPR 2, Canvas logiciel. Les exécuter en série, jamais en parallèle.

```sh
node scripts/bench_world_replay_v152.cjs /workspace/scratch/replay152/browser-before-600 --trace /workspace/scratch/replay152/horde-600.json --seconds 600 --baseline 9bcba397415d75e2ccde1c323c6afd2af1393356
node scripts/bench_world_replay_v152.cjs /workspace/scratch/replay152/browser-after-600 --trace /workspace/scratch/replay152/horde-600.json --seconds 600
python3 scripts/compare_world_replay_v152.py /workspace/scratch/replay152/browser-before-600/replay.json /workspace/scratch/replay152/browser-after-600/replay.json /workspace/scratch/replay152/comparison-600.json --require-ten-minutes
python3 scripts/build_world_replay_report_v152.py /workspace/scratch/replay152/comparison-600.json --output /workspace/scratch/Banc-simulation-v1.52.html
```

Le navigateur applique les entrées figées à 60 Hz en fonction du temps mural et dessine l’état réellement simulé avec `drawScene`. Si le rendu ralentit, il rattrape les pas dus sans repositionner les acteurs pour entretenir la charge. `completeTenMinuteRun` exige 600 secondes murales mesurées et 36 000 entrées appliquées. Cette validation ne signifie pas que l’acteur est resté vivant, mobile et en combat pendant toute la fenêtre.

Les rapports séparent les intervalles entre frames, le coût de simulation par image avec le nombre de pas rattrapés, le travail Canvas, les secondes de simulation active, les pauses de choix et le reliquat terminal. Ils conservent aussi les compteurs de déplacement/tir, les caches, le tas JavaScript instrumenté, les empreintes de pixels, les fichiers chargés, la charge système, les états finaux et les erreurs. Le [comparateur](../../scripts/compare_world_replay_v152.py) contrôle les entrées, la définition et l’instrumentation. Le [générateur HTML/CSV](../../scripts/build_world_replay_report_v152.py) refuse un smoke présenté comme une paire complète ; son option explicite `--allow-smoke` omet les tableaux de performance.

## Comparaison entre runtimes

Les deux passages Chromium ont la même empreinte complète : `7d4f71d1856d6c079cc7fa1da39c9fc5249e8c17d60013f1baf690aa1f792884`. Celle du rejeu Node est différente : `07ebd355d0b746a13e75102dfe52b1266d5300397bf12018fd53c7c510ef8d19`. Leurs instantanés publics diffèrent sur cinq coordonnées ou orientations, avec un écart de position maximal d’environ 1,4 × 10⁻¹¹ m et un écart d’orientation d’environ 7 × 10⁻¹⁵ rad. L’identité stricte des sauvegardes est vérifiée séparément avant/après dans chaque runtime. Le préfixe de six secondes reste identique entre Node et navigateur ; aucune identité inter-runtime à dix minutes n’est prétendue. Le registre conserve les empreintes et les écarts observés, sans les normaliser.

## Mesures chronométrées — paire complète validée

Les deux rapports complets et leur comparaison sont validés ensemble, avec les mêmes entrées, la même définition, Chromium 156.0.8078.79 et la même instrumentation. Ils ont appliqué 36 000 entrées et avancé 36 000 pas, soit 600 secondes actives par passage, sans pause de choix ni reliquat terminal. L’écart d’écriture flottante de l’horloge (`599.999999999783`) est conservé dans les preuves brutes. Les sauvegardes Chromium avant/après sont strictement identiques.

| Mesure | Avant v1.51 | Après v1.52 |
| --- | ---: | ---: |
| Durée murale mesurée · s | 600,0094 | 600,0093 |
| Entrées appliquées | 36 000 | 36 000 |
| Simulation active · s | 600 | 600 |
| Frames rendues | 17 533 | 19 777 |
| Erreurs JavaScript / HTTP | 0 / 0 | 0 / 0 |
| p95 des intervalles entre frames · ms | 66,7 | 50,1 |
| p95 de simulation par frame rendue · ms | 2,2 | 1,5 |
| p95 du travail de rendu · ms | 60,8 | 51,0 |
| Images de réaction retenues | 0 | 0 |

Le p95 du rendu baisse de **16,1 % observés** dans cette paire. La charge partagée et l’ordre avant/après ne permettent pas d’attribuer cet écart au seul code. Le nombre de frames rendues est une observation du banc logiciel ; il ne garantit pas une cadence sur appareil physique. L’environnement alloue l’équivalent de quatre CPU et une limite mémoire de 16 Gio ; le nombre de CPU énumérés par `os.cpus()` décrit l’hôte et ne remplace pas ce quota.

Les compteurs de réactions restent à zéro, avec `images = 0`, zéro octet estimé retenu et `warmBatches = 0` après. Ce parcours n’exerce donc pas l’optimisation de préchauffage des réactions du Guerrier. Les références de caches et le tas instrumenté sont conservés dans le registre ; aucune baisse du tas n’est interprétée comme un gain de mémoire physique ou une preuve d’absence de fuite.

Les trois traces fonctionnelles ci-dessus ne sont pas trois bancs navigateur de dix minutes. La paire chronométrée validée porte uniquement sur la trace horde assistée par l’APC ; toute autre trace chronométrée doit recevoir ses propres rapports et sa comparaison.

## Limites d’interprétation

Le banc utilise un navigateur sans interface et un ordinateur partagé. La charge du système et l’ordre avant/après empêchent d’attribuer un écart de durée au seul code. Le coût de simulation par frame dépend aussi du nombre de pas rattrapés ; il ne doit pas être présenté comme un coût uniforme par tick.

Le tas JavaScript inclut la trace et les buffers d’instrumentation. Les références retenues par les caches ne mesurent ni la mémoire totale du navigateur ni la mémoire GPU. Aucun téléphone physique, comportement thermique, équilibre humain ou certificat artistique 1:1 n’est évalué. Les appareils physiques demeurent ouverts sous BL-COH-193.

La horde bénéficie de l’APC, le convoi comporte une longue attente et l’extraction se termine par une mort réelle. Ces périmètres restent visibles même lorsque le passage mural dure dix minutes. Aucun résultat v1.50, aucun reset et aucune suppression d’échec ne complètent artificiellement les données v1.52.
