# 157 — Prototype v1.24 : convoi APC, Route de la Betty, horde en monde ouvert, méta complète, chambre par seed

**Version :** v1.24 · **Date :** 5 décembre 2026 · **Suite de :** [156](156_META_OPERATION_V123.md).

**Portée.** Ce chapitre décrit ce que le prototype navigateur exécute, ce que les tests Node vérifient et ce que des bots ont mesuré. **Aucun playtest humain n'a eu lieu.** Tous les bots de mesure sont invulnérables : ils prouvent qu'une partie va jusqu'au bout sans blocage et qu'elle donne assez de montées de niveau, pas qu'elle est juste, lisible ou amusante. Toutes les valeurs sont des réglages de prototype.

Registre : `data/prototype-v124.json`, contrôlé contre le code par `scripts/validate_prototype_v121.py`.

## 1. Décisions du propriétaire (5 décembre 2026)

| Sujet | Décision | Où |
| --- | --- | --- |
| Hudson | M41A de secours au rang 3, puis nouvelle mesure des héros | §3 |
| Expédition de survie | Les **deux** formes : variante de Survie avec APC, et horde dans le moteur d'expédition | §4, §6 |
| Route de la Betty | Nouveau contrat sur une carte originale, horde *Aliens* (1986), objectifs successifs, au moins 10 montées de niveau mesurées | §5 |
| Opération de la Reine | Allégée : dégâts subis par le bot dans la fourchette de la Survie | §7 |
| Réquisitions | Valeurs réduites gardées ; tableau de 22 mis à jour | [22](22_MODES_META_ECONOMY.md) |
| Méta (BL-COH-30) | Dossiers, directives, niveau d'alerte et défi quotidien | §8 |
| Chambre (BL-COH-28) | Modules par seed pour l'Opération seulement ; même contrat de validation que le secteur de Survie | §7 |
| Visuels (BL-COH-26) | Dessins Canvas procéduraux soignés, marqués « prototype » ; aucune image générée | §9 |

## 2. Résumé

| Ticket | Livré | Preuve | Reste à faire |
| --- | --- | --- | --- |
| BL-COH-29 | Hudson : M41A de secours rang 3 + **Marquage** du détecteur | `data/survival-heroes.v124.json` ; test de règle | Playtest |
| BL-COH-06a | Variante **Survie : convoi APC** (40 min) | 5 tests ; 3 seeds (`data/survival-apc.v124.json`) | Mesure humaine de l'endurance sur 40 min |
| BL-COH-06a + 03 | **Expédition de survie** dans le monde ouvert de Hadley : horde, XP, cartes, tir automatique | 6 tests ; 5 seeds (`data/expedition-horde.v124.json`) | Calibrage de difficulté ; panneau de navigation propre |
| BL-COH-02 | **Opération : Route de la Betty** | 6 tests ; 10 seeds (`data/betty-route.v124.json`) | Playtest |
| BL-COH-02 (Reine) | Opération allégée | 10 seeds (`data/queen-operation.v124.json`) | Playtest |
| BL-COH-28 | Chambre de la Reine par seed (galeries, colonnes de résine) | 6 tests ; validateur | — |
| BL-COH-30 | Dossiers, 6 directives, alerte 0–5, défi quotidien ; profil v2 migré | 11 tests | Mesure humaine (BL-COH-31) |
| BL-COH-26 | Caisses industrielles, alerte de conduit, caisses communes, colonnes, convoi et Betty dessinés en Canvas | Vérification Chromium (capture) | Revue visuelle 12_PIPELINE ; sprites dédiés hors prototype |

## 3. Hudson : Marquage (BL-COH-29)

Classement : **adaptation de gameplay**. Le détecteur de mouvement M314 est canon de film (*Aliens*, 1986) ; le bonus de dégâts est une règle originale.

- Le M41A de secours de Hudson démarre au **rang 3** (`BACKUP_RANK`).
- **Marquage** : un ennemi à portée du balayage actif du détecteur subit `×(1,5 + 0,1 × (rang − 1) + 0,2 si évolué)` dégâts de héros (`MARK` dans `core.mjs`).
- Mesure (bot invulnérable, 3 seeds par héros, Survie 25:00) : Hudson subit **733 à 1 325** dégâts, dans l'écart des autres héros (493 à 1 259). En v1.23, l'écart était 5 756 à 9 590. Le rang 3 seul ne suffisait pas.

