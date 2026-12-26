# 178 — Silhouettes et matières

Cette passe corrige les écarts visibles relevés sur les équipiers, le Loader, la Reine et le Nostromo. Elle conserve les images sources, les équipements disponibles, les dimensions physiques et les sauvegardes. Le [registre v1.45](../../data/prototype-v145.json) indique les fichiers concernés et les contrôles.

## Écarts et corrections

| Sujet | Écart observé en v1.44 | Correction en v1.45 | Portée de la vérification |
| --- | --- | --- | --- |
| Six spécialistes de Hadley | Les grands pictogrammes et les aplats très lumineux recouvraient le camouflage du Marine. | Toile olive, rabats, coutures, boucles et sangles. Croix médicale plus petite, radio et outils détaillés. Les badges du HUD gardent leurs couleurs. | Huit directions pour six rôles, poses de tir et de recharge, échelles extérieure et intérieure. |
| Power Loader | La cage et les bras masquaient presque entièrement les deux patins. | Patins avancés, semelles et appuis alternés visibles, sangles et boucle autour du pilote. | Huit directions et huit états, dont plusieurs charges, à deux échelles. |
| Reine 1986 | Le point au sol se trouvait au thorax du PNG. La vue provisoire pouvait pivoter à plat pendant le chargement d’une direction. | Le dessin compense la hauteur de la caméra d’origine. L’ombre et le raccord du sac de ponte suivent ce placement. Le dessin provisoire reste vertical. | Quatre poses dans huit directions, chargement tardif, avertissements de queue et de charge. |
| Guerrier 1986 | Monter dans un véhicule remplaçait les vues animées par une image générique. | Les vues directionnelles détaillées restent utilisées à pied, dans l’APC et en vol. | Même Guerrier placé près du véhicule dans trois scènes préparées. |
| Nostromo | Le pont A et le Narcissus utilisaient les mêmes parois à conduites que les installations de Hadley. | Panneaux ivoire, joints et attaches discrets, sol mat et cadres des sept caissons. | Hypersommeil, carré, navette et pont des machines témoin. |

Les images de l’APC et du Cheyenne ont été examinées et conservées. Les vues témoin de ces véhicules, de l’escorte et de l’évacuation sont identiques pixel par pixel entre les deux planches générales. Le pont des machines du Nostromo reste identique entre les captures comparables.

## Sources et limites

- Le Marine utilise les couches du [registre de patrouille v1.11](../../data/marine-patrol-art.v111.json), rattachées au [dossier d’équipement F86](../../data/franchise/references/aliens-1986-uscm-equipment-multiview-v111.json). Les six spécialistes et leur paquetage sont des créations originales **ORI**.
- Le Loader reprend son dessin procédural existant. Les bras, le poste de conduite et les charges utilisent les mêmes états de jeu. Sa projection en plongée demeure une adaptation.
- La Reine utilise les PNG de [la chambre v1.17](../../data/queen-hive.v117.json). Le pivot de présentation est calculé depuis la caméra orthographique du générateur `masters/queen-hive/render_queen.py`. Le pivot source au thorax et les PNG restent intacts.
- Le Guerrier utilise les vues existantes de `assets/enemies/xeno_warrior/aliens_1986/`. Seule la condition de choix du rendu change.
- Le Nostromo suit la continuité F79 et les positions du plan d’exploration existant. Les panneaux sont une création de rendu. Aucun plan de tournage n’a été utilisé pour certifier la disposition des salles.

Ces corrections rapprochent les matières, les appuis et les silhouettes du langage visuel recherché. Les dossiers documentaires du dépôt n’offrent pas de vues primaires autorisées suffisantes pour certifier une conformité artistique 1:1. L’anatomie des sprites, les intérieurs exacts et les costumes nominatifs restent à comparer avec ces références.

## Reproduire les planches

Les commandes suivantes demandent Python 3, Node, Playwright et Chromium. Le navigateur intercepte uniquement les fichiers du projet. Aucune page publique ne sert de source d’images. Ajuster `CHROMIUM_PATH` si nécessaire.

```sh
base=7b8938ee3f17ee625f46ac62b41950f7581e8e13
out=build/fidelite145
node scripts/test_crew_v142.cjs "$out/marines145-before" "$base"
node scripts/test_crew_v142.cjs "$out/marines145-after"
node scripts/test_crew_fidelity_v145.cjs "$out/marines145-nominal" "$base"
node scripts/test_loader_art_v145.cjs "$out/loader145-before" "$base"
node scripts/test_loader_art_v145.cjs "$out/loader145-after"
node scripts/test_queen_art_v145.cjs "$out/queen145-before" --base="$base"
node scripts/test_queen_art_v145.cjs "$out/queen145-after"
node scripts/test_materials_v142.cjs "$out/fidelity145-before" "$base" --fidelity
node scripts/test_materials_v142.cjs "$out/fidelity145-after" --fidelity
python3 scripts/build_fidelity_gallery_v145.py "$out" dist/Fidelite-v1.45.html
```

La galerie `scripts/build_fidelity_gallery_v145.py` accepte le répertoire des captures puis un nom de sortie HTML. Les scènes de terrain de l’escouade sont produites avec les autres décors par le scénario `--fidelity`. Les captures sont intégrées dans le HTML, qui peut ensuite s’ouvrir sans réseau.

## Résultats de cette passe

Les 1 148 tests Node, les 57 validateurs Python et les 33 contrôles de la distribution hors ligne passent. La chambre restaurée a également été vérifiée dans la page autonome sur ordinateur et en portrait. Le ZIP final a été décompressé et lancé jusqu’au panneau Escouade. Les planches comparent 48 vues de rôles, 96 dessins aux échelles nominales, 128 vues du Loader et 32 vues de la Reine par version. Les huit scènes supplémentaires couvrent les trois salles du Nostromo, son pont des machines témoin, l’escouade et les trois présentations du Guerrier. La galerie comporte douze comparaisons.

L’APC, le Cheyenne, l’escorte et l’évacuation ont conservé leurs pixels sur les lignes témoins de la planche générale. Le pont des machines témoin conserve son empreinte PNG. Ces invariants protègent le périmètre de la correction.

## Contrôles et suites ouvertes

Les tests de `queen-art` couvrent les 32 poses directionnelles et la conservation des secteurs d’avertissement. Les tests de `world-nostromo-art` vérifient les transformations, les zones concernées et la conservation du plan. Le scénario `--fidelity` vérifie le chargement de la vue du Guerrier à bord et corrige l’attente du décodage des images dès la première capture.

Les scènes préparées permettent de comparer des états identiques. Elles ne constituent pas une validation humaine de chaque animation ou une campagne complète jouée. Les performances thermiques sur téléphones restent à mesurer.

Les cinq priorités visuelles suivantes sont le cadrage des caissons du Nostromo sur vues autorisées, les uniformes propres à chaque personnage, les morts du Guerrier dans huit directions, le profil des armes portées et la confrontation multivue des transports.
