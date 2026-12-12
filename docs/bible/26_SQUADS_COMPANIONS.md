# 26 — Escouades, compagnons et civils

## Périmètre du prototype v1.36

Un joueur dirige jusqu’à trois équipiers contrôlés par le jeu. Le recrutement reste facultatif. Il concerne Hadley’s Hope en Exploration libre et en Expédition de survie, Fiorina 161 et Planète 4. Les trois rôles et les règles de groupe sont des créations originales **ORI**. Les [escouades humaines adverses](159_V126_SECTEURS_ESCOUADES_DOSSIERS.md) gardent leur fonctionnement propre.

Le [chapitre 169](169_V136_ESCOUADE_VEHICULES.md) décrit le départ en mission, les commandes d’escouade et les véhicules qui transportent des équipiers.

## Suivi et secours

À pied, le joueur peut recruter un Marine, un médecin et un éclaireur. Il doit s’approcher à 2,8 m au maximum avec une ligne de vue. La même interaction permet de relever un équipier à terre avec 40 PV. Entre plusieurs équipiers à portée, le secours passe avant le recrutement. Le prototype ne prévoit aucune mort permanente des alliés.

| Équipier ORI | PV au départ | Insigne | Rôle |
| --- | ---: | --- | --- |
| Neri | 100 | Deux chevrons bleus | Marine, le plus résistant du groupe |
| Ilyas | 75 | Croix vert menthe | Médecin, soigne le joueur ou un équipier blessé |
| Voss | 80 | Anneau mauve | Éclaireur, intervient à plus grande distance |

Ilyas rend jusqu’à 8 PV à une seule personne en vue à 4 m au maximum, puis attend 18 secondes de simulation. Le joueur à pied est prioritaire. Le médecin ne relève pas un équipier à terre. Les alliés à pied peuvent intervenir contre les contacts visibles du secteur du joueur. Les éliminations en horde passent par le même calcul de récompenses que celles du joueur.

## Ordres et transitions

Les ordres et les formations s’appliquent au groupe. Dans un passage étroit, l’équipier qui ne peut pas rejoindre son emplacement essaie de passer en file puis de rejoindre le joueur. S’il change de secteur, il cherche un passage déjà accessible entre les zones visitées et rejoint la porte avant de franchir le seuil.

Les équipiers valides montent dans le transport du joueur s’il est au sol à 0,65 m/s au plus. Ils doivent avoir le centre du véhicule en vue et se trouver à 8 m au maximum de celui de l’APC ou à 16 m de celui du Cheyenne. **Tenir** empêche les équipiers restés sur le terrain d’embarquer. Les passagers descendent avec le pilote. Le [chapitre 27](27_VEHICLES_DEPLOYABLES.md) distingue ces transports du chargeur de fret monoplace.

Lors d’une extraction réussie, le bilan compte les alliés recrutés encore debout, à pied, dans le même secteur, en vue et à 7 m au maximum du joueur. L’évacuation de tout le groupe reste facultative. Le nombre de recrues ne change pas la pression programmée de la horde.

## Cibles de conception à suivre

- Compléter les rôles par un ingénieur, un synthétique et un drone technique original selon le scénario. Distinguer davantage les silhouettes, les interventions et les gestes de secours.
- Étudier les ordres de réparation et d’évacuation, l’évitement des flaques, la séparation du groupe, le regroupement à longue distance et le passage en file sans téléportation visible. Vérifier les changements de niveau et les évacuations partielles en conditions de jeu.
- Si l’effectif influe un jour sur la menace, recalculer la pression uniquement entre les vagues. Réserver la mort permanente à un mode explicitement choisi.
- Les civils restent non combattants. Dans les scénarios concernés, la protection des civils, dont Newt, relève des objectifs. Le joueur ne peut pas les affecter au combat.
- La coopération entre joueurs demande encore une simulation de référence commune, la reconnexion, le partage d’XP, le signalement de points à l’équipe et des passages qui restent libres.
