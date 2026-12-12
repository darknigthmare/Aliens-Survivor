# 175 — Audit de la bible face au lore et au concept (v1.41)

**Date :** 12 décembre 2026. **Base auditée :** branche `codex/v127-bible-gameplay-fidelity` au commit `eeb01b3` (prototype v1.41, PR #119), qui contient `main` après la fusion de la PR #118.
**Question posée :** qu'est-ce qui manque à la bible, et qu'est-ce qui contredit encore la franchise ou le concept de survivor-like ?
**Nature du document :** audit documentaire, deuxième passe après le [chapitre 153](153_AUDIT_COHERENCE_CONCEPT_V121.md). Il ne modifie aucun code, ne certifie aucun sprite et ne remplace aucun playtest.

**Méthode.** Deux inventaires ont été tirés du code (`prototype/*.mjs`), sans lire la bible : contenu de combat (héros, armes, ennemis, contrats) et monde ouvert (sites, personnages nommés, campagne, radio). Ils ont été comparés aux chapitres A et B. Les faits de fiction sont rappelés de mémoire des œuvres ; ceux marqués « à vérifier par plan » n'ont pas été contrôlés sur image.

## 1. Verdict

| Axe | Verdict | Résumé |
| --- | --- | --- |
| Séparation film / jeu / original | **Tenue dans le code, incomplète dans la bible** | Le code filtre les Survies par source. La bible ne disait rien des époques, des éditions ni de l'origine des noms. Corrigé dans [06](06_CANON.md). |
| Campagne de Hadley | **Sans cadre** | Dix sorties avec civils, base et convois, dans une colonie que le film montre vide. Aucun texte ne dit qu'il s'agit d'une variante. |
| Expéditions hors de Hadley | **Anachroniques** | Marine de 2179 armé sur le Nostromo (2122) et à Sévastopol (2137) ; M577 sur Fiorina ; Cheyenne sur Planète 4. Deux sites sur quatre l'annoncent comme un exercice. |
| Concept survivor-like | **Nouvelle dérive** | La campagne, l'escouade, la base, le convoi et le chantier ne sont pas dans la hiérarchie des modes de [00](00_VISION.md). Aucun rang déclaré. |
| Chapitres fondateurs | **En retard** | 02 et 09 arrêtés à la v1.25 ; 04, 10, 15, 25 et 28 dataient de la v0.67 et décrivaient un jeu sans moteur. Réécrits dans cette passe. |
| Registres | **Désynchronisés** | `data/characters.json` (12 entrées) ignore 6 héros jouables ; `data/enemies.json` (12) ignore 36 ennemis `fr_` ; trois armes n'ont pas la même source dans le registre et dans le code. |

## 2. Écarts de lore

Gravité : **A** contredit une œuvre ou trompe sur la source ; **B** affaiblit la cohérence ; **C** dette documentaire.

| ID | Gr. | Écart constaté | Preuve | Décision de la bible v1.42 |
| --- | --- | --- | --- | --- |
| LORE-01 | A | La campagne de Hadley fait secourir des civils (Mina, Ivo, Liv, Sacha, six habitants) et rétablir un réseau. Le film montre une colonie déjà perdue, une seule survivante et une seule unité de Marines. Rien ne situe la campagne par rapport au film. | `accueil.mjs:147-154`, `world-career.mjs:21-28`, `world-frontier.mjs` ; aucune date ni mention du film dans les textes affichés | Cadre **variante** (§3). Texte d'avertissement à afficher : BL-LORE-01. |
| LORE-02 | A | Des lieux de la carte portent le nom d'un membre de l'unité du film (« Laboratoire de Bishop », « Medlab · conduit de Bishop ») alors que la campagne suit une autre escouade. | `world-hadley.mjs:190,198` | Dans la variante, renommer « Laboratoire du Medlab » et « Conduit du Medlab » ; garder les noms actuels en Exploration libre. BL-LORE-02. |
| LORE-03 | A | Marine de 2179 armé, avec détecteur, sur le Nostromo et à Sévastopol en expédition. | `world-view.mjs:732-733`, `world-engine.mjs:650` | Simulation à annoncer, ou personnage d'époque non armé comme sur l'Auriga et Renaissance. BL-LORE-03. |
| LORE-04 | B | M577 sur le littoral de Fiorina 161, Cheyenne sur Planète 4, escouade et civils ORI (Elio, Sora) sur ces deux sites. | `world-sites.mjs:55-57,112-114`, `world-squad.mjs:20`, `world-civilians.mjs:21-26` | Le jeu dit déjà « exercice de reconnaissance » et « mission d'entraînement ». Généraliser en bandeau « Simulation » sur les quatre sites. BL-LORE-03. |
| LORE-05 | B | En Survie de film, le héros par défaut est le « Marine colonial », y compris sur le Nostromo, LV-223 et Planète 4. | `survival.mjs:52-67`, `heroes.mjs:8` | Le héros par défaut prend un libellé d'époque par chapitre (§4). BL-LORE-04. |
| LORE-06 | B | Opération « Route de la Betty » : Marine au M41A et horde de 1986 à bord de l'Auriga (2381). Le code le reconnaît en commentaire, l'écran non. Ferro (F86) se débloque en gagnant ce contrat. | `betty.mjs:2-5`, `meta.mjs` | Bandeau « Simulation ». Déblocage de Ferro à rattacher à un contrat F86 (Survie : convoi APC). BL-LORE-05. |
| LORE-07 | B | Quatre ennemis ORI portent `sourceStatus: "film_seen"` : synthétique de combat Weyland-Yutani et copies de Bishop, Call et Walter. | `franchise-roster.mjs:94-101` | Statut `original`. Un Bishop hostile n'existe dans aucun film. BL-LORE-06. |
| LORE-08 | B | Sources divergentes entre registre et code : pistolet (EXT / F86), fusée (EXT / ORI), mines (EXT / ORI). La matraque électrique n'a aucune source. | `data/weapons.json`, `franchise-arsenal.mjs:46-52`, `seegson-contract.mjs:5` | Tableau de référence en [25](25_ARSENAL_EQUIPMENT.md). BL-LORE-07. |
| LORE-09 | B | Rôles inventés pour des Marines du film : Frost en démolition (grenades), Dietrich au M41A, Apone au M41A. Dans le nid, plusieurs d'entre eux portent un incinérateur (à vérifier par plan). | `heroes.mjs:53-70` | Classes déclarées ADAPTED_GAMEPLAY dans [02](02_CONTENT.md). Vérification de l'arme vue : BL-LORE-08. |
| LORE-10 | B | Bishop part avec un M41A de secours. Le film ne le montre jamais armé. | `heroes.mjs:83`, [07 §5](07_ABILITIES.md) | Écart déjà signalé en 07. Proposition : remplacer par la sentinelle, arme de soutien conforme au personnage. Question au propriétaire (§7). |
| LORE-11 | B | Créatures uniques employées en horde : Deacon dès 5 min sur LV-223, Big Chap en masse sur le Nostromo, Runner en masse sur Fiorina. | `franchise-roster.mjs:237-248` | Convention de genre assumée. Toute Survie de film affiche « Simulation de horde » ([28 §4](28_HIVE_ECOLOGY.md)). BL-LORE-01. |
| LORE-12 | B | « Andy reprogrammé » et « Rook » sont des ennemis à distance marqués `film_seen`. Le film ne les montre pas tirer sur les protagonistes. | `franchise-roster.mjs:90-92` | Personnage `film_seen`, comportement ADAPTED_GAMEPLAY. Deux champs distincts dans la fiche. BL-LORE-06. |
| LORE-13 | C | Noms d'usage présentés comme noms de film : Protomorphe, Big Chap, Praetorian, M56, UD-4L. Le boss « Protomorphe alpha » est une invention. | `franchise-roster.mjs:38,60`, `core.mjs:829` | Table de provenance des noms en [06](06_CANON.md). |
| LORE-14 | C | Erreurs de nom ou de grade dans 02 : « Robert Frost » (Ricco Frost), « Pfc. » pour Wierzbowski et Crowe (grade à vérifier au générique), « Jordan » dans `HADLEY_WORLD.md`. | `02_CONTENT.md:19-22`, `docs/art/HADLEY_WORLD.md:15` | Corrigé dans cette passe. L'identifiant `robert_frost` reste stable. |
| LORE-15 | C | Sentinelles et vie de la colonie viennent de l'édition spéciale de 1991, sans mention d'édition. | `02_CONTENT`, `HADLEY_WORLD.md` | Suffixes d'édition en [06](06_CANON.md). |
| LORE-16 | C | Le Derelict est à portée de marche de la colonie sur une carte de 4 000 × 3 100 m. Le film le place au-delà d'une chaîne de montagnes, à une distance non donnée. | `world-hadley.mjs:107-109,274-293` | Compression d'échelle déclarée en [10](10_STAGES_MISSIONS.md). Aucune distance n'est présentée comme canonique. |
| LORE-17 | C | Le Dossier de l'élite annonce la frénésie sous 50 % de PV ; le code l'applique à 40 %. Durées affichées de l'Opération (15 min) et de la Betty (12 min) supérieures aux durées codées. | `survival.mjs:129`, `queen-site.mjs:19-28`, `betty.mjs:7-35` | Hors lore, relevé au passage. BL-LORE-10. |

## 3. Cadre proposé pour la campagne de Hadley

**Constat.** L'introduction dit que la colonie ne répond plus et qu'une navette demande à se poser. C'est la prémisse du film. La suite s'en écarte : civils vivants, réseau réparable, escouade originale, dix sorties, quatre dénouements.

**Cadre retenu : variante.** La campagne répond à la question « et si une autre unité était arrivée plus tôt ? ». Elle ne prétend pas s'insérer dans le film.

| Point | Dans le film | Dans la variante ORI |
| --- | --- | --- |
| Unité | Une section de Marines et ses passagers | Escouade originale : Neri, Ilyas, Voss, puis Paz, Orin et Vale |
| Colons | Capturés avant l'arrivée ; une enfant retrouvée | Des groupes isolés tiennent encore dans les logements, la cabine et les abris |
| Colonie | Courant coupé, barricades abandonnées | Réseau dégradé, réparable par secteurs |
| Issue | Destruction du processeur | Quatre dénouements propres au jeu ; le processeur n'explose pas |
| Personnages du film | Présents | **Absents.** Aucun ne parle, n'apparaît ni n'est nommé dans la campagne |

**Règles qui en découlent.**
1. Le premier écran de la campagne porte la mention « Variante originale. Le film raconte une autre issue. »
2. Aucun personnage du film n'est recrutable, secouru ou cité à la radio dans la campagne.
3. Les lieux nommés d'après un personnage du film changent de nom dans la variante (LORE-02).
4. Les héros du film restent jouables en Survie, Opération et Archives, jamais en campagne.
5. Les civils sauvés sont des créations ORI. Aucun n'est présenté comme un colon nommé par le film.

Un cadre **marge** (avant l'infestation) a été écarté : il interdirait les Xénomorphes. Un cadre **simulation** reste possible si le propriétaire préfère une reconstitution d'entraînement (§7).

## 4. Libellés d'époque du héros par défaut

Proposition pour LORE-05. Le héros garde ses statistiques ; seuls le nom affiché et la silhouette changent.

| Chapitre | Libellé proposé | Justification |
| --- | --- | --- |
| F79 | Membre d'équipage | Équipage civil d'un remorqueur |
| F86 | Marine colonial | Inchangé |
| F92 | Détenu | Population de la prison ; aucune arme à feu |
| F97 | Mercenaire | Équipage de la Betty |
| P12 | Membre de l'expédition | Équipe scientifique et sécurité privée |
| C17 | Colon | Équipage de colonisation |
| F24 | Récupérateur | Jeunes colons venus dépouiller la station |
| G14 | Technicienne | Déjà employé par le contrat Transit |

## 5. Écarts de concept

| ID | Gr. | Écart constaté | Preuve | Décision proposée |
| --- | --- | --- | --- | --- |
| CON-01 | A | **Campagne · Hadley** et **Solo · Escouade** n'ont pas de rang dans la hiérarchie des modes. Le rang conditionne l'obligation de horde et de montée de niveau. | [00 §6](00_VISION.md), `accueil.mjs` | Rangs déclarés en [00 §6](00_VISION.md) : campagne en rang 4 (Récit), Solo · Escouade rattaché à l'Exploration libre. À confirmer (§7). |
| CON-02 | A | La campagne se résout par l'escorte, la conduite, le chantier et la gestion de base. L'expérience y va aux équipiers, pas à un build. [00 §12](00_VISION.md) dit que le jeu n'est ni un jeu de conduite ni un jeu de gestion. | [170](170_V137_CAMPAGNE_SECOURS.md)–[174](174_V141_INTERVENTIONS_DE_HADLEY.md) | Admise seulement en rang 4. Aucun de ses systèmes ne devient obligatoire en Survie ou en Opération. |
| CON-03 | B | Cinq lots successifs (v1.37–v1.41) ont porté sur la campagne. Les cinq priorités proposées ensuite la prolongent encore. Le dernier lot centré sur la Survie de rang 1 est la v1.35 (guidage). | [05](05_ROADMAP.md) | Rééquilibrer : au moins un lot sur deux touche un mode de rang 1 à 3. BL-LORE-11. |
| CON-04 | B | Les commandes d'escouade, de secours et de convoi ajoutent des touches (L, ordres individuels, tracé sur plan). Le filtre de concept demande une seule touche contextuelle. | [01](01_GAMEPLAY.md), [26](26_SQUADS_COMPANIONS.md) | Acceptable en rang 4. En Expédition de survie, limiter à une touche d'ordre collectif. |
| CON-05 | B | L'Expédition de survie de Hadley (rang 1) expose le chantier au Power Loader, pendant lequel le pilote ne tire pas. | [174](174_V141_INTERVENTIONS_DE_HADLEY.md) | Intervention facultative ; ne jamais en faire une condition d'extraction. |
| CON-06 | C | [04](04_TECH.md) affirmait qu'aucun moteur n'existait. | 305 fichiers dans `prototype/`, 131 fichiers de tests | Réécrit. |

## 6. Ce qui manquait à la bible et ce qui a été ajouté

| Chapitre | Avant | Après cette passe |
| --- | --- | --- |
| [00](00_VISION.md) | v1.21 ; hiérarchie sans la campagne | Rangs de la campagne et de Solo · Escouade ; état v1.41 |
| [02](02_CONTENT.md) | v1.25 ; 7 héros « jouables », aucun personnage ORI de la campagne | 17 héros et classes, personnages ORI, bestiaire réel, lieux réels |
| [04](04_TECH.md) | v0.67 ; « aucun moteur » | État réel du prototype et écart avec la cible |
| [06](06_CANON.md) | Sans chronologie | Chronologie, règle d'époque, éditions, provenance des noms, cadres ORI |
| [09](09_ENEMIES_BOSSES.md) | 12 ennemis planifiés | Registre réel par source et par contrat, statuts corrigés |
| [10](10_STAGES_MISSIONS.md) | v0.67 ; cartes planifiées | Neuf mondes et contrats réels, échelles, compression |
| [15](15_CONTINUITES_DLC.md) | « Aucune œuvre intégrée » | État de chaque œuvre dans le prototype |
| [25](25_ARSENAL_EQUIPMENT.md) | 3 lignes | 30 armes par source, provenance des noms, évolutions |
| [28](28_HIVE_ECOLOGY.md) | 2 lignes | Cycle par œuvre, comportements retenus, inventions |
| [30](30_NARRATIVE_CAMPAIGN.md) | Sans cadre | Cadre de variante et règles |

**Toujours manquant** (ébauches non traitées) : 24, 29, 31, 32, 33 et 34. Fiches absentes : Burke, Spunkmeyer, Wierzbowski et Crowe (prévus, sans fiche de capacité), Newt en mode Récit.

## 7. Questions au propriétaire

| # | Question | Proposition par défaut |
| --- | --- | --- |
| 1 | La campagne de Hadley est-elle une **variante** ou une **simulation** d'entraînement ? | Variante (§3) |
| 2 | La campagne reste-t-elle un mode bonus de rang 4, ou devient-elle un mode principal avec horde et montée de niveau ? | Rang 4 |
| 3 | Bishop garde-t-il un M41A de secours ? | Non : sentinelle |
| 4 | Les Survies de film gardent-elles un Marine colonial sur toutes les époques ? | Non : libellé d'époque (§4) |
| 5 | Le prochain lot revient-il à la Survie de rang 1 ? | Oui |

Tant qu'une réponse manque, la proposition par défaut est écrite dans la bible avec la mention « à confirmer ».

## 8. Conditions d'acceptation

1. Tout écran d'entrée d'un scénario ORI situé dans un lieu de film affiche son cadre (marge, variante ou simulation).
2. Aucun texte affiché de la campagne ne cite un personnage du film.
3. Aucun matériel de 2179 n'apparaît dans un lieu d'une autre époque sans bandeau « Simulation ».
4. Chaque ennemi et chaque arme a une seule source, identique dans le registre, le code et le Dossier.
5. Aucune entrée ORI ne porte un statut `film_seen`.
6. Chaque mode déclare son rang dans [00 §6](00_VISION.md).

## 9. Fichiers modifiés par cette passe

`00_VISION.md`, `02_CONTENT.md`, `04_TECH.md`, `06_CANON.md`, `09_ENEMIES_BOSSES.md`, `10_STAGES_MISSIONS.md`, `14_BACKLOG_EXECUTION.md`, `15_CONTINUITES_DLC.md`, `25_ARSENAL_EQUIPMENT.md`, `28_HIVE_ECOLOGY.md`, `30_NARRATIVE_CAMPAIGN.md`, `README.md` de la bible, `docs/art/HADLEY_WORLD.md`. Aucun fichier de `prototype/`, `data/` ou `scripts/`.
