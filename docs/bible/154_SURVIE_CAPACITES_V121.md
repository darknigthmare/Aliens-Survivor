# 154 — Survie 30 min, capacités des héros et continuités (prototype v1.21)

**Version :** v1.21 · **Date :** 5 décembre 2026 · **Source :** décisions du propriétaire consignées en [153 §7](153_AUDIT_COHERENCE_CONCEPT_V121.md).
**Portée :** ce chapitre décrit ce que le prototype navigateur exécute et ce que les tests Node vérifient. Il ne revendique ni équilibrage, ni ressenti, ni fidélité visuelle. Aucun playtest humain n'a encore eu lieu sur ces changements.

## 1. Résumé

| Ticket | Livré dans le prototype | Preuve | Reste à faire |
| --- | --- | --- | --- |
| BL-COH-18 | Hudson garde le M314 (ses dessins) et part avec un **M41A de secours** en emplacement de soutien | `heroes-survival.test.mjs` : plus de 0 élimination en 60 s | Playtest |
| BL-COH-01 | Contrat **Survie (30 min)** : courbe d'XP v1.21, directeur à respiration, 11 élites, élite finale à 24:00, extraction à 25:00, purge à 30:00 | Tests unitaires + 10 seeds simulées (§4) | Rythme d'XP et densité en dessous des cibles (§4) ; 3 playtests filmés |
| BL-COH-10 | Passif + capacité active (Espace, LT/L2, bouton tactile) pour les 7 personnages jouables | Un test par capacité, sauvegarde et migration | Partie complète par héros |
| BL-COH-09 | Extraction et Survie limitées à *Aliens* (1986) ; Archives = simulation mélangée avec bandeau **SIMULATION** | Tests de composition et de rôles | Revue visuelle |
| BL-COH-11 | Champ `prototype_status` dans `characters.json` et `weapons.json`, validateur adapté ; registre `data/prototype-v121.json` vérifié contre le code | `validate_bible.py`, `validate_prototype_v121.py` (CI) | — |
| BL-COH-04 | Benchmark de la simulation à 100 / 180 / 500 / 1 500 ennemis | `data/density-benchmark.v121.json` | Mesure du rendu Canvas sur machine de référence |
| Menu | Contrats groupés : **Survie**, **Opérations**, **Entraînement** | `validate_prototype_v121.py` vérifie les groupes | — |

## 2. Hudson (COH-18) — écart assumé avec la formulation de 07

La v1.21 de 07 disait « Hudson au M41A, M314 en capacité ». Le prototype garde le **M314 comme arme principale**, parce que toutes les poses dessinées de Hudson (`tracker_read`, `tracker_scan`) tiennent le boîtier. Il ajoute un **M41A de secours** dans un emplacement de soutien dès le départ, en Extraction, Archives et Survie.

En Survie, tout kit de départ sans dégâts (détecteur, EMP, neutralisant) reçoit ce M41A, quel que soit le personnage. En Extraction et en Archives, l'interface masque les kits sans dégâts, sauf le détecteur, qui force alors Hudson. Les exercices gardent le détecteur en observateur pur.

Classement : **adaptation de gameplay**. Le film montre Hudson avec le détecteur et un M41A ; la répartition en emplacements est une règle de jeu.

## 3. Capacités des héros

Toutes les valeurs sont des réglages de prototype. Elles sont mesurées en ticks (60 par seconde) dans `prototype/heroes.mjs` et ne constituent pas un équilibrage validé.

| Personnage | Continuité | Passif | Active (Espace / LT / L2) | Recharge | Durée | Canon |
| --- | --- | --- | --- | ---: | ---: | --- |
| Marine colonial | Original | Polyvalent : peut partir avec n'importe quelle arme | **Sprint** : vitesse +60 % | 20 s | 3 s | Original |
| Dwayne Hicks | *Aliens* (1986) | M41A 10 % plus rapide | **Ordre de couverture** : +25 % dégâts, armes 20 % plus rapides | 45 s | 6 s | Personnage de film, capacité d'adaptation |
| Jenette Vasquez | *Aliens* (1986) | +15 % de dégâts contre élites et Reine | **Feu nourri** : cadence ×2, déplacement −30 % | 50 s | 5 s | Idem |
| Mark Drake | *Aliens* (1986) | Immobile : toutes les armes 8 % plus rapides | **Verrouillage lourd** : ennemis à moins de 220 px ralentis de 50 %, +15 % de dégâts reçus | 50 s | 6 s | Idem |
| William Hudson | *Aliens* (1986) | Détection permanente à 350 px ; M41A de secours | **Balayage M314** : détection à 900 px, +15 % de dégâts sur tous les contacts | 40 s | 8 s | Idem |
| Ellen Ripley | *Aliens* (1986) | M240 15 % plus fréquent | **Improvisation** : 3 explosions autour d'elle, +25 PV | 60 s | instantané | Idem |
| Rain Carradine | *Alien: Romulus* (2024) — **Archives seulement** | Vitesse +10 % | **Coordination avec Andy** : ennemis à moins de 260 px ralentis de 50 % | 50 s | 6 s | Idem |

Règles communes :
- La capacité est refusée en pause, hors partie et pendant la recharge.
- L'état `{ready, until, uses}` est sauvegardé.
- Les sauvegardes v1.20 sans cet état sont migrées à `{0, 0, 0}`.

