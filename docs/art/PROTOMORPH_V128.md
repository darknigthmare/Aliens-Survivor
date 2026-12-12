# Protomorph de Covenant — lot v1.28

Quatre PNG distincts ont été produits le 10 décembre 2026 pour remplacer le Guerrier de 1986 dans la vallée de Planète 4. Ils restent au statut **DRAWN** : ce lot livre des dessins et leurs exports, sans intégration runtime ni certification 1:1.

Le [registre de production](../../data/protomorph-art.v128.json) conserve les prompts exacts, l'image source de chaque édition, les empreintes SHA-256, les limites et le rejet de la correction de démarche. L'ancien blocage v1.22 reste conservé sans modification dans [le registre historique](../../data/sprite-production-gaps.v122.json).

| Pose | Master conservé | Export RGBA 768 × 768 | Contrôle |
| --- | --- | --- | --- |
| `alert` | [Source](../../masters/xeno_protomorph/v128/alert.png) | [PNG](../../assets/enemies/xeno_protomorph/covenant_2017/alert.png) | Appuis immobiles, corps et queue complets |
| `stalk_a` | [Source](../../masters/xeno_protomorph/v128/stalk_a.png) | [PNG](../../assets/enemies/xeno_protomorph/covenant_2017/stalk_a.png) | Grand appui de traque, est |
| `passing` | [Source](../../masters/xeno_protomorph/v128/passing.png) | [PNG](../../assets/enemies/xeno_protomorph/covenant_2017/passing.png) | Jambe en passage, est |
| `stalk_b` | [Source](../../masters/xeno_protomorph/v128/stalk_b.png) | [PNG](../../assets/enemies/xeno_protomorph/covenant_2017/stalk_b.png) | Phase trop proche de `stalk_a`, appui opposé non validé |

Les quatre masters générés mesurent 1 254 × 1 254 px. L'export les redimensionne à 768 × 768 sans recadrage, translation ni inversion. Le fond est transparent ; les contours alpha restent éloignés des quatre bords. Aucun plan, photogramme ou son du film n'a été importé.

## Référence et identité

La [page de production MPC sur Alien: Covenant](https://www.mpcvfx.com/en/filmography/alien-covenant/), déjà citée dans le dépôt, a été relue le 10 décembre. MPC décrit des proportions non humaines, une signature physique distincte du personnage en costume et des mouvements issus de plusieurs animaux. La page parle du **Xenomorph** ; **Protomorph** est l'identifiant local de la variante dans ce projet.

Le prompt nomme directement la créature et le film. Les dessins montrent un dôme lisse, un torse étiré, de longs membres et une queue entière, en remplacement de la morphologie de Guerrier d'*Aliens*. Cette inspection descriptive ne remplace pas une comparaison aux références multivues approuvées. Le résultat conserve un biais latéral plus marqué que la caméra plongeante à 35° demandée.

## Calage des pieds

Le pivot demandé `(0,5 ; 0,68)` n'a pas été respecté par le générateur. L'extrémité basse des pieds a été mesurée dans chaque moitié de l'export, puis moyennée. Cette mesure fournit une estimation de calage, pas une reconstruction du sol : un pied levé ne représente pas un appui réel.

| Pose | Estimation normalisée entre les deux pieds |
| --- | --- |
| `alert` | `(0,539 ; 0,818)` |
| `stalk_a` | `(0,522 ; 0,800)` |
| `passing` | `(0,514 ; 0,797)` |
| `stalk_b` | `(0,496 ; 0,803)` |

Le point commun recommandé pour un premier contrôle en jeu est **`(0,52 ; 0,81)`**, avec une incertitude de 24 px sur l'export. Le bassin reste approximativement au même endroit entre poses ; le centre de la boîte alpha est inutilisable comme pivot à cause de la queue. Il faut vérifier ce point sur grille et cercle de collision, ainsi que l'absence de glissement, avant d'intégrer la boucle.

## Animation et tentative refusée

Les trois poses dérivées utilisent la même image de base. La première sortie `stalk_b` conserve cependant presque la même phase de jambes que `stalk_a`. Une édition supplémentaire décrivant explicitement l'inversion des appuis a reçu un refus `moderation_blocked` au stade de sortie, identifiant `69976ed4-cf1d-4ac9-8a3a-e0a55ea003f0`. La génération a été arrêtée ; aucun prompt de contournement ni nouvelle tentative n'a suivi. Le premier dessin reste conservé comme brouillon avec cette limite visible.

Restent ouverts : véritable appui opposé, contrôle de la boucle, harmonisation de caméra, variantes de huit directions, attaques et morts, découpe indépendante de la queue et des membres, revue des références et des droits, puis contrôle au zoom de jeu. Aucun statut APPROVED ou VERIFIED_IN_GAME n'est attribué par ce lot.

## Suivi intégration

Les poses disponibles sont intégrées dans les rendus de jeu. Voir le [rapport v1.28](../bible/161_V128_CARTES_CREATURES.md) et la [planche des poses](film-creature-poses-v128.png). Le statut artistique reste brouillon, sans approbation 1:1.
