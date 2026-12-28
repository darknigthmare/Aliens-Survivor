# 04 — Architecture technique et contrats de données

**État actuel :** le prototype utilise des modules JavaScript natifs dans `prototype/`, avec deux simulations et un rendu Canvas 2D. Le menu est dans [accueil.mjs](../../prototype/accueil.mjs), la Survie dans [core.mjs](../../prototype/core.mjs) et [view.mjs](../../prototype/view.mjs), les expéditions dans [world-engine.mjs](../../prototype/world-engine.mjs), [world-view.mjs](../../prototype/world-view.mjs) et [world-render.mjs](../../prototype/world-render.mjs). TypeScript, Vite et PixiJS ne sont pas des dépendances de ce prototype.

## Rendu implémenté

- Les contextes de jeu sont des `CanvasRenderingContext2D`. Les sprites et atlas PNG/WebP sont des images déjà éclairées. Le cache du terrain, les références d’images bornées et les surfaces réutilisées réduisent le travail CPU ; ils ne constituent pas du GPU instancing.
- Les maîtres Blender utilisent Cycles, les entrées de couleur des matériaux Principled et une transformation AgX avant export. Les éclairages, l’auto-ombrage et les matériaux sont incorporés aux pixels. Une entrée `Base Color` n’est pas une preuve de carte d’albédo séparée physiquement calibrée.
- La lumière en jeu utilise des formes projetées, de l’occlusion 2D contre les murs, des halos et une brume composée. Il n’existe ni depth buffer de scène 3D, ni shadow map, ni volume atmosphérique Rayleigh/Mie dans ce pipeline.
- `as-reduced-fx`, la préférence système de réduction du mouvement et les réglages de résolution allégée restent les contrôles de coût et de confort. Les télégraphies de combat gardent leur priorité.
- Les sauvegardes retiennent les états de simulation. Les événements visuels transitoires utilisent des tables faibles, avec limites de durée et de nombre ; ils ne sont pas rejoués depuis une ancienne sauvegarde.

## Architecture candidate historique

Les propositions suivantes restent des pistes distinctes. Elles ne décrivent pas les packages installés ni le rendu actuel.

- PC/navigateur : **TypeScript + Vite**, rendu **Canvas/WebGL 2D via PixiJS ou moteur équivalent à valider**. Pas de dépendance imposée avant spike technique.
- Simulation à pas fixe (60 ticks/s visés), rendu interpolé; accumulation de delta bornée. Entrées clavier/manette/tactile abstraites.
- Partition en systèmes : player controller, collision broadphase, ennemis, directeur de vagues, armes/skill tree, projectiles, statut/acide, spatial map, déblocage, UI, VFX/SFX, sauvegardes, métriques/QA.
- Pooling pour projectiles/FX et spatial hash/quadtree pour collisions; rendu instancié ou batch; tri en profondeur selon pied/anchor.
- Composition data-driven : registres JSON, IDs stables, référence d'asset, évolution, tag de continuité, traduction, état de production.

## Arborescence cible historique (proposition)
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
- `continuity` = F79 | F86 | F92 | F97 | P12 | C17 | F24 | EXT | ORI ; classification informative pas une déclaration juridique de canon.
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

## Contrôles de production

Les tests `prototype/*.test.mjs`, les validateurs `scripts/validate*.py`, les parcours navigateur et les registres de version consignent les contrôles effectivement exécutés. La liste ci-dessous définit les familles de contrôle ; elle ne certifie pas tous les contenus ni tous les appareils.

1. Lint/types + validation JSON/schemas + IDs uniques.
2. Tests simulation : 60 vs 30 FPS, seed identique, limites de densité, évolution valide, boss non softlock, projectiles/dégâts/collisions.
3. Tests visuels : export alpha, taille/anchor, comparateur image et inspection humaine des silhouettes 8 directions.
4. Test UX : première run, gamepad, tactile, options accessibilité, extraction, relance/sauvegarde, déblocage.
5. Test licensing : pas de médias protégés, secrets, matériel non redistribuable; répertoire asset manifest.
6. Releases : build, QA navigateur, smoke test, parcours manuel; préciser outils réellement disponibles.

## Migration d'idées d'autres jeux
Réutiliser connaissances et conventions depuis Aliens: Tantalus Frontier et Yautja — La Longue Chasse; **ne pas importer de moteur, scripts de build, composants React ou gameplay source sans vérifier leurs dépendances et leurs licences**. Les agents et les skills sont distincts du code de jeu.
