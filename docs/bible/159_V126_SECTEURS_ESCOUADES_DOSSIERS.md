# 159 — Prototype v1.26 : secteurs de film, escouades humaines, sons par motif, déblocages, fiches de Dossiers

**Version :** v1.26 · **Date :** 5 décembre 2026 · **Suite de :** [158](158_V125_FRANCHISE.md).

**Portée.** Ce chapitre décrit ce que le prototype navigateur exécute, ce que les tests Node vérifient et ce que deux bots ont mesuré. **Aucun playtest humain n'a eu lieu.** Les décors, effets et sons ajoutés sont **procéduraux et marqués « prototype »** : aucune image ni aucun échantillon n'a été produit ou importé, aucune fidélité visuelle ou sonore n'est revendiquée ([03](03_ART_AUDIO.md), [12](12_PIPELINE_VISUEL_1_1.md), [16](16_UI_AUDIO_ACCESSIBILITE.md)).

Registres : `data/prototype-v126.json`, `data/vulnerable-bot.v126.json`, `data/film-survivals.v126.json`, `data/density-franchise.v126.json` ; `data/franchise-arsenal.v125.json` mis à jour (3 armes, champ `v126Tuning`). Contrôle : `scripts/validate_prototype_v121.py` (section v1.26).

## 1. Décisions du propriétaire (5 décembre 2026)

Demande : « Continue tout ce qui n'est pas implémenté ».

| Sujet | Décision |
| --- | --- |
| Cartes de film | **Secteur modulaire par film** : un plan par film et des modules tirés par seed, validés sur 1 000 seeds ; décor Canvas « prototype » ; agencements **ORI** inspirés des lieux |
| Déblocages des 10 héros | Proposés par Claude, liés au rôle, classés ORI quand ils ne viennent pas de 22 §4 |
| Sons et effets | **Synthèse procédurale** WebAudio et Canvas, aucun échantillon importé |
| Livraison | Un seul bloc |

Restent impossibles ici et ne sont **pas** revendiqués : playtests humains (BL-COH-24, 31, 33, 43), banc sur machine de référence (BL-COH-27), références image vérifiées et sprites de production (BL-COH-36, 38), design sonore validé (BL-COH-45).

## 2. Secteur modulaire par film (BL-COH-35) — `prototype/film-sectors.mjs`, `prototype/film-sector-art.mjs`

**Contrat.** Même contrat HYBRID que le secteur de Hadley's Hope ([18](18_PROCEDURAL_LEVEL_DESIGN.md)) : le **squelette fixe** (relais, extraction, deux sas, trois conduits, trois caches, zones inondées et rails) reste aux mêmes coordonnées dans les sept Survies. Chaque film change :

- le nom des six salles fixes (ex. Nostromo : SOUTE B, PASSERELLE, INFIRMERIE, SALLE DES MACHINES, SAS DU NARCISSUS, PONT C) ;
- deux piliers (`fill`) qui modifient les lignes de vue ;
- son catalogue de **6 modules** creusés dans la roche (3 à 5 tirés par seed, au moins un module de boucle), avec leurs sockets d'embuscade, leurs salles de nid et leurs accessoires ;
- palette, motif de sol (caillebotis, plaques, carrelage, organique, pierre) et accessoires dessinés (consoles, réacteur, four, cuves, urnes, tête, orrery, blé…).

| Film | Lieu | Modules (ORI, inspirés du lieu) |
| --- | --- | --- |
| F79 | USCSS Nostromo | cuisine, Mère (MU-TH-UR), conduits, réacteurs, hypersommeil, sas |
| F92 | Fiorina 161 | fonderie, cantine, cellules, chapelle, tunnels, conduit |
| F97 | USM Auriga | salle des clones, cuisine inondée, gymnase, confinement, puits, quai de la Betty |
| P12 | LV-223 | chambre des ampoules, salle de la tête, galeries, orrery, couloir des pilotes, puits |
| C17 | Origae-6 | champ de blé, nécropole, atelier de David, vaisseau des Ingénieurs, place des morts, sentier |
| F24 | Station Renaissance | dépôt cryogénique, salle de gravité, soute du Corbelan, laboratoire Romulus, couloir, conduit Remus |

