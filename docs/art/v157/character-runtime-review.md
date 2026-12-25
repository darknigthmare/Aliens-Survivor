# V157 — Revue de la planche personnages

**Image inspectée :** `character-runtime.png`, 1920 × 2546 px, SHA256 `935d8847ace8ff62ed1efac5a7f97d2d7638d3975701823fbfd89dc6c00bfe6b`. Inspection visuelle de la planche produite par `node scripts/render_art_v157.mjs` le 14 décembre 2026.

## Résultat du contrôle de rendu

La planche appelle le vrai `drawFranchiseEnemy`, avec décodage natif des PNG. Elle comprend **neuf panneaux** : pour chaque identité, dorsal historique vers l’est, nouvelle pose trois quarts vers l’est, puis secours tactique vers l’ouest. Chaque colonne utilise le même zoom ×6 et le même pivot local, les rayons de collision du jeu restant 9 pour Call et le technicien, 10 pour le chef.

**PASS — neuf fixtures sauvegardables et inchangées après dessin.** Les six panneaux utilisant une image dessinent exactement un PNG complet et le gardent dans leur viewport. Les trois panneaux occidentaux ne dessinent aucun PNG : le secours tactique existant s’oriente vers l’ouest sans miroir. Les trois variantes V157 sélectionnent bien leurs chemins et SHA attendus. L’erreur maximale de projection du pivot est de **0.000097656 pixel**, dans la tolérance native de 0,001 px ; il s’agit d’un contrôle géométrique de renderer, pas d’une mesure de semelle ou de hauteur humaine.

Le technicien est capturé après **16 ticks réels de core.mjs**, avec `rWindup=15`, `enemyShots=[]` et `effects=[]`. Aucun trait de tir ni flash n’apparaît pendant son cadrage, dans les trois panneaux. La correction mécanique et ses 35 tests ciblés sont documentés séparément dans `recovery-camera-runtime-proof.json` et `.md`, copiés sans modification depuis la preuve de l’agent.

## Observations visuelles

| Sujet | Ce que montre la planche | Écart ou limite conservé |
| --- | --- | --- |
| `fr_call_copy` | La nouvelle silhouette montre cheveux courts, tenue bleu marine/gris bleuté, gilet ajusté sombre, manches longues et bottes. Le personnage est entier et ses appuis restent dans la zone de collision au sol. | Le dorsal V145 porte un gilet kaki/brun avec de grandes poches ; les manches et le costume diffèrent. Aucune concordance 1:1 entre ces deux exports n’est certifiée. La marche est une seule pose figée. |
| `fr_wy_recovery_tech` | Caméra noire d’épaule bien distincte ; parka et pantalon écrus, casquette claire, gants et bottes clairs. Le cadrage n’ajoute aucun effet d’arme. | Le dorsal historique montre une tête sombre sans la même casquette, des accessoires foncés et des badges différents. Les détails de l’appareil, le visage, les coutures et les chaussures restent interprétés. |
| `fr_wy_recovery_lead` | Le PNG du commando V154 est réemployé sans retouche : tenue rembourrée claire, casque/masque métalliques et fusil noir. Même présence au sol, entier dans le panneau. | Aucun costume distinct de chef n’est démontré. Ce rôle et sa place dans l’escouade sont ORI ; le matériau réemployé garde ses limites V154 et son statut de revue. |
| Trois sujets vers l’ouest | Silhouettes tactiques procédurales compactes et orientées, sans retournement des costumes. | Rupture visuelle marquée par rapport aux poses détaillées, attendue du secours existant. Ce ne sont pas trois nouvelles vues occidentales. |

## Échelle et sol

Les trois vues obliques sont de hauteur comparable à ce zoom commun ; le chef est plus large/haut avec son rayon 10 et son facteur 4,3. Call utilise r=9/facteur 4 et le technicien r=9/facteur 3,9. Les pieds se distribuent autour de l’ellipse de contact selon leur pose, sans troncature ni déplacement du pivot au changement de projection. Le pivot du dorsal reste son centre historique, tandis que celui de la pose oblique se situe dans la zone d’appui. Ce raccord géométrique conserve la simulation ; les pixels des semelles ne sont pas censés coïncider exactement avec un unique trait horizontal.

## Limites de validation

- Les références photographiques ne sont pas reproduites dans cette planche. La fidélité de la source est consignée dans les manifestes, sans déduire une certification 1:1 de ce seul rendu.
- Les images restent **GENERATED_REVIEW_PENDING**, et le chef **REUSED_SOURCE_REVIEW_PENDING**.
- Pas d’animation complète, de caméra 35° calibrée, de dimensions métriques officielles, ni de nouvelle vue ouest.
- Le cadrage est vérifié sur la simulation réelle, mais la planche reste une fixture native Canvas ; ce n’est ni une capture de navigateur ni un playtest complet.
- Aucun PNG source, registre ou code de jeu n’a été modifié dans ce sous-chantier. Seuls le renderer de preuve et les fichiers de preuve ont été ajoutés.