## 4. Survie : convoi APC (contrat `mission_survival_apc`)

Classement : **adaptation de gameplay** autour d'un véhicule canon (APC M577, *Aliens*).

| Paramètre | Survie | Convoi APC |
| --- | --- | --- |
| Durée affichée | 30:00 | **40:00** |
| Élite finale | 24:00 | **34:00** (1 100 PV) |
| Extraction | 25:00 | **35:00**, à bord de l'APC |
| Élites intermédiaires | 11 | 16 (toutes les 2 min dès 3:00) |
| Soutien au départ | — | **APC** (`weapon_apc_support`, rang 1) |
| Crédits | ×1 | **×1,2** |

La respiration (montée, pic, accalmie) suit la chronologie de 40 min. Directives et alerte sont autorisées ; le défi quotidien reste réservé à la Survie classique. Secteur modulaire, plafond de 260, sauvegarde et migration identiques à la Survie.

Mesure (3 seeds, même bot que BL-COH-01) : chaque seed atteint 35:00, élite finale à 34:00, extraction ouverte à 35:00 ; niveau final 60 à 62 ; dégâts subis 648 à 1 057. **Limite** : un bot invulnérable qui tient 40 min ne prouve pas qu'un joueur tient 40 min.

## 5. Opération : Route de la Betty (contrat `mission_betty_route`)

Classement : l'*Auriga* et la *Betty* sont **canon de film** (*Alien Resurrection*, 1997). Le plan (hangar → coursive → soute / salle des machines → rampe) est un **level design original**, pas un relevé de décor. La horde est la composition **Aliens (1986)** du prototype ; aucune créature de *Resurrection* (Newborn, Aliens nageurs) n'est représentée.

| Étape | Objectif | Maintien | Effet |
| --- | --- | --- | --- |
| 1 | Console du hangar | 3:00 | Ouvre le sas de la coursive |
| 2 | Disjoncteur de la soute | 4:00 | Ouvre le sas de la rampe |
| 3 | Pupitre de pré-vol | 4:00 | La Betty est prête ; embarquer (E) gagne |

- On lance un objectif avec E à moins de 48 px et en ligne de vue. Le maintien continue même si le Marine s'éloigne ; la horde accélère pendant le maintien.
- 12 bouches d'apparition ; seules celles des zones ouvertes servent. Plafond 140. Élites à 5:00, 10:00 et 14:00.
- Courbe d'XP longue, cartes d'évolution autorisées, coffres.
- Sauvegarde : l'état `{step, holdUntil}` est validé (un maintien trop long ou une étape incohérente avec le relais sont refusés).

Mesure (10 seeds, bot invulnérable guidé par champ de distance) : 10/10 victoires à environ 11:12, **12 à 17 montées de niveau**, dégâts subis 529 à 1 337, pic de 67 ennemis.

## 6. Expédition de survie dans le monde ouvert (`expedition.html?monde=hadley-horde`)

