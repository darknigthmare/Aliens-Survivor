# 11 — Simulation, director, builds, économie et équilibre

Les chiffres sans mention **[proto]** sont des cibles de conception à mesurer. Les valeurs du prototype décrivent ses règles de jeu à la version indiquée.

## Tick et déterminisme

Simulation cible 60 ticks/s, rendu interpolé (30–60 fps mesurés séparément), RNG seedée et flux séparés `spawn`, `loot`, `ai`, `events`. Horloge bornée en cas d'onglet suspendu pour éviter une horde instantanée à la reprise. Collision broadphase spatial hash (taille de cellule à mesurer), pooling, quotas par zone et règles de priorité stable : aucun tir ne doit changer arbitrairement de cible à chaque frame.

Sauvegarde sérialise `save_version,seed,rngStates,elapsedTicks,heroId,chapterId,inventory,passives,upgrades,hp,objectives,doors,spawnState,bossPhase,metaUnlocks`. Avant migration, tester un état interrompu pendant l'extraction ou dans la phase 2 de Reine.

## Variables d'une arme

```text
interval = max(minInterval, baseInterval / (1 + fireRateBonus))
damage = baseDamage * (1 + bonusDamage) * damageTypeModifier * targetModifier
projectiles = clamp(baseProjectiles + bonuses, 1, capByWeapon)
effectiveRange = baseRange * (1 + rangeBonus)
acidLifetime = min(baseLifetime * modifiers, cap)
```

Cap de projectiles actifs et budget de FX **distincts** : la réduction des particules ne doit pas supprimer les attaques ou hitboxes. Pénétration, cône, ricochet et projectile perforant sont des actions de gameplay, pas des propriétés universelles du modèle d'arme.

## Propositions de valeurs de prototypage

| Système | Hypothèse initiale | Test de sortie |
| --- | --- | --- |
| HP héros standard | 100 | mort évitable par lecture des menaces |
| Dégâts au contact (drone) | 8 par contact validé | cooldown de paire collision ≥ 0,6 s |
| Facehugger | 0–10 HP dégât direct + statut temporaire | contre-action réalisable |
| M41A initial | 8 dmg / balle, rafale 3 | pas de kill-machine sur 500 cibles |
| Warrior initial | 34 HP | 2–5 s TTK ciblé selon distance/arme |
| XP niv. 2 / 3 / 4 | 8 / 14 / 24 unités | trois choix à fréquence lisible |
| Passifs et armes | 5 / 8 rangs | pas de bonus illimité |
| Invulnérabilité après contact | ~0,55 s | ne permet pas d'ignorer un piège durable |
| Acide au sol | 2–5 s | signal et détour mesurable |
| Durée run standard | 25 min cible | pic à 20–25 min + extraction |
| Director | budget pondéré toutes les 10 s | ne crée pas de spawn dans un mur |

Les colonnes ne doivent **pas** être injectées telles quelles dans Alien_base. Les tests équilibrage incluent dégâts réels, densité de cibles, présence d'un support, compréhension des menaces, audio et CPU.

## Régulation de difficulté

Budget directeur `pressure(t) * difficulty * players * sectorThreat` ; dépenser en ennemis dont les coûts dépendent de la mobilité, de la prise, de l'acide, de la distance et de la taille. Le niveau ne se résume jamais à multiplier HP. Interdire un boss cost 100 dans une salle qui n'a pas les dimensions requises. Quotas d'ennemis « grabber », de zones d'acide et de projectiles éloignés.

| Temps | Phase | Composition visée | Objectif |
| --- | --- | --- | --- |
| 0:00–3:00 | reconnaissance | œufs rares, drones, signaux radar | acquérir 1 passif |
| 3:00–6:00 | pénétration | Warriors, conduits annoncés, premier élite | survivre aux premières stratégies |
| 6:00–10:00 | contamination | facehuggers limités, acid pools | sauver/activer relais |
| 10:00–15:00 | verrouillage | élite, portes, sentinelles | rejoindre zone défendable |
| 15:00–20:00 | invasion | masse contrôlée, objectifs rapides | déclencher dispositif |
| 20:00–25:00 | extraction | boss/siège, extraction explicite | fuite ou élimination |

Le scénario de **vertical slice 6 min** a sa propre table dans [data/wave-director.v1.json](../../data/wave-director.v1.json).

## Système de choix

Chaque montée de niveau affiche trois offres de catégorie équilibrée et leur effet réel ; re-roll limité, aucun coffre n'exige une publicité ou un achat. À chaque build, les 6 slots actifs + 6 passifs restent compatibles ; l'arme de niveau 8 + le passif compatible ≥3 + coffre élite engendre une **évolution de gameplay originale**. Toutes les recettes se calculent via des IDs dans [data/skills.json](../../data/skills.json) et [data/weapons.json](../../data/weapons.json).

