# 175 — Audit de la bible face au lore et au concept (v1.41)

**Date :** 12 décembre 2026. **Base auditée :** branche `codex/v127-bible-gameplay-fidelity` au commit `eeb01b3` (prototype v1.41, PR #119), qui contient `main` après la fusion de la PR #118.
**Question posée :** qu'est-ce qui manque à la bible, et qu'est-ce qui contredit encore la franchise ou le concept de survivor-like ?
**Nature du document :** audit documentaire, deuxième passe après le [chapitre 153](153_AUDIT_COHERENCE_CONCEPT_V121.md). Il ne modifie aucun code, ne certifie aucun sprite et ne remplace aucun playtest.

**Méthode.** Deux inventaires ont été tirés du code (`prototype/*.mjs`), sans lire la bible : contenu de combat (héros, armes, ennemis, contrats) et monde ouvert (sites, personnages nommés, campagne, radio). Ils ont été comparés aux chapitres A et B. Les faits de fiction sont rappelés de mémoire des œuvres ; ceux marqués « à vérifier par plan » n'ont pas été contrôlés sur image.

## 1. Verdict

| Axe | Verdict | Résumé |
| --- | --- | --- |
| Séparation film / jeu / original | **Tenue dans le code, incomplète dans la bible** | Le code filtre les Survies par source. La bible ne disait rien des époques, des éditions ni de l'origine des noms. Corrigé dans [06](06_CANON.md). |
| Campagne de Hadley | **Sans cadre dans le jeu ; cadre décidé** | Dix sorties avec civils, base et convois, dans une colonie que le film montre vide. Décision du 12 décembre : la campagne se place **avant** le film et se clôt par un événement qui y raccorde (§3). |
| Expéditions hors de Hadley | **Anachroniques** | Marine de 2179 armé sur le Nostromo (2122) et à Sévastopol (2137) ; M577 sur Fiorina ; Cheyenne sur Planète 4. Deux sites sur quatre l'annoncent comme un exercice. |
| Concept survivor-like | **Nouvelle dérive** | La campagne, l'escouade, la base, le convoi et le chantier ne sont pas dans la hiérarchie des modes de [00](00_VISION.md). Aucun rang déclaré. |
| Chapitres fondateurs | **En retard** | 02 et 09 arrêtés à la v1.25 ; 04, 10, 15, 25 et 28 dataient de la v0.67 et décrivaient un jeu sans moteur. Réécrits dans cette passe. |
| Registres | **Désynchronisés** | `data/characters.json` (12 entrées) ignore 6 héros jouables ; `data/enemies.json` (12) ignore 36 ennemis `fr_` ; trois armes n'ont pas la même source dans le registre et dans le code. |

## 2. Écarts de lore

Gravité : **A** contredit une œuvre ou trompe sur la source ; **B** affaiblit la cohérence ; **C** dette documentaire.

| ID | Gr. | Écart constaté | Preuve | Décision de la bible v1.42 |
| --- | --- | --- | --- | --- |
| LORE-01 | A | La campagne de Hadley fait secourir des civils (Mina, Ivo, Liv, Sacha, six habitants) et rétablir un réseau. Le film montre une colonie déjà perdue, une seule survivante et une seule unité de Marines. Rien ne situe la campagne par rapport au film. | `accueil.mjs:147-154`, `world-career.mjs:21-28`, `world-frontier.mjs` ; aucune date ni mention du film dans les textes affichés | Cadre **« Avant »** décidé par le propriétaire (§3). Affichage du cadre : BL-LORE-01. Événement final : BL-LORE-15. |
| LORE-02 | A | Des lieux de la carte portent le nom d'un membre de l'unité du film (« Laboratoire de Bishop », « Medlab · conduit de Bishop ») alors que la campagne suit une autre escouade. | `world-hadley.mjs:190,198` | En campagne (cadre « Avant »), renommer « Laboratoire du Medlab » et « Conduit du Medlab » ; garder les noms actuels dans le cadre « Le film ». BL-LORE-02. |
| LORE-03 | A | Marine de 2179 armé, avec détecteur, sur le Nostromo et à Sévastopol en expédition. | `world-view.mjs:732-733`, `world-engine.mjs:650` | Simulation à annoncer, ou personnage d'époque non armé comme sur l'Auriga et Renaissance. BL-LORE-03. |
| LORE-04 | B | M577 sur le littoral de Fiorina 161, Cheyenne sur Planète 4, escouade et civils ORI (Elio, Sora) sur ces deux sites. | `world-sites.mjs:55-57,112-114`, `world-squad.mjs:20`, `world-civilians.mjs:21-26` | Le jeu dit déjà « exercice de reconnaissance » et « mission d'entraînement ». Généraliser en bandeau « Simulation » sur les quatre sites. BL-LORE-03. |
| LORE-05 | B | En Survie de film, le héros par défaut est le « Marine colonial », y compris sur le Nostromo, LV-223 et Planète 4. | `survival.mjs:52-67`, `heroes.mjs:8` | **Décidé : selon le contexte.** Héros du film quand le chapitre en a un, sinon libellé d'époque (§4). BL-LORE-04. |
| LORE-06 | B | Opération « Route de la Betty » : Marine au M41A et horde de 1986 à bord de l'Auriga (2381). Le code le reconnaît en commentaire, l'écran non. Ferro (F86) se débloque en gagnant ce contrat. | `betty.mjs:2-5`, `meta.mjs` | Bandeau « Simulation ». Déblocage de Ferro à rattacher à un contrat F86 (Survie : convoi APC). BL-LORE-05. |
| LORE-07 | B | Quatre ennemis ORI portent `sourceStatus: "film_seen"` : synthétique de combat Weyland-Yutani et copies de Bishop, Call et Walter. | `franchise-roster.mjs:94-101` | Statut `original`. Un Bishop hostile n'existe dans aucun film. BL-LORE-06. |
| LORE-08 | B | Sources divergentes entre registre et code : pistolet (EXT / F86), fusée (EXT / ORI), mines (EXT / ORI). La matraque électrique n'a aucune source. | `data/weapons.json`, `franchise-arsenal.mjs:46-52`, `seegson-contract.mjs:5` | Tableau de référence en [25](25_ARSENAL_EQUIPMENT.md). BL-LORE-07. |
| LORE-09 | B | Rôles inventés pour des Marines du film : Frost en démolition (grenades), Dietrich au M41A, Apone au M41A. Dans le nid, plusieurs d'entre eux portent un incinérateur (à vérifier par plan). | `heroes.mjs:53-70` | Classes déclarées ADAPTED_GAMEPLAY dans [02](02_CONTENT.md). Vérification de l'arme vue : BL-LORE-08. |
| LORE-10 | B | Bishop part avec un M41A de secours. Le film ne le montre jamais armé. | `heroes.mjs:83`, [07 §5](07_ABILITIES.md) | **Décidé : sentinelle** à la place du M41A de secours. BL-LORE-17. |
| LORE-11 | B | Créatures uniques employées en horde : Deacon dès 5 min sur LV-223, Big Chap en masse sur le Nostromo, Runner en masse sur Fiorina. | `franchise-roster.mjs:237-248` | Convention de genre assumée. Toute Survie de film affiche « Simulation de horde » ([28 §4](28_HIVE_ECOLOGY.md)). BL-LORE-01. |
| LORE-12 | B | « Andy reprogrammé » et « Rook » sont des ennemis à distance marqués `film_seen`. Le film ne les montre pas tirer sur les protagonistes. | `franchise-roster.mjs:90-92` | Personnage `film_seen`, comportement ADAPTED_GAMEPLAY. Deux champs distincts dans la fiche. BL-LORE-06. |
| LORE-13 | C | Noms d'usage présentés comme noms de film : Protomorphe, Big Chap, Praetorian, M56, UD-4L. Le boss « Protomorphe alpha » est une invention. | `franchise-roster.mjs:38,60`, `core.mjs:829` | Table de provenance des noms en [06](06_CANON.md). |
| LORE-14 | C | Erreurs de nom ou de grade dans 02 : « Robert Frost » (Ricco Frost), « Pfc. » pour Wierzbowski et Crowe (grade à vérifier au générique), « Jordan » dans `HADLEY_WORLD.md`. | `02_CONTENT.md:19-22`, `docs/art/HADLEY_WORLD.md:15` | Corrigé dans cette passe. L'identifiant `robert_frost` reste stable. |
| LORE-15 | C | Sentinelles et vie de la colonie viennent de l'édition spéciale de 1991, sans mention d'édition. | `02_CONTENT`, `HADLEY_WORLD.md` | Suffixes d'édition en [06](06_CANON.md). |
| LORE-16 | C | Le Derelict est à portée de marche de la colonie sur une carte de 4 000 × 3 100 m. Le film le place au-delà d'une chaîne de montagnes, à une distance non donnée. | `world-hadley.mjs:107-109,274-293` | Compression d'échelle déclarée en [10](10_STAGES_MISSIONS.md). Aucune distance n'est présentée comme canonique. |
| LORE-17 | C | Le Dossier de l'élite annonce la frénésie sous 50 % de PV ; le code l'applique à 40 %. Durées affichées de l'Opération (15 min) et de la Betty (12 min) supérieures aux durées codées. | `survival.mjs:129`, `queen-site.mjs:19-28`, `betty.mjs:7-35` | Hors lore, relevé au passage. BL-LORE-10. |

## 3. Cadres de Hadley : décision du propriétaire (12 décembre 2026)

**Décision.** Les trois cadres cohabitent. Le cadre dépend de la mission lancée, et chaque mission l'affiche.

| Cadre | Période | Missions | Contenu admis | État |
| --- | --- | --- | --- | --- |
| **Le film** | Arrivée de l'unité du film | Survie, convoi APC, Infini, Chasse, Opération de la Reine, exercices | Héros, armes et créatures de la sphère d'*Aliens*. Les événements suivent le film. | Existant |
| **Avant** | Entre la perte de la colonie et l'arrivée de l'unité du film | **Campagne · Hadley** : dix sorties, escouade, base, convois | Escouade et civils ORI. Aucun personnage du film. | Existant ; fin à ajouter |
| **Après** | Période d'*Aliens: Colonial Marines* (G13) | Suite de campagne à concevoir | Ruines de Hadley, castes et mercenaires de G13 | Non conçu |

### Cadre « Avant » : la fin qui rejoint le film

En fin de campagne, un **terminal** propose un événement que le joueur déclenche lui-même. Cet événement tue toute l'équipe et les personnes encore présentes. Il laisse la colonie dans l'état où le film la trouve : silencieuse, sans défenseur, sans survivant connu. Les quatre dénouements actuels deviennent des bilans intermédiaires ; l'événement du terminal est la seule clôture qui raccorde au film.

Règles :
1. L'événement n'est jamais automatique. Le joueur peut continuer à jouer tant qu'il survit.
2. Après l'événement, rien de ce que la campagne a construit ne subsiste dans le cadre « Le film » : ni civil sauvé, ni réseau rétabli, ni engin.
3. Aucun personnage du film n'est recruté, secouru, nommé ou entendu dans la campagne. Les lieux nommés d'après l'un d'eux changent de nom (LORE-02).
4. La campagne ne peut pas sauver durablement un civil. Les évacuations sont des sursis, et le bilan le dit. Le Cheyenne qui repart n'emporte aucun passager.

**Équipe et matériel : décisions du propriétaire (12 décembre 2026).**

- **L'équipe est un détachement de Marines** arrivé avant l'unité du film. Les libellés actuels (« USCM · Commandement colonial », Marine, médecin, éclaireur, pilote) sont conservés.
- **Le matériel se répartit en trois sorts**, pour que la colonie soit à la fin telle que le film la montre :

| Matériel | Origine | Sort à la fin de la campagne |
| --- | --- | --- |
| Power Loader, treuil, groupe électrogène, berceaux du chantier | Colonie | Restent sur place : la colonie du film a son propre outillage |
| UD-4L Cheyenne | Détachement | Repart avant l'événement final avec le matériel embarqué, sans passager. L'équipe reste au sol |
| APC M577, défenses posées, postes de secours | Détachement | Détruits par l'événement final ; rien d'identifiable ne subsiste |

- **Mort du joueur : au choix au lancement.** Campagne normale (la sortie est à refaire, comme aujourd'hui) ou mort définitive (la campagne s'arrête).
- **Les quatre dénouements sont des bilans intermédiaires.** Ils notent la dixième sortie ; le terminal reste la seule fin qui raccorde au film.

**Silence du film : décidé.** Le film ne mentionne aucun détachement envoyé avant son unité. Explication retenue par le propriétaire : l'envoi n'a jamais été déclaré au commandement qui dépêche l'unité du film, et le Cheyenne reparti ne rend compte à personne que le film montre. Cette explication est une création du jeu (ORI) ; elle ne doit être attribuée à aucune œuvre.

**Terminal de fin : sous condition.** Le terminal n'est pas offert d'emblée. Il se débloque après la dixième sortie, ou plus tôt dès que l'une des trois conditions retenues par le propriétaire est remplie : base tombée, équipe réduite à un seul membre valide, ou niveau d'alerte au maximum. « Base tombée » signifie : générateur principal détruit. Le palier d'alerte reste à régler au playtest. Une fois débloqué, il reste facultatif : le joueur choisit le moment.

### Cadre « Après » : période d'*Aliens: Colonial Marines*

**Contenu décidé : trois formes en parallèle.**

| Forme | Contenu | Rang dans la hiérarchie des modes |
| --- | --- | --- |
| Survie de horde | Contrats de Survie dans les ruines, bestiaire G13 | Survie (boucle centrale) |
| Seconde campagne | Carte de campagne distincte, nouvelle équipe, plusieurs sessions | Campagne |
| Expéditions libres | Sorties en monde ouvert dans les ruines, sans structure de campagne | Expédition |

Les trois partagent la même source G13 et le même bandeau « Après ». Aucune n'existe dans le prototype.

**Personnages : les deux.** La Survie de horde emploie les Marines du jeu de 2013, sous leur nom et avec la source affichée. La seconde campagne et les expéditions emploient une escouade originale (ORI), arrivée avec les renforts de cette période. Les noms et fiches des personnages du jeu de 2013 sont à relever sur le jeu avant toute écriture ; la bible n'en fixe aucun de mémoire.

**Lieux : Hadley, le Derelict et le Sulaco.** C'est le périmètre complet du jeu de 2013, donc le plus gros volume à produire.

| Lieu | Source | Dans le prototype v1.41 |
| --- | --- | --- |
| Ruines de Hadley's Hope | G13 (état en ruine), F86 (plan) | Carte de Hadley intacte ; l'état en ruine est à créer |
| Derelict et installations autour | G13, F79 et F86-SE pour l'épave | Épave présente dans le monde de Hadley ; installations absentes |
| USS Sulaco | G13, F86 pour le vaisseau | Absent |


Source G13, jamais présentée comme un film. Ce jeu situe son action quelques mois après *Aliens* et montre Hadley's Hope encore debout malgré l'explosion du processeur, ce que le film ne confirme pas. La suite de campagne hérite de ce choix et le signale. Contenu déjà présent dans le prototype et réutilisable : Lurker, Crusher, Boiler, Raven, mercenaires Weyland-Yutani, M41A-E2 (aujourd'hui en Archives). Rien d'autre n'est conçu.

## 4. Libellés d'époque du héros par défaut

Décision du propriétaire pour LORE-05 : **selon le contexte joué**. Quand la mission reconstitue une situation du film et que le chapitre a un héros (Ripley, Call, Walter, Rain), ce héros est imposé ou proposé en premier. Sinon le héros par défaut prend le libellé d'époque ci-dessous ; il garde ses statistiques, seuls le nom affiché et la silhouette changent.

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
| CON-01 | A | **Campagne · Hadley** et **Solo · Escouade** n'ont pas de rang dans la hiérarchie des modes. Le rang conditionne l'obligation de horde et de montée de niveau. | [00 §6](00_VISION.md), `accueil.mjs` | **Décidé : la campagne est de rang 1.** C'est une carte de campagne, un mode propre qui dure plusieurs sessions tant que le joueur survit. Solo · Escouade reste rattaché à l'Exploration libre. |
| CON-02 | A | La campagne se résout par l'escorte, la conduite, le chantier et la gestion de base. L'expérience y va aux équipiers, pas à un build. [00 §12](00_VISION.md) dit que le jeu n'est ni un jeu de conduite ni un jeu de gestion. | [170](170_V137_CAMPAGNE_SECOURS.md)–[174](174_V141_INTERVENTIONS_DE_HADLEY.md) | La campagne étant de rang 1, elle doit recevoir la boucle du jeu : horde continue, XP et montée de niveau du joueur (BL-LORE-18). Ses systèmes d'escouade restent facultatifs en Survie et en Opération. |
| CON-03 | B | Cinq lots successifs (v1.37–v1.41) ont porté sur la campagne. Les cinq priorités proposées ensuite la prolongent encore. Le dernier lot centré sur la Survie de rang 1 est la v1.35 (guidage). | [05](05_ROADMAP.md) | Sans objet depuis la décision : la campagne est de rang 1. Le ticket BL-LORE-11 est retiré ; il reste à vérifier que la Survie de 30 min ne régresse pas. |
| CON-04 | B | Les commandes d'escouade, de secours et de convoi ajoutent des touches (L, ordres individuels, tracé sur plan). Le filtre de concept demande une seule touche contextuelle. | [01](01_GAMEPLAY.md), [26](26_SQUADS_COMPANIONS.md) | À revoir pour un mode de rang 1 : viser une touche d'ordre collectif, le reste en menu de pause. BL-LORE-18. |
| CON-05 | B | L'Expédition de survie de Hadley (rang 1) expose le chantier au Power Loader, pendant lequel le pilote ne tire pas. | [174](174_V141_INTERVENTIONS_DE_HADLEY.md) | Intervention facultative ; ne jamais en faire une condition d'extraction. |
| CON-06 | C | [04](04_TECH.md) affirmait qu'aucun moteur n'existait. | 305 fichiers dans `prototype/`, 131 fichiers de tests | Réécrit. |

## 6. Ce qui manquait à la bible et ce qui a été ajouté

| Chapitre | Avant | Après cette passe |
| --- | --- | --- |
| [00](00_VISION.md) | v1.21 ; hiérarchie sans la campagne | Campagne en rang 1, Solo · Escouade en rang 4 ; état v1.41 |
| [02](02_CONTENT.md) | v1.25 ; 7 héros « jouables », aucun personnage ORI de la campagne | 17 héros et classes, personnages ORI, bestiaire réel, lieux réels |
| [04](04_TECH.md) | v0.67 ; « aucun moteur » | État réel du prototype et écart avec la cible |
| [06](06_CANON.md) | Sans chronologie | Chronologie, règle d'époque, éditions, provenance des noms, cadres ORI |
| [09](09_ENEMIES_BOSSES.md) | 12 ennemis planifiés | Registre réel par source et par contrat, statuts corrigés |
| [10](10_STAGES_MISSIONS.md) | v0.67 ; cartes planifiées | Neuf mondes et contrats réels, échelles, compression |
| [15](15_CONTINUITES_DLC.md) | « Aucune œuvre intégrée » | État de chaque œuvre dans le prototype |
| [25](25_ARSENAL_EQUIPMENT.md) | 3 lignes | 30 armes par source, provenance des noms, évolutions |
| [28](28_HIVE_ECOLOGY.md) | 2 lignes | Cycle par œuvre, comportements retenus, inventions |
| [30](30_NARRATIVE_CAMPAIGN.md) | Sans cadre | Trois cadres de Hadley, fin qui rejoint le film, rang 1 |

**Ébauches 24, 29, 31, 32, 33 et 34** : complétées en v1.42 (état réel et cibles). **Toujours manquant.** Fiches absentes : Burke, Spunkmeyer, Wierzbowski et Crowe (prévus, sans fiche de capacité), Newt en mode Récit.

## 7. Décisions du propriétaire (12 décembre 2026)

| # | Question | Décision |
| --- | --- | --- |
| 1 | Cadre de la campagne de Hadley | **Les trois cadres cohabitent selon la mission** : le film tel quel, une équipe « avant » dont la fin se déclenche à un terminal et tue tout le monde pour raccorder au film, et un « après » dans la période d'*Aliens: Colonial Marines* (§3) |
| 2 | Place de la campagne | **Rang 1.** Carte de campagne : mode propre, sur plusieurs sessions, tant que le joueur survit |
| 3 | Bishop | **Sentinelle** à la place du M41A de secours |
| 4 | Héros par défaut des Survies de film | **Selon le contexte** : héros du film ou libellé d'époque (§4) |
| 5 | Équipe « avant » | **Détachement de Marines** arrivé avant l'unité du film |
| 6 | Matériel de l'équipe | **Trois sorts cohérents** : outillage de la colonie laissé sur place, Cheyenne reparti avant la fin, APC et défenses détruits par l'événement final (§3) |
| 7 | Mort du joueur en campagne | **Au choix au lancement** : sortie à refaire ou mort définitive |
| 8 | Quatre dénouements | **Bilans intermédiaires** ; le terminal est la seule fin |
| 9 | Silence du film sur le détachement | **Envoi non déclaré** au commandement de l'unité du film (ORI) |
| 10 | Contenu du cadre « après » | **Trois formes en parallèle** : Survie de horde, seconde campagne, expéditions libres |
| 11 | Disponibilité du terminal de fin | **Sous condition** : dixième sortie ou situation perdue (§3) |
| 12 | Ébauches 24, 29, 31 à 34 | **Toutes complétées** en v1.42 |
| 13 | Conditions du terminal avant la dixième sortie | **Base tombée, un seul membre valide, alerte maximale** (une suffit) |
| 14 | Personnages du cadre « après » | **Les deux** : Marines du jeu de 2013 en Survie, escouade originale en campagne et en expédition |
| 15 | Lieux du cadre « après » | **Hadley, Derelict et Sulaco** |
| 17 | « Base tombée » | **Générateur principal détruit** |
| 18 | Véhicules hors d'époque | **Admis en simulation** ; matériel d'époque quand la mission reproduit fidèlement l'œuvre |
| 19 | Burke, Spunkmeyer, Wierzbowski, Crowe | **Tous jouables** |
| 20 | Suite du travail | Trois chantiers de code en parallèle, puis insertion du contenu manquant ([176](176_PLAN_INSERTION_CONTENU_V142.md)) |
| 21 | Tir en campagne | **Manuel et automatique** |
| 22 | Horde en campagne | **Selon la difficulté et croissante** de la première à la dixième sortie |
| 23 | Progression en campagne | **Étalée sur dix sorties** |
| 24 | Élites, coffres, évolutions en campagne | **Dès maintenant** |
| 25 | Power Loader sous la horde | **L'engin se bat avec ses propres attaques** ; pas de tir du pilote ; l'escouade continue de tirer autour |
| 26 | Générateur principal | **Objet fixe à défendre**, points de vie persistants, réparable |
| 27 | Niveau d'alerte de campagne | **Bruit et pertes** le font monter ; il baisse un peu après une sortie réussie |
| 28 | Après la dixième sortie | **Sorties libres sans fin**, de plus en plus dures, tant que le joueur survit |
| 29 | Générateur et horde | **Cible de la horde** : une part des ennemis se détourne pour l'attaquer ; obstacle solide |
| 30 | Sortie libre : quand rentrer | **Temps minimal** avant l'ouverture de l'extraction, qui s'allonge à chaque sortie libre |
| 31 | Sortie libre : après le plafond | **Les deux** : ennemis plus forts et élites plus fréquentes, en alternance |
| 32 | Frappe du Power Loader | **Mêmes améliorations** que le tir à pied : dégâts, cadence, portée |
| 33 | Insertion du contenu manquant | **Les quatre familles en parallèle** : castes, armes, archétypes et factions, cartes |
| 34 | Cartes | **Les trois formes en parallèle** : fermée, sans fin, semi-ouverte de campagne |
| 35 | Ton des bilans intermédiaires | **Sursis et rapport militaire** : ce qui est tenu pour un temps, dit comme un compte rendu de détachement |
| 36 | Véhicule contre le générateur | **Bloqué, avec dégâts** au générateur |
| 37 | Clone raté hostile | **Gardé en Simulation seulement** : Archives, plus dans la Survie du film |
| 38 | Outils du film | **Utilisables comme armes**, marqués « outil détourné » ; efficacité = adaptation de jeu |
| 39 | Défauts de sauvegarde et de rafale | **Corrigés tous les deux** |
| 40 | Suite | **Trois chantiers en parallèle** : vérification en navigateur, campagne « Après » étoffée, second lot de contenu |
| 41 | Stade jeune de 1979, hostile par invention | **Archives seulement** : retiré de la Survie du film et de la carte du Nostromo |
| 42 | Verrou de progression du nouveau contenu | **Gardé** ; un message clair reste à ajouter quand une adresse est verrouillée |
| 43 | PNJ | **Quatre familles** : survivants à secourir, alliés combattants, personnel de service, humains neutres ou ambigus |
| 44 | Pertes d'équipiers en campagne « Après » | **Acceptées** : elles font partie du ton ; l'écart entre cadences de simulation reste à expliquer |
| 45 | Mécaniques de genre à adapter d'abord ([chapitre 179](179_ECART_GENRE_SURVIVOR.md)) | **Les quatre** : objets cassables et ramassages, événements de vague annoncés, ordres de la Compagnie, montages de terrain |
| 46 | Purge à 30:00 | **Selon la difficulté** : mort certaine en Vétéran et Cauchemar, pression seulement en dessous |
| 47 | Nettoyage d'écran | **Une fois par partie**, rare et annoncé |
| 48 | PNJ à secourir | **Vulnérables** : les ennemis les attaquent, la prime est perdue s'ils meurent |
| 49 | Prochain lot de code | **Survie et campagne en parallèle** |
| 50 | Ordres de la Compagnie et directives | **Ils s'ajoutent** aux directives choisies avant le départ |
| 51 | Ordre nuisible | **Trois régimes selon la situation** : refusable, refusable avec sanction, imposé |
| 52 | Plafond de puissance permanente | **Levé en mode sans fin** seulement ; intangible ailleurs |
| 53 | Plafond du mode Infini contre la preuve de la v1.31 | **Refaire la preuve** : plafond levé dans le mode Infini |
| 54 | Moment de l'onde de purge | **30:45**, après l'annonce à 30:00 |
| 55 | Ouverture des casiers à butin | **Au contact** du joueur |
| 56 | Suite | **Quatre chantiers** : vérification en navigateur, défauts relevés, quatrième lot et fiches de Dossier, autres mécaniques de genre |
| 57 | Forme des cartes ([chapitre 181](181_LEVEL_DESIGN_QUARTIERS.md)) | **Mélange par quartiers**, comme le lieu réel : bloc de vie, extérieur, dédale industriel, ruche, épave |
| 58 | Évolution de la carte pendant la partie | **Zones qui s'ouvrent** depuis un noyau |
| 59 | Terrain utilisable | **Les quatre familles** : portes et bouches à sceller, dangers de décor, lumière et courant, repères et points d'appui |
| 60 | Périmètre du level design | **Toutes les cartes**, Hadley d'abord |
| 61 | Forme de la Survie du Derelict | **Trois formes en parallèle** : l'habillage de la Survie de LV-426, un contrat distinct, une carte sans fin |
| 62 | Cadre affiché pour le Derelict | **« Création du jeu »**, cinquième libellé de cadre, affiché aussi en jeu |
| 63 | Accès par objectif en campagne | **Ordre gardé** sur Fiorina 161, Planète 4, le Nostromo et LV-223 ; retour toujours libre |
| 64 | Suite du level design | **Les quatre chantiers** : œufs et épave lisible, vue de LV-223 et Planète 4, terrain en campagne, défauts restants |
| 65 | Derelict et Hadley | **Deux cartes différentes sur le même sujet** (LV-426) : la Survie du Derelict devient un contrat à part entière, avec sa propre progression, et non plus un enrobage de la Survie de Hadley |
| 66 | Œufs de la soute du Derelict | **Plus d'œufs** : une soute pleine, tenue à l'écart de l'arrivée des puits |
| 67 | Plaque de quartier | **Nommer le lieu** : la plaque suit l'habillage quand il existe (structure des Ingénieurs, épave, roche) |
| 68 | Réglages de level design | **Portes de coursive de Hadley gardées** en campagne ; **défauts D3, D4, D7, D8 à finir**. Non retenus à ce tour : déplacer le relais du Derelict, confirmer la vapeur sur toute la coursive |
| 69 | Déblocage de la Survie du Derelict | **Libre** dès le départ, comme la Survie de LV-426 à Hadley |
| 70 | Progression du Derelict | **Dossier de lieu, chapitre de campagne et défi quotidien** : le Derelict reçoit les trois |
| 71 | Écart entre œufs et puits | **12 cases gardées** (chiffre provisoire, jamais joué) |
| 72 | Restes d'affichage | **Tous à traiter** : flèches de ruée ramenées au bord du HUD au lieu d'être omises, plaque BRÈCHE écartée de la plaque de quartier, précision de l'accueil sous le titre, guide de Survie adapté au plan du Derelict |
| 16 | Point de vue | **Vue de dessus par défaut**, avec un réglage avant la partie pour passer en trois quarts |

Questions encore ouvertes : valeurs chiffrées des conditions du terminal (playtest) ; noms des personnages du jeu de 2013 à relever sur le jeu.

## 8. Conditions d'acceptation

1. Tout écran d'entrée d'une mission de Hadley affiche son cadre : le film, avant ou après. Tout autre scénario ORI dans un lieu de film affiche marge, variante ou simulation.
2. Aucun texte affiché de la campagne ne cite un personnage du film.
3. Aucun matériel de 2179 n'apparaît dans un lieu d'une autre époque sans bandeau « Simulation ».
4. Chaque ennemi et chaque arme a une seule source, identique dans le registre, le code et le Dossier.
5. Aucune entrée ORI ne porte un statut `film_seen`.
6. Chaque mode déclare son rang dans [00 §6](00_VISION.md).
7. La campagne peut se clore par l'événement du terminal, déclenché par le joueur, qui ne laisse ni survivant ni matériel.

## 9. Fichiers modifiés par cette passe

`00_VISION.md`, `02_CONTENT.md`, `04_TECH.md`, `06_CANON.md`, `09_ENEMIES_BOSSES.md`, `10_STAGES_MISSIONS.md`, `14_BACKLOG_EXECUTION.md`, `15_CONTINUITES_DLC.md`, `25_ARSENAL_EQUIPMENT.md`, `28_HIVE_ECOLOGY.md`, `30_NARRATIVE_CAMPAIGN.md`, `README.md` de la bible, `docs/art/HADLEY_WORLD.md`. Aucun fichier de `prototype/`, `data/` ou `scripts/`.
