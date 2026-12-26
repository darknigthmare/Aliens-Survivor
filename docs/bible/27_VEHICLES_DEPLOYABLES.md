# 27 — Véhicules et déployables

Le [remorquage de l’APC au Power Loader](177_V144_LA_BOITE_NOIRE.md#remorquer-lapc) est jouable en exploration libre depuis la v1.44.

## Usages dans le jeu

| Mode | Rôle du véhicule |
| --- | --- |
| Survie du convoi APC | Le M577 est un [soutien du personnage](07_ABILITIES.md) et le point d’embarquement à la fin du contrat. Le joueur reste à pied. |
| Exploration libre | Le joueur peut conduire les engins présents sur le site. Les accès entre secteurs et les objectifs de reconnaissance se font à pied. |
| Expédition de survie de Hadley | Conduire est facultatif. Le joueur descend pour ouvrir un coffre, appeler le dropship et tenir la plateforme pendant 30 s. |
| Campagne de Hadley | La deuxième mission exige de dégager le passage sud au Power Loader et de laisser une charge en soute. L’état mécanique et l’énergie des engins persistent entre les sorties. La cinquième sortie requiert le chargeur puis l’APC ou le Cheyenne. La septième demande d’escorter le fret en APC. |

La conception initiale prévoyait d’abord les trajets scénarisés. Les [premières expéditions](147_EXPEDITIONS_V114.md) ont introduit la conduite et le vol libres des deux véhicules de transport. Le [chapitre 169](169_V136_ESCOUADE_VEHICULES.md) détaille les commandes de la v1.36 et le parcours de fret.

## Gabarits du prototype v1.41

| Engin | Longueur × largeur en jeu | Usage |
| --- | --- | --- |
| APC M577 | 9,2 × 3,65 m | Transport au sol à Hadley et sur le littoral de Fiorina |
| UD-4L Cheyenne | 25,2 × 10,4 m | Survol de l’extérieur de Hadley et de la vallée de Planète 4 |
| Power Loader | 2,4 × 1,9 m | Manutention à Hadley, avec une place pour le pilote |

Le moteur vérifie l’emprise orientée des engins au sol pendant les déplacements et les virages. Le Cheyenne peut survoler une paroi ou un véhicule. Pour se poser, il lui faut une surface dégagée et un accès libre pour sortir. En cas de refus, le pilote peut changer de position et réessayer.

Le Power Loader transporte une seule caisse ou bobine. La vitesse maximale en charge atteint 65 % de la vitesse à vide, et le pivot ralentit à 75 % de sa vitesse habituelle. Le moteur vérifie aussi le dégagement de la charge pendant les virages. Les caisses au sol laissent le chemin libre aux piétons.

## Passage sud, soutes et soins

À Hadley, les trois [bobines du passage sud](../../prototype/world-freight-passage.mjs) bloquent la marche et la conduite au sol. Leur rayon atteint 0,7 m. Pour dégager les 4,8 × 5 m du passage, il faut sortir chaque bobine en entier. La pose demande un espace libre, à distance des accès, de la plateforme, du quai et des personnes.

La [manutention](../../prototype/world-freight.mjs) demande une vitesse de 0,1 m/s au plus. Le pilote du chargeur vise le bord d’un transport posé à 3,3 m au maximum. Chaque soute de l’APC et du Cheyenne accepte une charge. Pour reprendre celle-ci, vider les pinces et prévoir assez de place entre les deux engins. La charge suit son transport, y compris en vol.

Seules les caisses A et B livrées au quai fournissent chacune un soin de 35 PV au maximum. Une charge en soute ne compte pas comme livraison au quai. Lors d’une extraction réussie en [campagne](170_V137_CAMPAGNE_SECOURS.md), les livraisons rapportent de l’expérience aux équipiers évacués et les soins du quai encore disponibles rejoignent le dossier, dans la limite de six réserves.

## Usure et entretien des engins pilotables

Les [jauges du moteur](../../prototype/world-maintenance.mjs) vont de 0 à 100 %. Les déplacements consomment du carburant ou de la batterie et usent la motricité. Les virages consomment aussi de l’énergie et usent la direction. La consommation liée à la distance du Power Loader augmente de 35 % en charge. Le Cheyenne consomme encore 0,08 point par seconde en vol stationnaire.

| État | Effet en jeu |
| --- | --- |
| Choc à partir de 25 % de la vitesse maximale du sens de marche | La marche avant endommage la direction, la marche arrière touche la motricité. Les dégâts augmentent avec la vitesse. |
| Contact hostile qui blesse le pilote au sol | Le véhicule perd 3 points de direction si le contact vient de l’avant, ou de motricité s’il vient de l’arrière. |
| Motricité ou direction sous 35 % | La vitesse ou la rotation baisse progressivement. À zéro, il reste respectivement 28 % de la vitesse ou 35 % de la rotation. |
| Énergie à 20 % ou moins | Le pilote reçoit une alerte. À zéro, la vitesse se limite à 18 %. Le Cheyenne ne peut plus décoller. En vol, il conserve une commande de secours pour se poser. |

À pied, à 2 m au maximum du bord d’un engin posé et arrêté, avec son centre en vue, **H** ou **LT / L2** restaure une jauge par pression. Le dépannage d’une panne passe en premier, suivi du plein puis de la révision. Dans **Escouade → Entretien**, **Réparer** traite la pièce la plus atteinte. **Ravitailler** ou **Recharger** rétablit l’énergie. Ces opérations sont immédiates et ne consomment aucun soin.

À Hadley, les [spécialistes](26_SQUADS_COMPANIONS.md#spécialistes-de-hadley) permettent de réduire la consommation des transports ou de réparer les engins à proximité. En campagne, le [Hangar](171_V138_BASE_ET_DEFENSE.md) révise les trois engins contre du stock de base. Le niveau du Hangar détermine aussi le gain automatique à la relève.

## Secours et postes de bord à Hadley

Avec **L**, **L3** ou **Escouade → Secours**, le joueur accède aux [postes et interventions](../../prototype/world-recovery.mjs). Le pilote peut affecter trois recrues distinctes aux postes Navigation, Mécanique et Secours. Les affectations des survivants persistent en campagne et ne prennent effet qu’une fois les personnes à bord de l’APC ou du Cheyenne. Le [guide du convoi](172_V139_RELEVE_ET_CONVOI.md) précise les bonus et le rôle du médecin.

### Flancs et treuil

Un choc dans un virage ou une attaque latérale peut abîmer un flanc. Sous 50 % d’intégrité, tourner de ce côté devient progressivement plus lent. Un flanc à zéro conserve 40 % de son efficacité. L’entretien à pied, l’option **Réparer un flanc** et le Hangar permettent de rétablir les flancs.

Pour engager le treuil, immobiliser l’APC ou le Cheyenne au sol, en vue de l’engin à tirer. Le centre de l’engin visé doit être à 18 m au maximum du bord du transport. Les deux vitesses doivent rester à 0,1 m/s au plus. Le treuil peut déplacer un Power Loader vide ou un APC sans fret ni patient. Le Cheyenne peut tracter un autre engin, mais il reste exclu des cibles.

Le treuil attire l’engin à 2 m/s et se libère au contact d’un obstacle. **Libérer le treuil** permet aussi d’interrompre l’opération. Si la traction aboutit à proximité immédiate du transport, les jauges et les flancs de la cible remontent à 35 % au minimum. Un obstacle rencontré trop tôt peut imposer de déplacer le transport avant de réessayer.

### Nacelle et transfert

Pour Liv, l’engin doit être à l’arrêt avec les pinces libres. La nacelle transporte une personne jusqu’au quai. Le Power Loader subit les mêmes réductions de vitesse et de rotation qu’avec une charge de fret. Le [transfert médical](../../prototype/world-relief.mjs) se déroule ensuite en transport dans la cinquième sortie. Les patients restent attachés à l’engin qui les a embarqués. La stabilité passe de **Stable** à **Fragile** sous 80 %, puis à **Sous surveillance** sous 45 %.

## Conduite de l’APC et rail nord

À bord de l’APC de Hadley, **Secours → Conduite** permet de confier le volant à un équipier embarqué. Le pilote choisit le dépôt, la piste de transfert ou le poste Est. La délégation demande de rester à proximité de la piste et de libérer le treuil. Le conducteur utilise les [commandes du véhicule](../../prototype/world-driver.mjs) et adapte le freinage à la distance restante. La vitesse demandée en marche avant ne dépasse pas 12 m/s ou 15 m/s avec Vale.

L’action **Arrêter l’APC** freine jusqu’à l’arrêt. Les commandes de déplacement et de freinage rendent la main au joueur. Un obstacle détecté sur la trajectoire interrompt la conduite déléguée. Dégager l’itinéraire puis redonner la destination permet de repartir.

En [sortie 7](173_V140_DERNIERE_FREQUENCE.md), en exploration ou en horde, **Former le convoi** au dépôt lance une navette de fret sur le rail parallèle à la piste. L’APC doit rester sur la piste pour accompagner sa progression. La navette avance jusqu’à 14 m/s. La livraison exige son arrivée au terme des 103 m et un arrêt continu de 2,5 secondes de l’APC à 7 m au maximum du poste Est. Pour conclure, utiliser **Débarquer** dans le panneau Conduite, au poste Est après la livraison.

## Interventions de terrain en v1.41

| Panneau de Secours | Véhicule | Règle de terrain |
| --- | --- | --- |
| Évacuation | APC ou Cheyenne | Après la stabilisation, approcher la coque à 2 m. Garder le véhicule au sol et à l’arrêt à 3 m du poste de soins pendant 3 s. Un espace dégagé permet une dépose d’urgence. |
| Convoi | APC avec conducteur à bord | Tracer jusqu’à huit étapes à l’extérieur. Choisir l’escorte en file, à gauche ou à droite. Les trois allures visent 7, 13 ou 20 m/s. La direction et le frein rendent le volant au joueur. |
| Chantier | Power Loader | Saisir puis déposer les décombres, le générateur et l’étai. La pose exige 2 s à l’arrêt. À pied, rester 10 s près du treuil de chaque berceau libre donne accès au même résultat. |

Les [commandes et conditions de reprise](174_V141_INTERVENTIONS_DE_HADLEY.md) distinguent le convoi libre, le rail de fret et les livraisons médicales. Le [conducteur](../../prototype/world-convoy.mjs) tient compte de l’espace disponible autour du véhicule. Si la voie est bloquée, le joueur peut corriger son trajet et demander un nouveau calcul. La navette aérienne accompagne l’APC et rejoint son aire quand le joueur descend.

## Défenses de proximité à Hadley

À pied, ouvrez **Fortifications** avec **G**, **R3** ou le panneau **Escouade**. Les trois parcours de Hadley donnent au départ 10 matériaux, avec une capacité de 30. La limite de six [installations](../../prototype/world-defense.mjs) s’applique à l’ensemble des secteurs de la sortie.

| Installation | Matériaux | PV | Effet |
| --- | ---: | ---: | --- |
| Barricade | 3 | 120 | Ralentit les contacts hostiles qui doivent la contourner ou la détruire. Le groupe peut la traverser. |
| Générateur | 4 | 80 | Réduit de moitié les dégâts reçus par les barricades et les verrous dans un rayon de 18 m. Il reste lui-même vulnérable. |
| Verrou | 2 | 90 | Ferme une porte des deux côtés. Les deux faces partagent la même intégrité et peuvent être alimentées depuis l’un ou l’autre secteur. |

Le jeu cherche un emplacement libre à 2,9 m pour une barricade ou un générateur. Lisez la direction proposée avant de confirmer. **Condamner** demande de rejoindre un seuil en vue à 2,8 m au maximum. La fermeture interrompt aussi le passage du joueur, des alliés et des civils. Une destruction ou l’action gratuite **Décondamner** rouvre la porte.

À pied, en vue et à 8 m au maximum du joueur, Paz réduit de 1 le coût de chaque pose et Orin fournit une alimentation de secours dans un rayon de 8 m autour du joueur. Deux alimentations ne cumulent pas leurs effets.

Un contact qui atteint une installation inflige par seconde 12 points de dégâts pour un facehugger, 18 pour un guerrier et 30 pour une élite, avant réduction. Les attaques simultanées s’additionnent. **Réparer** rend toute son intégrité à l’installation endommagée la plus proche pour 1 matériau. **Recycler** une barricade ou un générateur, ou **Décondamner** une porte, rend la moitié du coût réellement payé, arrondie à l’entier inférieur. Ces actions demandent une ligne de vue et une distance maximale de 3 m, réduite à 2,8 m pour les verrous.

## Sources et part originale

Le [registre des deux véhicules](../../data/expedition-vehicles.v114.json) conserve les références de maquettes de tournage, les illustrations originales et leurs empreintes. Le dessin du Power Loader utilise des formes animées dans Canvas. Les gabarits en mètres, la conduite, la mission de fret et les soins de quai sont des choix de conception. Les [sources de Hadley](../art/HADLEY_WORLD.md) et les [parcours de Fiorina et de Planète 4](../art/WORLD_SITES.md) distinguent les lieux de référence des raccords de jeu.

Le M577 et le Cheyenne relèvent du cadre d’*Aliens* (F86). Leur affectation respective à Fiorina (F92) et à Planète 4 (C17) fait partie des exercices de reconnaissance du jeu. Les trois engins restent à examiner selon les [critères de fidélité](06_CANON.md) avant toute conclusion sur leurs proportions ou leurs animations.

## Cibles de conception à suivre

- Décliner les engins selon chaque œuvre et distinguer les trajets d’insertion ou d’extraction scénarisés du pilotage libre. Pour l’APC, vérifier l’inertie, le rayon de braquage, les accès et les animations de tourelle selon la configuration retenue.
- Étudier l’immobilisation complète, la destruction et l’évacuation de l’équipage sans bloquer une mission. Tester les sorties en espace encombré. Élargir la caméra sans changer la portée de jeu.
- Conserver des couches distinctes pour coque, roues, tourelle, portes, ombre, effets et épave. Le chariot cargo, le rover et la plateforme de maintenance restent des pistes originales.
- Vérifier les itinéraires d’escorte après la pose de chaque défense. Pour les futurs déployables, spécifier sol valide, coût, durée, démontage et limites. Le catalogue cible couvre sentinelle, barricade, balise, mine fictive, relais, kit médical et projecteur. Leurs états d’avancement dépendent du contrat.