Exemples : M41A/cadence → suppression ; M56/stabilisateur → traçage balistique ; M240/réservoir → rideau de feu ; sentinelle/circuits → réseau ; grenades/chargeur → fragmentation. Les noms sont propres au jeu, pas des produits de l'univers officiel.

**[proto v1.35]** En Survie, la rotation des cartes dépend du niveau. Elle respecte les emplacements libres, les restrictions du contrat, les directives et les cartes écartées. Les réserves épuisées et les passifs manquants d’une recette au rang 8 passent en priorité. Quand il reste une place, perdre au moins 25 PV ou tomber à la moitié des PV favorise un soin. Une blessure légère favorise une protection. Renouveler privilégie les alternatives disponibles sans modifier la suite des tirages de la partie. [Sélection des offres](../../prototype/survival-offers.mjs)

## Objectifs, déverrouillages et balises

Les ressources en partie = XP, soins, munitions d'équipement, dispositifs tactiques. Les ressources méta = dossiers, crédits de réquisition et complétions de mission. Récompenses sur objectifs et extraction, et non sur spam de mort d'ennemis. Si le héros tombe avant extraction : conserver seulement les jalons de méta acquis selon le règlement explicite, sans garder une progression de niveaux qui ruine les futures premières minutes.

## Plans de test
- Seed reproductible à 30/60/120 fps de rendu avec tick fixe, même trajectoire/événements.
- Builds extrêmes : 6 tourelles, feu presque seul, défense presque seule, anti-élite, aucun passif offensif, support radar.
- Corridors + 100/500/1 500 ennemis simulés, avec statistiques de CPU/GPU/VFX séparées.
- La Reine dans deux topologies de salle, plusieurs builds sans arme requise.
- Tests du radar : aucune fausse information décisive, alertes audio possibles sans flash/avec surdité.
- Anti-softlock extraction si une porte est détruite, boss coincé, ou un joueur sauvegarde au mauvais instant.


## Calibrage d'une partie de 30 minutes (v1.21)

Cette section remplace l'hypothèse de 25 min par le format de 00_VISION §9. Les chiffres restent **à mesurer** ; le prototype v1.20 condense la partie en 5 min (voir [153](153_AUDIT_COHERENCE_CONCEPT_V121.md), COH-01).

### 1. Courbe d'XP

Les contrats courts utilisent la base `8 + 6(L−1) + 4·max(0, L−3)`. En **Survie [proto]**, le [seuil du niveau L](../../prototype/survival.mjs) suit la formule ci-dessous avant les bonus du profil, de l’alerte, du héros et du mentorat. La colonne cumulée inclut le coût pour quitter le niveau L.

```text
needed(L) = 8 + 6(L−1) + 4·max(0, L−3) + 12·max(0, L−20) + floor(0,5·max(0, L−40)²)
```

| Niveau | Seuil court | Seuil de Survie | XP cumulée de Survie | Moment visé |
| ---: | ---: | ---: | ---: | --- |
| 5 | 40 | 40 | 112 | 1:30 |
| 10 | 90 | 90 | 462 | 5:00 |
| 20 | 190 | 190 | 1 912 | 11:00 |
| 25 | 240 | 300 | 3 192 | 15:00 |
| 30 | 290 | 410 | 5 022 | 19:00 |
| 40 | 390 | 630 | 10 332 | 25:00 |
| 50 | 490 | 900 | 18 032 | Infini |