Le bouton **Capacité** affiche la recharge restante. Son infobulle donne le passif et l'effet.

## 4. Survie 30 min : mesures

Le script `scripts/sim_survival_seeds.mjs` joue 10 seeds jusqu'à 25:00 avec un bot. Ses conditions :
- le bot est invulnérable et se déplace en cercle ;
- il prend toujours la première offre ;
- le relais est activé d'office ;
- l'élite finale est comptée vaincue 30 s après son apparition.

Résultat brut : `data/survival-seeds.v121.json`.

| Mesure | Résultat (10 seeds) | Cible de la bible (11 §1, §3) | Écart |
| --- | --- | --- | --- |
| Partie atteint 25:00 sans blocage | 10/10 | 10/10 | ✔ |
| Élite finale | 24:00 | Avant 30:00 | ✔ |
| Extraction ouverte | 25:00 | 25:00 | ✔ |
| Niveau à 5:00 | 7–8 | 10 | Trop lent |
| Niveau à 15:00 | 17–18 | 25 | Trop lent |
| Niveau à 25:00 | 31 | 40 | Trop lent (−9 niveaux) |
| Ennemis actifs, pic | 76–87 | 200–400 entre 20 et 25 min | **Horde trop mince** |
| Évolution obtenue | 0/10 | Premières évolutions vers 10–15 min | Le bot choisit mal ; à vérifier en playtest |

**Lecture :**
- Le mode tient structurellement : ni blocage, ni timing manqué.
- Le rythme d'XP et la densité restent sous les cibles.
- Le bot élimine les ennemis plus vite qu'ils n'arrivent, donc la densité dépend de l'intervalle d'apparition, pas de `ENEMY_CAP`.
- Prochaine étape (BL-COH-21, §6) : réduire l'intervalle de base en Survie et ajouter des apparitions en groupe.
- Ne pas toucher à la courbe d'XP avant les premiers playtests : le bot ne joue pas comme un humain.

## 5. Densité : benchmark de la simulation (COH-04)

`node scripts/bench_density.mjs 600` mesure la simulation seule : 600 ticks, Guerriers immortels autour d'un Marine invulnérable, Node 22, conteneur Linux 4 cœurs. Le rendu n'est pas inclus. Résultat brut : `data/density-benchmark.v121.json`.

| Ennemis | ms/tick moyen | ms/tick p95 | Budget p95 (¼ d'image à 60 Hz) |
| ---: | ---: | ---: | --- |
| 100 | 0,26 | 0,50 | ✔ 4,17 ms |
| 180 | 0,38 | 0,61 | ✔ |
| 500 | 0,89 | 1,15 | ✔ |
| 1 500 | 2,60 | 3,28 | ✔ |

**Décision : `ENEMY_CAP` reste à 180.** La simulation tiendrait 1 500 ennemis, mais :
1. le rendu Canvas (sprites, ombres, acide) n'est pas mesuré et domine probablement le coût d'une image ;
2. la mesure ne vient pas de la machine de référence de 24_TECH_QA_RELEASE ;
3. le directeur ne dépasse pas 90 ennemis actifs (§4) : relever le plafond n'aurait aujourd'hui aucun effet.

Le plafond sera relevé quand un benchmark navigateur (images/s avec 500 contacts dessinés) passera sur la machine de référence.

## 6. Nouveaux tickets

| ID | Origine | Travail | Critère d'acceptation |
| --- | --- | --- | --- |
| BL-COH-21 | §4 | Densité de Survie : intervalle de base réduit, apparitions en groupe par conduit | 10 seeds : pic ≥ 200 actifs entre 20 et 25 min |
| BL-COH-22 | §5 | Benchmark de rendu navigateur à 180 / 500 / 1 500 contacts | Rapport images/s, navigateur, machine, commit |
| BL-COH-23 | §4 | Bot de simulation qui vise les évolutions (offre prioritaire) | Au moins une évolution avant 15:00 sur 10 seeds |

## 7. Fichiers

| Fichier | Rôle |
| --- | --- |
| `prototype/heroes.mjs` | Passifs, capacités actives, état sauvegardé |
| `prototype/survival.mjs` | Constantes de Survie, courbe d'XP, respiration, composition *Aliens* (1986), règles de continuité |
| `prototype/core.mjs` | Intégration : M41A de secours, multiplicateurs, contrat `mission_survival` |
| `prototype/save.mjs` | Migration et validation de l'état du héros, élites selon le contrat |
| `prototype/view.mjs`, `index.html`, `gamepad.mjs` | Espace, LT/L2, bouton Capacité, menus groupés, filtres d'armes, bandeau SIMULATION, chrono 30:00 |
| `prototype/heroes-survival.test.mjs` | 17 tests |
| `data/prototype-v121.json`, `scripts/validate_prototype_v121.py` | Registre vérifié contre le code (CI) |
| `scripts/bench_density.mjs`, `scripts/sim_survival_seeds.mjs` | Mesures reproductibles |

> **Suite :** les écarts de §4 (XP, densité) et §5 (rendu non mesuré) sont traités en v1.22 : [155](155_SECTEUR_HORDE_V122.md).
