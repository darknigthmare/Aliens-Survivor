# Guerrier d’*Aliens* (1986) — v1.10

Le prototype affiche le Guerrier de Hadley’s Hope dans huit directions. Son crâne s’allonge vers l’arrière. Les nervures commencent derrière le front et rejoignent les conduits temporaux. Quatre tuyères entourent la saillie centrale du dos. Trente-deux anneaux articulent la queue du modèle. Le crâne et ses reliefs ont été contrôlés sur les photographies de l’accessoire de tournage, le dos et la queue sur les éléments de costume photographiés séparément. [Registre des vues](../../data/franchise/references/aliens-1986-warrior-multiview-v110.json) · [Tête d’effets spéciaux, lot 22, p. 12 du PDF](https://content.propstore.com/auction/la2018/pdf/EMLA2018_2.pdf#page=12)

| Séquence | Intention de lecture |
| --- | --- |
| `prowl_a` | Le pied du flanc droit se pose en avant tandis que le bras du même côté repart en arrière. |
| `prowl_b` | Un pied quitte le sol, les jambes passent sous le bassin et le buste s’abaisse. |
| `prowl_c` | Les bras et les jambes inversent leurs appuis. |
| `claw_ready` | Le bras droit remonte près du crâne, les genoux fléchissent et la queue se relève. |
| `claw_strike` | Le bras droit traverse la projection du visage, vers l’avant, et la queue redescend. |

Chaque pose dispose de huit rendus orthographiques indépendants. Les azimuts s’espacent de 45° avec un décalage de 6° pour séparer les membres en profil. La caméra regarde le modèle en plongée de 12°. Les cinq poses de jeu et leur cadence adaptent la créature à une rencontre lisible en vue oblique. La démarche complète, la matière et les proportions restent à confronter au costume et aux plans du film. [Chapitre de la bible](../bible/143_GUERRIER_ALIENS_1986_VUES_V110.md)

Les 40 maîtres en RGBA mesurent 1 024 × 1 024 px. Les 40 images de jeu en 512 × 512 utilisent la même empreinte au sol, centrée sur le point (256, 430) du canevas. Les empreintes SHA-256, les boîtes visibles et les chemins des images figurent dans le [registre d’animation](../../data/warrior-motion.v110.json).

## Reproduire le modèle et les rendus

Le fichier Python contient les sections du corps, les poses, les matériaux, l’éclairage et les caméras. Blender 4.3.2 génère les cinq positions depuis cette géométrie commune. Dans les sources téléchargeables, `masters/warrior_1986.blend` permet d’ouvrir les poses sous forme de cinq scènes éditables et de choisir l’une des huit caméras.

```sh
blender -b -P masters/warrior_1986_model.py -- /chemin/vers/les/rendus
blender -b -P masters/warrior_1986_model.py -- /chemin/vers/les/rendus blend
```

Les sorties visuelles proviennent du modèle sculpté pour le jeu. Les photographies de référence sont consultables dans leurs galeries d’origine.
