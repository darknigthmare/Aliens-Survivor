# 181 — Roulage et rechargement

La v1.48 reprend les cinq suites proposées après la [v1.47](180_V147_ANGLES_ET_MOUVEMENT.md). Elle augmente les vues des transports, sépare le train roulant de l’APC, produit les volumes des tenues civiles, articule deux rechargements et réduit la duplication des ressources hors ligne. Les [tickets BL-COH-189 à 193](14_BACKLOG_EXECUTION.md#suivi-v148) distinguent ces implémentations de leur approbation artistique et des essais sur appareils physiques.

## 1. Seize caps indépendants par transport

L’APC et le Cheyenne disposent chacun de seize projections espacées de 22,5°. Les volumes détaillés de v1.47 et leurs textures UV sont conservés. Une caméra mondiale fixe à 55° produit les nouveaux corps ; les caps intermédiaires sont rendus depuis la géométrie. Le pivot commun reste le point au sol et la calibration conserve l’échelle métrique du monde.

Les 32 WebP sans perte mesurent 768 × 768 pixels et occupent **4 855 020 octets**. Chaque export a été comparé aux octets RGBA de son PNG intermédiaire. Les PNG originaux des versions précédentes restent intacts dans les sources. Les deux peintures v1.14 assurent le repli pendant un décodage indisponible ; les seize PNG v1.47 ne sont plus demandés par ce chargeur.

Le [générateur](../../masters/expedition-vehicles/render_v148.py) et le [registre des vues et du roulage](../../data/transport-motion-art.v148.json) fixent les empreintes des volumes, des peintures, des exports et du relevé de références déjà inspectées. Les feux, les tirs et la poussée utilisent la même projection. Les vues des surfaces invisibles sur les photographies restent des reconstructions originales.

## 2. Pneus et suspensions de l’APC

Les pneus et le cadre inférieur sont composés séparément de la coque. Chaque pneu utilise des faces en trois dimensions, 24 crampons, un moyeu à plusieurs anneaux et dix boulons hexagonaux. Les amortisseurs relient les contacts des roues à la caisse. Les arches du modèle masquent les parties qui passent derrière la coque.

La rotation suit la distance réellement parcourue, divisée par le rayon de 0,91 m. Elle s’inverse en recul et s’arrête quand le véhicule reste sur place. Les déplacements assimilés à une téléportation ne provoquent pas de rotation brusque. Une petite réponse amortie fait bouger la caisse au-dessus de quatre contacts ; elle se stabilise au freinage. Une horloge de jeu inchangée conserve le rendu en pause. Le réglage réduit fige la phase des pneus et les débattements.

Ce mécanisme est une suspension de **présentation**. Il n’ajoute ni relief physique au terrain, ni glissement des pneus, ni braquage indépendant des roues avant. Les collisions, la conduite et le format des sauvegardes restent ceux du jeu. L’état visuel réside dans une table faible séparée des véhicules.

Le chargeur conserve au plus quatre demandes de cap par type de véhicule. Le cache des pneus est limité à 64 surfaces de 128 × 128 pixels. Les estimations RGBA sont d’environ 18 Mio pour les huit vues retenues et de 4 Mio pour les pneus. Ce sont des budgets de références applicatives ; le navigateur décide de la durée réelle du décodage et de la résidence GPU.

## 3. Tenues civiles du Nostromo en volume

Dans la **Table d’inspection**, choisissez l’incinérateur du Nostromo ou l’aiguillon puis **Tenue civile F79**. Dallas, Brett, Parker et Lambert disposent chacun de huit bustes indépendants. Un même rig de jambes fournit huit appuis dans huit directions. Le total est de **96 WebP sans perte de 384 × 384 pixels : 32 bustes et 64 vues de jambes**.

Les bustes et les jambes partagent un pivot à la taille, sous une caméra à 65°. Le déplacement peut suivre une direction différente de celle de la visée. L’arme est un accessoire séparé. Les pantalons reçoivent la couleur de la tenue en conservant leur luminance et les bottes sombres. Le cache limite les images retenues à 24 et les surfaces de teinte à 16.

Le choix cosmétique existant reste appliqué au Marine générique de Survie F79. Il ne remplace ni l’identité du héros ni ses statistiques. Le [générateur des tenues](../../masters/nostromo-civilians/render_v148.py), l’[export sans perte](../../scripts/export_civilian_views_v148.py) et le [registre des 96 vues](../../data/civilian-views.v148.json) fixent les sources et les empreintes. L’anatomie est originale et générique ; les ressemblances des acteurs et les détails invisibles sur les deux références déjà inspectées ne sont pas certifiés.

## 4. Mains et chargeurs des armes du Betty et du Covenant

Dans la **Table d’inspection**, choisissez le pistolet du Betty ou le fusil du Covenant puis **Rechargement**. Le curseur permet de parcourir le geste. La lecture, la pause et le pas suivant rendent inspectables la prise, l’extraction, le passage par la réserve, l’insertion et le retour à la visée.

Un rig à deux segments conserve les longueurs des bras et relie la main au point de prise du chargeur. Le bras porteur, le bras de travail et le chargeur sont dessinés séparément après le buste. Les anciens bras fixes sont masqués pour ces deux poses. La réduction des effets choisit cinq étapes stables du geste.

En Survie, l’avancement est calculé à partir du compte à rebours réel du rechargement. Une partie en pause ne fait pas progresser les mains. Les contrôles de reprise conservent les identités de Call et de Walter, ainsi que le nombre de ticks restant. Aucun cache d’images supplémentaire par frame n’est ajouté.

Le [registre du rig](../../data/reload-rig-art.v148.json) décrit les points d’attache, les phases et les contrôles. Il s’agit d’une adaptation articulée dans le plan du buste existant, pas d’un nouveau corps anatomique complet en 3D. Les proportions des accessoires utilisent les références déjà relevées ; la chorégraphie est originale et ne prétend pas reproduire un geste de film au photogramme près.

## 5. Ressources partagées dans l’archive hors ligne

L’archive conserve les cinq noms de pages et **Jouer.py**. Les images et les sons communs sont écrits une seule fois dans **Ressources**, sous un nom formé de leur empreinte SHA-256 et de leur extension. Les pages les chargent depuis ce dossier. Le lanceur sert les fichiers localement et conserve la même origine pour le profil. Aucune connexion externe n’est nécessaire pendant le jeu.

```sh
python3 scripts/package_offline.py dist/Aliens-Survivor-v1.48.zip
```

Décompresser toute l’archive, conserver **Ressources** à côté des pages, puis lancer `python3 Jouer.py` ou `py Jouer.py` sous Windows. Les HTML entièrement autonomes restent disponibles séparément avec `scripts/build_standalone.py`. L’option suivante produit aussi une archive au format autonome :

```sh
python3 scripts/package_offline.py dist/Aliens-Survivor-v1.48-autonome.zip --standalone
```

### Comparaison du contenu témoin

Avant les nouveaux rendus v1.48, un même contenu v1.47 a été exporté dans les deux formats. L’archive témoin passe de **143 721 593 à 91 470 429 octets**, soit une réduction de 36,4 %. L’archive locale finale enrichie de v1.48 pèse **88 889 602 octets** et contient 783 ressources partagées. Son empreinte et son périmètre figurent dans le registre de livraison. Les dates internes d’un rebuild CI peuvent changer l’empreinte du ZIP.

Le [profil comparatif](../../scripts/profile_shared_v148.cjs) ouvre une page à froid par ligne, dans un nouveau contexte Chromium de 390 × 844 pixels, DPR 2 et toucher simulé. Après chargement et collecte des objets JavaScript, il relève les transferts et le tas. Voici les mesures de ce contenu témoin identique, en octets :

| Scène | Transfert autonome | Transfert partagé | Tas JavaScript autonome → partagé |
| --- | ---: | ---: | ---: |
| Accueil | 22 947 016 | 4 853 593 | 20 117 640 → 3 218 336 |
| Survie F79 | 91 532 418 | 24 781 097 | 50 609 384 → 3 519 188 |
| Expédition de Hadley | 74 078 993 | 17 399 577 | 46 792 532 → 5 719 588 |

Le rapport relève aussi le temps de chargement, le nombre de requêtes et la somme des résidences des processus. Cette somme peut compter des pages partagées plusieurs fois et ne mesure pas la mémoire GPU. Une seule ouverture par format sur ordinateur partagé n’est pas un benchmark stable de cadence. Le viewport tactile simulé ne constitue pas un essai sur téléphone physique.

## Reproduire les contrôles

Depuis la racine du dépôt, utiliser Node, Python 3, Playwright et Chromium. Ajuster `CHROMIUM_PATH` au besoin. Les comparaisons ne redistribuent aucune photographie de référence.

```sh
base=8850a432ce5f307827230eb90e6f1af71f85ea47
out=build/fidelite148
node scripts/test_transport_motion_v148.cjs "$out/transports148-before" "$base"
node scripts/test_transport_motion_v148.cjs "$out/transports148-after"
node scripts/test_civilian_views_v148.cjs "$out/civilian-views148-qa" "$base"
node scripts/test_reload_art_v148.cjs "$out/reload148-before" "$base"
node scripts/test_reload_art_v148.cjs "$out/reload148-after"
node scripts/test_reload_ui_v148.cjs "$out/recharge-interface"
python3 scripts/validate_transport_motion_v148.py
python3 scripts/validate_civilian_views_v148.py
node --test --test-isolation=none prototype/world-apc-running.test.mjs prototype/world-transport-views.test.mjs prototype/marine-reload-rig.test.mjs
python3 scripts/test_shared_package_v148.py
```

Les planches des transports utilisent les mêmes dimensions avant et après : 3710 × 888 pixels à la taille du jeu, 5470 × 1448 pour les détails et 3010 × 800 pour le mouvement. La séquence vérifie l’arrêt, deux déplacements avant, deux reculs, le freinage et deux rendus de pause identiques pixel à pixel. Les tests de géométrie vérifient les seize caps, les bornes de suspension et les plafonds des caches sans modifier les champs des véhicules.

Les validateurs d’images utilisent la bibliothèque standard de Python pour vérifier les empreintes et les en-têtes lossless VP8L. La comparaison complète des pixels et des bornes alpha utilise Pillow pendant la production locale des exports. Les tests d’interface des rechargements couvrent la lecture en galerie et une vraie reprise de Survie dans les formats ordinateur et portrait simulé.

La passe locale complète réussit 1 185 tests Node répartis dans 152 fichiers, 62 validateurs Python, quatre tests du packaging et 33 contrôles des HTML autonomes. Le [registre de livraison](../../data/prototype-v148.json) conserve ces résultats. Les relevés du [témoin identique v1.47](../../data/shared-resource-profile.v148.json) et des [caches du code v1.48](../../data/resource-cache-profile.v148.json) sont séparés. Le second contrôle charge les 96 vues civiles et les 32 caps des transports, atteint les plafonds puis recharge des entrées évincées avec des pixels identiques. Ses 498 requêtes ne produisent aucune erreur réseau ou JavaScript.

Pour assembler les huit comparaisons, conserver les noms de dossiers employés dans la galerie puis lancer `python3 scripts/build_fidelity_gallery_v148.py DOSSIER_CAPTURES Atelier-visuel-v1.48.html`. Les captures servent à comparer les versions du jeu, sans redistribuer de références de film.

## Limites et cinq suites proposées

Les modèles, les matériaux et les animations restent des reconstructions originales à confronter aux vues primaires. Les contrôles de fichiers, de contacts, de pause et de reprise ne donnent pas de certificat artistique 1:1. Le jeu reste un prototype ; cette passe ne clôt ni sa production AAA, ni les autres manques du backlog.

Les cinq suites proposées sont les [cycles de marche latérale des civils, les rechargements des six rôles, le train du Cheyenne, le démembrement du Guerrier et une session de dix minutes sur Android et iOS physiques](05_ROADMAP.md#cinq-priorités-après-roulage-et-rechargement).
