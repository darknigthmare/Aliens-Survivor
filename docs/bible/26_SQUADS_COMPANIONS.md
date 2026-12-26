# 26 — Escouades, compagnons et civils

Les [chargeurs limités et le transfert de Noa](177_V144_LA_BOITE_NOIRE.md) sont jouables dans le prototype v1.44.

## Périmètre du prototype v1.41

Un joueur peut diriger jusqu’à six équipiers à Hadley’s Hope en Exploration libre, en Expédition de survie et en campagne. Sur Fiorina 161 et Planète 4, il dispose des trois premières recrues. Le recrutement reste facultatif. Les recrues, les civils et leurs missions sont des créations originales **ORI**. Les [escouades humaines adverses](159_V126_SECTEURS_ESCOUADES_DOSSIERS.md) gardent leur fonctionnement propre.

Le [chapitre 169](169_V136_ESCOUADE_VEHICULES.md) décrit le recrutement et les formations. Le [chapitre 170](170_V137_CAMPAGNE_SECOURS.md) précise les ordres individuels, les secours et les conséquences de chaque bilan de campagne.

## Suivi et secours

À pied, le joueur peut recruter un Marine, un médecin et un éclaireur. Il doit s’approcher à 2,8 m au maximum avec une ligne de vue. La même interaction permet de relever un équipier à terre avec 40 PV. Entre plusieurs équipiers à portée, le secours passe avant le recrutement. Seule la campagne de Hadley engage des pertes définitives.

| Équipier ORI | PV au départ | Insigne | Rôle |
| --- | ---: | --- | --- |
| Neri | 100 | Deux chevrons bleus | Marine, protège le joueur des menaces proches |
| Ilyas | 75 | Croix vert menthe | Médecin, privilégie le joueur puis le blessé le plus fragile |
| Voss | 80 | Anneau mauve | Éclaireur, repère en priorité les facehuggers |
| Paz | 85 | Écrou ambré | Ingénieure, répare la pièce la plus abîmée |
| Orin | 115 | Losange blanc | Synthétique, relève en priorité son partenaire |
| Vale | 80 | Ailes turquoise | Pilote, rattrape le groupe plus vite et économise le carburant |

Ilyas rend jusqu’à 8 PV à une seule personne en vue à 4 m au maximum, puis attend 18 secondes de simulation. Le joueur à pied est prioritaire. Le médecin ne relève pas un équipier à terre. Les alliés à pied peuvent intervenir contre les contacts visibles du secteur du joueur. Les éliminations en horde passent par le même calcul de récompenses que celles du joueur.

## Spécialistes de Hadley

À pied et en vue du départ ou du point d’extraction à 8 m au maximum, choisissez **Escouade → Appeler les renforts** pour recruter les trois [spécialistes](../../prototype/world-specialists.mjs) disponibles. En campagne, vous pouvez également les appeler gratuitement depuis les [Dortoirs](171_V138_BASE_ET_DEFENSE.md). Un équipier déjà perdu reste indisponible.

- **Paz** intervient à 3 m au maximum du bord d’un engin au sol dont elle voit le centre. La vitesse doit rester à 0,65 m/s au plus. Elle rend jusqu’à 10 points à la motricité ou à la direction toutes les 12 secondes.
- **Orin** relève un équipier à terre en vue à 4 m au maximum. Celui-ci repart avec 25 PV. Le délai entre deux secours est de 36 secondes.
- **Vale** économise 20 % du carburant consommé quand elle voyage à bord de l’APC ou du Cheyenne. Une panne sèche exige toujours un ravitaillement.

