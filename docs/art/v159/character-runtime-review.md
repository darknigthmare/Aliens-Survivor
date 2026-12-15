# V159 — Relecture native de l’Auriga et de ses directions

## Support et portée

La [planche native](character-runtime.png), produite par [le script V159](../../../scripts/render_art_v159.mjs), a été inspectée visuellement après son exécution réussie. Le [rapport de traces](character-runtime.json) conserve les sources dessinées, leurs SHA-256, les transformations Canvas, les mesures alpha et les sauvegardes des fixtures.

La planche mesure **1 280 × 3 358 pixels** et contient **sept panneaux de rendu**. Les six panneaux de personnages partagent un zoom ×6 et le même pivot de panneau. Le contrôle de l’APC emploie les unités d’expédition et un zoom ×32, explicitement indiqué ; il ne constitue pas une comparaison d’échelle entre le véhicule et les acteurs de Survie.

Les deux nouveaux PNG du lot sont le dorsal Auriga V159 et son flanc ouest. Les contrôles de Call, du flanc est Auriga et de l’APC utilisent leurs fichiers hérités. Le panneau historique appelle directement `drawIndividualResource` ; les panneaux actuels utilisent les renderers livrés et leurs sélecteurs réels. Aucun PNG source n’est recadré, retourné, nettoyé ou rééchantillonné sur disque.

| Panneau | Accès réellement vérifié | Observation |
| --- | --- | --- |
| Auriga V145 | Inspection explicite du PNG conservé | Ancien costume sombre, équipement de torse et arme simplifiés ; ce fichier n’est plus le défaut dorsal. |
| Auriga V159, dessus | `drawFranchiseEnemy`, défaut dorsal actuel | Tenue gris vert, casquette, marquages et fusil visibles. L’emprise horizontale reste comparable au témoin. |
| Auriga V158, est | `drawFranchiseEnemy`, cap 0 | Le flanc est demeure le défaut générique trois quarts. Son PNG et ses dimensions de rendu sont conservés. |
| Auriga V159, ouest | `drawFranchiseEnemy`, cap π | Le vrai PNG ouest est choisi. Arme, visage et chaussures pointent à gauche ; la manche proche reste sans écusson. |
| Ouest en attente | Même renderer, ressource ouest non décodée | Le corps tactique reste visible. Aucun PNG est ou dorsal n’est dessiné à sa place. |
| Call V158 | `drawMarine` puis `drawIndividualWeapon` | Un corps et le pistolet Auriga habituel : deux images, sans duplication de corps ni changement d’équipement. |
| APC V157, ouest | `drawVehicle` et son sélecteur d’expédition | Le châssis ouest reste sélectionné par le renderer de véhicule, indépendamment des nouvelles directions de personnages. |

## Proportions, pivots et lisibilité

**Dorsal Auriga.** Le rayon de collision reste **10**. Le nouveau facteur de largeur est **3,553846153846154**, contre 6 pour le fichier V145 : la silhouette occupe une plus grande part du nouveau canevas, ce qui justifie la compensation à l’affichage. Les mesures natives à alpha ≥32 donnent **199 pixels de largeur** pour chacun des deux panneaux dorsaux, avec une hauteur de **140 pixels pour V145** et **141 pixels pour V159** au zoom ×6. Le nouveau vêtement, plus clair et moins chargé de sangles, se rapproche visuellement des poses obliques. Les mains et le fusil restent une composition statique intégrée au corps.

**Flancs obliques.** L’est utilise le facteur 6,4 et le pivot `[0.425, 0.958]`. L’ouest utilise le facteur **6,670498732037194** et le pivot **`[0.54, 0.9380103739404546]`**. La hauteur de la silhouette source, mesurée à alpha ≥32 puis projetée, vaut environ **62,92823 unités de Survie** pour chacun. Le raster natif au zoom ×6 mesure **378 pixels pour l’est** et **377 pixels pour l’ouest**. Cet écart d’un pixel appartient à la rasterisation de silhouettes différentes ; les deux mesures sont conservées séparément dans le rapport.

Les deux personnages ont une hauteur et une ligne d’appui comparables sur la planche. Le flanc ouest paraît davantage de profil que le flanc est et occupe moins de largeur : ce sont deux poses reconstruites, pas les sorties calibrées d’un même modèle 3D. La différence d’azimut, la prise du fusil, les chaussures et la profondeur ne sont pas certifiées 1:1. L’absence d’écusson sur la manche proche de l’ouest est visible ; les détails masqués du flanc opposé ne peuvent pas être évalués depuis cette pose.

Les traces confirment que les corps obliques sont dessinés **sans miroir ni rotation**, avec annulation de la seule compression verticale de la caméra. Leurs canevas complets restent dans les panneaux. Le plus grand écart mesuré entre un pivot d’image et le point du jeu est **0,0001013 pixel**, sous la tolérance de 0,001 pixel du banc. Cette précision numérique vérifie le placement de la métadonnée ; elle ne certifie pas l’anatomie des appuis.

Sur ce fond natif vert gris sombre, aucun halo marqué n’apparaît autour des nouvelles silhouettes à l’échelle de la planche. L’alpha faible des fichiers originaux est conservé. Les mesures isolent la texture réellement dessinée, y compris le cache de rendu éventuel, et excluent l’ombre au sol, la grille et les guides de collision.

## Sélection, chargement et sauvegarde

Pour l’Auriga, `individualSpriteForView(subject, "three-quarter")` retourne toujours l’est V158, tandis que `individualSpriteForHeading(subject, "three-quarter", Math.PI)` retourne l’ouest V159. Le nouveau dorsal est le seul défaut de projection remplacé dans ces panneaux.

Dans la fixture de chargement, l’image est est déjà décodée et seule la ressource ouest est remplacée provisoirement par un `NativeImage` non décodé. Le renderer dessine **zéro PNG** et conserve trois opérations de remplissage, dont le corps tactique au-delà de son ombre. Il ne retourne pas l’image est et ne substitue pas silencieusement le dorsal. Le remplacement de la ressource est restauré après le panneau.

Les **sept fixtures** passent leur codec de sauvegarde et restent inchangées après dessin : six utilisent `serializeRun`/`restoreRun`, celle de l’APC utilise `encodeWorld`/`decodeWorld`. Les acteurs, leur rayon, les projectiles, le hasard et l’état physique du véhicule ne sont pas modifiés par ces rendus. Le contrôle APC conserve son empreinte **9,2 × 3,65 unités d’expédition** ; la rotation physique appliquée après le châssis reste distincte de l’image, dont la transformation est droite au cap π.

## Limites de cette preuve

Le contrôle atteste des renderers exécutés sur Canvas natif avec les véritables PNG du registre. Il repose sur des scènes préparées, sans partie navigateur, téléphone, manette physique, animation complète ni playtest humain. Les deux flancs statiques couvrent la sélection est/ouest ; ils ne fournissent pas de vues nord/sud ni de cycle à huit directions. Call et l’APC sont des contrôles de non-régression hérités, pas des créations V159.

Les images restent **en attente de revue artistique**. Les comparaisons de hauteur, les empreintes des fichiers et les sauvegardes valides ne constituent ni une approbation visuelle 1:1 ni un statut `VERIFIED_IN_GAME`. Les références et les écarts de génération sont suivis séparément dans le [manifeste V159](../../../data/individual-sprites-v159.json) et le [journal de génération](../../../data/generation-individual-sprites-v159.json).
