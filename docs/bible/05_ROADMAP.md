# 05 — Roadmap, backlog, audit et définition de livraison

## État initial constaté le 29/11/2026
Dépôt initial : seul README « # Aliens-Survivor ». Toute la bible ajoutée est de la **spécification**. Aucun sprite, animation, stage, combat, executable, test de jeu ni progression jouable n'est ici certifié.

## Jalons
| Lot | Priorité | Résultat vérifiable | Contrôle |
| --- | --- | --- | --- |
| 00 — Bible | P0 | vision, filmographie, roster, armes, plans, règles art, matrice statut | liens, ID, cohérence |
| 01 — Vertical slice | P0 | 1 Marine, 1 arme, 1 passif, 3 ennemis, 1 couloir+1 grande salle, mini-boss, XP et survie 6 min | parcours gamepad/clavier |
| 02 — Arsenal | P0 | 6 armes, 6 passifs, 3 évolutions, HUD, acide, motion tracker, drops | tests logique, équilibrage |
| 03 — Colonie | P0 | 3 zones enchainées Hadley's Hope + nid, objectives, sentinelles, 2 personnages de plus | test d'extraction |
| 04 — Survivors 1.0 | P1 | 8+ personnages, Reine boss, 12+ armes, 12+ passifs, 4+ niveaux/variantes, mode standard et infini | QA complète |
| 05 — Chapitres film | P2 | Nostromo, Fiorina, Auriga, Covenant, Romulus, chacun distinct | matrice de références |
| 06 — Extensions | P2+ | variantes originales, coop, missions scénarisées, éditeur de défis | tests et revue de droits |

Ces quantités sont des cibles de production, **pas un % d'avancement**.

## Epics P0
- **MOTEUR-001** simulation temps fixe, rendu, spatial hash, clavier/manette/tactile, test de masse.
- **COMBAT-001** armes auto, cibles, projectiles, impacts, cooldown de collision et pooling.
- **PROGRESSION-001** XP, choix pondérés, slots, niveau 1–8/1–5, évolutions, économie de run.
- **ALIEN-001** motion tracker, conduits, facehugger, acide, nid, alarmes.
- **ALIEN-002** Warrior/Drone/œuf/facehugger et Reine multi-phase avec attaques séparées.
- **LEVEL-001** architecture de colonie à salles reliées, largeur de couloir et navigation testées.
- **ART-001** turnarounds et 8 directions, silhouettes validées, animations complètes avec alpha/pivots.
- **AUDIO-001** son original, radar lisible, ducking, télégraphie.
- **META-001** menu perso, choix de run, déblocage, sauvegarde.
- **QA-001** matrix droits/références, captures de test, compatibilité, perf, migration.

## Audit continu — champs obligatoires
| ID | Type | Œuvre / scène | Statut ref | Statut art | Statut code | QA visuelle | QA gameplay | Dépendances |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| character_hicks | perso | F86, à préciser | missing | planned | spec_only | non évalué | non évalué | portrait + move |
| weapon_m41a | arme | F86, à préciser | missing | planned | spec_only | non évalué | non évalué | tir + sons + FX |
| xeno_warrior | ennemi | F86, à préciser | missing | planned | spec_only | non évalué | non évalué | 8 dirs + IA |
| stage_hadleys | stage | F86, à préciser | missing | planned | spec_only | non évalué | non évalué | plan + collisions |

Un système de tickets/CSV pourra décliner cet exemple en centaines d'éléments. Ne pas inventer des taux de complétion à partir du nombre de lignes.

## Pipeline d'un asset
1. Recueil références autorisées, identifier œuvre/plan.
2. Turnaround de contrôle et proportions; validation de silhouette.
3. Découpage pièces indépendantes, rig/séquence, alpha/pivots.
4. Export de chaque frame PNG + atlas+metadata.
5. Inspection 1:1 comparative + variantes de costume.
6. Ajout au registre/loader, collisions, FX et audio.
7. Run réel avec tests et vérification in-game.
8. Statut `verified_in_game` et preuves associées.

## Critères de qualité
- **Combat** : tous coups visibles, hitbox cohérente, progression claire, ennemis ne se superposent pas anormalement.
- **Niveaux** : pièces réellement distinctes (un hangar > chambre), couloirs, portes fonctionnelles, aucun sas bloque la sortie.
- **Boss** : transitions et mécanique, point faible non obligatoire, grandes collisions, mort/fin de phase validées.
- **Performance** : comparaison sur scène et machine identiques avant/après, pas de « fluide » sans mesures.
- **Fidélité** : comparaison aux références d'une même œuvre et certificat humain avant le mot « conforme ».

## Risques et décisions à documenter
- IP / droit de distribution / utilisation de voix et acteurs.
- Camera 3/4 peut exiger de reconstituer les surfaces invisibles; indiquer les hypothèses.
- Mélange narratif non canonique des personnages : simuler par mode « Archives ».
- Perte de sensation horror sous des milliers d'ennemis : rythmer silences et attaques, pas seulement spawn constant.
- Références hors film : interdit de les étiqueter « film Aliens ».
- Duplication des skills IA d'autres dépôts : préserver licenses/provenance, éviter plugins factices.
