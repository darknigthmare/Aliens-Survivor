# 27 — Véhicules et déployables

## Trois usages dans le jeu

| Mode | Rôle du véhicule |
| --- | --- |
| Survie du convoi APC | Le M577 est un [soutien du personnage](07_ABILITIES.md) et le point d’embarquement à la fin du contrat. Le joueur reste à pied. |
| Exploration libre | Le joueur peut conduire les engins présents sur le site. Les accès entre secteurs et les objectifs de reconnaissance se font à pied. |
| Expédition de survie de Hadley | Conduire est facultatif. Le joueur descend pour ouvrir un coffre, appeler le dropship et tenir la plateforme pendant 30 s. |

La conception initiale prévoyait d’abord les trajets scénarisés. Les [premières expéditions](147_EXPEDITIONS_V114.md) ont introduit la conduite et le vol libres des deux véhicules de transport. Le [chapitre 169](169_V136_ESCOUADE_VEHICULES.md) détaille les commandes de la v1.36 et le parcours de fret.

## Gabarits du prototype v1.36

| Engin | Longueur × largeur en jeu | Usage |
| --- | --- | --- |
| APC M577 | 9,2 × 3,65 m | Transport au sol à Hadley et sur le littoral de Fiorina |
| UD-4L Cheyenne | 25,2 × 10,4 m | Survol de l’extérieur de Hadley et de la vallée de Planète 4 |
| Power Loader | 2,4 × 1,9 m | Manutention à Hadley, avec une place pour le pilote |

Le moteur vérifie l’emprise orientée des engins au sol pendant les déplacements et les virages. Le Cheyenne peut survoler une paroi ou un véhicule. Pour se poser, il lui faut une surface dégagée et un accès libre pour sortir. En cas de refus, le pilote peut changer de position et réessayer.

Le Power Loader transporte une seule caisse. La vitesse maximale en charge atteint 65 % de la vitesse à vide, et le pivot ralentit à 75 % de sa vitesse habituelle. Le moteur vérifie aussi le dégagement de la caisse pendant les virages. Les caisses au sol laissent le chemin libre aux piétons.

La manutention demande une vitesse de 0,1 m/s au plus. Les livraisons restent propres à la partie. Elles donnent des soins au quai sans accorder de crédits, d’XP ou de progression dans les objectifs.

## Sources et part originale

Le [registre des deux véhicules](../../data/expedition-vehicles.v114.json) conserve les références de maquettes de tournage, les illustrations originales et leurs empreintes. Le dessin du Power Loader utilise des formes animées dans Canvas. Les gabarits en mètres, la conduite, la mission de fret et les soins de quai sont des choix de conception. Les [sources de Hadley](../art/HADLEY_WORLD.md) et les [parcours de Fiorina et de Planète 4](../art/WORLD_SITES.md) distinguent les lieux de référence des raccords de jeu.

Le M577 et le Cheyenne relèvent du cadre d’*Aliens* (F86). Leur affectation respective à Fiorina (F92) et à Planète 4 (C17) fait partie des exercices de reconnaissance du jeu. Les trois engins restent à examiner selon les [critères de fidélité](06_CANON.md) avant toute conclusion sur leurs proportions ou leurs animations.

## Cibles de conception à suivre

- Décliner les engins selon chaque œuvre et distinguer les trajets d’insertion ou d’extraction scénarisés du pilotage libre. Pour l’APC, vérifier l’inertie, le rayon de braquage, les accès et les animations de tourelle selon la configuration retenue.
- Étudier les états endommagé, immobilisé et évacué. Tester la destruction pendant l’embarquement et les sorties en espace encombré. Élargir la caméra sans changer la portée de jeu.
- Conserver des couches distinctes pour coque, roues, tourelle, portes, ombre, effets et épave. Le chariot cargo, le rover et la plateforme de maintenance restent des pistes originales.
- Pour chaque déployable, spécifier sol valide, coût, durée, démontage, limite par joueur et protection du chemin critique. Le catalogue cible couvre sentinelle, barricade, balise, mine fictive, relais, kit médical et projecteur. Leurs états d’avancement dépendent du contrat.
