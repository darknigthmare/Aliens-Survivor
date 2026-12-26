# 180 — Angles, tenues et mouvement

La v1.47 reprend les cinq suites proposées après la [v1.46](179_V146_CINQ_PRIORITES_VISUELLES.md). Les nouveaux rendus sont intégrés aux mêmes parcours, avec les anciens fichiers comme secours pendant le décodage. Le [registre](../../data/prototype-v147.json) décrit les contrôles et les limites.

## 1. Transports en trois quarts

Deux nouveaux volumes originaux représentent l’APC et le Cheyenne. Les roues, tourelles, ailes et nacelles sont des pièces indépendantes. Une caméra mondiale fixe produit huit projections par véhicule. Les peintures dorsales originales fournissent la couleur des faces supérieures par coordonnées UV. Les anciennes armes peintes sont exclues des nouvelles tourelles.

Les seize PNG mesurent 1024 × 1024 pixels. Leur pivot est le point au sol. Une calibration verticale conserve les coordonnées métriques du terrain. Les feux, les tirs, la poussée et le souffle suivent cette projection. Les vues sont chargées à la demande. Les images v1.14 restent utilisables en cas de retard ou d’échec de décodage.

Le [registre des projections](../../data/transport-views.v147.json) conserve les empreintes des images et du [générateur 3D](../../masters/expedition-vehicles/render_v147.py), ainsi que le [relevé de références](../../data/transport-reference-inspections.v146.json). Les maquettes consultées n’établissent pas toutes les dimensions du véhicule de fiction. Les volumes restent des reconstructions originales. Les roues ont une bande de roulement statique et les orientations sont choisies parmi huit caps.

## 2. Tenues civiles du Nostromo

Dans la **Table d’inspection**, choisissez l’incinérateur du Nostromo ou l’aiguillon, puis **Tenue civile F79**. Les variantes s’inspirent de Dallas, Brett, Parker et Lambert. Le choix reste une préférence cosmétique locale. Il est lu par le vrai rendu du Marine générique de Survie avec équipement F79.

Le défaut de l’incinérateur est la tenue de Dallas. Celui de l’aiguillon est la tenue de Brett. Un choix explicite peut remplacer ce défaut. Les tenues ne changent ni l’identité du héros, ni ses passifs, ni les statistiques, ni le format de la sauvegarde. Elles ne s’appliquent pas aux équipements F86 et ne remplacent pas les identités de Call ou Walter.

Le [relevé des costumes et armes](../../data/civilian-carried-art.v147.json) décrit les sources consultées. Les formes de chemises, les coiffes, les motifs et les couleurs sont des adaptations en plongée. Les photographies restent hors des livrables.

## 3. Armes d’Auriga et de Covenant

Le pistolet du Betty et le fusil du Covenant disposent de profils portés distincts au repos, pendant le tir et pendant le rechargement. Le premier reprend la compacité et les ouïes du pistolet observé. Le second distingue le chargeur arrière, l’optique et la configuration bullpup.

Dans l’inspection, choisissez l’équipement correspondant. **Équipement en action** affiche le tir, puis **Rechargement** affiche sa pose propre. Les identifiants des armes et leurs compatibilités restent ceux du jeu. Les références et le caractère secondaire des index consultés figurent dans le [relevé](../../data/civilian-carried-art.v147.json).

## 4. Transitions de chute du Guerrier

Quatre poses articulées dans huit directions ajoutent 32 images aux 24 vues précédentes. La séquence comporte sept états, avec changements aux ticks 0, 4, 8, 12, 17, 22 et 26. Les positions des articulations et rotations sont calculées en trois dimensions depuis le même modèle. Aucune interpolation de pixels ne produit ces poses.

Les seuils des phases restent 12 et 26 ticks. Le fade commence au tick 360 et la dépouille disparaît au tick 420. Le prochain état est préchargé uniquement pour le cap courant. Le mode de réduction des effets conserve la pose au sol. Les vues précédentes servent de secours.

