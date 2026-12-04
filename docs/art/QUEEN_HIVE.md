# La chambre de la Reine

Les quatre poses de la Reine partagent un modèle paramétrique. La caméra tourne autour du thorax pour obtenir huit directions. En garde et pendant le pas, l’abdomen porte la base de la queue. L’anticipation relève la tête et ramène l’extrémité de la queue. L’attaque abaisse la couronne et projette les poignets vers l’avant. Le sac de ponte est un autre sprite, ce qui permet de rompre le contact lors de la poursuite.

| Élément | Repère de production | Interprétation pour le jeu |
| --- | --- | --- |
| Couronne et face | La maquette sculptée par Shane Mahan montre le relief du crâne, ses renforts latéraux et l’articulation de la mâchoire inférieure. | Les lobes de la couronne, le crâne, les dents et la mâchoire ont des géométries distinctes. Les profondeurs, la projection en plongée et les mouvements sont reconstruits. |
| Corps et locomotion | L’équipe de Stan Winston décrit le grand pantin et ses quatre bras. Les photographies de la miniature montrent l’articulation, la silhouette et les reflets bleus de la finition noire. | Deux bras principaux et deux bras thoraciques sont symétriquement attachés au thorax. Les jambes, les griffes et la queue changent de projection entre les huit caméras. Les poses ne sont pas des relevés photogrammétriques. |
| Chambre et accessoires | Dans la scène du processeur, les œufs bordent le passage et le sac de ponte prolonge le corps de la Reine. | Une illustration de chambre, quatre matériaux répétables, deux états d’œufs, un conduit, une sortie de vapeur et un sac autonome habillent le contrat. Leur placement, la signalétique peinte au sol et les raccords répondent au parcours jouable. |

Sources de production consultées pour la sculpture et les surfaces. [Sculpture de la tête, avec Shane Mahan](https://www.stanwinstonschool.com/blog/aliens-behind-the-scenes-sculpting-alien-queen) · [Tournage avec Stan Winston Studio](https://www.stanwinstonschool.com/blog/aliens-30th-anniversary) · [Photographies de la miniature de production](https://propstore.com/product/aliens-1986/xenomorph-queen-model-miniature-puppet/)

## Masters et exports

Le [registre](../../data/queen-hive.v117.json) donne les chemins, dimensions, pivots, empreintes et sources de chaque PNG. Les prises de vue suivent l’ordre est, sud-est, sud, sud-ouest, ouest, nord-ouest, nord et nord-est. L’image sans suffixe indique l’est. Chaque PNG de personnage garde une toile de 512 × 512 px, avec le thorax au point normalisé (0,5, 0,5). Les œufs ouverts et fermés partagent un point de contact au sol.

Pour régénérer les vues et les exports depuis la racine du projet, avec Blender et Pillow installés :

```sh
blender -b -P masters/queen-hive/render_queen.py -- /tmp/queen-views
python3 masters/queen-hive/export.py /tmp/queen-views
python3 scripts/validate_hatchery_art.py
```

Les quatre masters matriciels originaux sont conservés en WebP haute définition. L’illustration cadre la Reine à droite, au-dessus des œufs, avec de l’espace à gauche pour le texte vivant. La planche de surfaces rassemble résine, caillebotis, dalle et nid. La planche des accessoires rassemble les deux états des œufs, le conduit et la vapeur. Le quatrième master isole le sac de ponte. Aucun photogramme du film n’entre dans les exports du jeu.

La comparaison de silhouette porte sur les vues de production disponibles. Le dessous de la couronne, les trajectoires articulaires, la pièce entière et son échelle restent des reconstitutions artistiques. Une revue plan par plan et des poses intermédiaires supplémentaires restent nécessaires pour valider la cible 1:1.
