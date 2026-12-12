# 26 — Escouades, compagnons et civils

## Périmètre du prototype v1.37

Un joueur dirige jusqu’à trois équipiers contrôlés par le jeu. Le recrutement reste facultatif. Il concerne Hadley’s Hope en Exploration libre, en Expédition de survie et en campagne, ainsi que Fiorina 161 et Planète 4. Les recrues, les civils et leurs missions sont des créations originales **ORI**. Les [escouades humaines adverses](159_V126_SECTEURS_ESCOUADES_DOSSIERS.md) gardent leur fonctionnement propre.

Le [chapitre 169](169_V136_ESCOUADE_VEHICULES.md) décrit le recrutement et les formations. Le [chapitre 170](170_V137_CAMPAGNE_SECOURS.md) précise les ordres individuels, les secours et les conséquences de chaque bilan de campagne.

## Suivi et secours

À pied, le joueur peut recruter un Marine, un médecin et un éclaireur. Il doit s’approcher à 2,8 m au maximum avec une ligne de vue. La même interaction permet de relever un équipier à terre avec 40 PV. Entre plusieurs équipiers à portée, le secours passe avant le recrutement. Seule la campagne de Hadley engage des pertes définitives.

| Équipier ORI | PV au départ | Insigne | Rôle |
| --- | ---: | --- | --- |
| Neri | 100 | Deux chevrons bleus | Marine, le plus résistant du groupe |
| Ilyas | 75 | Croix vert menthe | Médecin, soigne le joueur ou un équipier blessé |
| Voss | 80 | Anneau mauve | Éclaireur, intervient à plus grande distance |

Ilyas rend jusqu’à 8 PV à une seule personne en vue à 4 m au maximum, puis attend 18 secondes de simulation. Le joueur à pied est prioritaire. Le médecin ne relève pas un équipier à terre. Les alliés à pied peuvent intervenir contre les contacts visibles du secteur du joueur. Les éliminations en horde passent par le même calcul de récompenses que celles du joueur.

## Ordres et transitions

Dans un passage étroit, l’équipier qui ne peut pas rejoindre son emplacement essaie de passer en file puis de rejoindre le joueur. S’il change de secteur, il cherche un passage déjà accessible entre les zones visitées et rejoint la porte avant de franchir le seuil.

Dans **Escouade**, choisir un équipier recruté, debout et à pied lui donne accès aux quatre ordres du groupe et à deux affectations sur le plan. **Aller au point** lui fait rejoindre une position et la tenir. **Garder une porte** l’installe près du seuil. Sur place, il privilégie les menaces proches de la porte, sauf en cas de contact immédiat. Les combats des équipiers restent limités au secteur du joueur.

Les [ordres individuels](../../prototype/world-squad.mjs) persistent après un changement de formation ou d’ordre collectif. **Ordre du groupe** rend immédiatement la main au groupe. **Rappeler** fait d’abord revenir la personne, même si les autres tiennent leur position. **Rassembler toute l’équipe** efface toutes les affectations et passe le groupe en **Suivre**.

Les équipiers valides montent dans le transport du joueur s’il est au sol à 0,65 m/s au plus. Ils doivent avoir le centre du véhicule en vue et se trouver à 8 m au maximum de celui de l’APC ou à 16 m de celui du Cheyenne. Les équipiers qui tiennent leur position ou qui ont une affectation sur le plan restent à pied. Les passagers descendent avec le pilote. Le [chapitre 27](27_VEHICLES_DEPLOYABLES.md) distingue ces transports du chargeur de fret monoplace.

Lors d’une extraction réussie, le bilan compte les alliés recrutés encore debout, à pied, dans le même secteur, en vue et à 7 m au maximum du joueur. L’évacuation de tout le groupe reste facultative. Le nombre de recrues ne change pas la pression programmée de la horde.

## Secours aux civils

| Site | Civil et indice après lecture de la balise |
| --- | --- |
| Hadley’s Hope | Mina au bord de la piste, 15 m à l’est de sa balise. Ivo dans la tour de contrôle, à l’ouest de la console. |
| Fiorina 161 | Elio près des derricks, 50 m à l’est de sa balise. |
| Planète 4 | Sora près des blés, au nord-est de sa balise. |

Une [escorte](../../prototype/world-civilians.mjs) commence à pied après lecture de la balise et secours sur place. Les civils suivent le joueur par les accès disponibles ou embarquent dans les mêmes transports que les équipiers. Ils restent non combattants. À pied, un civil escorté dispose de 48 PV et perd 12 PV par contact hostile, avec une seconde de répit. Le joueur peut le relever avec 24 PV. Pour confirmer l’évacuation de chacun, le joueur doit se trouver à pied à 2,8 m au maximum de l’abri et le civil à 5 m au maximum, en vue.

## Carrière des équipiers à Hadley

Dans la [campagne facultative](../../prototype/world-career.mjs), une recrue à terre en fin de sortie est perdue. Un retardataire debout, un survivant recruté lors d’un échec ou un équipier évacué avec moins de la moitié de ses PV revient blessé. Un blessé recruté au départ dispose de 60 % de ses PV, se déplace à 75 % de sa vitesse et inflige environ 75 % de ses dégâts habituels. **Traiter** consomme un soin du dossier. Laisser l’équipier en réserve pendant toute une sortie réussie guérit aussi la blessure.

À 60 XP, le joueur peut choisir une seule spécialisation définitive par équipier. **Survivant** réduit les dégâts reçus de 25 % avant arrondi. **Vétéran** réduit de 25 % le délai entre les interventions de Neri, porte les soins d’Ilyas à 12 PV ou la portée de Voss à 28 m.

## Cibles de conception à suivre

- Compléter les rôles par un ingénieur, un synthétique et un drone technique original selon le scénario. Distinguer davantage les silhouettes, les interventions et les gestes de secours.
- Étudier les ordres de réparation et d’évacuation, l’évitement des flaques, la séparation du groupe, le regroupement à longue distance et le passage en file sans téléportation visible. Vérifier les changements de niveau et les évacuations partielles en conditions de jeu.
- Si l’effectif influe un jour sur la menace, recalculer la pression uniquement entre les vagues. Évaluer avec des joueurs les blessures et les pertes après un échec.
- Vérifier la lisibilité des escortes en intérieur et les embarquements simultanés. Les scénarios propres aux personnages du film, dont Newt, restent à concevoir.
- La coopération entre joueurs demande encore une simulation de référence commune, la reconnexion, le partage d’XP, le signalement de points à l’équipe et des passages qui restent libres.
