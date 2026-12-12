# Runner d’Alien³ — production partielle v1.28

Deux sprites originaux du Runner de 1992 sont dessinés : **alert** et **stalk_a**. Le [manifeste](../../data/runner-art.v128.json) contient les prompts exacts, les empreintes des fichiers, les références héritées et le refus de génération. Les deux [masters](../../masters/xeno_runner/v128) sont conservés sans retouche ; les [exports indépendants](../../assets/enemies/xeno_runner/alien3_1992) sont en PNG RGBA 768 × 768 px.

## Résultat de production

| Pose | Génération du 10 décembre 2026 | Fichier |
| --- | --- | --- |
| alert | Réussie | `alert.png` |
| stalk_a | Édition de la première image réussie | `stalk_a.png` |
| passing | Refus `moderation_blocked` au stade de sortie | Aucun fichier livré |
| stalk_b | Non tentée après le refus | Aucun fichier livré |

Le premier appel nommait directement le Runner / Dog Alien Xenomorph d’*Alien³* (1992). La deuxième image a été produite par édition référencée. Le troisième appel a été refusé avec l’identifiant `1a2e7516-7080-4b0a-83ed-25f9a38a1912`, catégorie `other`. **La production s’est arrêtée immédiatement : aucun essai reformulé, aucune pose supplémentaire.** Le refus historique du lot v1.22 reste conservé dans son registre ; il n’est pas remplacé par ce résultat partiel.

## Identité et sources

Le dessin vise le quadrupède rapide F92 : dôme crânien lisse, matériaux brun bronze, torse bas et queue segmentée entière. Les tubes dorsaux et la posture debout du Guerrier de 1986 sont absents. Ces traits sont les critères de production de ce lot ; ils ne sont pas déclarés nouvellement certifiés par un examen du film.

Les deux dessins ont été inspectés visuellement à leur résolution de génération. La pose `stalk_a` étend la main proche vers l’avant et la patte arrière proche vers l’arrière ; elle diffère de la pose d’alerte, tout en conservant le volume principal du crâne et du thorax. La forme exacte du cou, des côtes, des articulations et des segments de queue demande encore un contrôle humain.

La référence documentaire demeure [les fiches v66-f92-001 et v66-f92-002](../../data/franchise/references/films-multireference-v66.json), qui distinguent l’adulte à l’écran et la maquette de tournage. Leur liste `verifiedViews` est vide ; une ancienne vignette d’atelier ne prouve ni la palette finale ni les proportions du film. Le [catalogue de provenance des moules](../../data/franchise/references/mold-provenance-v56.json) et la [présentation du fabricant NECA](https://store.necaonline.com/blogs/san-diego-comic-con/sdcc-2019-day-3-ultimate-alien-3-dog-alien-ultimate-alien-big-chap-and-1-4-scale-big-chap) apportent des pistes complémentaires, sans transformer une figurine en modèle cinéma approuvé. Aucun média tiers n’a été copié dans les fichiers de jeu.

L’identité [xeno_runner_1992](../../data/alien-base-links.v1.json) reste liée documentairement à `bio.xenomorph.runner`. Aucun changement de lore, de statistiques, de comportement ou de sauvegarde n’est livré par ce lot artistique.

## Ancrage, dimensions et transparence

Les masters font 1254 × 1254 px. Seul un redimensionnement Lanczos vers 768 × 768 a été effectué ; pas de détourage, de déplacement, de peinture ni de nettoyage de l’alpha.

| Pose | Limites visibles dans le PNG, alpha ≥ 64 | Bas de silhouette dans le master |
| --- | --- | --- |
| alert | `[10,175,734,577]` | 943 / 1254 ≈ 0,752 |
| stalk_a | `[21,169,757,569]` | 929 / 1254 ≈ 0,741 |

La silhouette visible n’est pas coupée. Les masters ont néanmoins un résidu d’alpha inférieur à 8/255 hors du contour principal ; il est conservé dans les exports. Les deux empreintes et pixels sont distincts.

Le pivot demandé `[0.5,0.68]` n’a pas été respecté par la composition générée. Le bassin se situe visuellement autour de x = 450 dans le master, et sa projection d’appui autour de y = 928. Un pivot commun **`[0.36,0.74]`** est proposé sous le bassin. Il s’agit d’une **estimation manuelle**, non d’une mesure anatomique approuvée. Pour un point de collision centré entre bassin et épaules, `[0.5,0.74]` est une autre hypothèse ; le moteur doit choisir et contrôler l’alignement en jeu. La largeur de travail prévue reste 4,1 m, sans prétendre être une dimension canonique.

## Vérifications et reste à faire

Contrôles techniques exécutés : deux PNG RGBA 768 × 768, deux masters conservés, empreintes SHA-256, contours à alpha 64 dans la cellule, reproduction pixel pour pixel du redimensionnement, absence de fichiers inventés pour les deux poses non livrées. Inspection visuelle des deux images générées effectuée ; comparaison primaire image par image non effectuée.

**Statut artistique : DRAWN.** Intégration dans le chargeur, rendu au zoom de jeu, pivot réel, continuité des deux appuis et sauvegardes ne sont pas évalués dans ce sous-lot. Les deux autres poses, les directions supplémentaires, les attaques, les morts et le découpage de la queue restent manquants. Le dessin est davantage de profil que la projection 3/4 finale et doit être revu avec celle-ci. Aucun certificat de fidélité 1:1, aucune permission de diffusion commerciale et aucun cycle d’animation complet ne sont revendiqués.

## Suivi intégration

Les poses disponibles sont intégrées dans les rendus de jeu. Voir le [rapport v1.28](../bible/161_V128_CARTES_CREATURES.md) et la [planche des poses](film-creature-poses-v128.png). Le statut artistique reste brouillon, sans approbation 1:1.
