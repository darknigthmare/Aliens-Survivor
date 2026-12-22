# 209 — Météo, éclairage en lumens, LOD et streaming (v1.72)

Demande du propriétaire (22 décembre 2026) : améliorer ce qui peut l'être vers un rendu « AAA next gen » (ciel, météo réaliste, nuages volumétriques cohérents, lumière de type Lumen, streaming, LOD).

## Cadre retenu

Le prototype dessine en Canvas 2D, vu de dessus ou en oblique haute. Il n'a ni moteur 3D ni WebGL. Un ciel visible, des nuages volumétriques en rayons et l'illumination globale de Lumen n'existent donc pas ici.

Le propriétaire a choisi :
- de rester en Canvas 2D, sans migration WebGL ;
- de faire les quatre équivalents 2D proposés : météo et ciel cohérents, éclairage en lumens, LOD des sprites, streaming des zones.

Ce chapitre ne prétend pas à un rendu « next gen ». Il décrit des équivalents 2D mesurables. Tout est **dessin seul** : aucun état de partie, aucune sauvegarde, aucun tirage du moteur. Valeurs PROVISOIRES. Climats : interprétations ORIGINALES par lieu, sans scène de film reproduite.

## Météo et ciel cohérents — `prototype/meteo-v172.mjs`

Un seul état par monde pilote tout l'extérieur de campagne :
- couverture nuageuse ;
- pluie et orage ;
- vent (vitesse et cap) ;
- brume teintée et particules.

**Cohérence.** Le même vecteur de vent pousse les ombres de nuages, la pluie, la poussière et la cendre. La dérive est l'intégrale exacte du vent : elle ne saute pas quand une rafale arrive ni quand l'horloge est déjà élevée.

**Hadley** garde son ciel v1.55 (`hadleyWeather`) : la couverture et la pluie en sont dérivées, et sa pluie et sa brume existantes ne sont pas dessinées deux fois.

| Monde | Climat (ORI) | Particules |
|---|---|---|
| Hadley (et horde) | orage, pluie battante, vent fort | pluie (existante) |
| Fiorina 161 | couvert froid, bruine | pluie fine |
| Planète 4 | fronts orageux | pluie |
| LV-223 | tempête de silice, quelques éclairs secs | poussière |
| Après (Hadley en ruine) | ciel bas, retombées | cendre |
| autres | presque clair | aucune |

**Ombres de nuages au sol.**
- Bruit fractal à 4 octaves, en coordonnées monde, poussé par le vent.
- Calculé sur une grille de 48 × 32 points, étirée avec lissage : le bord est flou, comme une ombre portée.
- Taches de 20 à 70 m, plusieurs par écran. La lisibilité passe avant l'échelle réelle.

**Ciel couvert.** La lumière baisse avec la couverture et l'orage, sous un voile teinté par le climat.

**Éclairs.**
- Au plus un par fenêtre de 6 s : double impulsion amortie, voile d'au plus 0,28.
- Moins de 3 éclats par seconde.
- Aucun éclair quand l'option de réduction des effets est active (photosensibilité), et l'horloge météo est alors figée.

## Éclairage en lumens — `prototype/lumiere-v172.mjs`

Une carte de lumière remplace le disque dur des zones éteintes de campagne.

**Calcul.**
1. On pose une couche d'obscurité ambiante.
2. Chaque source en retire selon son éclairement physique E = lumens / (4π d²), en lux.
3. Le retrait suit 1 − exp(−E / E0) : il sature sans bord net.
4. La portée d'une source est la distance où E tombe à 0,08 lux.

**Occlusion.** Les murs bloquent la lumière. Un polygone de visibilité est calculé par 72 rayons sur une grille d'occupation de la zone (cellules de 0,5 m, en cache par zone). Les lampes ne traversent plus les cloisons.

**Coût.** La carte est calculée au quart de la résolution, puis étirée : la lumière est douce par nature. Les sources colorées ajoutent une teinte légère par addition.

