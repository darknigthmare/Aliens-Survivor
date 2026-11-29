# 11 — Simulation, director, builds, économie et équilibre

**Tous les chiffres ci-dessous sont des valeurs de test P0, à mesurer**, jamais des statistiques canon de l'univers Alien ni des paramètres déjà implémentés.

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

## Objectifs, déverrouillages et balises

Les ressources en partie = XP, soins, munitions d'équipement, dispositifs tactiques. Les ressources méta = dossiers, crédits de réquisition et complétions de mission. Récompenses sur objectifs et extraction, et non sur spam de mort d'ennemis. Si le héros tombe avant extraction : conserver seulement les jalons de méta acquis selon le règlement explicite, sans garder une progression de niveaux qui ruine les futures premières minutes.

## Plans de test
- Seed reproductible à 30/60/120 fps de rendu avec tick fixe, même trajectoire/événements.
- Builds extrêmes : 6 tourelles, feu presque seul, défense presque seule, anti-élite, aucun passif offensif, support radar.
- Corridors + 100/500/1 500 ennemis simulés, avec statistiques de CPU/GPU/VFX séparées.
- La Reine dans deux topologies de salle, plusieurs builds sans arme requise.
- Tests du radar : aucune fausse information décisive, alertes audio possibles sans flash/avec surdité.
- Anti-softlock extraction si une porte est détruite, boss coincé, ou un joueur sauvegarde au mauvais instant.

