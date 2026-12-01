# Marche et bond du Facehugger d’*Aliens* (1986)

Le Facehugger du laboratoire peut se déplacer au sol puis bondir. L’équipe d’effets spéciaux décrit une créature à huit doigts, capable de se remettre en mouvement après une attaque. L’accessoire du lot 418 documente la vue dorsale de référence. Les quatre poses ci-dessous traduisent ces mouvements dans la caméra du jeu. Le [relevé des vues d’atelier](../../data/franchise/references/facehugger-locomotion-konami-loader-v107.json) précise les mouvements et les angles observés. [Commentaire de l’équipe d’effets](https://www.stanwinstonschool.com/blog/aliens-30th-anniversary) · [Accessoire original, Hollywood Auction 62, p. 171](https://profilesinhistory.com/wp-content/uploads/2013/12/62S-final.pdf#page=173)

| Pose | Ce qui change à l’écran | Contrôle de silhouette |
| --- | --- | --- |
| Marche A | Les doigts avant gauches s’avancent et la queue accompagne le pas vers la droite. | Quatre extrémités par côté, avec un espace entre les deux doigts arrière droits. |
| Marche B | Les doigts avant droits avancent à leur tour. La pointe de la queue revient derrière le corps. | Les deux sacs gardent leur largeur et les doigts restent distincts sur le master. |
| Armement | Les doigts se replient à côté du thorax et la queue revient sous les sacs. | La compacité de la silhouette annonce le départ du bond. |
| Bond | Les doigts en éventail encadrent le thorax et la queue se déploie dans le sens opposé. | Le bout de la queue reste présent dans le PNG. Le registre consigne la compensation d’échelle appliquée à cette pose. |

Les quatre PNG ont un canal alpha et une cellule de 512 × 512 px. Les sprites partagent un pivot au thorax à (256, 184) px. L’écartement extérieur des deux sacs a servi de repère pour caler l’échelle. La queue tendue du bond occupe presque toute la hauteur du fichier. Son facteur de dessin de 1,19 restitue la largeur du corps en jeu. Le disque de collision reste celui du Facehugger.

Le master permet de compter les huit doigts. À la taille du jeu, on lit surtout le changement entre le corps ramassé et les membres déployés. Le prototype tourne les poses dorsales pour suivre le déplacement. Les autres vues dessinées, l’articulation indépendante de la queue et la comparaison image par image du mouvement avec le film restent ouvertes. [Registre des exports](../../data/facehugger-motion.v107.json)