**Honnêteté sur la portée.** Ce ne sont **pas** des cartes entièrement propres : le squelette de l'avant-poste de Hadley's Hope est partagé et seulement renommé. Les couches de jeu de ce squelette (zones inondées, caisses de fret, rails, sas) gardent leur dessin habituel pour rester lisibles. Une carte de film entièrement propre est un nouveau ticket (BL-COH-44).

**Code.** `survival-sector.mjs` accepte un plan (`HADLEY_PLAN` par défaut, inchangé pour la Survie de Hadley) ; `sectorPlanFor(missionId)` choisit le plan ; `planOfSector` garde le plan de Hadley pour une Survie de film sauvegardée en v1.25 (modules de Hadley), sans champ de sauvegarde neuf. Un mélange de modules de deux plans est refusé à la restauration. Les identifiants de modules (`f79_cuisine`…) alimentent les Dossiers `place:module:`.

**Mesure.** 1 000 seeds par film : 0 repli sur 6 000 tirages, 2,7 à 2,9 essais en moyenne, chacun des 6 modules tiré (≈ 72–75 % des seeds chacun).

## 3. Conditions de déblocage des 10 héros v1.25 (BL-COH-41) — `prototype/meta.mjs`

Verrouillés en **Survie** (Hadley et convoi APC, comme les héros v1.23) jusqu'au succès ; libres dans les autres contrats.

| Héros | Condition | Origine |
| --- | --- | --- |
| Apone | Extraire (Survie ou Extraction) avec 6 armes équipées | 22 §4 |
| Frost | Tuer 200 ennemis avec des explosifs en une partie | 22 §4 |
| Dietrich | Soigner 300 PV avec la mallette ou la Trousse de combat en une partie | 22 §4 |
| Gorman | Ouvrir 3 caisses en une partie | 22 §4 (caisses communes de Survie) |
| Bishop | Survivre 20 min avec le détecteur équipé | **ORI**, écart à 22 §4 (voir ci-dessous) |
| Ferro | Terminer la Route de la Betty | ORI |
| Call | Gagner la Survie de l'Auriga (F97) | ORI |
| Walter | Gagner la Survie d'Origae-6 (C17) | ORI |
| Éclaireur | Éliminer 1 500 contacts en une partie | ORI |
| Technicien | Porter une arme de soutien au rang 8 | ORI |

Nouveaux compteurs de partie (`stats.explosive`, `healed`, `crates`, `acid`), sauvegardés ; une partie plus ancienne repart à zéro ; `explosive` > éliminations est refusé. **Écart assumé** : la condition de Bishop écrite en 22 (Opération sans PV perdus à l'acide) demande des statistiques dans les Opérations, qui n'en ont pas ; l'ajout aurait changé leur format de sauvegarde. Condition d'origine gardée comme cible : BL-COH-42.

## 4. Sons et effets par motif de tir (BL-COH-39) — `prototype/pattern-audio.mjs`

Chaque arme de la franchise sans échantillon émet un repère `pat_<motif>` au tir. Le rendu le transforme en :

- **son synthétisé** (WebAudio : bruit filtré + oscillateur à enveloppe, panoramique selon la position, intervalle minimal par motif) : gerbe grave, perforant aigu, rafale sèche, roquette montante, souffle de flamme, crépitement électrique, grondement de métal en fusion ;
- **effet Canvas** court : éventail de plombs, trait perforant, triple éclair, traînée de fumée, cône de flamme, arc brisé, anneau en fusion.

Classement **ORI**, aucun échantillon (`samples: 0`). Ce sont des **repères de lecture**, pas un design sonore : à remplacer par des sons validés (BL-COH-45). Le réglage « effets réduits » réduit les particules. Sans geste du joueur, le navigateur garde l'audio muet (rien n'est joué avant le déverrouillage).

