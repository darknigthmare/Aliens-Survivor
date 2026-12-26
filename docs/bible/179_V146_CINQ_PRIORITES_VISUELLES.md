# 179 — Cinq priorités visuelles

La v1.46 reprend les cinq sujets proposés après la [v1.45](178_V145_SILHOUETTES_ET_MATIERES.md). Les changements sont intégrés aux rendus existants. Le [registre du prototype](../../data/prototype-v146.json) en décrit la portée. Les comparaisons portent sur des vues préparées et sur des parties restaurées.

## 1. Hypersommeil et carré du Nostromo

Les sept couchettes forment une étoile autour d’un noyau central sur une plateforme octogonale. Les corps de couchette sont blancs, avec matelas clairs et couvercles transparents. Les panneaux des parois reprennent un motif de lignes imbriquées. Le carré utilise une surface blanche, des plateaux compartimentés, des tasses et des contenants.

Trois photos de plateau ont été consultées dans la galerie de référence du dépôt. [Vue 020](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/alien1-still-020.jpg) montre l’ensemble radial et ses couvercles relevés. [Vue 061](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/alien1-still-061-701x448.webp) montre les têtes vers le noyau et les parois. [Vue 003](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/alien1-still-003-701x453.webp) permet de distinguer la surface blanche du carré, ses plateaux et ses récipients. Les photographies restent hors des livrables.

Le plan d’exploration reste une adaptation. Seules les coordonnées et orientations des sept accessoires changent dans la salle d’hypersommeil. Les volumes des murs, les passages, les échelles et les objectifs restent en place. Les formes sont dessinées par le moteur, sans reprendre les pixels des photographies.

## 2. Uniformes des opérateurs

Apone, Frost et Dietrich gagnent des signes distinctifs sur leur équipement. Gorman porte chemise et casquette, Ferro une combinaison et une coiffe de vol, Bishop une tenue claire. Call et Walter reçoivent leurs propres vêtements et cheveux. Les deux classes originales sont également différenciées.

Les buste et jambes partagent le rendu du jeu avec la galerie Marine. Les couches sont composées en cache. Les pivots, le recul, la transparence et les peintures propres à Hicks, Hudson, Ripley, Rain, Vasquez et Drake sont conservés.

Le [registre des couches](../../data/marine-layers.v113.json) et le [dossier d’équipement F86](../../data/franchise/references/aliens-1986-uscm-equipment-multiview-v111.json) constituent les références locales. Les tenues restent des adaptations. La comparaison primaire dédiée de Call et Walter demeure ouverte. Les choix d’opérateur dans la galerie suivent toujours l’équipement du personnage.

## 3. Morts du Guerrier dans huit directions

Vingt-quatre nouvelles images sont calculées depuis le [modèle 3D existant](../../masters/warrior_1986_model.py). Chaque pose de chute, d’effondrement et de repos est rendue sous huit azimuts indépendants. Les anciennes images servent de secours pendant le décodage. La disparition progressive et le mode de réduction des effets gardent leurs durées.

Le [registre des vues](../../data/warrior-death-art.v146.json) conserve les empreintes des images, le générateur et les marges alpha. Le [générateur](../../masters/warrior_remains/render_v146.py) utilise Blender. L’inventaire général et un validateur dédié vérifient les 24 exports.

Ces dépouilles utilisent le système déjà présent en Survie. Aucun système de corps persistant n’est ajouté aux Expéditions. La pose en trois dimensions et les angles nouveaux ne certifient pas l’anatomie du modèle par rapport au film.

## 4. Profils des armes portées

Le M41A reçoit ses canaux distincts, sa poignée et la pompe du lance-grenades. Le M56 montre son support articulé et les détails du canon. Le M240 reçoit raccords, conduite pilote et durite. L’assemblage peint de Ripley est conservé.

Les trois profils sont contrôlés au repos et en action dans huit directions. Le [registre du smartgun](../../data/marine-smartgun-art.v114.json) et les dossiers d’équipement du dépôt gardent la provenance des pièces. Les armes d’Auriga et de Covenant restent hors de ces trois profils.

## 5. APC et Cheyenne

Dix photographies de maquettes de tournage ont été inspectées. Le [relevé de comparaison](../../data/transport-reference-inspections.v146.json) contient les URLs, les vues observées et leurs limites.

L’APC reçoit quatre anneaux de levage sur le toit. Les deux sorties de réacteurs du Cheyenne deviennent lisibles. La poussée et le souffle au sol suivent leurs coordonnées. Les images dorsales originales et les dimensions physiques sont conservées.

Les maquettes photographiées sont des objets de tournage restaurés ou endommagés. Le relevé n’établit pas toutes les dimensions du véhicule de fiction. Les deux images utilisées restent des vues dorsales orientées dans le plan du sol. Huit projections indépendantes en trois quarts restent à produire.

## Reproduire les comparaisons

Depuis la racine du dépôt, utiliser Node, Python 3, Playwright et Chromium. Ajuster `CHROMIUM_PATH` au besoin. Les scripts interceptent les fichiers du projet. Les photos de référence ne sont pas incluses dans les planches.

```sh
base=70f45ee0fd33cda81a6c1d093c0a914ac20eba2d
out=build/fidelite146
node scripts/test_materials_v142.cjs "$out/fidelity146-before" "$base" --fidelity
node scripts/test_materials_v142.cjs "$out/fidelity146-after" --fidelity
node scripts/test_marine_identity_v146.cjs "$out/marine146" "$base"
node scripts/test_warrior_death_art_v146.cjs "$out/warrior146-before" --base="$base"
node scripts/test_warrior_death_art_v146.cjs "$out/warrior146-after"
node scripts/test_transport_art_v146.cjs "$out/transports146-before" "$base"
node scripts/test_transport_art_v146.cjs "$out/transports146-after"
```

La galerie `scripts/build_fidelity_gallery_v146.py` accepte le dossier de captures puis la sortie HTML. Sa dernière comparaison attend également les scènes complètes `transports146-world-before/vol.png` et `transports146-world-after/vol.png`. Elles peuvent être reproduites avec `scripts/test_materials_v142.cjs` sans `--fidelity`, avec et sans commit de base. Le HTML contient ses images et s’ouvre sans réseau.

## Validation et limites

Les tests vérifient les caps, les dimensions, le décodage, les pivots, les empreintes, les transformations du Canvas et la conservation des états du jeu. Les comparaisons comprennent l’échelle native et un agrandissement d’inspection. Le ZIP est testé après décompression.

La conformité artistique 1:1, le jeu prolongé sur téléphones physiques et la validation humaine des animations demeurent ouverts. Les cinq sujets ont une implémentation testée dans le périmètre indiqué.