Le [registre des transitions](../../data/warrior-transition-art.v147.json) et le [générateur](../../masters/warrior_remains/render_v147.py) décrivent les images, pivots, marges alpha et sources. Les dépouilles restent dans le système de Survie existant. Leur anatomie reste une reconstruction à confronter aux vues primaires.

## 5. Éclairage des couchettes ouvertes

Les couvercles transparents ont un volume projeté vers le haut du monde, indépendamment de l’orientation de la couchette. Le dessin distingue la charnière, le bord de l’acrylique, la réfraction claire, les reflets et l’ombre de contact. L’éclairage des matelas reste diffus.

**Réduire les effets** retire les petits détails de condensation. Les reflets restent fixes. La marge de culling tient compte du couvercle relevé. Aucun mur, passage, point d’interaction ou format de sauvegarde ne change.

Les sources sont celles des trois vues de plateau du Nostromo déjà décrites en [v1.46](179_V146_CINQ_PRIORITES_VISUELLES.md#1-hypersommeil-et-carré-du-nostromo). Les formes et les matériaux sont dessinés par le moteur, sans reprendre les pixels des photographies.

## Reproduire les comparaisons

Depuis la racine du dépôt, utiliser Node, Python 3, Playwright et Chromium. Ajuster `CHROMIUM_PATH` au besoin. Les scripts lisent les fichiers du projet. Les photos de référence ne sont pas incluses dans les planches.

```sh
base=1ba472c1de1381e6d11eaddd8b9a7e2592a8e7d9
out=build/fidelite147
node scripts/test_transport_views_v147.cjs "$out/transports147-before" "$base"
node scripts/test_transport_views_v147.cjs "$out/transports147-after"
node scripts/test_marine_identity_v147.cjs "$out/marine147" "$base"
node scripts/test_warrior_transition_art_v147.cjs "$out/warrior147-before" --base="$base"
node scripts/test_warrior_transition_art_v147.cjs "$out/warrior147-after"
node scripts/test_berth_light_v147.cjs "$out/berth147-before" "$base"
node scripts/test_berth_light_v147.cjs "$out/berth147-after"
node scripts/test_materials_v142.cjs "$out/fidelity147-before" "$base" --fidelity
node scripts/test_materials_v142.cjs "$out/fidelity147-after" --fidelity
python3 scripts/build_fidelity_gallery_v147.py "$out" dist/Fidelite-v1.47.html
```

Le contrôle `scripts/test_franchise_wardrobe_v147.cjs` accepte un dossier de sortie, l’adresse d’un serveur local servant `dist`, le chemin de Chromium et `--offline`. Il vérifie les quatre préférences, les nouvelles poses et la reprise d’une Survie F79. La galerie générée contient ses images et peut s’ouvrir sans réseau.

## Résultats de cette passe

Les 1 171 tests Node, les 60 validateurs et les 33 contrôles hors ligne passent. Les quatre choix cosmétiques, les nouvelles poses et la reprise d’une Survie F79 ont été vérifiés dans la page autonome. WebKit 26.5 affiche également les quatre tenues et les six présentations d’armes sans erreur sur écran tactile simulé. Le ZIP final a été décompressé et lancé jusqu’au panneau Escouade. Le remorquage et le dépannage ont été rejoués avec le nouveau rendu des véhicules.

La galerie contient huit paires d’images et ses contrôles passent sur ordinateur, en portrait et en paysage. Les 48 nouvelles images ont une provenance et une empreinte vérifiées.

## Limites de validation

Les tests et captures contrôlent les caps, les pivots, les empreintes, les seuils de temps, le décodage, les états du jeu et les parcours préparés. Ils ne constituent pas une certification artistique 1:1 ni un essai prolongé sur téléphone physique.

Les cinq suites proposées sont davantage de caps pour les transports, la rotation des roues et les débattements de suspension, des vues indépendantes des tenues civiles, les gestes de rechargement articulés des nouvelles armes et les essais de mémoire et de fluidité sur appareils physiques.