## 5. Escouades humaines (BL-COH-40) — `prototype/human-squad.mjs`

Concerne les tireurs humains (commando et PMC Weyland-Yutani, soldat de l'UPP, marshal de Sévastopol). Comportement **ORI** :

- **Escouade** : humains tireurs à moins de 260 px ; le rôle se déduit de l'ordre des identifiants (chef, flanqueur gauche, flanqueur droit, appui) ; seul = comportement v1.25.
- **Contournement** : un flanqueur trop aligné avec le chef tourne autour du Marine (anneau de 190 px) avant de tirer ; borné à 90 ticks d'attente, il tire ensuite d'où il est.
- **Couverture** : pendant un rechargement long, un membre cherche un point à 56 px, atteignable et hors de la ligne de tir ; il y tient au lieu de foncer.
- **Ordre** : quand le chef tire, le rechargement des autres membres est ramené à 20 ticks (salve coordonnée).

Aucun champ sauvegardé neuf (réutilise `rTicks` ≤ 24, `rAngle`, `rReady`). Déterministe ; la sauvegarde en plein mouvement reprend à l'identique.

## 6. Mesures (BL-COH-37, BL-COH-32)

### 6.1 Bot vulnérable (BL-COH-37, BL-COH-32) — `scripts/sim_vulnerable_bot.mjs`, `data/vulnerable-bot.v126.json`

Le bot n'est **jamais soigné par le script** (il ne regagne des PV que par les objets du jeu). Il fait un pas de côté quand un contact télégraphie (bond, charge, tir) à moins de 320 px, repousse les contacts à moins de 220 px, ramasse quand la voie est dégagée, déclenche la capacité toutes les 50 s. Il ne vise pas et n'utilise ni portes ni objets : c'est un **ordre de grandeur**, pas un équilibrage.

Survie de 25:00, 3 seeds par Survie (2000, 9919, 17838), arme de départ du film, Marine par défaut :

| Survie | Durée de survie (s) | Tenue 25:00 |
| --- | --- | --- |
| F86, Hadley (référence) | 148 · 331 · 335 | 0/3 |
| F79 Nostromo | 130 · 180 · 63 | 0/3 |
| F92 Fiorina 161 | 167 · 187 · 69 | 0/3 |
| F97 Auriga | 154 · 166 · 287 | 0/3 |
| P12 LV-223 | 444 · 1501 · 1501 | 2/3 |
| C17 Origae-6 | 909 · 1501 · 336 | 1/3 |
| F24 Renaissance | 174 · 110 · 340 | 0/3 |

Horde en monde ouvert (Expédition, 5 seeds) : **5/5 terminées** (906 à 952 s), critère du bot de BL-COH-32 (≥ 3/5) **atteint**.

**Lecture.** Le premier passage (avant réglages) donnait moins de 80 s sur F79, F92 et F97. Le diagnostic : 100 % des dégâts venaient des contacts de base (bonds du Big Chap, charges du Runner) que le bot ne lisait pas. D'où trois changements : le pas de côté du bot, une recharge de charge plus longue (210 → 280 ticks, archétype *charger*) et trois armes de départ (ci-dessous). F79, F92 et F97 restent **sous la référence de Hadley** (médiane ≈ 150–170 s contre 331 s) ; P12 et C17 sont nettement plus faciles. L'écart n'est **pas tranché** sans joueurs humains : BL-COH-43.

**Réglages d'armes** (`data/franchise-arsenal.v125.json`, champ `v126Tuning`) :

| Arme | Avant (v1.25) → v1.26 |
| --- | --- |
| Incinérateur du Nostromo (F79) | chargeur 18 → 24, intervalle 20 → 16, rechargement 140 → 110, portée 120 → 150, demi-angle 0,40 → 0,45 |
| Louche de plomb de Fiorina (F92) | chargeur 3 → 4, intervalle 110 → 70, rechargement 160 → 120, rayon de zone 40 → 48 |
| Fusil de Johner (F97) | intervalle 40 → 24, rechargement 120 → 60, portée 190 → 210, plombs 4 → 5 |

### 6.2 Survies de film, bot invulnérable (non-régression structurelle) — `data/film-survivals.v126.json`

Même méthode qu'en v1.25 (bot invulnérable, 2 seeds par film, arme de départ du film) : elle prouve la tenue structurelle, pas la difficulté. **12/12 parties** atteignent 25:00, élite finale à **24:00** avec la silhouette du boss du film (Big Chap, Runner, Newborn, Trilobite, Protomorphe, Offspring), extraction à 25:00, aucune menace hors du film ; pic de 259–260 contacts entre 20 et 25 min (plafond 260).

**Défaut trouvé et corrigé.** Le premier passage après les secteurs de film échouait sur F97 (élite à 24:12) et F24 (24:01). Cause : certains modules ne s'ouvrent que par un passage de **2 cases**, trop étroit pour un grand contact (rayon 17 px) ; quand le Marine s'y trouve, aucun point d'apparition n'est relié à lui pour un grand contact et l'élite attend qu'il en sorte. Le défaut existait déjà dans 4 modules du secteur de Hadley (`station_radio`, `reservoirs`, `laboratoire`, `dortoirs`), que les plans de film reprennent ; les seeds mesurées jusqu'ici ne l'avaient pas déclenché. Correction dans `core.mjs` :

- sans point relié, l'élite apparaît quand même à son heure sur un point valide à plus de 330 px du Marine et attend à l'entrée de la poche ;
- si la horde est au plafond à 24:00, le contact ordinaire le plus éloigné est retiré (sans élimination comptée) pour libérer une place.

Deux tests de non-régression (poche de confinement de F97 ; horde au plafond), chacun vérifié en échec sans la correction. La Survie de Hadley sur 10 seeds repasse BL-COH-01, 21 et 23 avec la correction (contrôle, fichier non versionné). Élargir les passages changerait les seeds de Hadley : décision laissée au propriétaire (BL-COH-47). Les mesures du bot vulnérable (§6.1) et de cette section ont été refaites après la correction.

### 6.3 Densité avec le registre de la franchise — `data/density-franchise.v126.json`

`node scripts/bench_density.mjs 600 --franchise` : mélange des ennemis `fr_` (hors nacelles), comportements d'archétype et escouades actifs, 600 ticks par palier, simulation seule (Node v22, une machine, **sans rendu ni navigateur**). Budget de simulation : p95 ≤ 4,167 ms (un quart d'image à 60 FPS).

