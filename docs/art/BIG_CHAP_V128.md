# Big Chap — tentative de production v1.28

**État : MISSING. Date : 10 décembre 2026. Zéro PNG créé.**

Le lot demandé conserve les quatre poses `alert`, `stalk_a`, `passing` et `stalk_b` du [registre v1.22](../../data/sprite-production-gaps.v122.json), pour Big Chap d’*Alien* (1979), dans le secteur `nostromo-b`. Le [journal de tentative v1.28](../../data/big-chap-art.v128.json) contient le prompt exact, les chemins prévus et le résultat du service. L’historique v1.22 est préservé.

Une génération normale de l’image de base `alert` a été soumise à `image_gen.imagegen`, avec fond transparent. Le service a renvoyé **HTTP 400, `moderation_blocked`**, à l’étape de sortie, catégorie `other`. Identifiant de requête : `7691cae7-5b29-4c19-8cde-a7bbbb7cb986`. La production s’est arrêtée après ce refus explicite. Les trois poses dérivées n’ont pas été tentées. Aucun autre modèle ni reformulation n’a été utilisé.

## Références consultées

| Source | Contrôle effectué | Portée et limites |
| --- | --- | --- |
| [Academy Museum — tête portée dans Alien (1979)](https://www.academymuseum.org/collection/alien-headpiece) | Texte et photographie d’en-tête examinés le 10 décembre 2026 | Identité de l’accessoire, crâne, mâchoire, tubes et matériaux documentés : fibre de verre moulée, latex, aluminium, câbles métalliques. La tête seule ne valide ni le corps entier ni une animation de marche. |
| [NECA — Big Chap et Dog Alien](https://store.necaonline.com/blogs/san-diego-comic-con/sdcc-2019-day-3-ultimate-alien-3-dog-alien-ultimate-alien-big-chap-and-1-4-scale-big-chap) | Texte de la page examiné le 10 décembre 2026 | Les produits Big Chap du quarantième anniversaire et Dog Alien sont nommés séparément. Une figurine reste une référence complémentaire ; aucun export du jeu n’en est extrait. |

La photographie muséale consultée reste hors du dépôt. Aucune image, texture ni capture de film tierce n’est livrée dans ce lot.

## Contrat graphique conservé

La cible est le phénotype de 1979 : dôme crânien allongé et lisse, corps biomécanique maigre et humanoïde, longs doigts, tubes dorsaux et queue complète. Le crâne strié découvert du Guerrier de 1986 constitue une autre variante. La pose oblique vers l’est, la traque et les valeurs d’échelle sont des adaptations pour le jeu ; aucune concordance 1:1 n’est attestée.

Les exports prévus font 768 × 768 px, RGBA, avec pivot normalisé `[0.5, 0.68]`. Les futurs masters appartiennent à `masters/xeno_big_chap/v128`. Ces paramètres n’ont pas été mesurés sur une image produite. Aucun répertoire de faux exports n’a été ajouté.

Les contrôles de silhouette, proportions, alpha, pivots, cohérence entre poses et rendu en jeu restent **non évalués**, ainsi que les autres directions, attaques et morts. Le rendu de substitution par Guerrier reste inchangé à l’issue de cette tentative. L’identité de référence et le prompt ne constituent ni une validation artistique ni une licence de diffusion.
