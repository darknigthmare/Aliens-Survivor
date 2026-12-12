# 04 — Architecture technique et contrats de données

**Version v1.42 (12 décembre 2026).** La mention « aucun moteur » datait de la v0.67. Un prototype existe ; il n'est pas l'architecture cible.

## État réel du prototype v1.41

| Sujet | Réalité | Écart avec la cible |
| --- | --- | --- |
| Langage | Modules ES en JavaScript, sans transpilation ni dépendance | Cible : TypeScript et outil de build, non décidé |
| Rendu | Canvas 2D, six pages HTML (`index`, `expedition`, `accueil`, trois galeries) | Cible : WebGL 2D à évaluer après mesures |
| Simulation | Pas fixe, déterministe par graine ; essais à 30 et 60 pas par seconde | Conforme au principe |
| Deux moteurs | `core.mjs` (contrats de combat, grille de 32 px) et `world-engine.mjs` (expéditions, mètres) | À unifier ou à déclarer définitivement séparés |
| Données | Tables dans le code ; `data/*.json` sert surtout de preuve d'essai et de registre | Cible : contenu chargé depuis `data/` |
| Sauvegarde | Stockage local du navigateur, formats versionnés et migrés ; profil méta séparé | Conforme au contrat ci-dessous |
| Tests | 131 fichiers `*.test.mjs` lancés par Node, scénarios Chromium, validateurs Python | Aucun test sur appareil physique |
| Hors ligne | `scripts/package_offline.py` produit des pages autonomes | — |
| Plafonds | 260 ennemis en Survie, 110 en monde ouvert, 140 en Chasse | Cible de 500 non atteinte en jeu ; bancs synthétiques seulement |

Volume : environ 300 fichiers dans `prototype/`, 150 scripts. Ce volume est une dette : une décision d'architecture est attendue avant d'ajouter un moteur ou un mode (BL-LORE-13).

## Architecture candidate
- PC/navigateur : **TypeScript + Vite**, rendu **Canvas/WebGL 2D via PixiJS ou moteur équivalent à valider**. Pas de dépendance imposée avant spike technique.
- Simulation à pas fixe (60 ticks/s visés), rendu interpolé; accumulation de delta bornée. Entrées clavier/manette/tactile abstraites.
- Partition en systèmes : player controller, collision broadphase, ennemis, directeur de vagues, armes/skill tree, projectiles, statut/acide, spatial map, déblocage, UI, VFX/SFX, sauvegardes, métriques/QA.
- Pooling pour projectiles/FX et spatial hash/quadtree pour collisions; rendu instancié ou batch; tri en profondeur selon pied/anchor.
- Composition data-driven : registres JSON, IDs stables, référence d'asset, évolution, tag de continuité, traduction, état de production.

## Arborescence cible (proposition)
- `src/core/` : clock, RNG seedée, event bus typé, scenes, ECS léger.
- `src/systems/` : spawn director, combat, pickups, status, AI, navigation, extraction.
- `src/content/` : runtime loader et validations des JSON du dossier data/.
- `src/render/` : sprites, atlases, lighting, occlusion, shaders compatibles.
- `src/ui/` : hud, codex, menu, accessibility, options, debrief.
- `src/audio/` : mixer et cues de télégraphie prioritaires.
- `assets/` : contenus créés/licenciés, séparés par catégorie et chapitre.
- `data/` : registres sources, gameplay et statuts.
- `tests/` : déterminisme, collisions, équilibrage, validation d'atlas, régression.
- `docs/bible/` et `.agents/skills/` : règles de production et skill guides.

## Contrats de données
- IDs ASCII snake_case et source_id explicite ; aucune dépendance à un libellé affiché.
- Un acteur peut avoir variants/costume, mais tous pointent vers une identité ; stats/pouvoirs ne changent pas la source.
- `continuity` = F79 | F86 | F92 | F97 | P12 | C17 | F24 | G13 | G14 | G21 | EXT | ORI, avec suffixe d'édition éventuel (`F86-SE`, `F79-DC`, `F92-AC`, [06](06_CANON.md)) ; classification informative pas une déclaration juridique de canon.
- `production_status` = planned | ref_collected | blockout | drawn | reviewed | approved | integrated | verified_in_game.
- `gameplay_status` = spec_only | prototype | coded | tested ; aucun contenu ne devient intégré sans les deux suivis.
- Champs obligatoires d'asset : id, source_ref, variant, directions, pivot, animation_ids, hitbox, width/height, license, credit, visual_qa, gameplay_qa.
- JSON Schema recommandé après création du premier runtime; conserver compatibilité et migrations au lieu de casser IDs.

## Contrat de sauvegarde
Version `save_schema`; personnage, chapitre, seed + état RNG, timestamp de jeu, build (slots, lvl, évolutions), objectifs et état extraction, ressources, éléments de map persistants; encodage et migrations vérifiés. Ne jamais sérialiser secrets; prévoir redémarrage et reprise cohérente même avec un boss.

## Budget de performance — cible à vérifier
- Rendu 60 FPS sur PC cible et 30 FPS stable sur téléphone cible; ne pas l'annoncer avant benchmark.
- Profil distinct avec 100 / 500 / 1500 agents, FX désactivés/activés, passages étroits, boss géant et gros atlas; choisir cap visible et pooling après mesures.
- CPU : décorréler IA éloignée, ajuster perception/conduits; animation : LOD en fréquence, jamais suppression cachée d'attaques.
- VRAM : atlas par chapitre, textures réutilisées, unload de secteurs; pas d'images originales géantes décodées à chaque frame.
- Mémoire et time-to-first-interaction consignés; HUD, IA, son et collisions surveillés séparément.

## Validations à créer
1. Lint/types + validation JSON/schemas + IDs uniques.
2. Tests simulation : 60 vs 30 FPS, seed identique, limites de densité, évolution valide, boss non softlock, projectiles/dégâts/collisions.
3. Tests visuels : export alpha, taille/anchor, comparateur image et inspection humaine des silhouettes 8 directions.
4. Test UX : première run, gamepad, tactile, options accessibilité, extraction, relance/sauvegarde, déblocage.
5. Test licensing : pas de médias protégés, secrets, matériel non redistribuable; répertoire asset manifest.
6. Releases : build, QA navigateur, smoke test, parcours manuel; préciser outils réellement disponibles.

## Migration d'idées d'autres jeux
Réutiliser connaissances et conventions depuis Aliens: Tantalus Frontier et Yautja — La Longue Chasse; **ne pas importer de moteur, scripts de build, composants React ou gameplay source sans vérifier leurs dépendances et leurs licences**. Les agents et les skills sont distincts du code de jeu.