| Demandés | Placés | Moyenne (ms) | p95 (ms) | Max (ms) | Budget |
| --- | --- | --- | --- | --- | --- |
| 100 | 103 | 0,30 | 0,58 | 3,20 | oui |
| 180 | 175 | 0,38 | 0,64 | 3,64 | oui |
| 260 | 251 | 0,46 | 0,75 | 1,47 | oui |
| 500 | 478 | 0,88 | 1,17 | 1,40 | oui |
| 1 500 | 1 449 | 3,18 | 3,87 | 6,00 | oui |

Plus grande population dans le budget : 1 449 (le plafond de jeu est 260 en Survie). Ne vaut pas mesure sur la machine de référence ni en rendu (BL-COH-27).

## 7. Fiches de Dossiers et Dossiers de lieux (BL-COH-34, BL-COH-06c) — `prototype/dossier-sheets.mjs`

**243 fiches**, une par identifiant atteignable : ennemis (historiques, ORI, registre `fr_`), armes, évolutions, contrats, modules de secteur (Hadley et films), galeries de la Chambre, mondes et zones de l'Exploration libre. Chaque fiche porte un titre, un texte, la source et le classement du **sujet** (`canon_film`, `licensed_game`, `extended`, `ori`) ; les lieux portent en plus `layout: "ori"` (agencement original). Répartition : 146 film, 24 jeu licencié, 3 univers étendu, 70 création originale. Les évolutions sont toutes ORI.

