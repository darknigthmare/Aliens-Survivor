# 14 — Backlog d'implémentation traçable et critères d'acceptation

**Mesure réelle au 29/11/2026 : bible/documents et registres, pas de moteur jouable ni sprites certifiés.** Les cibles de contenu sont une liste de travail, pas une livraison visuelle.

## Priorité P0 : boucle de six minutes

| Ticket | Livrable vérifiable | Dépendances | Preuve minimum |
| --- | --- | --- | --- |
| ENG-001 | projet TS/Vite + moteur rendu sélectionné | spike architecture | build local reproductible |
| ENG-002 | simulation 60 Hz seedée + pause + sauvegarde versionnée | ENG-001 | tests déterminisme |
| ENG-003 | déplacement 8 directions, col caméra, collisions solides | ENG-001 | parcours clavier/manette/tactile |
| ENG-004 | spawn director par salles et budget | ENG-002/003 | seeds identiques et densités |
| ARS-001 | M41A autonome, projectiles/douilles séparés, reload | ENG-002 | hit targets + animation |
| BIO-001 | œuf, facehugger, Warrior, priorités, acide | ENG-003/004 | cycle et contre-mesure |
| LVL-001 | Hadley's Hope : grande salle + couloir + 3 chambres | ENG-003 | A* et doors, pas de softlock |
| PRO-001 | XP/orbes/3 choix + 1 passif + cap de slots | ARS-001 | recettes validées |
| HUD-001 | HP, XP, radar, minuteur, objectifs, pause | ENG-003 | lisible sous stress |
| BOS-001 | mini-boss + checkpoint + extraction 6 min | BIO-001/LVL-001 | victoire/défaite testables |
| ART-001 | Hicks/Warrior/M41A/FX HD en pièces et poses | pack références autorisées | revue humain + visual diff |
| QA-001 | smoke test et suites logiques + perf | tous | log reproductible + captures |

### Gate « vertical slice terminé »
Une partie de 6 minutes **réellement jouable** avec écran d'accueil, hero select, 1 Marine, 1 arme, 1 passif, 3 adversaires, mini-boss, une grande salle + chambres + couloirs, radar, XP, extraction, morts/retry, sauvegarde et tests d'acceptation. Aucun placeholder considéré comme sprite 1:1. Les 12 tickets ne sont pas clôturés par leur seule documentation.

## Priorité P1 : cœur Aliens 1986

- 8 Marines/survivants réellement différenciés, pas huit palettes.
- 6 armes et 6 passifs testés, 3 évolutions ; sentinelle installable et défendable.
- Quatre zones scénarisées Hadley's Hope/processor/nid/Sulaco, plusieurs salles à taille crédible.
- Reine multi-phase à grandes collisions, phases claires, extraction alternative et performance mesurée.
- HUD anti-encombrement, sélection de perso, codex de références hors gameplay, progression méta et sauvegarde migrable.
- Mode survie 25 min + infini, difficulté et accessibilité ; combat, UI, son et VFX sous charge réelle.

## Priorité P2 : chapitres et cohérence historique

- Alien 1979 : infiltration / fuite, Big Chap unique ; costumes et armes spécifiques.
- Alien 3 : Fiorina et Runner quadrupède.
- Resurrection : Auriga et Newborn.
- Prometheus / Covenant : virus et morphotypes propres sans confusion de taxonomie.
- Romulus et épisodes liés : reconstruction justifiée des secteurs, Offspring et personnages à revoir.
- Sources externes (Isolation, Dark Descent, Fireteam Elite, AVP, Earth, livres/courts) : catalogue d'étude uniquement avant fiches sourcées par œuvre.

## Priorité P3 : PROTOCOLE KESTREL

**10 héros + 20 niveaux + 20 ennemis + 20 rencontres de boss** originaux planifiés. Livrer par acte et contrôler chaque brique ; aucune affirmation de fidélité 1:1 à un design qui n'a pas de source officielle, mais cohérence interne et avec le ton Alien exigée.

## Dashboard à suivre

Champs de chaque ticket : `id, media, canonStatus, registryId, sourceEvidence, assetSource, licence, designStatus, artStatus, codeStatus, qaStatus, reviewedBy, buildCommit, blocker, lastCheck, evidenceUrl`.

Formule de couverture documentaire possible : dossiers avec source vérifiable / dossiers ciblés. **Ne pas appeler cette fraction « % du jeu terminé »**. Pour le jeu, compter séparément : specs, prototypes, code relié, assets intégrés, QA visuelle homologuée, gameplay testé, CI verte, production publiée.

## Politique de recette et restauration

- Les anciens IDs de données et les exports Alien_base sont immuables sans migration.
- Une sauvegarde ne doit pas être détruite par une mise à jour de la bible.
- Une fonctionnalité n'est terminée qu'après parcours de jeu filmé / testé, pas après commit de description.
- Toute erreur de référence déclenche `needs_review`, jamais une promotion silencieuse à `verified`.
- Tests requis : une run entière, difficulté max, boss, extraction, pause, hors ligne, reprise, mobile, manette, lisibilité et droits de distribution.


## Recentrage sur le concept (v1.21)

Tickets issus de l'audit [153](153_AUDIT_COHERENCE_CONCEPT_V121.md). Statut de départ : `spec_only` pour tous.

| Ticket | Écart | Livrable | Critère d'acceptation |
| --- | --- | --- | --- |
| BL-COH-01 | COH-01 | Mode Survie de 30 min sur Hadley's Hope | 10 seeds simulées atteignent 25:00 sans blocage ; extraction ouverte à 25:00 ; boss avant 30:00 |
| BL-COH-02 | COH-02 | Horde continue + montée de niveau dans Chambre de la Reine et Route de la Betty | Au moins 10 montées de niveau dans une Opération de 15 min |
| BL-COH-03 | COH-03 | Tir automatique en Expédition de survie ; visée manuelle par défaut en Exploration libre seulement | Expédition de survie terminable sans touche de tir |
| BL-COH-04 | COH-04 | Benchmark 100/500/1 500 ennemis | Rapport : images/s, ms par tick, machine, navigateur, commit |
| BL-COH-05 | COH-05 | « Pas feutrés » limité à un secteur | Aucune partie ne peut se terminer sans combattre en Survie |
| BL-COH-06a | COH-06 | Expédition de survie : horde continue, XP, montée de niveau, véhicules en soutien ou extraction | Au moins 15 montées de niveau sur une expédition de Hadley |
| BL-COH-06b | COH-06 | Carte de campagne : choix d'un secteur → Survie ou Opération | Un secteur choisi lance la partie correspondante |
| BL-COH-06c | COH-06 | Exploration libre : mode bonus étiqueté, sans build, Dossiers de lieux | Le mode n'apparaît pas dans les modes de rang 1–3 et ne donne ni XP ni crédits |
| BL-COH-07 | COH-07 | Profil méta, crédits, réquisitions, déblocages (22_MODES) | Critères de 22 §10 |
| BL-COH-08 | COH-08 | Carte de Survie par secteur, blocs fixes + modules | Graphe de circulation valide sur 100 seeds |
| BL-COH-09 | COH-09 | Extraction mono-continuité ; bandeau « Simulation » en Archives | Revue : aucun élément hors continuité en Extraction |
| BL-COH-10 | COH-10 | Passif signature + capacité active pour 7 héros | Test unitaire par capacité ; partie complète par héros |
| BL-COH-11 | COH-11 | Champ `prototype_status` dans les registres ; validateur adapté ; Rain, F44AA, techniciens, mallette, bruiteur ajoutés ; Hudson au M41A | `validate_bible.py` accepte `prototype_status` et refuse toujours toute revendication `production_status` non prouvée |
| BL-COH-18 | COH-18 | Hudson démarre au M41A ; M314 en capacité signature | Simulation Hudson en Extraction : plus de 0 élimination en 60 s |
| BL-COH-19 | — | Choix explicite quand plusieurs évolutions sont admissibles | Test : deux armes admissibles → panneau de choix |
| BL-COH-20 | — | Aimant d'XP en caisse commune ; « Écarter » et « Passer » en montée de niveau | Tests unitaires + sauvegarde |
| BL-COH-21 | 154 §4 | Densité de Survie : intervalle de base réduit, apparitions en groupe par conduit | 10 seeds : pic ≥ 200 actifs entre 20 et 25 min |
| BL-COH-22 | 154 §5 | Benchmark de rendu navigateur à 180 / 500 / 1 500 contacts | Rapport images/s, navigateur, machine, commit |
| BL-COH-23 | 154 §4 | Bot de simulation qui vise les évolutions | Au moins une évolution avant 15:00 sur 10 seeds |

**Suivi v1.21** (prototype, preuves dans [154](154_SURVIE_CAPACITES_V121.md)) :

| Ticket | État |
| --- | --- |
| BL-COH-01 | Partiel : mode implémenté, 10 seeds passent ; XP et densité sous cible ; playtests à faire |
| BL-COH-04 | Partiel : simulation mesurée ; rendu à mesurer (BL-COH-22) |
| BL-COH-09 | Fait dans le prototype : Extraction/Survie limitées à *Aliens* (1986), bandeau SIMULATION en Archives ; revue visuelle à faire |
| BL-COH-10 | Partiel : 7 capacités testées ; partie complète par héros à faire |
| BL-COH-11 | Fait : `prototype_status`, `backup_weapon`, `validate_prototype_v121.py` ; Rain/F44AA restent dans leur registre dédié (audits v75 gelés à 12 armes) |
| BL-COH-18 | Fait : M314 + M41A de secours ; test « plus de 0 élimination en 60 s » |

**Suivi v1.22** ([155](155_SECTEUR_HORDE_V122.md)) :

| Ticket | État |
| --- | --- |
| BL-COH-01 | Partiel : 10 seeds conformes (structure, densité, XP) ; playtests à faire (BL-COH-24) |
| BL-COH-04 / 22 | **Portée corrigée en v1.29** : simulation Node valide ; ancien banc Chromium en pause, rendu figé seulement. Comparaison active refaite dans [162](162_V129_MOTION_GALERIE_PERFORMANCE.md) ; machine de référence à faire (BL-COH-27) |
| BL-COH-08 | Fait pour la Survie : secteur HYBRID, 1 000 seeds valides en CI |
| BL-COH-19 | Fait en Survie : choix entre évolutions admissibles, sauvegardé |
| BL-COH-20 | Partiel : aimant d'XP et soins en caisse commune ; « Écarter »/« Passer » → BL-COH-25 |
| BL-COH-21 | Fait : meutes, embuscades, plafond 260 ; pic 259 entre 20 et 25 min sur 10/10 seeds |
| BL-COH-23 | Fait : première évolution entre 5:03 et 7:33 sur 10/10 seeds |