Classement : **mécanique originale** sur un lieu canon (Hadley's Hope, *Aliens*). Unités du moteur d'expédition : mètres et secondes.

- Même carte que l'expédition de Hadley, sauvegarde séparée (`hadley-horde`). L'expédition classique ne change pas.
- Paquets de guerriers et de facehuggers autour du Marine (16 à 26 m), plafond 110, élite toutes les 3 min ; les contacts perdent la piste quand le Marine change de secteur.
- **Tir automatique** sur le contact visible le plus proche, sans touche de tir (BL-COH-03).
- XP, niveau, 3 cartes par niveau (touches 1–3 ou clic) : munitions, cadence, optique, second canon, plastron, stimulants, trousse.
- Le monde est suspendu tant qu'une carte attend.
- Après 15:00, rejoindre la plateforme coloniale termine l'expédition ; E ne la termine pas avant.
- Sauvegarde validée (rangs plafonnés, niveaux cohérents, ennemis dans des zones existantes).

Mesure (5 seeds, bot sans touche de tir) : 5/5 terminées, **18 à 24 montées de niveau**. **Limite** : le bot subit 788 à 3 307 dégâts sur 15 min. La difficulté n'est pas calibrée et le panneau de navigation affiche encore les objectifs de l'expédition classique.

## 7. Opération de la Reine : allègement et chambre par seed (BL-COH-28)

- Dégâts des ennemis de l'Opération ramenés dans la fourchette de la Survie : 10 seeds, **11 à 18 montées de niveau**, dégâts subis **168 à 1 011**.
- **Chambre par seed** (Opération seulement ; le scénario court garde la chambre fixe) : 2 à 4 galeries parmi 5 (`galerie_nord`, `galerie_est`, `fosse_sud`, `niche_ouest`, `boyau_est`) et 1 à 3 colonnes de résine parmi 6 sites.
- Contrat de validation (même principe que le secteur de Survie, [155](155_SECTEUR_HORDE_V122.md)) :
  - colonnes à 3 cases au moins des points clés ;
  - aucune case accessible perdue avant la rupture ;
  - tout le sol est connexe après la rupture ;
  - la Reine atteint son trône, l'appel, le disjoncteur et chaque bouche ;
  - chaque colonne laisse deux passages ;
  - au moins 40 % de la chambre reste libre.
- Si les 64 tirages échouent, le jeu utilise une chambre de repli.

Classement : chambre de la Reine = canon (*Aliens*) ; galeries et colonnes = **level design original**.

## 8. Méta : dossiers, directives, alerte, défi quotidien (BL-COH-30)

Règles détaillées dans [22](22_MODES_META_ECONOMY.md) §5–§9. En bref :

- **Directives** (3 au plus, débloquées par des succès) : Silence radio, Munitions comptées, Lance-flammes seul, Escouade, Infestation, Panne générale.
- **Niveau d'alerte 0–5** :
  - chaque niveau ajoute +12 % d'apparitions, +8 % de PV ennemis, +15 % de crédits et +10 % d'XP ;
  - le multiplicateur de score monte de 0,2 par niveau.
- **Défi quotidien** :
  - Survie à graine du jour, sans directive ni alerte, sans crédits ;
  - meilleur score conservé par date.
- **Dossiers** : identifiants débloqués en fin de partie (ennemis rencontrés, armes, évolutions, contrat, modules de secteur et de chambre) ; 300 au plus. Le panneau liste les identifiants ; les fiches rédigées restent à écrire.
- Contrats éligibles : Survie, Convoi APC, Extraction.
- Le profil v1 migre vers le v2 sans perte. Une sauvegarde de partie dont les règles sont falsifiées est refusée.

## 9. Dessins procéduraux (BL-COH-26)

Tous les dessins sont en Canvas, **marqués prototype**, sans image générée :

- caisses industrielles : nervures, bande de danger, pochoir CARGO ;
- alerte de conduit : grille, arc de compte à rebours, triangle ;
- caisses communes : croix médicale, aimant ;
- colonnes de résine de la chambre ;
- silhouette de l'APC au point d'extraction du convoi ;
- zones, fret, sas et silhouette de la Betty sur la Route de la Betty.

Ils ne remplacent pas les sprites de production (12_PIPELINE).

## 10. Tests et mesures exécutés

- `node --test prototype/*.test.mjs` : suite complète, y compris :
  - `survival-apc.test.mjs` (5) ;
  - `betty.test.mjs` (6) ;
  - `world-horde.test.mjs` (6) ;
  - `queen-chamber.test.mjs` (6) ;
  - `rules.test.mjs` (11).
- `python3 scripts/validate_prototype_v121.py` : registres v1.21 à v1.24 contre le code, y compris la carte de campagne (6 contrats + 1 monde).
- Simulations :
  - `scripts/sim_survival_seeds.mjs --heroes` et `--apc` ;
  - `scripts/sim_queen_operation.mjs` ;
  - `scripts/sim_betty_route.mjs` ;
  - `scripts/sim_expedition_horde.mjs`.
- Chromium sans écran :
  - menus et briefings du convoi et de la Betty ;
  - HUD des objectifs ;
  - horde en monde ouvert (cartes, touche 1) ;
  - aucune erreur de console.

## 11. Risques et reste à faire

| Risque | Ticket |
| --- | --- |
| Aucun playtest humain ; tous les bots sont invulnérables | BL-COH-24, BL-COH-31 |
| Horde en monde ouvert : dégâts subis élevés, difficulté non calibrée, panneau de navigation encore classique | BL-COH-32 |
| Convoi APC : endurance de 40 min non mesurée sur un joueur | BL-COH-24 |
| Route de la Betty : lisibilité du maintien et des sas non revue | BL-COH-33 |
| Rendu à 260 ennemis sur machine de référence | BL-COH-27 |
| Sprites de production des éléments dessinés en Canvas | BL-COH-26 (production) |
| Mode Cauchemar | non commencé |