Les textes sont **générés depuis les données** du prototype ; la revue 03_CANON fiche par fiche n'est **pas faite** (`review: "à revoir"`, BL-COH-46). Le panneau « Dossier du Marine » liste les fiches découvertes avec leur classement.

**Dossiers de lieux de l'Exploration libre** : `expedition.html` enregistre le monde (`place:world:…`) et chaque zone parcourue (`place:zone:…`) dans le profil. Aucun crédit, aucune XP, aucun déblocage (le mode bonus ne fait pas progresser). Le total reste sous le plafond de 300 Dossiers du profil.

## 8. Tests réellement exécutés

Exécutés dans ce conteneur (Linux, Node v22.23.5, Chromium de Playwright), le 5 décembre 2026 :

- `node --test prototype/*.test.mjs` : **362 tests, 0 échec**. Nouveaux fichiers : `film-sectors.test.mjs` (5 : 1 000 seeds par film sans repli et les 6 modules tirés ; modules refusés par un autre plan ; création, jeu et sauvegarde ; sauvegarde v1.25 aux modules de Hadley restaurée ; mélange de deux plans refusé), `pattern-audio.test.mjs` (3), `human-squad.test.mjs` (4 : rôles, contournement puis tir, salve, point de couverture, déterminisme et sauvegarde en plein mouvement), `dossier-sheets.test.mjs` (3), `unlock-stats.test.mjs` (2 : compteurs, migration, refus d'une sauvegarde incohérente). Test des conditions de déblocage v1.26 dans `franchise.test.mjs` ; test de l'élite final au plafond dans `survival-sector.test.mjs`.
- `node scripts/sim_survival_seeds.mjs 10` (Survie de Hadley, contrôle après la correction de l'élite final) : BL-COH-01, 21 et 23 passés.
- `node scripts/sim_vulnerable_bot.mjs 3 5` → `data/vulnerable-bot.v126.json` (§6.1), relancé après la correction de l'élite final.
- `node scripts/sim_survival_seeds.mjs 2 --film` → `data/film-survivals.v126.json` (§6.2), lancé deux fois (avant et après la correction du plafond).
- `node scripts/bench_density.mjs 600 --franchise` → `data/density-franchise.v126.json` (§6.3).
- `python3 scripts/validate_prototype_v121.py` et `python3 scripts/validate_bible.py` : PASS (sections v1.21 à v1.26 ; bible).
- Chromium sans interface (Playwright, fichiers servis par interception) : Survie F92 dessinée avec son décor « prototype » ; Exploration libre qui enregistre `place:world:fury161` et `place:zone:fury_coast` ; bus de synthèse actif ; panneau « Fiches » ; aucune erreur de console.

**Non exécutés** : playtests humains, banc sur machine de référence, écoute des sons synthétisés par une personne, vérification sur mobile.

## 9. Risques de performance

- Escouades : un filtre des humains par tick (mis en cache par tick) puis un tri par escouade ; les humains sont peu nombreux dans les hordes de film, mais le mélange `fr_` du banc en contient ≈ 1/7.
- Secteurs de film : dessin par tuile plus coûteux que les sprites de Hadley (motifs tracés) ; non mesuré dans un navigateur sur machine de référence (BL-COH-27).
- Audio synthétisé : 2 à 4 nœuds par repère, intervalle minimal de 35 à 250 ms par motif ; non mesuré sur mobile.

## 10. Reste à faire

Voir [14](14_BACKLOG_EXECUTION.md), suivi v1.26 : BL-COH-42 à BL-COH-47, et les playtests des tickets précédents.
