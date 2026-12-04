# Faune originale de KESTREL-9

Les vingt rôles jouables de l'avant-poste possèdent chacun un master illustré distinct. Les silhouettes reprennent les traits différenciants de leur fiche de conception. L'ouvrier porte ses citernes sur le dos et utilise ses doigts en peigne. Le rempart présente une tête aplatie et des carapaces chargées de laitier. Chaque petit du groupe apparaît comme un animal individuel avec ses propres pattes et sa propre queue.

[Planche des vingt rôles et captures du hangar](KESTREL_V118.webp) · [Descriptions anatomiques et commandes de production](../../data/kestrel-sprite-production-v89.json) · [Registre des PNG, empreintes et masters](../../data/kestrel-roles-art.v118.json)

| Rôle du secteur | Détail à suivre en jeu |
| --- | --- |
| Rôdeur de conduit | Dôme bas et doigts allongés. Il se ramasse avant la sortie de grille. |
| Ouvrier de résine | Thorax élargi, citernes lombaires et avant-bras épais pour le dépôt. |
| Coureur de saumure | Cage étroite, doigts crochus et longue queue en quille. |
| Garde des cendres | Plaques dorsales encrassées et avant-bras marqués par la chaleur. |
| Juvénile de tunnel | Coiffe crânienne courte, petites épaules renforcées et membres antérieurs compacts. |
| Grimpeur d'échafaudage | Poignets allongés et orteils en crochets. La queue équilibre la chute. |
| Rempart de laitier | Couches de carapace, tête plate et articulations marquées. |
| Groupe de petites proies | Juvéniles séparés. La miniature suit chaque collision individuelle du groupe. |
| Embusqué corrosif | Sacs thoraciques segmentés derrière les côtes, cou court et puissante base de queue. |
| Rôdeur des refroidisseurs | Crâne nervuré, stries de condensation et longs avant-bras. Le banc de vapeur réduit son opacité. |
| Grimpeur du rail | Pieds d'accroche, plaques d'épaules et queue mince portant la charge. |
| Écumeur d'égout | Ventre aplati et larges coussinets pour l'appui au bord de l'eau. |
| Chasseur de pression | Arrière-train puissant, renforts au cou et queue d'appui au départ de charge. |
| Guetteur de gaines | Côtes repliées, omoplates articulées et crête étroite pour les gaines. |
| Warrior des bassins | Tibias élargis, ventre plaqué et queue large de balayage. |
| Éclaireur des machines | Crête mince et épaules légères marquées de suie. |
| Gardien de chambre | Collerette sous le crâne, avant-bras de garde asymétriques, quille dorsale. |
| Intrus de soute | Longues griffes pour le treuillage au sas et cage thoracique resserrée. |
| Coureur de fret | Gabarit de sprinteur, longue queue et rayures d'abrasion le long du corps. |
| Sentinelle du nid | Larges plaques d'avant-bras et colonne dorsale renforcée. La posture de garde se déclenche près d'un œuf. |

## Animation et intégration

Les deux poses montrent la locomotion et la préparation de l'action du rôle. Les exports distinguent le profil, le trois-quarts arrière et le trois-quarts avant. Les directions opposées utilisent la réflexion et les axes verticaux emploient le trois-quarts le plus proche. Un bossage de surface ou un avant-bras asymétrique peut donc apparaître inversé à l'ouest. Les dessins complets des angles opposés et des axes nord et sud restent à réaliser.

Le moteur affiche la pose d'action d'après les états de la simulation. Une direction de charge ou de tir fixée au départ reste prioritaire jusqu'à la résolution. L'approche normale suit le déplacement d'écran observé et la petite oscillation suit la distance parcourue. Les avertissements géométriques, les traits de visée, l'opacité de dissimulation et les impacts restent calculés séparément. Le rayon de collision détermine l'échelle. Chaque PNG partage une cellule de 384 × 288 pixels et un point d'ancrage au sol sous le thorax.

Les quatre captures de la planche utilisent des rencontres de contrôle restaurées dans le hangar pour montrer les tailles relatives. Les fiches de production v0.89 et les inventaires antérieurs décrivent leur état historique. Les 120 exports du présent lot se reproduisent avec `python masters/kestrel-roles/export.py` et Pillow. Les cycles de marche détaillés, les impacts, les morts et les membres mobiles détachés restent à produire. Ces variantes appartiennent à la conception originale du jeu.
