# V163 — Revue artistique indépendante

**Les trois sources finales sont acceptées comme adaptations documentées des motifs V145.** La comparaison native de trois travées confirme le choix d’assemblage du mur Derelict. Le pilier Engineer reste haut et la niche basse ; aucune hauteur de coupe commune n’est revendiquée.

## Motifs et sources

Le pilier conserve les deux lobes allongés, la séparation centrale et la matière grise rayée du cap V145. Son élévation ajoute des cannelures, quatre anneaux saillants et un pied évasé. La photo de tournage de Rob Sollis `prometheus_set_13.jpg`, inspectée localement, étaye ce vocabulaire matériel. La hauteur, le nombre d’anneaux et leur espacement restent une interpolation artistique.

La niche conserve les trois moulures emboîtées, les petits creux lobés extérieurs et ses deux pieds. L’ouverture reste transparente vers le bas de l’image, sans porte, statue, sol ni remplissage ajouté. Le vide graphique ne modifie pas les collisions et ne prouve pas qu’un passage est praticable.

Le mur Derelict final contient une seule travée, ses côtes latérales, les canaux supérieurs nervurés, les conduits en U et les canaux inférieurs. La première sortie de quatre travées aurait rendu les motifs minuscules dans une baie de 32 px ; elle a été écartée. La géométrie d’une travée a ensuite été conservée pour la correction alpha. Le parent a inspecté la maquette originale de la salle pilote issue de la référence historique Nate D. Sanders ; elle étaye la matière sèche nervurée, pas les dimensions du module de jeu.

Références : https://www.robsollisceramics.co.uk/prometheus-film-set ; https://natedsanders.com/LotDetail.aspx?inventoryid=47791 . Les photos de référence ne sont pas des assets à ajouter au dépôt.

## Projection et échelle

Les trois compositions présentent un parement sud centré, une base horizontale et un dessus visible, sans yaw diagonal évident. Une image générée ne certifie ni un angle de 35°, ni une épaisseur de 8 unités, ni une reconstruction orthographique exacte. Les anciennes images V145 sont déjà des adaptations modulaires. Les nouveaux volumes prolongent leur langage visuel ; ils ne constituent pas une restitution de props de film 1:1.

| Élément | Canevas | Span pixel recommandé | Ancre pixel | drawWidth pour span32 | Hauteur visible au-dessus de l’appui |
|---|---:|---|---|---:|---:|
| Pilier Engineer | 1060×1484 | [183,1403] → [877,1403] | [530,1403] | 48.876081 | 61.325648 px |
| Niche Engineer | 1312×1199 | [76,1104] → [1234,1104] | [655,1104] | 36.255613 | 27.772021 px |
| Mur Derelict | 1024×1536 | [195,1420] → [834,1420] | [514.5,1420] | 51.280125 | 65.552426 px |

Le span du pilier est une ligne peinte continue au seuil alpha32. Pour la niche, les points sont les extrémités d’une **enveloppe latérale extrapolée** à la ligne basse ; ils ne sont pas eux-mêmes des contacts opaques. Les vrais contacts au dernier rang sont x=142…239 et x=1070…1167, y=1104 ; leurs centres donnent un milieu [654.5,1104]. Le choix [655,1104] ne décale ce milieu que de 0.5 pixel source. L’enveloppe conserve une largeur de baie régulière.

Le span Derelict est un **span d’assemblage entre les axes des fûts et caps**, prolongé jusqu’à la ligne basse. Il se distingue de l’enveloppe opaque et des centres des pieds courbes [229.5,1415] et [793.5,1415]. La planche native `derelict-joints.png` a été inspectée : le span195→834 raccorde les montants de trois baies ; le span entre pieds amincit trop les hauts et l’enveloppe complète double les côtes. Le clip latéral retire les portions externes au niveau des joints. Il ne faut pas transformer ces repères 2D en mesures physiques 3D.

Les hauteurs du tableau tiennent compte du clip sous la ligne d’appui. Les hauteurs des bounds alpha complets, légèrement supérieures, sont conservées dans le JSON pour éviter toute confusion de mesure.

## Transparence

Aucun pixel alpha≥32 ne touche le canevas des trois sources finales. Des traces faibles subsistent hors de la silhouette utile. Pour les deux Engineer, les pixels non nuls au bord ont un alpha maximal de 1. La sonde de niche [540,720,770,970] contient 57 500 pixels, tous d’alpha 0 ou 1.

Le Derelict final peut présenter un brun diffus dans un aperçu de ses canaux RGB. **Cet aperçu ne représente pas un halo opaque dans le rendu final.** L’alpha mesuré et la composition native sur fond uni confirment un extérieur effectivement transparent à l’échelle inspectée. L’alpha maximal du sujet est 254 ; cela ne constitue pas un fond opaque. Les mesures de régions extérieures figurent dans le JSON.

Aucune retouche ou génération n’a été effectuée par le reviewer. Les fichiers PNG sont utilisés avec leurs octets exacts. La vérification native complète des scènes, de l’atténuation devant le joueur et de la profondeur reste suivie par le propriétaire runtime. Les limites restantes sont une vue sud statique, les autres faces et coins historiques, et la fidélité des élévations interprétée plutôt que certifiée.
