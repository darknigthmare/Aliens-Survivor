# 153 — Audit de cohérence avec le concept (v1.21)

**Date :** 5 décembre 2026. **Base auditée :** `main` au commit `b90a3e7` (prototype v1.20), 155 fichiers de `docs/bible/`, registres `data/*.json`, code `prototype/*.mjs`.
**Question posée :** le projet est-il toujours un *survivor-like à la Vampire Survivors dans l'univers Alien* ?
**Nature du document :** audit de conception. Il ne certifie ni sprite, ni équilibrage, ni playtest.

## 1. Verdict

| Axe | Verdict | Résumé |
| --- | --- | --- |
| Boucle survivor-like dans le code | **Conforme, à étendre** | Extraction et Archives contiennent le cœur : tir automatique, XP au sol, montée de niveau à 3 offres, 1 renouvellement, 6 armes + 6 passifs, rangs 1–8 / 1–5, coffres d'élite, évolutions, extraction. |
| Échelle de la horde et durée | **Écart majeur** | Partie de 5–6 min (élite final à 300 s), plafond de 180 ennemis, intervalle d'apparition plancher de 22 ticks. Le concept vise 20–30 min et une foule dense. |
| Univers Alien | **Conforme** | Détecteur de mouvements, acide, œufs/facehuggers, conduits, sentinelles, Reine, sas : la fiction alimente les mécaniques au lieu de reskinner. |
| Contrats récents (v1.14–v1.20) | **Dérive** | Plusieurs contenus n'ont pas de horde continue, et les expéditions n'ont pas de montée de niveau : traversée en véhicule, infiltration « Pas feutrés », remise en service du tram, départ de la Betty. |
| Commandes | **Dérive partielle** | Les expéditions utilisent la visée à la souris et le tir au clic. Le pilier impose le tir automatique. |
| Continuités | **Dérive** | Le contrat Extraction, censé représenter la saison *Aliens* (1986), mélange Rain et le F44AA (*Romulus*), des Spitters (jeux), des rôles KESTREL originaux et un synthétique de sécurité. Le mélange n'est autorisé qu'en mode Archives. |
| Bible | **Déséquilibrée** | Environ 110 chapitres sur 155 sont des audits de références ou des notes de version. Les chapitres de conception 17–34 sont pour la plupart des ébauches de 2 à 12 lignes. Les chapitres fondateurs datent de la v0.1. |
| Registres | **Désynchronisés** | `characters.json` et `weapons.json` ignorent Rain, le F44AA, la mallette et le bruiteur. Le validateur impose `spec_only` à toutes les entrées, même jouables. |

## 2. Matrice des piliers

| Pilier (00_VISION) | Preuve dans le dépôt | État | Action |
| --- | --- | --- | --- |
| P1 Horde + progression immédiate | `prototype/core.mjs` : `upgradeOffers`, `needed()`, `SLOT_CAP=6`, `ELITE_TIMES`, coffres, évolutions | Horde continue sur 2 contrats sur 9 | COH-01, COH-02, COH-03 |
| P2 Alien plutôt que reskin | `radar.mjs`, `acid.mjs`, `ovomorph.mjs`, `warrior.mjs`, `sentry.mjs`, `queen-site.mjs` | Présent | Étendre à la horde dense (COH-04) |
| P3 Fidélité visuelle vérifiée | Registres `*.v1xx.json`, masters, chapitres 96–146 | Avancé pour Marine, Guerrier, Facehugger, Chestburster | Garder ; ralentir la recherche documentaire (COH-12) |
| P4 Pression tactique | Munitions/recharge, sentinelle, sas, mallette, bruiteur | Présent | Calibrer sur 20–30 min |
| P5 Rejouabilité | 1 carte de survie fixe, 1 seed, pas de méta persistante | **Absent** | COH-07, COH-08 |

## 3. Écarts relevés

Gravité : **A** bloque l'identité du jeu ; **B** affaiblit la cohérence ; **C** dette documentaire.

