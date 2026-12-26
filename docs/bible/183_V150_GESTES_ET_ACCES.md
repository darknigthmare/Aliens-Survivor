# 183 — Gestes et accès

La v1.50 reprend les cinq suites proposées après [Appuis et impacts](182_V149_APPUIS_ET_IMPACTS.md). Elle relie les gestes civils aux interactions, raccorde les poses des six rôles, ouvre la soute du Cheyenne, produit les réactions non fatales du Guerrier et ajoute un banc prolongé reproductible. Les [tickets BL-COH-198 à 202](14_BACKLOG_EXECUTION.md#suivi-v150) séparent l’intégration du prototype, l’approbation artistique et le périmètre des mesures publiées.

## 1. Gestes civils du Nostromo

Dans la **Table d’inspection**, choisir l’incinérateur du Nostromo ou l’aiguillon puis l’une des quatre **Tenues civiles F79**. Le contrôle **Geste civil** propose **Commande de sas · ORI**, **Prise de cartouche · ORI** et **Protection de la tête**. Le curseur **Instant du geste**, **Geste suivant** et **Animer** permettent d’inspecter les sept poses.

Les quatre tenues, trois actions, sept poses et huit caps représentent **672 rendus 3D**, regroupés dans **96 atlas WebP sans perte**, pour **5 556 344 octets**. Les hanches, les genoux, les bras et les mains sont articulés depuis les mêmes volumes que les costumes précédents. Les maîtres et anciens exports sont conservés.

En Survie F79, **G / Sas** déclenche le geste après une ouverture ou fermeture réussie. **E / Interagir** près d’une archive ou du relais déclenche la prise ou la commande. La protection de la tête répond à une menace réelle proche de Big Chap ou du Guerrier dans les phases prévues. Elle n’ajoute aucun bonus de défense. Marcher ou tirer rend la priorité à la pose normale.

La commande portative et la cartouche sont des accessoires originaux, placés près des mains. Le dessin ne fait pas semblant de toucher un sas ou un objet situé à plusieurs dizaines de pixels. L’arme est retirée pendant les gestes à mains libres, puis sa pose normale revient. L’événement cosmétique réside dans une table faible ; la reprise conserve le résultat de l’interaction sans rejouer le geste.

Le [registre des interactions civiles](../../data/civilian-interactions.v150.json), le [générateur](../../masters/nostromo-civilians/render_v150.py) et l’[export des atlas](../../scripts/export_civilian_interactions_v150.py) fixent les sources et les empreintes. L’export reconstitue exactement l’alpha et les pixels non transparents des rendus ; les couleurs invisibles hors recadrage ne sont pas conservées. Le cache est limité à 12 images et 16 Mio estimés. Les gestes et les accessoires restent des adaptations originales, sans certificat artistique 1:1.

## 2. Raccords des six rôles de l’escouade

Dans **Solo · Escouade — Exploration libre**, recruter les trois équipiers de départ avec **E** puis appeler les renforts depuis **Escouade**, ouvert avec **R** près de la plateforme. Les six rôles utilisent leurs états réels de course, couverture, recharge, approche du patient, portage et reprise de tir.

Les deux mêmes bras passent d’un état à l’autre. Les armes et le détecteur restent des objets rigides ; pendant le portage, les mains rejoignent les vraies poignées définies par la position et le cap de la civière. Aucun second jeu de bras n’est superposé aux mains déjà présentes. L’embarquement conserve son dessin distinct sur la rampe.

Le temps de jeu pilote les raccords courts, d’au plus 0,24 seconde. La prise de l’arme pour tirer utilise un raccord de 0,14 seconde. Les états sont déduits des données existantes. Une pose précédente par membre, conservée dans une table faible, adoucit le changement ; elle ne devient pas un nouveau compteur de combat. Les délais de tir, les chargeurs, les réserves et les dégâts ne changent pas.

En mode limité, une reprise retrouve la minuterie réelle du rechargement et les poignées de portage. Les micro-raccords et le bref signal visuel de tir ne sont pas sauvegardés ; le premier rendu restauré choisit directement la cible physique valide. Le mode classique conserve son ancien compteur visuel non persistant.

Le [registre des transitions](../../data/team-transitions-art.v150.json) décrit les contacts et les contrôles. Aucun nouveau cache de surfaces n’est ajouté ; les masques de deux sources, avec deux surfaces de 512 × 512 pixels chacune, représentent 4 194 304 octets RGBA estimés. Il s’agit d’un rig projeté en 2D dans les bustes existants, pas d’un nouveau corps anatomique complet en 3D.

## 3. Rampe et accès de soute du Cheyenne

À pied près du bas de la rampe, ou depuis le cockpit, **E / Interagir** ouvre ou ferme l’accès. **V / Véhicule** ouvre le même passage pendant l’embarquement ou le débarquement. Les actions médicales **E** et les transferts du Power Loader **E** utilisent aussi cet accès. Le décollage réussi avec **F / Décoller** referme la rampe et interrompt les trajets de présentation.

Les seize nouveaux corps de **768 × 768 pixels** comportent une vraie ouverture booléenne dans le fuselage et la soute. Le modèle garde les volumes détaillés, les matériaux et les textures UV de v1.49 avant ces opérations. Un plancher, un fond intérieur, des montants et des guides complètent le passage. Les **seize WebP sans perte occupent 2 186 392 octets** ; leurs pixels RGBA ont été comparés aux PNG de production.

Les portes et le plateau télescopique sont des faces 3D projetées séparément. Le plateau rejoint le sol derrière les empennages. Les acteurs, le patient, la civière et les colis sont dessinés au-dessus du plateau et sous la coque opaque. Une personne approchant depuis un flanc contourne le volume plutôt que de marcher sur son toit. Le chargeur ne montre pas une seconde caisse dans ses pinces pendant le trajet visible de déchargement.

Avant un transfert normal, le moteur vérifie l’emprise entière du plateau, les limites du secteur, les obstacles et les autres engins. Il refuse l’ouverture en vol ou l’accès encombré. Une fermeture, un départ, un mouvement ou une reprise manuelle interrompt la présentation. Le patient, les soins et le fret restent des objets uniques. Les changements logiques de siège et de propriétaire restent immédiats après validation ; la traversée visible illustre ce transfert déjà engagé.

Une rampe obstruée ne piège pas le pilote au sol à zéro carburant : une sortie manuelle de secours reste disponible si l’ancien contrôle de sortie trouve une position sûre. Cette issue referme la rampe et n’invente pas une animation de passage par celle-ci. Le portage manuel et les commandes de dépose restent disponibles dans leurs conditions normales.

Seul le booléen `rampOpen` est sauvegardé sur le Cheyenne. Une ancienne sauvegarde sans ce champ reprend fermée. Une valeur incohérente, notamment une rampe ouverte en vol, est refusée. Les demi-ouvertures, les trajectoires des personnes et des colis restent en tables faibles et ne se rejouent pas après restauration. Les caches gardent quatre demandes de cap par transport et 48 maillages de rampe, sans image supplémentaire pour le mécanisme.

Le [registre de la rampe](../../data/dropship-ramp-art.v150.json) et le [générateur](../../masters/expedition-vehicles/render_v150.py) conservent les sources. L’ouverture, les portes, le plateau télescopique et leurs dimensions sont une interprétation mécanique originale ; les photographies de maquette précédemment inspectées ne certifient pas ce fonctionnement.

## 4. Réactions non fatales du Guerrier

Dans la **Galerie des créatures**, choisir le Guerrier puis le mode **Impacts non fatals**. Les contrôles permettent de comparer la région touchée, la pose, l’angle et l’instant de la réaction. Les poses neutres servent de référence au raccord.

Le modèle produit **1 080 réactions 3D** : cinq régions, trois phases de réaction, neuf poses de marche ou d’attaque et huit caps. **72 rendus neutres** complètent l’ensemble, soit **1 152 rendus regroupés dans 368 atlas**. La réaction du thorax et des membres est calculée depuis les volumes ; elle ne déforme pas un PNG unique pour produire tous les états. Les pieds conservent leurs points de contact dans les sources.

Le rendu reprend la pose de marche ou d’attaque déjà choisie par le moteur. Il lit le vrai impact puis affiche sa réaction transitoire pendant la même horloge. En Survie, cette horloge est celle des ticks ; dans les expéditions, elle est raccordée à `60 × s.time`. L’IA, les télégraphies d’attaque, les dégâts, les déplacements et les volumes de collision restent ceux de la simulation.

La réaction est cosmétique. Elle ne crée ni blessure non fatale persistante, ni immobilisation supplémentaire, ni pénalité de combat. Une sauvegarde restaurée ne rejoue pas un impact passé. Les états mortels et le démembrement restent ceux de la v1.49. Les effets réduits conservent le repli prévu et n’imposent pas ces mouvements transitoires.

Le [registre des réactions](../../data/warrior-reactions-art.v150.json), le [générateur](../../masters/warrior_remains/render_reactions_v150.py) et l’[export des atlas](../../scripts/export_warrior_reactions_v150.py) fixent la provenance. Le chargeur limite les références retenues à 128 images et 32 Mio RGBA estimés. Ce plafond ne signifie pas que les 368 atlas restent décodés simultanément ; il ne mesure pas non plus les copies du navigateur ou la mémoire GPU. L’anatomie et les réactions restent à homologuer artistiquement.

## 5. Banc prolongé reproductible

Le [banc de rendu](../../scripts/bench_soak_v150.cjs) impose des trajectoires et des poses à des scènes préparées, puis appelle le vrai moteur Canvas. Il ne fait pas avancer une partie complète avec ses décisions, ses collisions, son combat et ses conditions de victoire. Ses images actives et leurs empreintes évitent de présenter un rendu figé en pause comme une mesure de jeu actif.

Chaque version a exécuté **plus de 600 secondes cumulées**, réparties en six segments : horde, convoi et extraction, chacun dans les densités Canvas standard et allégée. La horde traverse 100, 260, 500 puis 1 500 acteurs. Les charges de 500 et 1 500 sont des stress tests ; elles ne relèvent pas le plafond normal du jeu. L’extraction utilise sa scène préparée à 100 acteurs. Les deux densités Canvas gardent les effets actifs pour comparer la résolution.

Le navigateur est Chromium sans interface, avec Canvas logiciel, viewport tactile simulé de 390 × 844 et DPR 2. Le rapport enregistre les intervalles entre frames, le travail de rendu, les intervalles longs, les références retenues par les caches et le tas JavaScript lorsqu’il est disponible. Les buffers du banc et les allocations pas encore collectées peuvent apparaître dans ce tas ; une hausse seule ne prouve pas une fuite. Aucun GPU, téléphone physique ou comportement thermique n’est mesuré.

Le script, la définition du rejeu et les graines ont leurs empreintes. Le [comparateur](../../scripts/compare_soak_v150.py) exige deux passages complets, le même script et la même définition avant de produire les six paires. Les empreintes des modules identifient chaque version ; elles ne sont pas censées être identiques entre les builds. L’ordre avant/après sur un ordinateur partagé limite l’attribution d’un écart au seul code.

**Deux passages complets terminés et validés.** Le [registre mesuré](../../data/prolonged-render-profile.v150.json) conserve les rapports avant/après et les six paires de comparaison. Les deux passages emploient Chromium 156.0.8078.79, le même script, la même définition et la même trace d’entrée. Aucune erreur JavaScript ou HTTP n’a été relevée.

| Passage | Durée cumulée mesurée | Résultat |
| --- | ---: | --- |
| Avant · v1.49 | 600,125804 s | Six segments complets, aucune erreur |
| Après · v1.50 | 600,09255 s | Six segments complets, aucune erreur |
| Comparaison de six paires | Deux passages complets | Script, définition et trace identiques |

Le tableau suivant présente le **p95 du travail de rendu en millisecondes**, arrondi au dixième. Ce travail inclut la préparation cinématique, le dessin et la lecture d’un pixel ; il ne s’agit pas d’une mesure de cadence sur téléphone.

| Scène | Densité Canvas | Avant · v1.49 | Après · v1.50 |
| --- | --- | ---: | ---: |
| Horde | Standard · 2 px/CSS | 93,6 ms | 103,1 ms |
| Horde | Allégée · 1 px/CSS | 36,6 ms | 41,5 ms |
| Convoi | Standard · 2 px/CSS | 24,5 ms | 24,6 ms |
| Convoi | Allégée · 1 px/CSS | 10,4 ms | 11,2 ms |
| Extraction | Standard · 2 px/CSS | 34,3 ms | 40,2 ms |
| Extraction | Allégée · 1 px/CSS | 14,1 ms | 16,7 ms |

Les six paires montrent un **surcoût observé** du p95 de travail dans ce rejeu. L’ordre avant/après et l’ordinateur partagé empêchent d’attribuer cet écart au seul code ; aucun gain causal n’est revendiqué. Le tas JavaScript et les caches restent des observations logicielles, sans mesure de mémoire physique, de GPU ou de température.

Le [générateur du rapport autonome](../../scripts/build_soak_report_v150.py) lit le registre final et produit les six paires, les quantiles par population et un CSV. Le [générateur de galerie comparative](../../scripts/build_fidelity_gallery_v150.py) assemble huit paires de captures originales à dimensions identiques, sans retouche.

Lancer les deux commandes **sériellement**, après l’arrêt des générateurs d’assets et des autres tests navigateur. Le [workflow manuel](../../.github/workflows/soak-render.yml) exécute le même ordre et dépose les rapports ainsi que les captures en artefacts.

```sh
base=7c88078ea147a4defcdd72bd78d3748dc945a626
out=build/fidelite150
node scripts/bench_soak_v150.cjs "$out/soak-before" --baseline "$base" --seconds 600
node scripts/bench_soak_v150.cjs "$out/soak-after" --seconds 600
python3 scripts/compare_soak_v150.py "$out/soak-before/soak.json" "$out/soak-after/soak.json" "$out/soak-comparison.json"
```

## Reproduire les comparaisons et les parcours

Le [registre du lot](../../data/prototype-v150.json) fixe les résultats réellement obtenus : **1 237 tests Node dans 161 fichiers**, **70 validateurs Python**, quatre tests du packaging et 33 parcours des HTML autonomes. Le vrai ZIP extrait passe aussi les cinq pages dans Chromium 156 et WebKit 26.5, les gestes civils et les impacts en jeu, puis les quatre contextes d’escouade et les dix parcours de rampe dans Chromium. Ces parcours automatisés ne sont pas des playtests humains.

L’archive locale testée contient cinq pages et **1 487 ressources partagées**, pour **122 622 888 octets**. Après décompression complète, conserver `Ressources` et lancer `python3 Jouer.py`. Avec ce lanceur actif, le contrôle d’équipe se reproduit par `node scripts/test_team_transitions_ui_v150.cjs build/equipe-zip http://127.0.0.1:8134 /usr/bin/chromium --shared` ; celui de rampe par `node scripts/test_dropship_ramp_ui_v150.cjs build/rampe-zip http://127.0.0.1:8134 --offline`.

Depuis la racine du dépôt, utiliser Node, Python 3, Playwright et Chromium. Ajuster `CHROMIUM_PATH` au besoin. Exécuter ces contrôles avant le banc prolongé, pour ne pas lui ajouter de concurrence.

```sh
base=7c88078ea147a4defcdd72bd78d3748dc945a626
out=build/fidelite150
node scripts/test_civilian_interactions_v150.cjs "$out/civils" "$base"
node scripts/test_civilian_interactions_ui_v150.cjs "$out/civils" "$base"
node scripts/test_team_transitions_art_v150.cjs "$out/equipe-before" "$base"
node scripts/test_team_transitions_art_v150.cjs "$out/equipe-after"
node scripts/test_team_transitions_ui_v150.cjs "$out/equipe-interface"
node scripts/test_dropship_ramp_art_v150.cjs "$out/rampe-before" "$base"
node scripts/test_dropship_ramp_art_v150.cjs "$out/rampe-after"
node scripts/test_dropship_ramp_ui_v150.cjs "$out/rampe-interface"
python3 scripts/validate_civilian_interactions_v150.py
python3 scripts/validate_team_transitions_v150.py
python3 scripts/validate_dropship_ramp_v150.py
python3 scripts/validate_warrior_reactions_v150.py
node --test --test-isolation=none prototype/civilian-actions.test.mjs prototype/civilian-interactions.test.mjs prototype/world-team-transitions.test.mjs prototype/world-dropship-ramp.test.mjs prototype/warrior-reactions.test.mjs
```

Les planches de rampe conservent les mêmes dimensions avant/après aux seize caps, avec sept phases, les échelles native et agrandie et les effets réduits. Les parcours réels utilisent des sauvegardes de départ préparées et valides ; ils couvrent les commandes E/V/F, la pause intermédiaire, le patient, la caisse, le décollage chargé, l’obstruction et la reprise. Les captures directes du canvas permettent de voir les trajets sans le panneau de pause qui les masque.

Les sources et les registres distinguent les contrôles de fichiers, les raccords et l’approbation artistique. Les essais sur viewport tactile ne remplacent pas les appareils physiques de BL-COH-193. Les [cinq suites proposées](05_ROADMAP.md#cinq-priorités-après-gestes-et-accès) privilégient les contacts, les transferts et la simulation avant d’augmenter encore le nombre d’orientations.
