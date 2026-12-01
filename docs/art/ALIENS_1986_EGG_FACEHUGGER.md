# Œuf et Facehugger d’Aliens (1986)

Les entrées cinéma `v66-f86-006` et `v66-f86-007` disposaient déjà de références au film. Cette passe identifie les accessoires et les vues à comparer pour le dessin. Les trois fiches de référence rattachent les deux états de l’œuf à `xeno_ovomorph` et la vue dorsale du parasite à `xeno_facehugger`. Elles donnent les numéros de lots, les pages imprimées et les figures à comparer. [Registre des sources](../../data/franchise/references/aliens-1986-egg-facehugger-prop-views.json)

| Sujet | Repère anatomique contrôlé | Limite du modèle |
| --- | --- | --- |
| Œuf fermé | Les deux coutures du sommet se rejoignent en croix. Les quatre lèvres restent jointes sur une enveloppe brune, ovoïde et veinée. | La plage sombre du flanc rappelle l’usure du spécimen photographié au lot 19. Sa présence sur tous les œufs de la chambre reste indéterminée. |
| Œuf ouvert | Les quatre lèvres se séparent et laissent voir une cavité sombre. Les faces internes charnues sont visibles sur l’accessoire articulé du lot 417. | L’accessoire fermé et l’accessoire articulé sont deux pièces de tournage. Leur représentation comme deux poses d’une même coquille requiert un recalage de la base au sol. |
| Facehugger dorsal | Les huit extrémités digitales sont discernables, ainsi que les deux sacs latéraux et la longue queue annelée. La partie antérieure est orientée vers le haut du cadre de travail. | L’image représente une pose au sol. La rotation en jeu conserve cette pose. Une course articulée, un saut et des vues latérales demandent des dessins supplémentaires. |

La photographie du Facehugger du lot 418 est prise sur un présentoir. La grille et les coulures de ce présentoir restent hors de la silhouette jouable. Pour l’œuf, la galerie NECA donne des vues complémentaires de l’ouverture avec un éclairage vert et violet propre aux photos de la réplique. Les dessins du prototype utilisent une lumière neutre.

La caméra plongeante du jeu impose une reconstruction. Les accessoires documentent l’anatomie et les poses extrêmes. Ils ne fixent ni une trajectoire d’ouverture ni une durée de télégraphe. Les illustrations restent candidates à l’approbation artistique 1:1.

## Contrôle des dessins du prototype

La pose ouverte a été comparée au lot 417. On distingue quatre lèvres autour de la cavité vide. Entre l’œuf fermé et l’œuf entrouvert, le centre rouge sombre apparaît alors que la nervure centrale et la tache brune du flanc restent en place. La troisième pose rend l’ouverture lisible à l’échelle du jeu. Le Facehugger est un sprite autonome, avec un pivot placé dans le thorax entre les implantations des membres. Les traces du présentoir sont absentes du dessin.

Les quatre exports utilisent des cellules RGBA de 512 × 512 px. L’œuf est affiché dans une cellule de 42 unités avec un pivot commun à `(256, 461)` dans les PNG. Le Facehugger utilise 30 unités avec son pivot à `(256, 184)`. À l’échelle nominale, le contour fermé occupe environ 25 × 33 px et celui du Facehugger environ 19 × 26 px. Le dernier pixel visible de la base se trouve sur la ligne 461 dans les trois PNG de l’œuf (seuil alpha supérieur à 7/255). Le nombre de doigts se contrôle sur le master, la queue et les sacs latéraux sur la vue de jeu.
