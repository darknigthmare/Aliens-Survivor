# 182 — Appuis et impacts

La v1.49 traite les quatre premières suites proposées après [Roulage et rechargement](181_V148_ROULAGE_ET_RECHARGEMENT.md). Elle produit les pas latéraux et le recul des civils, les gestes de recharge des six rôles, le train articulé du Cheyenne et les impacts avec séparation d’une partie du Guerrier. Les [tickets BL-COH-194 à 197](14_BACKLOG_EXECUTION.md#suivi-v149) suivent ces implémentations. Les essais prolongés sur téléphones physiques restent ouverts sous BL-COH-193.

## 1. Pas latéraux et recul des civils du Nostromo

Dans la **Table d’inspection**, choisir l’incinérateur du Nostromo ou l’aiguillon puis l’une des quatre **Tenues civiles F79**. Le contrôle **Déplacement** permet de comparer le pas latéral et le recul à une visée maintenue dans une autre direction. Ces vues sont également utilisées par le Marine générique de Survie F79.

Les trois nouveaux cycles sont le pas latéral gauche, le pas latéral droit et le recul. Chacun possède huit appuis dans huit directions, soit **192 nouvelles vues de jambes de 384 × 384 pixels**, exportées en WebP sans perte. Ces jambes sont partagées entre Dallas, Brett, Parker et Lambert ; les 32 bustes multivues et les accessoires séparés de v1.48 sont conservés.

Les positions des hanches, des genoux et des chevilles viennent du rig 3D. Les longueurs des jambes restent fixes et le pied en appui conserve sa hauteur de contact. Le cycle se choisit selon la direction du déplacement par rapport à la visée. L’arrêt, la pause et la reprise conservent les horloges existantes. Les vêtements reçoivent leur couleur sans remplacer les bottes par un aplat.

Le cache commun retient au plus 24 images et 16 surfaces de teinte. Le [registre des cycles](../../data/civilian-locomotion.v149.json) fixe les empreintes des sources, les appuis et les exportations. Le [générateur](../../masters/nostromo-civilians/render_v149.py) conserve les volumes et les matériaux de v1.48. Les références de costume sont celles déjà inspectées ; les pas sont une chorégraphie originale, sans mouvement de film échantillonné ni ressemblance d’acteur certifiée.

## 2. Rechargements des six rôles de l’escouade

En **Solo · Escouade — Exploration libre**, recruter les trois équipiers de départ avec **E**. Près de la plateforme, ouvrir **Escouade** avec **R**, appeler les renforts pour réunir les six rôles et activer **Chargeurs limités** pour observer les réserves réelles.

Le Marine recharge son M41A. Le médecin, l’éclaireur, l’ingénieur, le synthétique et le pilote manipulent leur pistolet de service. Les mains rejoignent le point de prise du chargeur, l’extraient, passent par la réserve puis reviennent à la visée. Les positions des poches et le déroulement du geste diffèrent selon le rôle. L’éclaireur range son détecteur pendant la recharge.

Les bras utilisent un rig projeté à deux segments, avec longueurs constantes. Les paumes, les doigts, le chargeur et les surfaces de l’arme sont séparés. Les sources originales ne sont pas modifiées. Deux compositions mises en cache par source conservent le buste et les pixels de l’arme ; le dessin animé n’ajoute pas de grande image par frame.

En mode limité, le geste lit la minuterie réelle du chargeur et les réserves disponibles. Une réserve passe visuellement de la poche à la main puis à l’arme ; sa consommation reste celle de la fin de rechargement existante. Les cadences, les dégâts et les quantités de munitions ne changent pas. La pause immobilise le geste et une reprise retrouve le temps restant. Le mode classique conserve son ancien compteur visuel de tirs, sans inventer ni sauvegarder une réserve supplémentaire.

Les états à terre, à bord, en portage ou en patient interrompent le geste. Le réglage réduit choisit six étapes fixes sans changer le chronomètre de combat. Le [registre des rechargements d’équipe](../../data/team-reload-art.v149.json) précise les horloges, les contacts, les matériaux et les contrôles. Il s’agit d’une adaptation en 2D projetée dans les bustes existants, pas d’un nouveau corps anatomique complet en 3D ni d’une recharge de film certifiée au photogramme près.

## 3. Train d’atterrissage du Cheyenne

À bord du Cheyenne, **F**, le bouton tactile **Décoller / poser** ou la commande de vol de la manette utilise toujours l’action existante. La montée précède le repli du train. À l’approche, les jambes se déploient avant la descente finale. Les quatre patins rejoignent exactement le plan de sol ; les ombres de contact restent sur ce plan pendant la montée.

Les seize nouveaux corps de **768 × 768 pixels** conservent les volumes, les matériaux et les textures UV de v1.48. Seules les quatre jambes et les quatre semelles fixes sont retirées du modèle exporté. Les **seize WebP sans perte occupent 2 176 162 octets**. Les jambes, les axes, les vérins, les entretoises, les portes et les patins sont maintenant des faces 3D projetées indépendamment puis occultées par la coque.

La transition visuelle dure 1,6 seconde, avec une hauteur de présentation maximale de 1,2 m. Le moteur ne simule pas d’altitude physique : l’état de vol reste le booléen `airborne`. Les collisions, les règles de carburant, le refus de poser sur un bâtiment et les conditions d’embarquement restent inchangés. Les feux et la poussée suivent la hauteur de présentation.

L’état du train réside dans une table faible séparée des véhicules. Le temps de jeu pilote le repli ; une pause ne l’avance pas et une inversion en cours conserve le raccord de pose. Une sauvegarde restaurée choisit la pose canonique de son état au sol ou en vol. Le demi-repli visuel n’est pas sérialisé. Le réglage réduit affiche aussi ces poses canoniques.

Le cache garde quatre demandes de cap par type de transport et 48 maillages projetés au maximum, parmi 33 positions de repli. Aucun cache d’images supplémentaire n’est créé pour le mécanisme. Ces limites décrivent les références retenues par le code, pas la mémoire réelle du navigateur ou du GPU.

Le [registre du train](../../data/dropship-gear-art.v149.json) et le [générateur des corps](../../masters/expedition-vehicles/render_v149.py) conservent les empreintes. Trois vues de maquette déjà inventoriées en v1.46 ont été réexaminées pour ce lot ; elles décrivent surtout le véhicule rétracté. Les quatre montages, leurs débattements et la cinématique sont une interprétation mécanique originale ; leur fonctionnement n’est pas établi par ces photographies.

## 4. Impacts et parties séparées du Guerrier

Dans la **Galerie des créatures**, choisir **Aliens · Guerrier — blessures**. Le panneau permet de sélectionner un bras, une jambe ou la queue, l’un des huit angles, l’une des sept poses et l’instant de la chute. La lecture, la pause, le pas suivant et la réduction des effets emploient le même art que le rendu en jeu.

Les cinq séparations sont le bras gauche, le bras droit, la jambe gauche, la jambe droite et la queue. Les corps privés de la partie et les fragments proviennent du même modèle sculpté en 3D. Les sept poses de chute sous huit caps sont conservées. **560 rendus 3D** sont regroupés dans **48 atlas recadrés sans perte**, pour **4 785 336 octets**. L’export conserve les pivots, les raccords et les pixels non transparents des sources ; il ne déforme pas une seule image pour produire toutes les poses.

Un coup balistique admissible sépare au plus une partie s’il est fatal et inflige au moins six points de dégâts. Le secteur de l’impact choisit une présentation cosmétique ; il n’ajoute ni hitbox anatomique ni multiplicateur de dégâts. Le fragment suit une trajectoire courte avec son ombre au sol. Un jet visuel accompagne la séparation. Les dégâts, l’XP et les flaques d’acide de la simulation restent inchangés.

Le champ optionnel `sever` d’une dépouille conserve la partie et l’angle. La reprise contrôle les cinq parties permises et la validité de l’angle ; les anciennes dépouilles sans ce champ restent acceptées. Les impacts non fatals sont des effets cosmétiques en table faible : ils ne deviennent pas des blessures persistantes et ne se rejouent pas après rechargement d’une sauvegarde.

Le chargeur retient au plus 48 atlas et un budget RGBA estimé de **32 Mio**. Toute la banque représente **25 172 720 octets RGBA estimés** à partir de ses dimensions. Ce budget limite les références applicatives ; il ne mesure ni les copies de décodage du navigateur ni la résidence GPU. Les délais de disparition des dépouilles et le retour aux images précédentes en attente de décodage sont conservés.

Le [registre des volumes séparés](../../data/warrior-trauma-art.v149.json), le [générateur](../../masters/warrior_remains/render_v149.py) et l’[export des atlas](../../scripts/export_warrior_trauma_v149.py) décrivent les sources et les contrôles. L’anatomie des coupes et la projection restent à confronter à des vues primaires autorisées avant toute homologation artistique 1:1.

## Reproduire les comparaisons et les parcours

Depuis la racine du dépôt, utiliser Node, Python 3, Playwright et Chromium. Ajuster `CHROMIUM_PATH` au besoin. Le commit de comparaison est la v1.48, avant cette passe. Les scripts travaillent avec les fichiers locaux et ne distribuent aucune photographie de référence.

```sh
base=3518da8f9b6c6c32337d9f12aa5fe5a18916df13
out=build/fidelite149
node scripts/test_civilian_locomotion_v149.cjs "$out/civils" "$base"
node scripts/test_civilian_locomotion_ui_v149.cjs "$out/civils-interface" "$base"
node scripts/test_team_reload_art_v149.cjs "$out/equipe-before" "$base"
node scripts/test_team_reload_art_v149.cjs "$out/equipe-after"
node scripts/test_team_reload_ui_v149.cjs "$out/equipe-interface"
node scripts/test_dropship_gear_art_v149.cjs "$out/train-before" "$base"
node scripts/test_dropship_gear_art_v149.cjs "$out/train-after"
node scripts/test_dropship_gear_ui_v149.cjs "$out/train-interface"
node scripts/test_warrior_trauma_v149.cjs "$out/guerrier" "$base"
python3 scripts/validate_civilian_locomotion_v149.py
python3 scripts/validate_dropship_gear_v149.py
python3 scripts/validate_warrior_trauma_v149.py
node --test --test-isolation=none prototype/civilian-views.test.mjs prototype/world-team-reload.test.mjs prototype/world-dropship-gear.test.mjs prototype/warrior-trauma.test.mjs prototype/warrior-trauma-art.test.mjs
```

Les planches du Cheyenne utilisent les mêmes cadrages avant/après aux seize caps, avec sept phases, une lecture à taille native et une inspection agrandie. Elles comparent aussi les pixels en pause et les effets réduits. Le parcours d’expédition utilise les commandes réelles, avec un pilote préinstallé dans une sauvegarde de test ; il couvre le décollage, la pause intermédiaire, la restauration au sol et en vol, les réglages réduits et le refus de poser sur un bâtiment.

Les parcours des civils vérifient les choix cosmétiques, les déplacements et la vraie reprise de Survie F79. Ceux de l’escouade utilisent six recrues, les minuteries restantes, les réserves et le passage entre les modes classique et limité. Les tests du Guerrier vérifient les secteurs d’impact, les coups admissibles, le stockage de la partie séparée, les coordonnées des atlas, les seuils de pose, le fallback et le plafond du cache.

La passe locale réussit **1 208 tests Node dans 156 fichiers, 65 validateurs Python et quatre tests du packaging**. Les 33 contrôles des HTML autonomes restent verts. Les recettes du ZIP partagé vérifient le lanceur, l’origine commune et les gestes d’escouade. Chromium 156 et WebKit 26.5 couvrent les nouvelles présentations. Le [registre de livraison](../../data/prototype-v149.json) conserve le périmètre et les limites.

Le Guerrier passe 560 comparaisons de rendu, 560 sélections en galerie et deux parcours réels de projectile, sauvegarde, restauration puis poursuite de la chute. Les contrôles numériques à 60, 90, 120 et 144 Hz vérifient une horloge indépendante du curseur entier. Les fragments restent dans le cadre mobile par défaut. Les sept poses du membre et son ancrage continu suppriment le saut observé entre les anciennes trois poses ; les 80 mesures de centroïdes alpha donnent un déplacement maximal de 2,366 pixels natifs aux deux raccords contrôlés.

L’archive locale testée pèse **97 195 222 octets** et partage 1 023 ressources entre les cinq pages. Extraire toute l’archive, conserver **Ressources** puis lancer `python3 Jouer.py`. Le contenu fonctionne sans connexion externe via le serveur local. Les dates internes d’un rebuild CI peuvent changer l’empreinte du ZIP.

Le script `scripts/build_fidelity_gallery_v149.py` assemble huit comparaisons depuis les dossiers de captures `civilian-locomotion149-qa`, `team149-before`, `team149-after`, `gear149-before`, `gear149-after`, `trauma149-before` et `trauma149-after`. L’HTML produit contient ses images et reste consultable hors ligne.

## Limites et cinq suites proposées

Les contrôles de rendu, de fichiers, d’horloge et de reprise restent distincts de la fidélité aux œuvres. Les costumes, les chorégraphies, le train et les blessures sont des reconstructions originales. Les tests sur viewport tactile ne remplacent pas une session sur téléphone physique. Aucune mémoire GPU, température d’appareil ou conformité artistique absolue n’est certifiée par cette passe.

Les cinq suites proposées sont les [gestes d’interaction des civils, les transitions des équipiers, la rampe du Cheyenne, les réactions non fatales du Guerrier et un banc prolongé automatisé](05_ROADMAP.md#cinq-priorités-après-appuis-et-impacts). Elles privilégient les raccords et la qualité du mouvement avant d’augmenter encore le nombre d’orientations.
