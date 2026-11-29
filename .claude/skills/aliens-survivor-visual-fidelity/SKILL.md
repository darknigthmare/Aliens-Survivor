---
name: aliens-survivor-visual-fidelity
description: Contrôler fidélité 1:1 des références Alien, 8 directions, animations, sprites HD, projectiles et pièces détachées.
---
# Fidelity gate
1. Lire docs/bible/03_ART_AUDIO.md et docs/bible/06_CANON.md, puis sélectionner une **référence primaire précise et licite** par variante.
2. Construire tableau : source/plan, vue, silhouette, costume, accessoires, matériaux, taille relative, degré de certitude. Distinguer reconstitution 3/4 du photogramme.
3. Produire turnaround 8 directions et test d'échelle. Un sprite générique ou une seule pose ne suffit pas.
4. Découper armes, chargeurs, flash, projectiles, queues, membres, effets et attaches qui ont besoin de bouger indépendamment.
5. Par personnage : idle/move/aim/fire/reload/hit/down/death/interact; par ennemi : idle/move/attack/death/FX avec comportements particuliers.
6. Vérifier les frames avec pivots/pieds, alpha, armes non inversées, collisions, matériaux, animations cohérentes et rendu en jeu.
7. Attribuer MISSING, REF_GATHERED, BLOCKOUT, DRAWN, REVIEWED, APPROVED, INTEGRATED ou VERIFIED_IN_GAME; seul le dernier clôt la tâche.
8. Ne pas republier captures/sprites/sons protégés; générations IA restent des brouillons jusqu'à audit.
Sortie : matrice 1:1, éléments vérifiés, écarts et tests in-game.