| ID | Gravité | Écart constaté | Preuve | Décision de la bible v1.21 |
| --- | --- | --- | --- | --- |
| COH-01 | A | Une partie de survie dure environ 6 min. | `core.mjs` : élite final à 300 s | Le format de référence redevient 30 min (Survie) et 15 min (Opération). La tranche de 6 min reste un banc d'essai, nommé comme tel. |
| COH-02 | A | Seuls 2 contrats sur 9 (Extraction, Récupération des archives) génèrent une horde continue (`survival` dans `core.mjs`). Les 7 autres n'offrent que quelques ennemis scriptés, donc très peu d'XP et de montées de niveau. Les 5 expéditions (`world-engine.mjs`) n'ont ni XP ni montée de niveau. | `MISSION_DEFS`, `core.mjs` l. 999, `world-*.mjs` | Règle « pas de mode sans build » (01_GAMEPLAY §2). Les exercices deviennent des tutoriels ; les contrats narratifs reçoivent une phase de horde ou passent en mode Récit, hors cœur. |
| COH-03 | A | Visée à la souris et tir au clic en expédition. | 147_EXPEDITIONS_V114 | Tir automatique en Expédition de survie et dans tous les modes de rang 1–3. La visée manuelle reste une option d'accessibilité, du mode Vétéran, et le réglage par défaut de l'Exploration libre. |
| COH-04 | A | Plafond de 180 ennemis, aucune mesure de performance à 500/1 500. | `ENEMY_CAP=180` | Cible de densité par phase (11_SYSTEMES §4). Benchmark obligatoire avant d'augmenter le plafond. |
| COH-18 | A | Hudson part en Extraction/Archives avec le M314 comme arme principale. Le détecteur inflige 0 dégât : aucune élimination, donc aucune XP. Simulation `create(7,"weapon_motion_tracker","mission_extract","william_hudson")` sans déplacement : mort à 1 187 ticks (≈20 s), 0 élimination. Avec le même scénario, Hicks (M41A) et Ripley (M240) font plus de 50 éliminations. | `weapon_motion_tracker.damage:0`, 151_EQUIPAGE_BETTY_V119 | Une arme de départ doit tuer. Hudson part au M41A avec le M314 comme **capacité signature** (balayage révélateur). Le détecteur reste une arme de soutien prise en montée de niveau. |
| COH-05 | B | Mécanique d'infiltration « Pas feutrés » (Remus). | 152_RENAISSANCE_V120 | **Validé par le propriétaire.** Autorisée seulement comme modificateur ponctuel d'un secteur. Jamais comme mode de résolution principal : le joueur d'un survivor-like ne doit pas avoir intérêt à éviter le combat pendant toute une partie. |
| COH-06 | B | Conduite de véhicules et vol en dropship dans un monde de 4 000 × 3 100 m. | 147_EXPEDITIONS_V114 | **Validé par le propriétaire : trois formes en parallèle.** (1) Expédition de survie : horde, XP, montée de niveau, tir automatique ; véhicules en soutien (`weapon_apc_support`) ou en extraction. (2) Carte de campagne : choix du secteur avant une Survie ou une Opération. (3) Exploration libre : mode bonus, conduite et vol, visée manuelle, sans build. |
| COH-07 | B | Aucune progression entre les parties. | Pas de profil persistant | Méta « Réquisitions » et « Dossiers » (22_MODES_META_ECONOMY). |
| COH-08 | B | Une seule carte de survie, fixe. | `layout()` dans `core.mjs` | Carte par secteur, blocs fixes et modules (18_PROCEDURAL_LEVEL_DESIGN). |
| COH-09 | B | Mélange de continuités dans Extraction. | Rain/F44AA, Spitter, rôles KESTREL, `security_synth` | **Validé par le propriétaire.** Extraction = un chapitre, une continuité. Archives = simulation mixte annoncée à l'écran. |
| COH-10 | B | Capacités de héros de 07_ABILITIES non implémentées ; les héros ne diffèrent que par l'arme. | `crewId` ne modifie aucune statistique | Chaque héros reçoit un passif signature et une capacité active (07_ABILITIES §5). |
| COH-11 | B | Registres en retard sur le prototype. | Rain, F44AA, mallette, bruiteur absents de `characters.json`/`weapons.json` ; Hudson part au M41A dans le registre et au M314 en jeu | Fiches ajoutées dans 02_CONTENT et 07_ABILITIES. Mise à jour JSON reportée en BL-COH-11 : le validateur impose `spec_only` et doit d'abord accepter un champ `prototype_status`. |
| COH-12 | C | La recherche documentaire domine la production (≈110 chapitres d'audit). | Index de la bible | **Validé par le propriétaire.** Gel des nouveaux chapitres d'audit tant que la boucle de 30 min n'est pas jouable, sauf pour un asset en production. |
| COH-13 | C | Chapitres fondateurs 00–06 datés v0.1 (« seul README dans le dépôt »). | 05_ROADMAP | Réécrits en v1.21. |
| COH-14 | C | Ébauches 22–34 de 2 à 5 lignes. | Index | 22 réécrit ; les autres sont signalées dans l'index avec leur chapitre de rattachement. |
| COH-15 | C | Deux chapitres numérotés 121, aucun 122. | `121_ALL_MEDIA_*` | Conservés pour ne pas casser les liens ; signalés dans l'index. |
| COH-16 | C | KESTREL-9 prévoit 10 héros, 20 stages, 20 ennemis et 20 boss, plus que le contenu principal. | 13_EXTENSION_ORIGINALE | Reste P3. Les rôles KESTREL servent de réservoir d'ennemis originaux, pas de campagne prioritaire. |
| COH-17 | C | Codes de continuité manquants pour les jeux (*Isolation*, *Fireteam Elite*). | 06_CANON | Codes `G14`, `G21` ajoutés. |

## 4. Ce qui est cohérent et doit être préservé

- Le détecteur de mouvements comme **lecture de la menace hors écran**, équivalent Alien de l'indicateur de vague : c'est la meilleure idée du projet.
- L'acide comme **anti-stationnement** : il force à bouger sans ajouter de touche.
- Les télégraphies lisibles sans son (secteur ambré du Guerrier, flèche du Facehugger).
- La séparation stricte canon / adaptation / original dans les fiches.
- La sauvegarde versionnée et migrée à chaque contrat.
- Les noms d'évolutions explicitement non canoniques.

## 5. Conditions d'acceptation de la remise en cohérence

1. Une partie de Survie dure entre 20 et 30 min sur seed fixe, avec au moins 8 montées de niveau dans les 10 premières minutes et 25 sur la partie.
2. Toutes les parties de Survie et d'Opération proposent la montée de niveau à 3 offres.
3. Aucune commande de tir n'est nécessaire pour finir une partie en mode Colonial Marine.
4. Le contrat Extraction n'affiche que des éléments de sa continuité ; tout mélange est dans Archives avec un bandeau « Simulation ».
5. Mesure de 500 ennemis actifs sur la machine de référence publiée avant de relever `ENEMY_CAP`.
6. Les registres exposent un statut prototype distinct du statut de production.

## 6. Fichiers modifiés par cette passe

`00_VISION.md`, `01_GAMEPLAY.md`, `02_CONTENT.md`, `05_ROADMAP.md`, `06_CANON.md`, `07_ABILITIES.md`, `11_SYSTEMES_EQUILIBRAGE.md`, `14_BACKLOG_EXECUTION.md`, `22_MODES_META_ECONOMY.md`, nouvel index `docs/bible/README.md`, `README.md`.

## 7. Décisions du propriétaire (5 décembre 2026)

| Question | Décision |
| --- | --- |
| Rôle des expéditions (COH-03, COH-06) | Les trois formes en parallèle : Expédition de survie (rang 1), Carte de campagne et Exploration libre (rang 4) |
| « Pas feutrés » (COH-05) | Limité à un secteur |
| Mélange des continuités (COH-09) | Archives seulement, avec bandeau « Simulation » |
| Chapitres de références (COH-12) | Gel tant que la partie de 30 min n'est pas jouable, sauf asset en production |

## 8. Suivi de la passe de code (5 décembre 2026)

Détail et mesures : [154](154_SURVIE_CAPACITES_V121.md).

| Constat | État dans le prototype |
| --- | --- |
| COH-01 | Contrat Survie (30 min) ajouté ; Extraction de 6 min conservée comme tranche courte |
| COH-04 | Simulation mesurée jusqu'à 1 500 ennemis ; plafond maintenu à 180 tant que le rendu n'est pas mesuré |
| COH-09 | Extraction et Survie limitées à *Aliens* (1986) ; Archives = simulation avec bandeau |
| COH-10 | 7 passifs + 7 capacités actives implémentés |
| COH-11 | `prototype_status` dans les registres, nouveau validateur en CI |
| COH-18 | Résolu autrement que prévu : M314 conservé + M41A de secours (les dessins de Hudson tiennent le boîtier) |
| Exercices | Regroupés sous « Entraînement » dans le sélecteur de contrat |
| COH-02 (v1.23) | Opération Chambre de la Reine avec horde continue et montée de niveau ; Route de la Betty à faire |
| COH-05 (v1.23) | « Pas feutrés » limité à la jonction Remus–Romulus |
| COH-06 (v1.23) | Carte de campagne et Exploration libre étiquetée ; Expédition de survie à faire |
| COH-07 (v1.23) | Profil, crédits, réquisitions, déblocages ([156](156_META_OPERATION_V123.md)) |
| COH-02 (v1.24) | Route de la Betty livrée ; Opération de la Reine allégée ([157](157_V124_CONTRATS_META.md)) |
| COH-03 / COH-06 (v1.24) | Expédition de survie : horde, XP et tir automatique dans le monde ouvert ; variante Survie avec convoi APC |
| COH-07 (v1.24) | Directives, alerte, défi quotidien, Dossiers |
| COH-10 (v1.24) | Hudson dans l'écart des autres héros (M41A rang 3 + Marquage) |
