# 218 — Niveaux garnis : engins, mobilier et traces (V1.81)

Statut : **INTEGRATED**, testé, vu en captures dans 15 quartiers, pas encore jugé par une personne. Aucun appel payant, aucune image générée.

## Constat

Dans la colonie, seuls les blocs de vie avaient du mobilier, tiré au hasard : une couchette pouvait se trouver dans l'armurerie. L'extérieur, le processeur et la ruche n'avaient aucun meuble, et les obstacles étaient des blocs de mur unis.

## Ce qui change

- **Obstacles devenus objets** : conteneurs, caisses, citernes, porteurs à chenilles, turbines, échangeurs, cuves, armoires électriques, rochers, blocs taillés, colonnes de résine. Ils étaient déjà pleins : couverts, tirs et trajets restent les mêmes.
- **Pièces cohérentes** : 14 usages (contrôle, armurerie, infirmerie, laboratoire, dortoir, cantine, sanitaires, loisirs, atelier, stockage, bureau, hypersommeil, cellule, pilotage). Chaque pièce n'a que son mobilier. Une pièce nommée par le plan reçoit l'usage de son nom.
- **Pied des murs** : barils, tuyaux, extincteurs, compresseurs ; cocons et œufs figés dans la ruche ; urnes et consoles de pierre chez les Ingénieurs ; éboulis dans la roche ; membrures dans l'épave.
- **Traces au sol** : câbles, papiers, huile, douilles, brûlures d'acide, grilles, marquages, ornières, fissures.
- **Six ambiances de couleur** : colonie, cargo, usine, laboratoire, militaire, expédition.

Portée : les Survies et les cartes fermées à quartiers, soit la colonie, le Derelict, le Nostromo, Fiorina, l'Auriga, LV-223, la Planète 4, Renaissance et le Sulaco. Pour la colonie : environ 100 volumes, 550 meubles et 160 traces par partie, contre 185 meubles avant.

## Règles

- Dessin seul, déduit du plan et de la graine. Grille, collisions, sauvegardes et tirages sont inchangés.
- Le mobilier dépasse du mur de 22 px au plus et ne bloque pas.
- Rien sur une porte, un sas, une bouche, un casier, une commande, le départ ou l'extraction.
- Un quartier fermé ne montre pas son mobilier.

## Fidélité

Tracés originaux (**ORI**). Les ambiances s'inspirent des lieux des films ; aucun décor n'est reproduit et rien n'a été comparé image par image. Les œufs et cocons dessinés sont du décor, pas des ennemis.

## Limites

- Le mobilier se traverse. Le centre des grandes pièces reste donc dégagé, sauf traces et tapis.
- Non couverts : l'ancien plan (`&plan=ancien`, défi quotidien), les Opérations et l'expédition en monde ouvert, qui ont leur propre décor.
- Coût mesuré, navigateur logiciel, caméra en mouvement : 3,1 ms pour 200 objets visibles. Caméra fixe : nul, le terrain est en cache.

Code : `prototype/garniture-v181.mjs` ; tests : `prototype/garniture-v181.test.mjs`.
