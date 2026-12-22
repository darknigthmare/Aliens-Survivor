# 210 — Liquides ombrés par pixel (v1.73)

Demande du propriétaire (22 décembre 2026) : porter les liquides à un niveau « AAA next gen pro ».

Cadre inchangé (chapitre 209) : Canvas 2D, sans WebGL ni image payante. Il n'y a **pas** de simulation de fluide ni de réfraction 3D. Ce chapitre décrit un ombrage 2D par pixel, en **dessin seul** : collisions, dégâts, rayons et sauvegardes ne changent pas. Création ORIGINALE, valeurs PROVISOIRES.

## Défauts constatés

- La mer de Fiorina 161 et le lac de Planète 4 étaient des rectangles unis. Un mur de collision posé au même endroit et une seconde passe de props les repeignaient.
- Le pont inondé de l'Auriga et les bassins de l'avant-poste étaient des textures fixes.
- Les flaques d'acide de terrain étaient des disques verts (BLOCKOUT).
- Les flaques de pluie de Hadley étaient de simples ellipses claires.
- Les quatre dessins de l'acide des cracheurs s'enchaînaient par sauts.

## Eau étendue — `prototype/liquides-v173.mjs`

Chaque point de la surface est calculé à partir de deux tuiles périodiques, l'une de houle, l'autre de caustiques :

1. **Houle** : deux trains d'ondes qui se croisent, orientés par le vent de la météo.
2. **Profondeur** : la couleur et l'opacité suivent la distance à la rive. Au bord, on voit le sol.
3. **Lumière** : reflet du ciel selon la pente, éclats du soleil, caustiques en eau peu profonde.
4. **Rive** : ligne d'eau irrégulière, ressac lent, écume et sol mouillé.
5. **Météo** : le ciel couvert ternit l'eau, l'éclair s'y reflète, la pluie y fait des ronds.

| Type | Où |
|---|---|
| mer | côte de Fiorina 161 |
| lac | vallée de Planète 4 |
| inondation | cuisines de l'Auriga |
| ruissellement, réfrigérant | bassins de l'avant-poste et des Survies de film sans quartiers |

Dans les bassins et sur l'Auriga, le joueur et les créatures laissent un sillage.

La ligne d'eau recule à l'intérieur de l'obstacle. Le joueur bute donc sur du sol mouillé avant l'eau, jamais sur du sol sec visible.

## Nappes

Boucles de 32 images construites à la demande, trois silhouettes par type, fondues entre elles.

- **Acide** (Survies et campagne) : nappe épaisse à bulles, qui s'étale en 0,4 s et fume. Le cercle fin garde le rayon exact de danger.
- **Acide des cracheurs** : l'illustration existante est gardée. Ses quatre poses sont fondues, avec des fumerolles.
- **Flaques de pluie** (Hadley) : ménisque et reflet du ciel, plus visibles sous la pluie.
- **Métal en fusion** : creuset de la fonderie de Fiorina, plaques sombres et fissures incandescentes.
- **Gerbe** : gouttes à chaque impact de tir en campagne.

Réduction des effets active : eau et creuset figés, ni ronds de pluie ni sillages. Les fumerolles et la boucle de l'acide suivent l'horloge de jeu et restent animées. Sans toile hors écran, chaque appel garde le dessin d'avant.

## Coût

- Un point calculé pour 3 px d'écran, 60 000 points au plus par vue, marges comprises en plus.
- Chaque surface est calculée par tiers sur trois images, et ancrée au monde (par quarts depuis la v1.74, chapitre 211).
- Mesure du 22 décembre, Chromium **sans GPU**, 1280 × 720, joueur immobile :

| | Mer | Lac | Auriga |
|---|---|---|---|
| Calcul de l'eau par image (médiane) | 2,4 ms | 3,0 ms | 2,5 ms |
| Scène complète, côté JS (médiane) | 4,2 ms | 4,7 ms | 2,8 ms |
| Durée d'image, médiane | 16,7 ms | 16,7 ms | 16,7 ms |
| Durée d'image, 95e centile | 33,4 ms | 33,4 ms | 33,4 ms |

Sans l'eau, le 95e centile est à 16,8 ms : il reste donc des images sautées sur une machine sans GPU. Aucune mesure sur matériel réel.

## Vérifications

- `prototype/liquides-v173.test.mjs` : tuiles sans couture, distance à la rive, opacité, déterminisme, reflet de l'éclair, nappes inscrites dans le rayon de danger, boucle refermée, murs d'eau démasqués, repli sans toile.
- Vu en captures fixes : mer, lac, Auriga, bassins de l'avant-poste, acide en Survie et en campagne, creuset, flaques de Hadley, sillage du nageur de l'Auriga, gerbe d'impact (horloge figée).
- **Non vu :** le mouvement en continu, l'éclair sur l'eau, les bassins des Survies de film.

## Reste à faire

- Mesurer sur un vrai GPU et un mobile ; passer l'ombrage dans un Web Worker si besoin.
- Sol de basalte de Fiorina : motif en rosace trop visible à côté de la nouvelle mer.
- Surface des puits de l'Auriga et des cuves, encore peinte dans leurs images.