Paz et Orin apportent aussi des [bonus aux fortifications](27_VEHICLES_DEPLOYABLES.md#défenses-de-proximité-à-hadley).

## Liens à Hadley

Toutes les secondes, les équipiers debout à pied dans le secteur du joueur forment des paires en commençant par les plus proches. À 4 m au maximum et en vue l’un de l’autre, chacun peut gagner 2 points de lien avec un seul camarade. Un soin ou un secours entre équipiers ajoute 8 points à leur relation. Le score de chaque paire est plafonné à 100.

Le jeu associe les partenaires en commençant par les liens les plus forts. Chacun a au plus un partenaire. Les effets demandent de rester debout à pied dans le secteur du joueur, en vue l’un de l’autre et à 6 m au maximum.

- À 20 points, **Confiance** réduit de 1 les dégâts reçus au contact.
- À 60 points, **Binôme** réduit aussi de 10 % le délai entre les interventions au combat.

La séparation suspend les effets et conserve les scores. En campagne, les liens persistent entre les sorties. Un repos aux Dortoirs renforce toutes les paires encore en vie, y compris les réservistes.

## Moral et stress à Hadley

Chaque équipier commence avec 70 de moral et 0 de stress sur 100. Les [jauges du groupe](../../prototype/world-morale.mjs) figurent dans **Escouade**. Les blessures et les menaces visibles à 8 m au maximum font monter le stress. La chute d’un camarade affecte les témoins debout à pied en vue à 10 m au maximum. Les soins, le calme et la proximité d’un partenaire actif favorisent la récupération.

| État | Condition | Effet |
| --- | --- | --- |
| Sous pression | Au moins 70 de stress ou au plus 35 de moral | Réduction de 25 % de la portée habituelle |
| Confiant | Au moins 85 de moral et au plus 25 de stress | En présence d’un partenaire actif, réduction supplémentaire de 5 % du délai entre interventions au combat |
| Stable | Autres valeurs | Comportement habituel |

Au changement de sortie, le dossier conserve les jauges et la posture. Les pertes récentes éprouvent l’équipe, en particulier le partenaire de la personne perdue à partir de 20 points de lien. **Prendre un repos** aux [Dortoirs](171_V138_BASE_ET_DEFENSE.md) atténue le deuil. Les trois niveaux réduisent le stress de 10, 20 ou 30 points et ajoutent 5, 10 ou 15 points de moral aux survivants debout, y compris les réservistes.

### Postures de groupe

- **Équilibre** laisse les équipiers agir selon leurs rôles et les ordres reçus.
- **Discrétion** limite leurs interventions au combat aux menaces à 5 m au maximum. Le joueur conserve ses propres automatismes.
- **Entraide** réduit de 20 % le temps de récupération des soins d’Ilyas et des secours d’Orin. En Suivre à pied, ils peuvent se déplacer vers un allié en vue à 12 m au maximum. Ilyas cherche une recrue debout sous 60 % de ses PV et Orin une personne à terre.

## Ordres et transitions

Dans un passage étroit, l’équipier qui ne peut pas rejoindre son emplacement essaie de passer en file puis de rejoindre le joueur. S’il change de secteur, il cherche un passage déjà accessible entre les zones visitées et rejoint la porte avant de franchir le seuil.

Dans **Escouade**, choisir un équipier recruté, debout et à pied lui donne accès aux quatre ordres du groupe et à deux affectations sur le plan. **Aller au point** lui fait rejoindre une position et la tenir. **Garder une porte** l’installe près du seuil. Sur place, il privilégie les menaces proches de la porte, sauf en cas de contact immédiat. Les combats des équipiers restent limités au secteur du joueur.

Les [ordres individuels](../../prototype/world-squad.mjs) persistent après un changement de formation ou d’ordre collectif. **Ordre du groupe** rend immédiatement la main au groupe. **Rappeler** fait d’abord revenir la personne, même si les autres tiennent leur position. **Rassembler toute l’équipe** efface toutes les affectations et passe le groupe en **Suivre**.

Les équipiers valides montent dans le transport du joueur s’il est au sol à 0,65 m/s au plus. Ils doivent avoir le centre du véhicule en vue et se trouver à 8 m au maximum de celui de l’APC ou à 16 m de celui du Cheyenne. Les équipiers qui tiennent leur position ou qui ont une affectation sur le plan restent à pied. Les passagers descendent avec le pilote. Le [chapitre 27](27_VEHICLES_DEPLOYABLES.md) distingue ces transports du chargeur de fret monoplace.

Lors d’une extraction réussie, le bilan compte les alliés recrutés encore debout, à pied, dans le même secteur, en vue et à 7 m au maximum du joueur. L’évacuation de tout le groupe reste facultative. Le [début de la horde](23_AI_DIRECTOR_MISSIONS.md) tient compte du premier recrutement.

### Secours de dernier recours

Quand le joueur revient à pied à 8 m au maximum de la plateforme après avoir rempli ses objectifs, les alliés mobiles se regroupent autour de lui. En horde, le regroupement a lieu pendant les 30 secondes de défense. Les gardes et les affectations individuelles restent en place. **Rassembler toute l’équipe** permet de les rappeler avant le départ.

Un volontaire en **Suivre** peut rejoindre une personne à terre qu’il voit dans le même secteur, à 35 m au maximum du joueur. Il doit rester en vue à 1,4 m au maximum pendant 1,5 seconde. Le blessé repart avec 20 PV, une seule fois par bénéficiaire et par sortie. Le groupe ne mène qu’un seul secours de ce type à la fois. Le joueur et Orin peuvent intervenir avant la fin. Un équipier relevé doit encore regagner le point d’extraction pour être compté.

### Portage ciblé à Hadley

Dans **Secours → Brancard**, le joueur peut choisir un équipier à terre dans le secteur extérieur. Il doit se trouver à pied à 2,8 m au maximum et en vue. Le secours direct reste disponible avant le portage. La [civière](../../prototype/world-stretcher.mjs) prend aussi en charge Sacha pendant la sortie 6 et dans les deux modes indépendants de Hadley.

Deux équipiers en **Suivre**, debout, à pied et en vue à 16 m au maximum du blessé peuvent rejoindre les poignées. Ils restent exposés aux contacts et consacrent leur attention au portage. Les autres alliés continuent de protéger le groupe. Le joueur peut prendre le relais manuellement. Un porteur à terre entraîne une nouvelle stabilisation manuelle si personne ne l’a relevé.

| Étape | Deux porteurs | Portage manuel |
| --- | ---: | ---: |
| Stabilisation à proximité | 2 s | 4 s |
| Vitesse maximale du joueur | 3,2 m/s | 1,55 m/s |
| Perte de stabilité par mètre parcouru par le brancard | 0,55 point | 1,1 point |
| Transfert à l’arrêt au poste de soins | 3 s | 3 s |

Un obstacle peut bloquer une extrémité de la civière. Revenir près du blessé permet de changer de direction. Les soins directs et le secours de dernier recours restent suspendus pour la personne transportée. Après un transfert réussi, une recrue récupère la moitié de ses PV maximaux, plus une part qui peut atteindre un quart supplémentaire selon sa stabilité. Le portage ne rétablit aucune perte définitive. [Parcours de Sacha](173_V140_DERNIERE_FREQUENCE.md)

### Médecin en transport

Le [brancard médicalisé](174_V141_INTERVENTIONS_DE_HADLEY.md#du-brancard-au-poste-de-soins) accepte une recrue à terre ou Sacha. Lors du chargement, les volontaires lâchent les poignées et peuvent embarquer. Un blessé à bord reste indisponible pour les postes de bord et la conduite. À la livraison, la recrue soignée descend avec les autres passagers. Un débarquement d’urgence avant la livraison rend la civière au joueur.

Ilyas doit être en état d’agir et à bord. Sa présence suffit pour surveiller le brancard, indépendamment de l’affectation au poste **Secours** qui soigne le pilote. Si Ilyas est lui-même le patient, il faut compter sur la conduite douce et les arrêts au sol.

## Secours aux civils

| Site | Civil et indice après lecture de la balise |
| --- | --- |
| Hadley’s Hope | Mina au bord de la piste, 15 m à l’est de sa balise. Ivo dans la tour de contrôle, à l’ouest de la console. |
| Fiorina 161 | Elio près des derricks, 50 m à l’est de sa balise. |
| Planète 4 | Sora près des blés, au nord-est de sa balise. |

Une [escorte](../../prototype/world-civilians.mjs) commence à pied après lecture de la balise et secours sur place. Les civils suivent le joueur par les accès disponibles ou embarquent dans les mêmes transports que les équipiers. Ils restent non combattants. À pied, un civil escorté dispose de 48 PV et perd 12 PV par contact hostile, avec une seconde de répit. Le joueur peut le relever avec 24 PV. Pour confirmer l’évacuation de chacun, le joueur doit se trouver à pied à 2,8 m au maximum de l’abri et le civil à 5 m au maximum, en vue.

Les [occupants du monte-charge et Liv](172_V139_RELEVE_ET_CONVOI.md) suivent un parcours distinct. L’escorte de la cabine se fait à pied et la nacelle de Liv exige le Power Loader. Seule la cinquième sortie confie l’ensemble de ces patients à un convoi.

## Carrière des équipiers à Hadley

Dans la [campagne facultative](../../prototype/world-career.mjs), une recrue à terre en fin de sortie est perdue. Un retardataire debout, un survivant recruté lors d’un échec ou un équipier évacué avec moins de la moitié de ses PV revient blessé. Un blessé recruté au départ dispose de 60 % de ses PV, se déplace à 75 % de sa vitesse et inflige environ 75 % de ses dégâts habituels. **Traiter** consomme un soin du dossier. Laisser l’équipier en réserve pendant toute une sortie réussie guérit aussi la blessure.

À 60 XP, le joueur peut choisir une seule spécialisation définitive par équipier. **Survivant** réduit les dégâts reçus de 25 % avant arrondi. **Vétéran** réduit de 25 % le délai entre les interventions de Neri, porte les soins d’Ilyas à 12 PV ou la portée de Voss à 28 m. Pour les spécialistes, cette option porte la réparation de Paz à 16 points, le secours d’Orin à 40 PV ou l’économie de Vale à 30 %.

## Cibles de conception à suivre

- Étudier un drone technique original selon le scénario. Distinguer davantage les silhouettes, les interventions et les gestes de secours.
- Étudier les ordres de réparation et d’évacuation, l’évitement des flaques, la séparation du groupe, le regroupement à longue distance et le passage en file sans téléportation visible. Vérifier les changements de niveau et les évacuations partielles en conditions de jeu.
- Si l’effectif influe un jour sur la menace, recalculer la pression uniquement entre les vagues. Évaluer avec des joueurs les blessures et les pertes après un échec.
- Vérifier la lisibilité des escortes en intérieur et les embarquements simultanés. Les scénarios propres aux personnages du film, dont Newt, restent à concevoir.
- La coopération entre joueurs demande encore une simulation de référence commune, la reconnexion, le partage d’XP, le signalement de points à l’équipe et des passages qui restent libres.
