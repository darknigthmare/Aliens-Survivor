---
name: aliens-survivor-gameplay
description: Concevoir armes, skills, hordes, directeur de vagues, classes, boss, XP et extraction du survivor-like Alien.
---
# Gameplay
1. Lire 01_GAMEPLAY, 07_ABILITIES, 02_CONTENT, 04_TECH et données JSON concernées. Ne pas implémenter un clone de code externe.
2. Pour une arme : input data ID, projectile/angle/cadence, sélection auto, impact, FX, CD, rang 1 à 8, passif et évolution unique (non canonique).
3. Pour un ennemi : états, poursuite, coût de vague, seuil de collision, comportement conduits/facehugger/acide, ciblage anti-jank.
4. Pour niveau : architecture, portes, sas, salles de tailles variables, routes, spawns, visibilité, extraction.
5. Tester à 1/100/500 ennemis, 30/60 FPS, deux graines identiques et trois builds.
6. Pas de « boss Reine » sans phases, télégraphies, grande hitbox, mécaniques d'objectif et issue prévue.
7. État coded/tested/verified uniquement après run réel.
Sortie : contrat, tests réellement exécutés, risques performance et reste à faire.