| ID | Origine | Travail | Critère d'acceptation |
| --- | --- | --- | --- |
| BL-COH-24 | 155 §8 | 3 playtests filmés de la Survie v1.22 | Lisibilité des meutes en pic, embuscades jugées justes, rythme d'évolution |
| BL-COH-25 | 155 §8 | « Écarter » / « Passer » en montée de niveau | Tests + sauvegarde |
| BL-COH-26 | 155 §8 | Sprites des barricades, du conduit annoncé et des caisses communes | Revue visuelle 12_PIPELINE |
| BL-COH-27 | 155 §8 | Banc de rendu sur machine de référence, avec tirs et acide | Rapport ; plafond ajusté |
| BL-COH-28 | 155 §8 | Modules pour la Chambre de la Reine (R5) | Même contrat de validation |

**Suivi v1.23** ([156](156_META_OPERATION_V123.md)) :

| Ticket | État |
| --- | --- |
| BL-COH-02 | Partiel : Opération Chambre de la Reine avec horde, 16–20 montées de niveau sur 10/10 seeds ; Route de la Betty à faire |
| BL-COH-05 | Fait : « Pas feutrés » limité à la jonction Remus–Romulus |
| BL-COH-06b | Fait : Carte de campagne dans l'accueil |
| BL-COH-06c | Fait : expéditions étiquetées « Exploration libre · mode bonus », sans XP ni crédits ; Dossiers de lieux (monde + zones parcourues) depuis v1.26 ([159](159_V126_SECTEURS_ESCOUADES_DOSSIERS.md) §7) |
| BL-COH-07 | Partiel : profil, crédits, 9 réquisitions, 9 déblocages, score ; Dossiers, directives et alerte à faire (BL-COH-30) |
| BL-COH-10 | Fait en simulation : 6 héros, 3 seeds chacun ; écart Hudson → BL-COH-29 |
| BL-COH-20 / 25 | Fait : « Écarter » et « Passer », sauvegardés |
| BL-COH-06a, 03, 28 | Non commencés |

| ID | Origine | Travail | Critère d'acceptation |
| --- | --- | --- | --- |
| BL-COH-29 | 156 §5 | Écart de Hudson en Survie | Dégâts subis dans l'écart des autres héros sur 3 seeds, après playtest |
| BL-COH-30 | 156 §3 | Dossiers, directives, niveau d'alerte | Tests + sauvegarde du profil |
| BL-COH-31 | 156 §3 | Mesure humaine des critères de 22 §10 | 3 playtests |

**Suivi v1.24** ([157](157_V124_CONTRATS_META.md)) :

| Ticket | État |
| --- | --- |
| BL-COH-02 | Fait en simulation : Opération de la Reine allégée (11–18 montées de niveau, 10/10 seeds) et **Route de la Betty** (12–17 montées de niveau, 10/10 victoires) ; playtests à faire |
| BL-COH-03 | Fait en simulation : Expédition de survie terminée sans touche de tir sur 5/5 seeds |
| BL-COH-06a | Fait en simulation : horde dans le monde ouvert de Hadley (18–24 montées de niveau) + variante **Survie : convoi APC** (40 min, 3/3 seeds) ; difficulté non calibrée → BL-COH-32 |
| BL-COH-26 | Fait pour le prototype : dessins Canvas procéduraux marqués « prototype » ; sprites de production hors prototype |
| BL-COH-28 | Fait : chambre par seed pour l'Opération, validateur dédié |
| BL-COH-29 | Fait en simulation : M41A rang 3 + Marquage ; Hudson à 733–1 325 dégâts subis (autres héros 493–1 259) ; playtest à faire |
| BL-COH-30 | Fait : Dossiers (identifiants), 6 directives, alerte 0–5, défi quotidien ; fiches rédigées à écrire |

| ID | Origine | Travail | Critère d'acceptation |
| --- | --- | --- | --- |
| BL-COH-32 | 157 §6 | Horde en monde ouvert : calibrer la difficulté, panneau de navigation propre à la horde | Bot vulnérable : au moins 3 seeds sur 5 terminées ; playtest |
| BL-COH-33 | 157 §5 | Route de la Betty : lisibilité des maintiens et des sas | 3 playtests filmés |
| BL-COH-34 | 157 §8 | Fiches rédigées des Dossiers, avec classement canon | Une fiche par identifiant atteignable, revue 03_CANON |

**Suivi v1.25** ([158](158_V125_FRANCHISE.md)) :

| Ticket | État |
| --- | --- |
| Franchise en ennemis | Fait dans le prototype : 36 ennemis classés (film, jeu licencié, univers étendu, ORI), 9 archétypes, Canvas procédural « prototype » ; aucun sprite, aucun équilibrage mesuré |
| Classes USCM | Fait dans le prototype : 10 héros (8 personnages de film, 2 classes ORI), capacités testées ; escouades humaines ennemies |
| Armes manquantes | Fait dans le prototype : 16 armes, 7 motifs de tir, recettes d'évolution ORI |
| Survie par film | Fait en simulation : 6 contrats de 30 min sur le secteur de Hadley's Hope (voir 158 §8) |

| ID | Origine | Travail | Critère d'acceptation |
| --- | --- | --- | --- |
| BL-COH-35 | 158 §7 | Cartes propres à chaque film (Nostromo, Fiorina 161, Auriga, LV-223, Origae-6, Renaissance) au lieu du secteur de Hadley's Hope | Une carte par film, validée comme le secteur de Survie (accessibilité, plafond, sauvegarde) |
| BL-COH-36 | 158 §2 | Références image des 36 ennemis et 16 armes (`to_verify` en priorité) | Fiche multivue par ID, statut REVIEWED ([12](12_PIPELINE_VISUEL_1_1.md)) |
| BL-COH-37 | 158 §10 | Équilibrage et performance du registre de la franchise | Bot vulnérable sur 3 seeds par film ; banc de densité avec ennemis `fr_` à 500 actifs ; playtest |
| BL-COH-38 | 158 §3 | Sprites de production remplaçant le Canvas procédural | Pipeline 12, 8 directions, revue de fidélité |
| BL-COH-39 | 158 §4 | Sons et effets dédiés par motif de tir (flammes, aiguillon, plomb, roquettes) | Fiche SFX/VFX par arme ([16](16_UI_AUDIO_ACCESSIBILITE.md)) |
| BL-COH-40 | 158 §5 | Escouades humaines : couverture, contournement, ordres d'escouade | Tests de comportement ; playtest |
| BL-COH-41 | 158 §5 | Conditions de déblocage des 10 héros v1.25 en Survie (22 §4) | Une condition par héros, testée, dans `UNLOCKS` |

**Suivi v1.26** ([159](159_V126_SECTEURS_ESCOUADES_DOSSIERS.md)) :

| Ticket | État |
| --- | --- |
| BL-COH-34 | Fait dans le prototype : 243 fiches générées depuis les données (une par identifiant atteignable), classement canon ; **revue 03_CANON fiche par fiche non faite** (`review: "à revoir"`) |
| BL-COH-35 | Fait dans le prototype : un secteur modulaire par film (6 modules ORI, piliers, libellés, décor Canvas « prototype »), 1 000 seeds valides par film, sauvegarde rétrocompatible ; squelette fixe (relais, extraction, sas) partagé avec Hadley's Hope |
| BL-COH-37 | Mesuré en partie : banc de densité `fr_` (voir 159 §6) et bot vulnérable sur 3 seeds par film ; 3 armes de départ et la récupération des charges réglées ; **playtest à faire** |
| BL-COH-39 | Fait pour le prototype : 7 repères WebAudio synthétisés et 7 effets Canvas par motif de tir ; aucun échantillon, aucun design sonore validé |
| BL-COH-40 | Fait dans le prototype : rôles d'escouade, couverture, contournement borné, ordre de salve ; tests de comportement ; **playtest à faire** |
| BL-COH-41 | Fait : une condition par héros (Apone, Frost, Dietrich, Gorman selon 22 §4 ; Bishop, Ferro, Call, Walter, Éclaireur, Technicien ORI) |
| BL-COH-32 | Bot vulnérable mesuré (voir 159 §6) ; panneau de navigation propre à la horde non fait ; playtest à faire |