Un build complet (5 armes ajoutées, 42 rangs d'armes, 30 rangs de passifs) demande environ 77 montées de niveau : il ne doit jamais être atteint avant l'extraction en Survie. C'est voulu : les derniers choix restent significatifs.

### 2. XP par ennemi

| Tier | Exemples | XP (cible) | Remarque |
| --- | --- | ---: | --- |
| Fretin | Facehugger, Chestburster | 1 | **[proto]** variable selon le type |
| Adulte | Drone, Guerrier | 3 | **[proto]** `xp:3` |
| Spécialiste | Spitter, rôles KESTREL | 5 | |
| Élite | Guerrier blindé, Praetorian | 25 + caisse | |
| Boss | Reine | 150 + caisse boss | **[proto]** Reine `xp:8` en Chambre de la Reine |

L'XP des ennemis augmente de +1 toutes les 10 minutes pour compenser l'allongement de la courbe sans inflation de PV.

**[proto v1.35]** En Survie, le rayon de collecte vaut `R = 48 × (1 + bonus permanent d’aimant) × (1 + 0,2 × rang de Ramassage)` en pixels. Les échantillons visibles à moins de `R + 48` px se rapprochent à 240 px/s. En accalmie le seuil passe à `R + 144` px. En Recrue, ajouter 48 px à ces deux seuils d’attraction. L’XP est créditée une fois la distance inférieure à R, y compris les fractions liées à l’alerte. L’aimant temporaire de caisse ramasse directement tous les échantillons. [Calcul et tests](../../prototype/survival-samples.test.mjs)

### 3. Densité cible

| Minute | Ennemis actifs (cible) | Apparitions / min (cible) | Élites | Remarque |
| --- | ---: | ---: | --- | --- |
| 0–2 | 10–30 | 20–40 | — | Apprentissage |
| 2–5 | 30–60 | 40–80 | 1 à 3:00 | Première caisse |
| 5–10 | 60–120 | 80–150 | 1 toutes les 2 min | Conduits actifs |
| 10–15 | 100–180 | 150–220 | 2 simultanés | Premières évolutions |
| 15–20 | 150–300 | 200–300 | 2–3 | Nid, œufs en grappes |
| 20–25 | 200–400 | 250–400 | Élites lourds | Siège |
| 25–30 | 300–500 | 300–500 | Boss | Extraction |

**[proto v1.22, mesuré]** meutes, plafond 260 et 2 échantillons par adulte : sur 10 seeds, pic de 259 actifs entre 20 et 25 min, niveaux 39–45 à 25:00, conformes à ce tableau et à §1 ([155 §6](155_SECTEUR_HORDE_V122.md)). Mesure précédente v1.21 : 10 seeds simulées plafonnaient à 76–87 actifs et au niveau 31 à 25:00 ([154 §4](154_SURVIE_CAPACITES_V121.md)) : densité et XP sous cible.

**[proto]** plafond `ENEMY_CAP = 180`, intervalle d'apparition `max(22, 100 − ⌊s/4⌋)` ticks. Les paliers au-delà de 180 actifs exigent la mesure de performance de 24_TECH_QA_RELEASE avant d'être activés. Si la machine de référence n'atteint pas 60 images/s, on garde la pression par la composition (plus d'élites, plus de rapides), pas en cachant des ennemis.

### 4. Directeur : la respiration

```text
pression(t) = base(t) × difficulté × facteurAlerte × cycle(t)
cycle(t)    = montée 60–150 s (0,7 → 1,3), pic 20–40 s (1,5), accalmie 15–30 s (0,35)
```

Pendant l'accalmie, le détecteur continue d'afficher des contacts lointains et les conduits émettent des sons sans apparition. Une accalmie ne survient jamais pendant un boss ou à moins de 60 s de l'ouverture de l'extraction. Mesure de conformité : sur 10 seeds, au moins 6 accalmies par partie, aucune de plus de 40 s.

### 5. Caisses

| Caisse | Source | Contenu | Fréquence cible |
| --- | --- | --- | --- |
| Commune | Ennemis (0,5 %), décor | Soin 25 PV, aimant d'XP, 50 crédits | 8–12 par partie |
| Élite | Chaque élite | 1 évolution admissible, sinon 1–3 rangs | 10–14 par partie |
| Réquisition | Largage à 10:00 et 20:00 sur balise | Choix parmi 3 objets tactiques | 2 |
| Boss | Reine | Évolution + déblocage | 1 |

**[proto v1.22]** en Survie : caisses communes (soins ou aimant d'échantillons, 0,16 % des éliminations, 6–16 par partie simulée) et coffres d'élite au contact (évolution, choix si plusieurs, sinon 1–3 rangs) — [155 §4](155_SECTEUR_HORDE_V122.md). À cette version, les autres contrats gardent les coffres à ouvrir avec Interagir. La caisse de réquisition et la caisse de boss restent alors à faire.

**[proto v1.35]** Une caisse de soins visible reste au sol tant que les PV sont au maximum. Une deuxième caisse d’aimant attend la fin de l’effet en cours, qui dure 120 ticks. Seules les caisses ramassées comptent pour les statistiques. Jusqu’à quatre caisses communes peuvent coexister.

Le coffre d’élite s’ouvre au contact en Survie, en Chasse et dans les deux Opérations à horde. Extraction et Archives conservent l’ouverture manuelle. Un coffre de boss peut attribuer une évolution ou jusqu’à trois rangs disponibles, puis une prime selon le contrat. Les [règles de choix, fermeture et reprise](168_V135_SURVIE_GUIDAGE.md) conservent la distinction avec les caisses de réquisition prévues dans le tableau.