| Source | Lumens (PROVISOIRE) | Teinte |
|---|---|---|
| Lampe d'épaule, halo | 600 | aucune |
| Lampe d'épaule, faisceau (±29°, suit le cap) | 2 400 | chaude |
| Console, terminal | 120 | vert, ambre |
| Balise | 260 | rouge |
| Groupe électrogène | 320 | ambre |
| Four (fonderie) | 1 800 | orange |
| Tableau de quartier sous tension | 500 | vert |
| Cuve | 40 | bleu |

**Où.**
- Zones éteintes : la même ombre qu'avant (0,72). À l'ancien rayon de 7,2 m, le halo retire encore plus de 60 % de l'ombre : la lisibilité est gardée.
- Intérieurs sous tension : une pénombre de 0,3 (PROVISOIRE) fait ressortir les sources.
- Sans toile hors écran, on revient à l'ancien disque.

**Hors champ.** Les Survies (`view.mjs`, voile `dessinerVoile`) gardent leur disque. Elles comptent en pixels et ont un plafond de lignes de raccord. Prochaine étape possible.

## LOD des sprites — `prototype/lod-v172.mjs`

Une chaîne de mipmaps 64, 128 et 256 px, construite une fois par image. Elle procède par réductions de moitié successives en filtrage haute qualité, sans réduction supérieure à ×2.

À chaque dessin, on prend le plus petit niveau au moins aussi large que l'affichage en pixels réels (échelle du contexte comprise). Au-delà de 256 px, on garde l'original.

Remplace la trame unique de 256 px des sprites individuels (v1.45). Branché sur :
- les sprites individuels ;
- le guerrier (et sa pose suivante fondue) ;
- les silhouettes KESTREL ;
- les props et portes v1.70/v1.71 ;
- les variantes de props de campagne.

`prototype/film-creatures.mjs` garde sa propre trame : le fichier est figé par empreinte.

## Streaming des zones — `prototype/streaming-v172.mjs`

À chaque changement de zone de campagne :
1. Les zones sont classées par nombre de portails depuis la zone courante.
2. Les images de la zone et de ses voisines à un portail sont décodées à l'avance (`Image.decode`) : sols, murs, props, variantes du monde, plaques de décor. On évite ainsi la saccade du premier dessin en passant une porte.
3. Les niveaux de détail des images qui ne servent qu'à des zones plus lointaines sont libérés.
4. Un décodage en échec sera retenté.

**Limite assumée.** Les images d'un monde restent chargées. Le préchargement du lot est nécessaire au build autonome. Seuls le décodage et les caches dérivés sont pilotés. Le chargement paresseux reste à faire si le poids d'un monde dépasse le budget mémoire.

## Vérifications

- Tests unitaires :
  - `prototype/lumiere-v172.test.mjs` : loi en 1/d², portée, mur opaque, cône du faisceau ;
  - `prototype/meteo-v172.test.mjs` : dérive continue, éclairs bornés et absents en mode réduit, bruit borné ;
  - `prototype/lod-v172.test.mjs` : choix du niveau, réductions par moitiés, cache ;
  - `prototype/streaming-v172.test.mjs` : distances, décodage des voisines, libération, nouvel essai.
- Constat en navigateur (Chromium sans tête, captures de session) :
  - la fonderie de Fiorina éteinte : le four éclaire sa salle, la lumière s'arrête aux murs ;
  - la salle des machines du Nostromo : faisceau dans le couloir ;
  - Sévastopol sous tension : pénombre et faisceau ;
  - Hadley bloc A ;
  - pluie et ombres de nuages sur Planète 4, bruine à Fiorina, poussière sur LV-223 ;
  - un éclair sur Planète 4, horloge figée sur l'instant de l'éclat.
- **Non vu :** un éclair en mouvement, la cendre de « Après », le gain de mémoire du streaming, les images par seconde avant et après sur une machine réelle.

## Reste à faire

- La carte de lumière dans les Survies.
- Le tonnerre synchronisé aux éclairs (`weather-audio-v155.mjs`).
- Le sol mouillé hors Hadley.
- Une mesure des images par seconde sur matériel réel.
- Le chargement paresseux par monde.
