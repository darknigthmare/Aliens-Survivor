# 175 — Matières et sprites de Survie et d’Expéditions

En exploration libre à Hadley, ouvrez **Escouade** avec **R** et appelez les renforts pour comparer leurs équipements. Rejoignez le chantier au Power Loader, puis le bloc A pour observer les passages et les couchettes. Sur la côte de Fiorina, l’eau arrive maintenant à la limite où le déplacement s’arrête. Dans le pont A du Nostromo, les sept caissons suivent l’axe de leur socle.

## Périmètre et provenance

Les identifiants, les cadres et les sources sont inscrits au [registre du prototype](../../data/prototype-v142.json). Le [backlog](14_BACKLOG_EXECUTION.md#suivi-v142) conserve l’état de chaque lot. Le rendu utilise les cartes, les états de mission et les fichiers existants. Cette version ne change ni les collisions ni le format des sauvegardes.

| Lot | Intégration dans le jeu | Preuve et portée |
| --- | --- | --- |
| BL-COH-159 | Atlas ORI de quatre matériaux. La mer, le gravier, les canalisations et le caillebotis utilisent chacun une cellule du [WebP](../../assets/original/expedition/surfaces.webp). Les routes et plateformes reçoivent marquage, drains et balises. | Dix rectangles d’eau sur Fiorina et Planète 4. Les trois décalages de 0,5 m sont corrigés au dessin et sur la carte. Le contour suit l’union des surfaces. Les 48 conduites, 4 rails, 38 éléments de brise-vent et 13 routes ont été exercés dans les deux orientations présentes dans les plans. |
| BL-COH-160 | Les cloisons, sas, seuils et marquages de salle s’alignent sur les plans. Un sas verrouillé montre deux battants et des voyants orange. Les lits pivotent, les postes et les tables se répètent sans étirement. | 84 placements contrôlés. Le cadre des caissons du fichier `pod.png` utilise les 190 premières lignes sur 315. Il écarte les pixels isolés sous le caisson. Le fichier source reste intact. |
| BL-COH-161 | Accessoires ORI sur les calques du Marine, du médecin, de l’éclaireur, de l’ingénieur, du synthétique et du pilote. Silhouettes des habitants, gestes de secours, civière et montée à bord. | 48 vues de rôles, 88 de civils et 48 de gestes. Les 285 424 pixels opaques ou partiellement transparents comparés hors équipement sur les 48 vues de rôles coïncident avec la projection des calques du dépôt. |
| BL-COH-162 | Détails hydrauliques des pinces et du poste du Power Loader, usure et roulage de l’APC, poussée de la navette, rotors de l’escorte, caisson médical et trois charges de chantier. | 64 rendus distincts sous huit angles. La marge transparente minimale est de 37 pixels par cellule de 640 pixels. Les échelles de contrôle varient par ligne. |
| BL-COH-163 | Survie réutilise les textures locales de six secteurs. Les 19 familles d’accessoires ont des détails spécifiques. Deux calques du M577 servent à l’extraction. Les fournitures et les tirs ont des silhouettes distinctes. | Les tests couvrent trois révisions des plans. Les sept captures de jeu et la planche d’atelier concordent octet par octet entre les pages Web et autonomes dans Chromium. |

Les fichiers d’origine du dépôt restent inchangés. La nouvelle texture a été générée pour ce projet, puis encodée en WebP, qualité 92. L’atlas de 1 254 × 1 254 pixels pèse 591 644 octets. Chaque cellule garde une marge interne de cinq pixels. Pour l’eau et le gravier, le moteur raccorde les bords sur une tuile de 512 pixels. Les équipements ajoutés par dessin Canvas et les codes de locaux sont des interprétations originales. Leurs poses rendues ne constituent pas autant de nouveaux PNG sources.

## Contrôles de rendu

Base de comparaison `f3064a8923d8fe35634004b19047671e7ce53219`. Les 18 prises d’Expéditions ont les mêmes coordonnées et la même caméra de 960 × 540 pixels des deux côtés. Les sept prises de Survie utilisent des sauvegardes préparées et mises en pause. L’atelier et les quatre planches de groupe et d’équipement se consultent en taille réelle dans la galerie.

- Dans **Littoral**, la fenêtre de 200 × 112 pixels en (105, 10) passe d’une couleur uniforme à 4 470 couleurs sur la même vue. Le contrôle détecte la réapparition d’un masque de collision opaque.
- Dans **Ruche**, les deux fichiers PNG sont identiques. Ce témoin concerne uniquement cette vue.
- À 320 × 568, 390 × 844, 844 × 390 et 1 440 × 900, le curseur, les commandes avant et après et les agrandissements de la galerie ont été parcourus dans Chromium.
- Le contrôle des cinq pages autonomes charge chaque document depuis un serveur local puis coupe le réseau. Le lanceur du jeu conserve l’origine commune nécessaire au profil partagé.

### Coût du dessin

Mesure en millisecondes sur Chromium 156.0.8078.79 sans écran. Chaque case donne la médiane de la base puis celle de la v1.42. Deux passages de 24 images chronométrées par version, après huit images de chauffe par passage, dans l’ordre base, nouvelle, nouvelle, base.

| Scène | 390 × 844, DPR 2 | 844 × 390, DPR 2, effets réduits | 1 440 × 900, DPR 1 |
| --- | --- | --- | --- |
| Escouade | 19 → 21,3 | 15 → 17,2 | 17,2 → 19,5 |
| APC et escorte | 17,4 → 19,1 | 12,4 → 16,2 | 16,2 → 16,7 |
| Loader chargé | 19,2 → 20,1 | 15,4 → 15,6 | 15,5 → 19,4 |
| Rivage | 6,5 → 7,1 | 5,5 → 8,5 | 5,2 → 6,5 |
| Bloc A | 11,3 → 12,2 | 10,7 → 11,1 | 8,5 → 6,1 |
| Horde de 100 contacts | 27,4 → 26,7 | 21,7 → 23,8 | 22,1 → 21 |

Le rendu fixe est limité à un tampon par contexte, avec une limite de 2,6 millions de pixels. Les quatre tuiles et le nombre de motifs restent stables sur trois tours de contrôle. Les coûts supplémentaires sont surtout visibles pour le Loader sur grand écran et l’APC en paysage. Ces mesures sur machine partagée excluent la simulation, l’interface et le son. Elles ne prédisent ni la cadence réelle ni la chauffe d’un téléphone.

## Reproduire la galerie

Depuis la racine d’une copie Git contenant la base, utiliser Python 3, Node, Playwright et Chromium. Définir `CHROMIUM_PATH` si nécessaire. Les deux versions réutilisent les images existantes du dépôt. Seule la nouvelle version charge le WebP ajouté.

```sh
base=f3064a8923d8fe35634004b19047671e7ce53219
out=build/visuel142
node scripts/test_materials_v142.cjs "$out/avant" "$base"
node scripts/test_materials_v142.cjs "$out/apres"
node scripts/test_crew_v142.cjs "$out/crew142"
node scripts/test_vehicle_art_v142.cjs "$out/vehicles142"
node scripts/test_survival_art_v142.cjs "$out/survival142-before" --base="$base"
node scripts/test_survival_art_v142.cjs "$out/survival142"
python3 scripts/build_material_gallery_v142.py "$out" dist/comparatif
node scripts/bench_render_v142.cjs > "$out/mesures.json"
```

Ouvrir `dist/comparatif/index.html` depuis un serveur local. Pour comparer le HTML autonome, placer `Aliens-Survivor.html` dans `dist/offline/` puis lancer `node scripts/test_survival_art_v142.cjs build/visuel142/survival142-offline --offline`.

## Limites de fidélité

La conformité technique porte sur les dimensions, les pixels, le cadrage et les états du prototype. Les rivages suivent encore les angles du plan. Le mobilier reste modulaire et plusieurs gestes partagent les mêmes calques de base. La comparaison artistique avec des références agréées, l’essai sur appareils physiques, la validation humaine des animations et la revue des droits avant diffusion commerciale restent ouverts.