| ID | Origine | Travail | Critère d'acceptation |
| --- | --- | --- | --- |
| BL-COH-42 | 159 §3 | Condition d'origine de Bishop (Opération sans PV perdus à l'acide) : statistiques de partie dans les Opérations | Migration de sauvegarde des Opérations ; test |
| BL-COH-43 | 159 §6 | Écart de difficulté des Survies de film (F79, F92 et F97 sous la référence Hadley avec le bot vulnérable) | 3 playtests par film ; écart jugé acceptable ou réglé |
| BL-COH-44 | 159 §2 | Cartes de film entièrement propres (sans squelette de Hadley's Hope) | Décision du propriétaire ; validation identique au secteur |
| BL-COH-45 | 159 §4 | Design sonore validé par motif de tir (remplacer la synthèse) | Fiche SFX par arme (16), écoute humaine |
| BL-COH-46 | 159 §7 | Revue 03_CANON des 243 fiches de Dossiers | Statut revu par fiche |
| BL-COH-47 | 159 §6.2 | Passages de 2 cases : 4 modules de Hadley et 2 à 4 modules par film restent fermés aux grands contacts (élite, rayon 17) ; corrigé en v1.26 côté apparition seulement | Décision : élargir les passages à 3 cases (change les seeds de Hadley) ou garder les poches comme refuges ; test d'accessibilité à rayon 17 |



## Suivi v1.27 — 10 décembre 2026

[Preuves et détails](160_V127_NAVIGATION_BISHOP_GUERRIER.md).

| ID | Résultat de ce lot | Reste ouvert |
| --- | --- | --- |
| BL-COH-42 | Condition Bishop d'origine implémentée, statistiques réelles et migrations testées | Partie humaine d'Opération |
| BL-COH-47 | Nouveaux secteurs révision 2 navigables au rayon 17 ; 7 000 seeds sans repli ; grilles anciennes conservées | Contrôle humain des parcours |
| BL-COH-32 | Ordres, repli, journal/carte et choix de cartes clavier/tactile/manette livrés | Calibrage et playtest humains |
| BL-COH-46 | Sept erreurs d'attribution corrigées et tracées ; incertitudes visibles | Revue primaire des 243 fiches |
| warrior_remains v1.22 | Trois poses PNG intégrées, contrôle en jeu, sauvegarde et expiration testées | Autres directions et approbation 1:1 |

Les tickets BL-COH-24, 27, 31, 33, 43, 44 et 45 ne sont pas clôturés par ces tests automatisés.


## Suivi v1.28 — 10 décembre 2026

[Livraison et preuves](161_V128_CARTES_CREATURES.md).

| Ticket | Résultat | Reste ouvert |
| --- | --- | --- |
| BL-COH-44 | Six plans propres aux Survies de film, révision 3 ; anciens plans conservés ; 6 000 seeds et douze parcours longs simulés | Playtests humains ; fidélité des décors aux références |
| BL-COH-38 | Neuf PNG intégrés : Runner 2, Protomorphe 4, Isolation 3 ; silhouettes distinctes, appuis liés au déplacement | Big Chap 4 PNG, Runner 2 PNG, Isolation 1 PNG ; autres directions et phases cohérentes |
| BL-COH-37 | Banc de rendu franchise 100/500/1500 sur Chromium sans écran, comparaison au rendu procédural | Cadence cible non acquise ; machine de référence et équilibrage humain |

Aucune génération refusée n'a été remplacée par une pose dupliquée ou relancée par reformulation. Les tickets de validation artistique et humaine restent ouverts.


## Suivi v1.29 — 10 décembre 2026

[Livraison, protocole corrigé et preuves](162_V129_MOTION_GALERIE_PERFORMANCE.md).

| Ticket | Résultat | Reste ouvert |
| --- | --- | --- |
| BL-COH-38 | Neuf PNG inchangés, cycles provisoires fixes, pivots par pose du Protomorphe ; deux appuis douteux écartés de la lecture automatique mais consultables dans l'atelier ; galerie clavier/toucher/manette et export autonome | Big Chap, appuis manquants ou opposés, autres directions, projection et approbation artistique 1:1 |
| BL-COH-04 / 22 / 37 | Optimisations déterministes, 17 oracles v1.28, cache de terrain borné et corps hors écran ; 110 comparaisons terrain et comparaison active avant/après publiées | La cadence à 1 500 contacts ne progresse pas de façon établie ; pas de 60 images/s garantis ; machine cible et équilibrage humain |
| BL-COH-27 | Défaut de pause initiale corrigé ; bancs refusant des ticks figés ; mesures historiques conservées avec leur portée « rendu figé » | Mesure sur machine de référence avec tirs/acide et parcours humain ; plafond de jeu maintenu à 260 |

La galerie est un outil d'inspection, les cycles sont une interprétation mécanique de poses incomplètes. Ni l'un ni l'autre ne clôt la production artistique. Les tickets de playtest et de revue des sources restent ouverts.


## Suivi v1.30 — 10 décembre 2026

[Audit, règles et preuves](163_V130_DIFFICULTES_INFINI.md). L'existence d'une entrée dans la bible n'a pas été assimilée à du code : les quatre difficultés et l'Infini étaient absents en v1.29. Les deux systèmes sont implémentés et contrôlés automatiquement dans le prototype ; les playtests et les écarts suivants restent ouverts.

| ID | Travail | Critère d'acceptation | État du lot |
| --- | --- | --- | --- |
| BL-COH-48 | Quatre difficultés, choix avant partie, profil et sauvegarde ; variations de composition, élites et conduits ; Cauchemar à 50 % des bonus permanents | Tests des quatre variantes, calendrier/limites/RNG, reprise et migrations ; quotidien Colonial ; contrôle navigateur ; playtests de difficulté | Implémenté et testé automatiquement ; équilibrage et playtests humains ouverts |
| BL-COH-49 | Infini Hadley, `mission_survival_endless`, continuation après 30 min, retrait après 25 min + relais + premier boss, plafond 260 | Accès après `mission_survival` gagnée, URL verrouillée ; simulation au-delà de 30 min, calendrier borné ; mort et retrait avec strictement zéro crédit/Dossier/déblocage ; sauvegarde, UI et contrôles | Implémenté et testé automatiquement ; équilibrage et playtests humains ouverts |
| BL-COH-50 | Radar lié au détecteur et au demi-disque de 01 §11 | Portée et angle vérifiés avec/sans équipement ; contacts hors écran annoncés ; tests des directives et contrôles visuels | Ouvert : radar trop permissif, demi-disque absent |
| BL-COH-51 | Pénombre fonctionnelle, détection et ciblage à −30 % | Même scénario éclairé/éteint : portées mesurées ; fusées/projecteurs et reprise testés | Ouvert : effet cosmétique seulement |
| BL-COH-52 | Prise du facehugger interruptible et contre-mesure lisible | Bond → prise → interruption ou libération testés ; jamais mort instantanée ; contrôle sous horde | Ouvert : dégâts et ralentissement seulement |
| BL-COH-53 | Guerriers capables de forcer les sas fermés | Délai et télégraphie, ouverture/collision/navigation/save ; aucun verrou permanent imprévu | Ouvert : forçage absent |
| BL-COH-54 | Maintien d'extraction de 30 s sous pression, conformément à 01 §3 | Compteur, interruption et reprise définies ; victoire après maintien réel, pas au premier contact ; tests et parcours humain | Ouvert : extraction instantanée |
| BL-COH-55 | Mode Chasse avec horde et progression, 8–15 min | Contrat accessible, boss, build et issue ; récompenses définies avant intégration ; parcours et sauvegarde | Spécification, aucun contrat jouable |
| BL-COH-56 | Treize passifs généraux prévus dans 07 §4, au-delà des passifs liés aux armes et du Blindage | Chaque ID proposé dans les offres, effet par rang, plafond, emplacements, sauvegarde et immunités testés ; distinguer le passif Second souffle de la réquisition permanente | Ouvert : absents du registre runtime et des effets |
| BL-COH-57 | Effets complets de Chargeur tactique et Logistique | Chargeur : capacité/munitions selon le rang, sans munitions créées par changement d'équipement ; Logistique : réduction mesurée de recharge des soutiens, cohérente au chargement | Ouvert : Chargeur ne modifie pas `mag`/munitions ; Logistique ne réduit pas le rechargement |
| BL-COH-58 | Patrons d'évolution cibles de M41A, M56, M240, grenades et fusées (07 §3) | Tester pénétration M41A, alternance de trois cibles M56, feu persistant M240, trois grenades et sous-munitions, orbite des fusées ; instances bornées et règles de continuité conservées | Partiel : variantes présentes, cinq comportements cibles incomplets |
| BL-COH-59 | Choix d'évolution explicite en Extraction et Archives lorsque plusieurs armes sont admissibles | Deux armes admissibles → choix du joueur ; reprise du panneau, annulation et consommation unique du coffre testées | Ouvert : priorité à la première arme dans le chemin legacy ; choix explicite réservé aux familles Survie/Opérations |
| BL-COH-60 | Coffre de boss distinct et récompenses utiles quand le build est complet (07 §2, 01 §6) | Type sauvegardé et récompense de boss définie ; fin de build testée à PV pleins/blessé ; restrictions de récompenses de l'Infini respectées | Partiel : coffre final identique au coffre d'élite ; soins de repli présents, autres récompenses de fin de build non implémentées |

Ces tickets ne clôturent pas les tâches d'art, de revue primaire, de design sonore ou de playtests précédentes. Les facteurs de difficulté sont des réglages ORI de prototype, sans validation d'équilibrage humain.


## Suivi v1.31 — 10 décembre 2026

[Lot des onze écarts, périmètre et preuves](164_V131_GAMEPLAY_COMPLET.md). Les lignes du suivi v1.30 ci-dessus décrivent l'audit d'entrée. **BL-COH-50 à 60 sont implémentés et testés dans le moteur principal** : 525 tests Node, 49 validateurs Python, six références de cartes de film inchangées et 13 contrôles de simulation passent. Ce statut ne clôt pas les critères humains, artistiques ou les autres chapitres de la bible ; les systèmes d'expédition séparés restent hors périmètre.

| ID | Résultat dans le prototype | Preuves et limites |
| --- | --- | --- |
| BL-COH-50 | Demi-disque avant, contacts mobiles mesurés, disponibilité réelle du capteur et estimations hors écran | Kit/héros/Silence, portée, orientation et reprise testés ; périmètre des expéditions séparé |
| BL-COH-51 | Panne générale réduit les portées de 30 % pour les cibles non éclairées ; projecteur et zones actives restaurent localement | Murs, expiration, F44AA, sentinelles et M56 évolué testés ; autres salles sans courant à qualifier |
| BL-COH-52 | Préparation/bond/prise courte, tir ou capacité libérateurs, une prise, sauvegarde et nettoyage de fin | Sang-froid, ciblage et relevés testés ; pose dédiée absente, adaptation ORI et exploration Romulus distincte |
| BL-COH-53 | Sas normal forcé après 4 s de contact continu de Guerrier, alerte à 3 s, navigation rétablie | Trajets, interruption, pause/reprise et anciennes cartes contrôlés ; cloisons scénarisées et autres castes exclues |
| BL-COH-54 | Interagir puis rester 30 s dans la plateforme des contrats concernés ; pause/choix fige, sortie annule | Annulation, objectifs invalidés, reprise et migration sans temps offert testées ; scénarios terminaux isolés, aucune défense humaine du pad prouvée |
| BL-COH-55 | Chasse de Reine LV-426 : site fixe, défense 8 min après appel, évacuation 5 min, limite 15 min, cap 140, distinction ORI | Verrous, états de fin, récompenses et métacombat désactivée testés ; tenue structurelle avec PV et projectile létal de fixture, combat de boss humain non validé |
| BL-COH-56 | Treize passifs dans les offres, effets par rang, plafonds et textes chiffrés | Cumul/slots, reprise et immunités testés ; Second souffle de terrain distinct du permanent ; équilibrage humain ouvert |
| BL-COH-57 | Chargeur tactique augmente capacité sans munition offerte ; Logistique réduit les recharges concernées et modifie les caisses | Principale/support/utilitaires, ancien save, rechargement réel et arrondis testés ; réglages de gameplay ORI |
| BL-COH-58 | M41A pénétrant, M56 alternant trois contacts, feu persistant M240, trois grenades fragmentantes, trois fusées orbitales | Simulation intégrée, murs/lumière/capteurs, budgets et reprise testés ; protocoles ORI, rendu et coût navigateur suivis séparément |
| BL-COH-59 | Choix explicite aussi en Extraction/Archives, six armes sur deux pages, réservation rendue sans gain à l'annulation, page/type sauvés ; ancien panneau repris en élite | Transactions et reprise testées sans perte ni consommation doublée ; contrôles clavier/tactile/manette dans le rapport navigateur |
| BL-COH-60 | Boss : évolution prioritaire sinon trois rangs disponibles, bonus conditionnel 50 crédits et distinction ORI au règlement ; fin de build soin 25 avec Secourisme/crédits 25 ou score 250/+1 % dégâts cap 10 puis repli | Règlement unique, effets et plafonds testés ; crédits exclus Infini/Archives/quotidien, distinction possible Archives/quotidien ; zéro crédit/Dossier/déblocage Infini |

Le [registre intégré](../../data/prototype-v131.json), la [simulation](../../data/gameplay-simulation.v131.json) et son [rapport de méthode](../qa/GAMEPLAY_SIMULATION_V131.md) relient les résultats aux limites des fixtures. Les contrôles de rendu, exports et performance sont consolidés dans le chapitre 164. Les playtests humains, l'équilibre, la pose agrippée dédiée, les directions manquantes et l'approbation artistique 1:1 restent ouverts.


## Suivi v1.32 — 10 décembre 2026

[Règles, preuves et limites du lot](165_V132_CIBLAGE_PROTOCOLES.md). Les onze tickets suivants sont **implémentés et testés dans le périmètre du lot** : 579 tests Node, 49 validateurs Python et 64 sous-tests de registre passent. Les comportements sont des adaptations ORI et ne changent pas les statuts artistiques.

| ID | Livrable ciblé | Contrôles couverts | État |
| --- | --- | --- | --- |
| BL-COH-61 | Priorité au danger, rétention de 250 ms, cône dense du M240 et grenade visant un groupe (01 §5) | Urgences/décès/parois/portée interrompent le verrou ; cas d'égalité déterministe sans RNG ; groupe visible, pause/reprise et ancien save | Prototype testé |
| BL-COH-62 | Effets de Précision et Stabilisateur (07 §4) | Portée +8 %/rang et pénétration au rang 3 ; dispersion −10 %/rang et cible M56 supplémentaire au rang 3 ; caps, géométrie et sauvegarde | Prototype testé |
| BL-COH-63 | Durée/cadence de Circuits, troisième emplacement au rang 5 et corrosion des sentinelles (07 §4/6) | Expiration non prolongée à la reprise ; usure cumulée 180 ticks, pas de cumul des flaques ; Circuits ≥ 3 protège sans réparer | Prototype testé |
| BL-COH-64 | Réseau évolué de deux sentinelles (07 §3) | Réservation atomique des deux sites, visibilité/collision/cap, une charge, états et canaux distincts | Prototype testé |
| BL-COH-65 | Mines évoluées semées en marchant (07 §3) | Déplacement réel du tick et arme prête, aucune cible nécessaire ; aucun tir à l'arrêt/mur ; séparation 24 px, plafond 12 et sauvegarde | Prototype testé |
| BL-COH-66 | Barrage APC évolué à trois impacts (07 §3) | Positions −56/0/+56 px, délais 90/105/120 ticks ; réservation atomique et cap de six frappes ; pas de charge perdue si placement impossible | Prototype testé |
| BL-COH-67 | Chaîne IEM évoluée (07 §3) | Au plus cinq synthétiques, liens ≤ 160 px avec visibilité, sans dégâts ni récursion ; onde ordinaire conservée, FX bornés, pause/reprise | Prototype testé |
| BL-COH-68 | Immunité courte après purge du neutralisant (07 §3) | Flaque active réellement effacée avant buff 120 ticks ; aucun gain sans purge ; flaques/tirs acides couverts, cinétique/spore/débris exclus ; sauvegarde et expiration exacte | Prototype testé |
| BL-COH-69 | Pistolet évolué ripostant aux sources de contact (07 §3) | File distincte 16 sources/600 ticks, une balle normale ; priorité parasite agrippé, portée/visibilité/reload/cap, nettoyage et migration vide | Prototype testé |
| BL-COH-70 | Contacts partagés de l'expédition pour radar, auto-tir et canon/APC | Statique+horde avec clés distinctes, filtres propres aux systèmes ; une mort/XP une fois ; suppression horde embarqué et reprise stable | Prototype testé |
| BL-COH-71 | Sauvegarde de horde d'expédition reprenable au-delà de deux heures | Suppression du rejet arbitraire de 7 200 s, horloges finies non négatives ; franchissement réel du seuil et reprise déterministe ; méthode ne revendiquant pas une durée non exécutée | Prototype testé |

Le [registre intégré](../../data/prototype-v132.json), le [rapport QA](../../data/qa.v132.json), les [8 contrôles de simulation](../../data/gameplay-simulation.v132.json) et leur [méthode](../qa/GAMEPLAY_SIMULATION_V132.md) conservent les preuves de fusion. Les 18 variantes de 15 s accordent leurs kits, ennemis et PV ; le franchissement des deux heures part d’une fixture proche du seuil. Les rapports navigateur et performance sont suivis dans le chapitre 165. Restent hors lot : alerte augmentée par les objectifs, succès œufs brûlés/sas tenu 60 s, progression des chapitres et modes, et écarts propres aux expéditions concernant coffres, évolutions, maintien d'extraction et directeur. Les playtests humains, l'équilibre et l'approbation artistique 1:1 restent ouverts.


## Suivi v1.33 — 10 décembre 2026

[Règles, preuves et limites](166_V133_ALERTE_SUCCES_PROGRESSION.md). Les neuf tickets suivants sont **implémentés et testés dans le prototype** : 629 tests Node, 49 validateurs Python, 58 sous-tests ciblés et 16 contrôles intégrés passent. Les permissions héritées, les preuves d'une action en partie et le statut artistique sont suivis séparément.

| ID | Livrable ciblé | Périmètre et contrôles | État |
| --- | --- | --- | --- |
| BL-COH-72 | Alerte courante augmentée une fois par relais/cache fixe bruyant, niveau initial immuable | Extraction/Hadley/APC/Infini, plafond 5 ; journal borné de quatre IDs, facteur de contact figé à la naissance, XP/crédits acquis après événement seulement ; vieux objectifs non rejoués, quotidien déterministe, Infini sans gains de profil | Prototype testé |
| BL-COH-73 | Déblocage du M240 après 30 œufs réellement brûlés | Coup létal de source incendiaire connue, séparé du total d'œufs ; fusée/plomb/balle/explosif exclus ; provenance dans reprise, aucune preuve reconstruite pour les anciens états, acquis préservés | Prototype testé |
| BL-COH-74 | Sentinelle de départ après maintien du même sas sous menace 60 s | 3 600 ticks, Marine ≤ 72 px, menace active visible ≤ 224 px ; porte ouverte admise, interruptions et relevé recommencent ; pause/reprise/meilleur maintien persisté ; cartes de sentinelle toujours disponibles | Prototype testé |
| BL-COH-75 | Accès aux deux vraies Opérations après 15 min dans une Survie ; Betty demande aussi F97 | Une seule partie atteint le seuil, n’importe quel chapitre ; QueenOp rattachée F86/Betty F97 ; victoire d’Opération sans preuve de Survie ; courts contrats Reine/Sévastopol conservés | Prototype testé |
| BL-COH-76 | Archives après victoires de deux chapitres longs distincts | Toute difficulté, Hadley/APC comptent une seule fois F86 ; journal de victoires réel et idempotent ; aucun faux gain d'Infini/Archives/exercice | Prototype testé |
| BL-COH-77 | Chapitre suivant après victoire Colonial Marine ou supérieure | Ordre ORI F86→F79→F92→F97→P12→C17→F24, difficulté et seuils de victoire vérifiés ; Recrue compte pour Archives sans ouvrir la suite | Prototype testé |
| BL-COH-78 | Recrutement de Rain au déblocage Romulus | Nouveau profil sans Rain avant F24, anciennes Rain préservées ; compatibilité du kit repris et sélection nouvelle distinctes | Prototype testé |
| BL-COH-79 | Expédition de survie Hadley après victoire F86 | Contrôle réel `hadley-horde` au lancement, URL, reprise et changement de profil ; Exploration libre/campagne maintenues ; résultat hors ligne d'Exploration non probant | Prototype testé |
| BL-COH-80 | Profil 4 et compatibilité des accès/sauvegardes 132/133 | Migration validée des profils 1–3, crédits/rangs/préférences/acquis conservés ; permissions historiques bornées dont sentinelle de départ, aucune victoire/tenue de sas/œuf brûlé inventé ; anciennes reprises permises pour nouveaux verrous seulement, prérequis Chasse/Infini maintenus | Prototype testé |

Le [registre intégré](../../data/prototype-v133.json), le [rapport QA](../../data/qa.v133.json), la [simulation](../../data/gameplay-simulation.v133.json) et sa [méthode](../qa/GAMEPLAY_SIMULATION_V133.md) conservent les preuves. Neuf registres historiques et six références de cartes de film sont inchangés. Les 18 replays de 30 s et dix fixtures explicitent les interventions ; 27 groupes navigateur, 18 contrôles monde/menu, 33 contextes hors ligne et l’A/B de 20 mesures sont consolidés dans le chapitre 166, avec leurs limites. L'alerte, les distances du sas et l'ordre des chapitres sont des adaptations ORI ; aucun de ces tickets ne promeut un asset au statut 1:1. Les playtests humains, l'équilibre, les autres écarts d'expédition et les tâches artistiques gardent leur suivi propre.

## Suivi v1.34 — 12 décembre 2026

Le [chapitre 167](167_V134_EXPEDITION_HADLEY.md) détaille les règles et les limites du prototype. Les critères ci-dessous portent sur les comportements vérifiables en jeu. Le suivi des parties humaines et de la fidélité visuelle reste distinct.

| ID | Livrable | Critère d’acceptation | État |
| --- | --- | --- | --- |
| BL-COH-81 | Directeur de la horde et préavis | Six accalmies avant l’ouverture de la plateforme, élites programmées toutes les trois minutes, alerte jusqu’à 8 s avant les pics, ruée finale et reprise déterministe | Prototype testé |
| BL-COH-82 | Coffres d’élite de Hadley | Une caisse par élite éliminée, y compris depuis un véhicule. Récupération à pied avec visibilité, annulation et reprise du choix sans double gain. Plafond de 16 caisses | Prototype testé |
| BL-COH-83 | Éventail, Relais et Relève | Recettes accessibles avec les rangs de l’expédition, une évolution par coffre, impacts distincts, soin plafonné. Rang ou soin de repli selon l’équipement | Prototype testé |
| BL-COH-84 | Défense de la plateforme | À partir de 15 min, appel à pied dans les 5 m et défense de 30 s. Sortie ou embarquement annule, pause et choix suspendent, mort prioritaire au dernier instant | Prototype testé |
| BL-COH-85 | Crédits d’expédition et reprise | Coefficient ×1,2, évacuation ×2, bonus de temps limité à 15 min. Reçu local, nouvelle tentative après erreur, aucun double paiement ni crédit rétroactif | Prototype testé |
| BL-COH-86 | Instruments, carte et accessibilité | Phases, XP et défense lisibles, coffres repérables sur le plan, signaux sonores accompagnés d’indications visuelles, effets réduits et choix au clavier, au toucher et à la manette | Prototype testé |
| BL-COH-87 | Ciblage du moteur principal | Dans la bande de proximité de 32 px, priorité à l’élite marquée puis à une menace en vue à 96 px au plus d’un point défendu. Conserver les urgences, le verrou et les patrons spécialisés | Prototype testé |
| BL-COH-88 | Arsenal de pause | Six emplacements d’armes et six de passifs, rangs et places libres, conditions d’évolution, passif écarté et consultation sans modifier la partie | Prototype testé |
| BL-COH-89 | Collisions et visibilité des grandes cartes | Limiter les recherches locales de parois et vérifier la parité géométrique aux angles, tangences, frontières de cellule et sur les longs segments | Prototype testé |

Les réglages ORI de l’expédition restent à équilibrer en conditions réelles. La vue détaillée de l’arsenal en pause ne couvre qu’une partie des objectifs du HUD. Les mesures sur matériel cible, la revue du mixage et les validations graphiques par pose et direction restent ouvertes.

## Suivi v1.35 — 12 décembre 2026

Le [chapitre 168](168_V135_SURVIE_GUIDAGE.md) détaille les neuf contrats de Survie du moteur principal. Les règles propres à l’expédition en monde ouvert restent dans le [chapitre 167](167_V134_EXPEDITION_HADLEY.md).

| ID | Livrable | Critère d’acceptation | État |
| --- | --- | --- | --- |
| BL-COH-90 | Collecte d’XP | Attirer les échantillons visibles, étendre la portée en accalmie et en Recrue, conserver les fractions et la position à la reprise, exclure tout gain sur le coup fatal | Prototype testé |
| BL-COH-91 | Choix de niveau | Proposer une deuxième arme et un passif utile au départ standard, respecter les directives et les places libres, anticiper les recettes et renouveler sans perturber les tirages de la partie | Prototype testé |
| BL-COH-92 | Soins et ravitaillement | Adapter les offres aux blessures et aux réserves. Laisser au sol les soins à pleine santé et les aimants déjà actifs. Respecter les obstacles | Prototype testé |
| BL-COH-93 | Coffres au contact | Fermer sans gain ni réouverture immédiate. Retrouver le coffre après sauvegarde, par Interagir ou en revenant. Relâcher une direction tactile sans sélectionner une carte | Prototype testé |
| BL-COH-94 | Guidage vers le relais et le pad | Suivre les couloirs jusqu’aux objectifs. Guider vers le panneau d’un sas fermé, afficher la bonne commande et actualiser la route à l’ouverture. Annoncer la phase et suivre le maintien | Prototype testé |
| BL-COH-95 | Bilan de défaite | Identifier la source du coup fatal, afficher un conseil, laisser l’origine inconnue pour une ancienne partie et ne pas inscrire de décès après une réanimation | Prototype testé |
| BL-COH-96 | Rejouer ce secteur | Relancer avec la graine et les règles de départ, vérifier les accès du profil et la date du défi, réinitialiser la progression de partie et préserver la sauvegarde manuelle | Prototype testé |
| BL-COH-97 | Rendu des hordes | Éviter les dessins hors champ en conservant les alertes visibles. Comparer les pixels de la couche procédurale sur des états de jeu identiques | Prototype testé |
| BL-COH-98 | Vérification de la Survie | Séparer parcours préparés, essais de navigation et parties du bot vulnérable. Contrôler le navigateur et la version hors ligne, dont le relâchement tactile et le sas, sur trois formats d’écran | Prototype testé |

La validation du rythme par des joueurs, les essais sur appareils physiques et la fidélité visuelle 1:1 restent à traiter.

## Suivi v1.36 — 12 décembre 2026

Le [chapitre 169](169_V136_ESCOUADE_VEHICULES.md) décrit le parcours du joueur en solo. Les [équipiers](26_SQUADS_COMPANIONS.md) et les [véhicules](27_VEHICLES_DEPLOYABLES.md) restent facultatifs. Les règles de fret s’appliquent aux deux expéditions de Hadley.

| ID | Livrable | Critère d’acceptation | État |
| --- | --- | --- | --- |
| BL-COH-99 | Départ solo et recrutement | Retrouver la partie de Hadley depuis le menu principal. À pied, recruter jusqu’à trois équipiers visibles en approchant chacun à 2,8 m au maximum. Préserver les parcours sans escouade | Prototype testé |
| BL-COH-100 | Ordres et formations | Appliquer Suivre, Tenir, Couvrir ou Repli au groupe recruté. Passer de File à Ligne ou Triangle et adapter la marche aux obstacles | Prototype testé |
| BL-COH-101 | Entraide | Respecter la ligne de vue, apporter des soins et permettre de relever à pied un équipier à terre. Éviter les doubles récompenses en horde | Prototype testé |
| BL-COH-102 | Passages et évacuation | Faire rejoindre les accès et les transports aux alliés disponibles. Respecter l’ordre de tenir. Distinguer les équipiers évacués de ceux restés sur le terrain | Prototype testé |
| BL-COH-103 | Commandes et plan | Consulter l’état du groupe en pause. Donner les ordres et sélectionner une destination au clavier, à la manette et au toucher. Distinguer le frein du recul | Prototype testé |
| BL-COH-104 | Conduite et vol | Contrôler la distance au bord des engins, le freinage, les collisions entre véhicules, les sorties et la place disponible pour poser le Cheyenne | Prototype testé |
| BL-COH-105 | Power Loader et fret | Charger à l’arrêt, pivoter sans traverser les obstacles, poser ou livrer une caisse et récupérer à pied un soin par livraison. Ne pas dépenser de réserve à pleine santé | Prototype testé |
| BL-COH-106 | Reprise des expéditions | Conserver le groupe, les positions des engins, les passagers, la caisse transportée et les réserves. Migrer une ancienne partie et rejeter les états incohérents | Prototype testé |
| BL-COH-107 | Repères visuels et sonores | Différencier les rôles et les secours sur le terrain et sur le plan. Conserver la destination exacte au faible zoom. Animer les pas du chargeur et montrer la caisse dans les pinces. Déclencher les six sons de manœuvre | Prototype testé |
| BL-COH-108 | Vérification du parcours solo | Contrôler le départ depuis l’accueil, le recrutement, les ordres, les véhicules et la reprise sur les versions web et hors ligne. Distinguer les essais préparés des parties jouées | Prototype testé |

La v1.37 reprend le secours aux civils et les dommages persistants des engins. La coopération, la validation par des joueurs et la revue visuelle 1:1 restent ouvertes.

## Suivi v1.37 — 12 décembre 2026

Le [chapitre 170](170_V137_CAMPAGNE_SECOURS.md) décrit les trois missions de Hadley. Le [chapitre 26](26_SQUADS_COMPANIONS.md) précise les règles d’équipe et le [chapitre 27](27_VEHICLES_DEPLOYABLES.md) celles des engins. Les pertes définitives exigent le choix explicite de la campagne.

| ID | Livrable | Critère d’acceptation | État |
| --- | --- | --- | --- |
| BL-COH-109 | Campagne de Hadley | Expliquer les risques avant le départ. Enchaîner secours, dégagement du passage et protection de la liaison de 18 s. Revenir à pied sur la plateforme à chaque mission. Retenter la mission en cas d’échec | Prototype testé |
| BL-COH-110 | Dossier et bilan | Distinguer les évacués, blessés, réservistes et pertes définitives. Compter une fois les soins et l’XP. Confirmer le choix de spécialisation à 60 XP. Conserver les six derniers comptes rendus | Prototype testé |
| BL-COH-111 | Ordres individuels | Préserver les consignes individuelles lors des changements de formation. Rappeler une recrue ou annuler toutes les affectations avant de partir | Prototype testé |
| BL-COH-112 | Affectations sur le plan | Rejoindre un point libre ou garder une porte dans un secteur visité et accessible. Refuser les points bloqués. Permettre le choix et l’annulation au clavier, à la manette et au toucher | Prototype testé |
| BL-COH-113 | Secours civils | Guider vers la balise avant de révéler la personne. Assurer escorte, embarquement, secours et évacuation à pied à Hadley, sur Fiorina et sur Planète 4 | Prototype testé |
| BL-COH-114 | Passage sud et soutes | Dégager les trois bobines sans obstruer les accès. Charger et décharger une seule pièce par transport. Distinguer les soins du quai des charges en soute | Prototype testé |
| BL-COH-115 | Dégâts et entretien | Appliquer les effets des chocs, de l’usure et du manque d’énergie aux trois engins. Permettre l’atterrissage de secours et la remise en état à pied, une jauge à la fois | Prototype testé |
| BL-COH-116 | Sauvegarde et migration | Conserver les anciennes expéditions compatibles. Isoler la campagne, protéger une sauvegarde modifiée ailleurs et refuser les états incohérents. Retrouver l’usure et les personnes évacuées entre sorties | Prototype testé |
| BL-COH-117 | Interface et repères | Identifier les civils, les balises, l’abri, le fret et les pannes. Retrouver les consignes sur le terrain, sur le plan et depuis Escouade. Signaler les pertes au moment d’extraire | Prototype testé |
| BL-COH-118 | Vérification du parcours | Contrôler départ, commandes, bilan, reprise et isolement des sauvegardes sur le web et hors ligne. Distinguer les parcours en navigateur, les parties simulées et les états de départ préparés | Prototype testé |

Les contrôles locaux ne mesurent ni la difficulté perçue ni la conformité artistique. Vérifier en partie humaine les évacuations partielles, les passages encombrés et la compréhension des pertes avant de conclure sur l’équilibre.

## Suivi v1.38 — 12 décembre 2026

Le [chapitre 171](171_V138_BASE_ET_DEFENSE.md) présente les commandes et un premier parcours à Hadley. La base concerne la campagne. Les quatre autres chantiers concernent aussi l’Exploration libre et l’Expédition de survie de Hadley.

| ID | Livrable | Critère d’acceptation | État |
| --- | --- | --- | --- |
| BL-COH-119 | Base de campagne | Ouvrir à pied près de la plateforme. Améliorer les quatre salles sur trois niveaux. Déduire les coûts et conserver le stock et les niveaux à la relève | Prototype testé |
| BL-COH-120 | Soutiens de sortie | Choisir un seul soutien avant le départ. Livrer les matériaux ou déclencher le secours ou le dépannage une seule fois, même après reprise | Prototype testé |
| BL-COH-121 | Renforts | Conserver le trio initial. Appeler Paz, Orin et Vale à Hadley. Vérifier les ordres à six, la réparation, le secours, l’économie de carburant et l’exclusion des pertes | Prototype testé |
| BL-COH-122 | Liens et binômes | Faire progresser les liens par proximité, entraide et repos. Appliquer les effets à 20 et 60 points en vue à 6 m au maximum. Retrouver les scores après la relève | Prototype testé |
| BL-COH-123 | Fortifications | Contrôler le coût et la place avant la pose. Limiter la sortie à six installations. Protéger les barricades alimentées, réparer les dégâts et recycler sans créer de matériaux | Prototype testé |
| BL-COH-124 | Verrous de porte | Partager une seule intégrité entre les deux faces. Interrompre les traversées et les itinéraires concernés. Rétablir le passage après ouverture ou destruction | Prototype testé |
| BL-COH-125 | Perception de la meute | Distinguer la source du bruit et la position du joueur. Conserver une piste sonore temporaire et faire déborder un groupe par les côtés quand le terrain le permet | Prototype testé |
| BL-COH-126 | Conduits | Annoncer les arrivées, vérifier le point d’apparition et distinguer l’embuscade locale du transfert d’Opérations et des vagues de horde. Respecter le plafond de la horde | Prototype testé |
| BL-COH-127 | Ambiance et radio | Donner priorité à l’alerte de conduit. Afficher l’émetteur et la consigne même sans voix locale. Permettre de réduire les effets visuels | Prototype testé |
| BL-COH-128 | Contrôles de commandement | Vérifier les commandes clavier, manette et tactiles, la migration des anciennes parties et la reprise sur le web et hors ligne. Distinguer parcours simulés, états préparés et essais humains | Prototype testé |

Les [résultats de vérification](171_V138_BASE_ET_DEFENSE.md#vérification) précisent le périmètre contrôlé. Dans la série automatisée, le joueur seul a réussi 2 extractions sur 6. Avec une équipe, il a réussi 36 extractions sur 36, dont 3 avec des retardataires en triangle et 1 en file. Rejouer ces situations avec des joueurs avant de fixer la difficulté. La [feuille de route](05_ROADMAP.md#cinq-axes-proposés-pour-la-suite) conserve les essais humains et la revue artistique parmi les prochaines priorités.

## Suivi v1.39 — 12 décembre 2026

Le [guide de la relève](172_V139_RELEVE_ET_CONVOI.md) explique quand prolonger la campagne et comment conduire les deux sorties. Le [dossier](30_NARRATIVE_CAMPAIGN.md) distingue les effets durables des états propres à une mission.

| ID | Livrable | Critère d’acceptation | État |
| --- | --- | --- | --- |
| BL-COH-129 | Suite facultative de campagne | Rouvrir une ancienne troisième victoire. Annuler sans remplacer la sauvegarde. Confirmer pour retrouver la base, les recrues, les pertes et les engins en sortie 4 | Testé dans le prototype |
| BL-COH-130 | Convoi médical | Transférer les personnes sauvées et Liv en APC ou en Cheyenne. Exiger deux arrêts continus au sol, retrouver les patients dans le transport choisi et mesurer la stabilité à l’arrivée | Testé dans le prototype |
| BL-COH-131 | Incident de la piste est | Déclencher volontairement la crise. Distinguer les effets de la fuite, du feu et du capot. Réduire puis arrêter l’exposition. Autoriser le rappel après remise sous tension | Testé dans le prototype |
| BL-COH-132 | Monte-charge et escorte | Attendre la remontée, ouvrir la cabine et guider une à trois personnes à pied. Vérifier leur présence à l’abri. Conserver l’effectif à la relève et appliquer les gains une fois | Testé dans le prototype |
| BL-COH-133 | Nacelle et treuil | Réserver les pinces libres pour Liv, exiger un arrêt au quai et éviter les doubles chargements. Arrêter le treuil devant un obstacle et distinguer l’arrivée du dépannage interrompu | Testé dans le prototype |
| BL-COH-134 | Équipage et flancs | Limiter les postes à un par recrue. Activer les effets à bord. Appliquer le dommage au côté touché, permettre sa réparation et conserver l’état du parc entre sorties | Testé dans le prototype |
| BL-COH-135 | Moral, stress et postures | Différencier pression et confiance. Mesurer portée et délai de soin selon la posture. Réagir aux chutes visibles, au deuil, aux liens et au repos. Écarter les pertes définitives | Testé dans le prototype |
| BL-COH-136 | Secours à l’extraction | Envoyer un volontaire en Suivre à pied. Reprendre le secours en cours, limiter la relève à une fois par personne, attendre le retour physique et respecter les gardes | Testé dans le prototype |
| BL-COH-137 | Repères de secours | Distinguer sur le terrain les dangers, les rôles, la nacelle et les transports. Lire les consignes sans son. Gérer les postes et les postures au clavier, à la manette et au toucher | Testé dans le prototype |
| BL-COH-138 | Parcours et difficulté | Contrôler les sauvegardes, les cinq sorties, le web et le hors ligne. Comparer les extractions en horde seul, à trois et à six aux deux fréquences. Distinguer les parties simulées des états préparés et des essais humains | Testé dans le prototype |

Les [résultats de vérification](172_V139_RELEVE_ET_CONVOI.md#vérification) précisent les parcours effectués. Les [priorités de suivi](05_ROADMAP.md#cinq-priorités-proposées-après-la-relève) incluent les essais humains et l’examen visuel.

## Suivi v1.40 — 12 décembre 2026

Le [guide de Dernière fréquence](173_V140_DERNIERE_FREQUENCE.md) décrit les sorties 6 à 10. Les conditions des quatre fins sont regroupées dans une section repliable. Le [dossier de Hadley](30_NARRATIVE_CAMPAIGN.md) précise les effets des choix et les conditions de passage entre les prolongations.

| ID | Livrable | Critère d’acceptation | État |
| --- | --- | --- | --- |
| BL-COH-139 | Prolongation de la campagne | Reprendre un ancien cinquième bilan compatible, annuler sans le remplacer puis confirmer. Conserver l’historique, les pertes, la base et les patients dans la suite | Prototype testé |
| BL-COH-140 | À bout de bras | Faire rejoindre les poignées à deux volontaires. Stabiliser Sacha, déplacer la civière en tenant compte des obstacles et transférer au poste. Permettre le parcours sans recrue | Prototype testé |
| BL-COH-141 | Secours ciblé | Sélectionner une recrue à terre. Éviter les secours simultanés sur une personne. Interrompre et reprendre sur place. Conserver la stabilité finale de Sacha après un second transfert | Prototype testé |
| BL-COH-142 | Conduite déléguée | Confier le volant à un équipier à bord, freiner devant un obstacle et permettre une reprise manuelle. Conserver la destination et le conducteur à la reprise | Prototype testé |
| BL-COH-143 | Le rail nord | Escorter le fret jusqu’au poste Est. Exiger l’arrivée de la navette, l’arrêt de l’APC puis le débarquement. Distinguer distance déléguée et conduite manuelle | Prototype testé |
| BL-COH-144 | Les trois cellules | Faire évoluer la chaleur, les fuites et les circuits. Isoler les sas, maintenir un détour, dégager et colmater les brèches puis remettre les relais en service | Prototype testé |
| BL-COH-145 | Conséquences de la panne | Préserver les réserves restantes et les dérivations après reprise ou échec. Conserver une voie de sortie avec zéro réserve. Répercuter le résultat sur les liaisons | Prototype testé |
| BL-COH-146 | Deux appels | Laisser choisir le premier poste. Suspendre la liaison hors du cercle. Ouvrir une fenêtre pour le second appel et distinguer une ou deux réponses | Prototype testé |
| BL-COH-147 | Dernière fréquence | Défendre la balise pendant la durée calculée. Rejoindre la plateforme, consulter le journal et déterminer l’une des quatre fins selon les choix et le bilan | Prototype testé |
| BL-COH-148 | Repères et vérification | Vérifier les gestes, les indices d’intervention et la lecture sans son. Contrôler les commandes, les migrations et le parcours sur le web et hors ligne. Distinguer simulations, états préparés et essais humains | Automatisation validée · essais humains à faire |

Les [résultats de vérification](173_V140_DERNIERE_FREQUENCE.md#vérification) précisent les contrôles réellement exécutés. Les [priorités suivantes](05_ROADMAP.md#cinq-priorités-proposées-après-dernière-fréquence) restent des propositions.

## Suivi v1.41 — 12 décembre 2026

Le [guide des interventions de Hadley](174_V141_INTERVENTIONS_DE_HADLEY.md) relie les objectifs de terrain, les commandes et les limites de la simulation. Les essais du prototype portent sur les règles de jeu. L’évaluation en main et l’examen artistique restent distincts.

| ID | Livrable | Critère d’acceptation | État |
| --- | --- | --- | --- |
| BL-COH-149 | Ambulance et Cheyenne | Embarquer une civière prête avec Sacha ou une recrue, libérer les porteurs et conserver un seul blessé pendant le trajet et à la reprise | Prototype testé |
| BL-COH-150 | Soins en route et repli | Mesurer l’effet des virages et du médecin. Permettre le vol, la livraison à l’arrêt et la dépose d’urgence, y compris sans carburant. Refuser une pose obstruée | Prototype testé |
| BL-COH-151 | Tracé de l’APC | Ajouter, retirer et enregistrer jusqu’à huit étapes sur le plan. Vérifier le dégagement et la présence du conducteur. Permettre la reprise en main et l’annulation | Prototype testé |
| BL-COH-152 | Escorte aérienne et détours | Attendre la navette, changer d’allure et de formation, réagir à un obstacle nouveau puis rappeler l’escorte. Préserver la mission de fret sur rail | Prototype testé |
| BL-COH-153 | Chantier au Power Loader | Transporter trois charges distinctes en respectant leur emprise et l’occupation des pinces. Exiger une pose à l’arrêt, autoriser le retour au berceau et reprendre en charge | Prototype testé |
| BL-COH-154 | Treuil et installations | Réaliser les trois travaux à pied, vérifier les interruptions puis retrouver les installations à la relève. Comparer les effets du générateur et de l’étai sur les logements | Prototype testé |
| BL-COH-155 | Propagation dans les quartiers | Déclencher le feu et la fuite. Fermer puis rouvrir les liaisons, vérifier la propagation par la poste, les dégâts et les effets des circuits préservés | Prototype testé |
| BL-COH-156 | Six habitants | Ventiler trois blocs, stabiliser les groupes exposés et compter les personnes arrivées à leur sortie. Vérifier le suivi hors champ, la porte condamnée et la continuité en campagne | Prototype testé |
| BL-COH-157 | Repères et commandes | Comparer les alertes et les gestes avec ou sans son et effets réduits. Contrôler le tracé, les soins, les manœuvres et la lecture des logements au clavier, à la manette et au toucher | Prototype intégré · essais humains à faire |
| BL-COH-158 | Fluidité et compatibilité | Mesurer en jeu la cadence et les intervalles longs. Contrôler la résolution allégée, les anciennes sauvegardes, le navigateur et le hors ligne. Refaire les parcours sur appareils physiques | Prototype intégré · audit sur appareil à faire |

Les [résultats de vérification](174_V141_INTERVENTIONS_DE_HADLEY.md#vérification) distinguent les parcours par commandes, les situations préparées et les contrôles de rendu. La [feuille de route](05_ROADMAP.md#cinq-priorités-proposées-après-interventions-de-hadley) propose les suites.

## Suivi v1.42

Les [preuves et limites](175_V142_MATIERES_ET_SPRITES.md) portent sur les ressources du dépôt et le rendu du prototype. La comparaison artistique avec des références agréées reste ouverte pour les cinq lots.

| ID | Livrable | Contrôle d’acceptation | État |
| --- | --- | --- | --- |
| BL-COH-159 | Matériaux et rivages | Vérifier les dix emprises d’eau sur les deux cartes, le contour extérieur, les routes, les conduites, les rails et le brise-vent | Prototype testé |
| BL-COH-160 | Intérieurs d’Expéditions | Cadrer 84 placements sans déformation, distinguer les sas ouverts et fermés, comparer la ruche témoin | Prototype testé |
| BL-COH-161 | Équipe et secours | Inspecter six rôles, onze silhouettes civiles et les poses d’assistance sous huit angles. Préserver les pixels hors équipement | Prototype testé |
| BL-COH-162 | Véhicules et charges | Inspecter les 64 vues de l’APC, de la navette, du Loader, de l’escorte, de l’évacuation et des trois charges | Prototype testé |
| BL-COH-163 | Survie | Contrôler 19 familles d’accessoires, les sols de six secteurs, les tirs, les caisses et le transport. Comparer les captures du Web et du HTML autonome | Prototype testé |

Les [cinq priorités visuelles](05_ROADMAP.md#cinq-priorités-visuelles-proposées) sont suivies ci-dessous.

## Suivi v1.43

Le [chapitre 176](176_V143_GESTES_ET_TERRAIN.md) précise les scénarios, les limites et la méthode de mesure.

| Ticket | Lot | Vérification | État |
| --- | --- | --- | --- |
| BL-COH-164 | Gestes | Six rôles, huit instants et huit caps. Vérifier le suivi du tir, les mains et la reprise du mouvement | Prototype testé |
| BL-COH-165 | Intérieurs | Trois blocs de logements, le secteur médical et la fonderie. Contrôler 44 ouvertures, sept axes et les sorties avec le gabarit d’une civière | Prototype testé |
| BL-COH-166 | Terrain | Vérifier les traces à quatre cadences, les deux pneus, les flaques au zoom et les interruptions | Prototype testé |
| BL-COH-167 | Secours | Contrôler les sangles, le masque, l’embarquement et la dépose interrompue en APC et navette | Prototype testé |
| BL-COH-168 | Fluidité | Comparer les deux profils en convoi et en extraction. Refaire une séance longue avec suivi de chauffe sur Android et iOS | En cours, navigateur testé |

Les [cinq priorités de la v1.43](05_ROADMAP.md#cinq-priorités-proposées-pour-la-suite) sont suivies ci-dessous.

## Suivi v1.44

Le [chapitre 177](177_V144_LA_BOITE_NOIRE.md) rassemble les commandes et les essais.

| Ticket | Lot | Vérification | État |
| --- | --- | --- | --- |
| BL-COH-169 | Chargeurs de l’escouade | Épuisement, relève de tir, assistance à deux, portage, ravitaillement et reprise en mode classique | Prototype testé |
| BL-COH-170 | Medlab | Transférer Noa seule ou avec deux porteurs, franchir deux sas sur chacun des deux parcours, interrompre et reprendre | Prototype testé |
| BL-COH-171 | Remorquage | Atteler, dégager, freiner, interrompre, reprendre et remettre en marche l’APC, vérifier l’encombrement de l’ensemble | Prototype testé |
| BL-COH-172 | Onzième sortie | Conserver le choix au bilan 10, gérer les trois états de liaison, récupérer la boîte et extraire l’équipe | Prototype testé |
| BL-COH-173 | Ajustement automatique | Vérifier les changements de qualité, l’arrêt en pause et la comparaison de début et fin de passage. Mesurer sur deux téléphones | En cours, profils simulés |

Les [cinq priorités après La boîte noire](05_ROADMAP.md#cinq-priorités-après-la-boîte-noire) restent proposées.

## Suivi v1.45

La [revue des silhouettes et matières](178_V145_SILHOUETTES_ET_MATIERES.md) distingue les corrections du rendu et la conformité aux œuvres sources, qui reste à certifier.

| Ticket | Écart | Correction | État |
| --- | --- | --- | --- |
| BL-COH-174 | Les aplats des paquetages masquent le camouflage | Tissus, sangles, boucles et accessoires des six rôles | Rendu testé dans huit directions, référence artistique ouverte |
| BL-COH-175 | Patins du Loader masqués par le châssis | Appuis, semelles et harnais lisibles | Rendu testé avec huit états dans huit directions |
| BL-COH-176 | Thorax de la Reine placé au sol | Projection corrigée, ombre et sac de ponte raccordés, chargement provisoire vertical | 32 vues et chambre restaurée contrôlées |
| BL-COH-177 | Guerrier générique à bord d’un véhicule | Conserver ses vues détaillées à pied, en APC et en vol | Trois scènes de rendu contrôlées |
| BL-COH-178 | Nostromo habitable rendu comme une usine de Hadley | Panneaux ivoire, sol mat et cadres des sept caissons | Trois salles contrôlées, machines témoin identiques |

Les uniformes nominatifs, les vrais plans des intérieurs, les profils d’armes portées et les animations de mort dans huit directions demandent encore une confrontation à des sources primaires autorisées.

## Suivi v1.46

Le [guide des cinq priorités visuelles](179_V146_CINQ_PRIORITES_VISUELLES.md) décrit les sources consultées, les contrôles et les limites.

| Ticket | Sujet | Livrable intégré | État |
| --- | --- | --- | --- |
| BL-COH-179 | Intérieurs du Nostromo | Sept couchettes radiales, noyau, couvercles, parois et carré | Rendu testé, projection et plan adaptés |
| BL-COH-180 | Uniformes | Dix tenues ou variantes différenciées, jeu et galerie partagés | Rendu testé, comparaison primaire de Call et Walter ouverte |
| BL-COH-181 | Morts du Guerrier | 24 exports 3D, huit directions et trois poses en Survie | Rendu testé, anatomie à certifier |
| BL-COH-182 | Armes portées | Profils M41A, M56 et M240 au repos et en action | Rendu testé dans huit directions |
| BL-COH-183 | Transports | Dix photos de maquettes inspectées, anneaux APC et sorties Cheyenne | Détails intégrés, projections trois quarts indépendantes ouvertes |

Les prochaines priorités visuelles proposées sont les projections indépendantes des transports, les tenues civiles du Nostromo, les armes d’Auriga et de Covenant, les transitions de chute du Guerrier et l’éclairage des couchettes ouvertes.

## Suivi v1.47

Le [guide des angles, tenues et mouvements](180_V147_ANGLES_ET_MOUVEMENT.md) précise les cinq implémentations et les limites.

| Ticket | Sujet | Livrable intégré | État |
| --- | --- | --- | --- |
| BL-COH-184 | Transports en trois quarts | Deux volumes 3D et seize projections, pivot et effets raccordés | Rendu testé dans huit caps, certification artistique ouverte |
| BL-COH-185 | Tenues civiles F79 | Quatre préférences cosmétiques en inspection et vraie Survie | Rendu testé, héros et sauvegardes conservés |
| BL-COH-186 | Armes F97 et C17 | Deux profils distincts au repos, tir et rechargement | Rendu testé dans huit caps |
| BL-COH-187 | Chutes du Guerrier | Quatre poses intermédiaires dans huit directions | Seuils, fade, préchargement et reprise vérifiés |
| BL-COH-188 | Couchettes ouvertes | Acrylique, reflets, ombres mondiales et condensation réduite | Rendu et culling contrôlés, plan jouable conservé |

Davantage de caps, les roues et suspensions, les costumes multivues, les gestes de recharge et les essais de mémoire sur téléphones restent proposés pour la suite.

## Suivi v1.48

Le [guide du roulage et du rechargement](181_V148_ROULAGE_ET_RECHARGEMENT.md) décrit les cinq avancées et sépare les preuves de rendu, les mesures du contenu témoin et la certification artistique encore ouverte.

| Ticket | Sujet | Livrable intégré | État |
| --- | --- | --- | --- |
| BL-COH-189 | Caps des transports | Seize projections de coque par véhicule, 32 WebP sans perte et effets raccordés | Empreintes et rendu avant/après contrôlés aux seize caps ; approbation artistique ouverte |
| BL-COH-190 | Train roulant de l’APC | Pneus en vraie géométrie projetée, moyeux, crampons, amortisseurs et déplacement de caisse séparés | Distance signée, recul, frein, pause et rendu réduit contrôlés ; suspension de présentation uniquement |
| BL-COH-191 | Civils du Nostromo multivues | 32 bustes et 64 vues de jambes articulées, 96 WebP de 384 × 384 pixels | Générateur et exports traçables ; anatomie, ressemblances et fidélité artistique à homologuer |
| BL-COH-192 | Mains et chargeurs | Deux rechargements articulés, pistolet du Betty et fusil du Covenant, horloge réelle de Survie | Contacts, huit caps, galerie, pause et reprise contrôlés ; chorégraphie originale à valider |
| BL-COH-193 | Poids et mémoire hors ligne | Cinq pages et lanceur conservés, ressources partagées nommées par empreinte, mode autonome disponible | Comparaison du contenu témoin v1.47 mesurée ; session de dix minutes sur téléphones physiques encore ouverte |

Les [cinq suites proposées](05_ROADMAP.md#cinq-priorités-après-roulage-et-rechargement) concernent la marche latérale des civils, les rechargements des six rôles, le train du Cheyenne, le démembrement du Guerrier et les mesures sur appareils physiques. Aucun ticket de ce lot ne certifie une fidélité 1:1 absolue ni une qualité AAA achevée.

## Suivi v1.49

Le [guide des appuis et des impacts](182_V149_APPUIS_ET_IMPACTS.md) suit les quatre priorités de production reprises de v1.48. La cinquième, les essais prolongés sur téléphones physiques, reste ouverte sous BL-COH-193.

| Ticket | Sujet | Livrable intégré | État |
| --- | --- | --- | --- |
| BL-COH-194 | Marche latérale et recul F79 | Trois cycles, huit appuis et huit caps ; 192 nouvelles vues 3D de jambes partagées entre les quatre tenues | Rendu, appuis, visée indépendante et reprise F79 contrôlés ; chorégraphie et anatomie à homologuer |
| BL-COH-195 | Rechargements des six rôles | Bras à deux segments, prises, chargeurs, réserves et gestes propres au Marine, médecin, éclaireur, ingénieur, synthétique et pilote | Minuteries réelles du mode limité, pause et reprise contrôlées ; cadence conservée, gestes originaux |
| BL-COH-196 | Train d’atterrissage du Cheyenne | Seize coques sans train peint, quatre jambes et patins projetés, ombres de contact et repli sous la soute | Seize caps, sept phases, effets réduits et UI réelle contrôlés ; reprise canonique, cinématique interprétée |
| BL-COH-197 | Impacts et démembrement du Guerrier | Cinq séparations, sept poses, huit caps et 400 rendus 3D regroupés dans 48 atlas ; galerie dédiée | Coup fatal balistique admissible, champs `sever` validés et sauvegardés ; dégâts, XP et flaques conservés, anatomie à homologuer |

Les [cinq suites proposées](05_ROADMAP.md#cinq-priorités-après-appuis-et-impacts) portent sur les interactions des civils, les transitions des équipiers, la rampe du Cheyenne, les réactions non fatales du Guerrier et un banc prolongé automatisé. Le contrôle des fichiers, des horloges et des caches ne constitue pas une certification artistique 1:1 ni une validation AAA globale.

## Suivi v1.50

Le [guide des gestes et des accès](183_V150_GESTES_ET_ACCES.md) distingue les cinq implémentations, les contrôles du prototype et les résultats mesurés du banc prolongé. Le registre conserve les six paires avant/après ; les écarts observés sur ordinateur partagé ne constituent pas une mesure de téléphone physique ni une preuve causale.

| Ticket | Sujet | Livrable intégré | État |
| --- | --- | --- | --- |
| BL-COH-198 | Gestes civils F79 | Commande portative ORI, prise de cartouche ORI et protection de la tête ; 672 poses 3D dans 96 atlas | Rendu et déclencheurs reliés au prototype ; gestes, anatomie et costumes à homologuer |
| BL-COH-199 | Transitions des six rôles | Course, couverture, recharge, portage et retour au tir avec les deux mêmes bras | États réels conservés ; micro-raccords de présentation en table faible, sans persistance ajoutée |
| BL-COH-200 | Rampe du Cheyenne | Passage ouvert dans le volume, portes et plateau articulés, accès commun aux personnes, civière et fret | Seize caps, collisions, pause, reprise et UI réelle contrôlés ; mécanisme interprété, transfert logique immédiat conservé |
| BL-COH-201 | Réactions non fatales du Guerrier | 1 152 rendus 3D dont 72 neutres, cinq régions, trois phases et neuf poses sous huit caps | Réactions cosmétiques en Survie et expédition ; IA, dégâts et collisions conservés, aucune blessure non fatale persistée |
| BL-COH-202 | Banc prolongé avant/après | Six segments par version, script et graines identiques, comparaison des empreintes, workflow manuel | 600,125804 s avant puis 600,09255 s après, six paires et aucune erreur ; surcoût de rendu observé sur ordinateur partagé, sans attribution causale ni mesure physique mobile |

Les [cinq suites proposées](05_ROADMAP.md#cinq-priorités-après-gestes-et-accès) concernent les contacts sur objets, la prise du brancard à deux, les transferts avant engagement final, les réactions contre les obstacles et le rejeu de simulation complète. BL-COH-193 reste ouvert pour les téléphones physiques ; le banc de rendu ne le clôt pas.

## Suivi v1.51

Le [guide du pipeline graphique](184_V151_MATIERES_ET_PIPELINE.md) consigne les huit techniques. Un effet approchant en Canvas n’est pas enregistré comme implémentation physique GPU.

| Ticket | Technique | Périmètre constaté ou ajouté | État |
| --- | --- | --- | --- |
| BL-COH-203 | Albédo | Couleurs de base Principled déjà présentes dans les maîtres | Existant au pré-rendu ; cartes calibrées séparées et PBR runtime non démontrés |
| BL-COH-204 | GPU instancing | Le renderer utilise Canvas 2D | Non applicable au backend actuel ; aucune migration GPU annoncée |
| BL-COH-205 | Shadow mapping | Auto-ombrage Cycles et ombres/occlusion 2D existants | Pas de depth buffer ni shadow map dans le prototype |
| BL-COH-206 | Atmospheric scattering | Brume multicouche, météo et halos de Hadley | Approximation 2D existante ; Rayleigh/Mie volumétrique non intégré |
| BL-COH-207 | Subsurface scattering | Peau des quatre civils, 704 rendus Cycles dans 32 bustes et 96 atlas | Exports sans perte intégrés, géométrie et couverture historique conservées ; fidélité artistique à homologuer |
| BL-COH-208 | Particle spray | Éventail acide directionnel et coût allégé, même file bornée | Code intégré ; horloge, priorité des alertes et simulation contrôlées par tests ciblés |
| BL-COH-209 | God rays | Faisceaux 2D occultés contre les cloisons, lampes et halos | Existant ; pas de volume GPU annoncé |
| BL-COH-210 | Filmic tone mapping | AgX avant export des sprites | Existant au pré-rendu ; aucune seconde transformation Canvas ajoutée |

Les cinq suites de gameplay précédentes et BL-COH-193 restent ouverts. Le banc v1.50 est archivé comme historique ; ses mesures ne sont pas attribuées à cette nouvelle version.

## Suivi v1.52

Le [guide des contacts et des transferts](185_V152_CONTACTS_ET_TRANSFERTS.md) suit les cinq priorités de gameplay reprises après la passe de matières. Les quatre premiers tickets ont leurs preuves de prototype. La paire réelle du banc de simulation complète est terminée et validée ; les smokes et rapports historiques conservent leur périmètre distinct.

| Ticket | Sujet | Livrable intégré ou attendu | État |
| --- | --- | --- | --- |
| BL-COH-211 | Contacts civils avec les objets | Approche balayée, doigts sur les commandes de sas, claviers et loquets ; engagement unique et reprise de l’action | Quatre costumes, huit caps, sources SSS conservées et UI clavier/tactile contrôlés ; ancrage projeté 2D et gestes ORI, approbation artistique ouverte |
| BL-COH-212 | Prise, levée et pose du brancard à deux | Quatre poignées réelles partagées entre civière et mains ; pose avant relais manuel, changement de paire et annulation | 62 tests d’intégration, 248 vues par version et quatre contextes UI contrôlés ; anciennes phases préservées, rig du corps projeté 2D |
| BL-COH-213 | Transferts du Cheyenne avant engagement final | Transaction canonique de personne, patient ou fret ; propriété engagée au seuil, annulation et reprise sans duplication | 98 tests ciblés et six parcours UI réussis ; seize caps, trois sujets et trois phases comparés ; repli et collisions vérifiés sur carte réelle, mécanisme ORI |
| BL-COH-214 | Réactions du Guerrier près des obstacles | Enveloppes horizontales issues des volumes existants ; réaction demandée, phase moindre ou corps neutre selon le dégagement | 2 160 échantillons par version, 1 080 ouverts identiques et 988 réactions limitées près d’une cloison ; pieds, IA, attaques et collisions de jeu conservés |
| BL-COH-215 | Rejeu prolongé de la simulation complète | Pilote à entrées figées depuis le baseline, vraies commandes, temps de simulation et de rendu séparés | **600,0094 s avant puis 600,0093 s après**, 36 000 entrées et 600 s actives chacun, sauvegardes Chromium identiques et aucune erreur ; p95 rendu 60,8 → 51 ms (−16,1 % observés), sans causalité ni mesure physique mobile ; réaction du Guerrier non exercée dans ce parcours |

Les [cinq suites proposées](05_ROADMAP.md#cinq-priorités-après-contacts-et-transferts) concernent les hauteurs de commande, les appuis des porteurs, les files d’embarquement, les impacts rapprochés et les replays de campagne, de secours et de défaite. Les essais sur appareils physiques restent ouverts sous BL-COH-193. Aucun de ces contrôles ne certifie une conformité artistique 1:1 absolue ni une qualité AAA globale.
