# 31 — Animation, caméra et production visuelle

**Statut :** complété en v1.42 (12 décembre 2026) à partir du code v1.41. Les colonnes « État réel » décrivent ce qui existe dans `prototype/` ; les colonnes « Cible » restent des intentions, non réalisées. Aucun élément n'est certifié par playtest ni par revue visuelle.

Chapitres de rattachement : [03 — Direction artistique](03_ART_AUDIO.md) et [12 — Pipeline visuel](12_PIPELINE_VISUEL_1_1.md).

## 1. Sprites

| Sujet | État réel v1.41 | Cible |
| --- | --- | --- |
| Fichiers | 753 PNG et 104 WebP dans `assets/` et `masters/` ; sources de travail dans `masters/` | Un sprite transparent par pose et par direction ; atlas dérivés pour l'exécution seulement |
| Directions | Marine : rig en calques dessiné en vue est (jambes par pas de marche, torse par arme). Guerrier et créatures de film : **une seule vue dessinée, retournée est-ouest** (`warrior.mjs`, `film-creatures.mjs`) | Huit directions, sans miroir quand l'équipement ou l'anatomie est asymétrique |
| Dessins procéduraux | Une part des ennemis, armes et décors est dessinée par code (`*-art.mjs`) | Remplacés par des sprites dessinés, lot par lot |
| Pivots et attaches | Non recensés dans cet audit | Pieds, mains, bouche, arme, queue ; attaches par image si nécessaire |
| Pièces séparées | Projectiles, effets et ombres dessinés à part | Inchangé |

États d'animation visés : attente, marche, course, pas de côté, tir, rechargement, interaction, blessure, chute, mort, capacité, embarquement, extraction. Le prototype n'en couvre qu'une partie, variable selon l'entité.

## 2. Caméra

| Sujet | État réel v1.41 | Cible |
| --- | --- | --- |
| Point de vue | Vue de dessus | Trois quarts à évaluer ; décision non prise |
| Combat | Caméra qui suit le joueur | Anticipation dans la direction de marche |
| Expédition | Caméra par zone (`cameraFor`), carte à zoom borné (1 à 40, 160 en affectation) | Inchangé |
| Occlusion | Aucun toit opaque | Fondu des murs proches ; aucune menace cachée sans indicateur |
| Effets réduits | Réglage « effets réduits » et respect du réglage système | Étendu à tout tremblement et à tout flash |

## 3. Contrôle de fidélité

- Une créature ou un équipement d'une œuvre se compare à des références **autorisées** de cette œuvre et de son édition ([06](06_CANON.md)).
- Points contrôlés : silhouette, proportions, tenue, matériaux, couleurs, détails.
- Deux revues indépendantes sont visées avant le statut `visual-approved`. Aucune n'a eu lieu.
- Un validateur ne certifie jamais une ressemblance. Aucun sprite n'est déclaré fidèle à ce jour.
- Une création originale porte le code ORI et ne copie pas un dessin existant.

## 4. Tests attendus

Transitions entre états, bords alpha, tremblement d'un pixel entre deux images, échelle commune entre entités, accord entre le dessin et la collision.
