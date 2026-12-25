# Revue indépendante — générateur V161

**Verdict : conserver les deux vues pour la revue en jeu. Aucune correction obligatoire identifiée dans les PNG inspectés.** Les images restent `GENERATED_REVIEW_PENDING`, sans homologation artistique ni certification 1:1.

L’inspection a porté sur les deux dorsaux V145 et les deux nouvelles vues trois quarts. Les empreintes et mesures sont consignées dans `generator-independent-review.json`. Aucune image, donnée, ressource ou code du jeu n’a été modifié pendant cette revue.

## Conception originale et pièces

Les vues V161 conservent le couvercle octogonal gris-vert, le verre et la bague centrale boulonnée, les quatre pattes cardinales de la bague, les quatre petites attaches de couvercle, les quatre panneaux de service supérieurs, les quatre tuyaux d’angle, les trois grandes ailettes de refroidissement de chaque côté, les deux évents à trois fentes et les deux bandes de danger opposées. Les parois verticales et leurs trappes restent une extension originale de la vue dorsale historique.

L’angle montre une vraie hauteur de boîtier avec ses faces avant et droite. Le verre devient une ellipse lisible et le sujet s’intègre visuellement à une projection trois quarts. L’image 2D ne permet pas de mesurer ou de certifier la caméra annoncée à 35 degrés.

## Cohérence intact/détruit

La seconde image conserve le cadrage et la disposition des pièces. Elle reprend la vitre sombre brisée, les deux fractures principales du carter, les ailettes pliées et les deux ouvertures avec fils du dorsal détruit. Le canevas commun mesure **1 312 × 1 199 pixels**. L’intersection sur union des silhouettes à alpha ≥ 32 est **0,9910512644**. Le déplacement du centroïde de silhouette est de **−0,10 pixel en X et −2,61 pixels en Y**, ce qui reste faible par rapport au canevas.

## Alpha et marges

Aucun pixel d’alpha ≥ 32 ne touche le bord du canevas. Les bornes utiles sont `[78,178,1231,1038]` pour l’intact et `[75,177,1232,1036]` pour le détruit. Les marges latérales utiles sont d’environ 5,7 à 6,2 %, donc inférieures aux 8 % demandés, sans morceau utile coupé.

La prévisualisation brute laisse apparaître une petite frange colorée au bord gauche. Le contrôle numérique ne trouve **aucun pixel fortement saturé à alpha ≥ 32 dans cette région**. Les couleurs parasites y appartiennent aux pixels presque transparents. Les deux fichiers V161 contiennent des résidus d’alpha 1 sur certains bords du canevas ; il ne faut donc pas déclarer les marges entièrement nulles au niveau des octets. Le compositing réel doit respecter l’alpha.

## Ancre et voyant

L’ancre commune `[0,5 ; 0,63]` correspond à `(656 ; 755,37)` pixels et évite un déplacement d’état provoqué par des métadonnées différentes. Elle reste une estimation du centre de l’emprise au sol. Le centre du voyant déclaré est **(638 ; 492)** pixels, à l’intérieur du verre, avec des rayons de **88 et 46 pixels** qui restent dans la bague. Le rendu de l’état détruit doit supprimer l’éclairage de fonctionnement.

## Limites de cette revue

Il s’agit d’une inspection indépendante des sources et de mesures de pixels. Elle ne constitue pas un test de partie dans un navigateur, une vérification d’occlusion en mission, une animation de destruction ou une validation sur appareil. Aucun nouveau cycle ni jeu de directions n’est présent.
