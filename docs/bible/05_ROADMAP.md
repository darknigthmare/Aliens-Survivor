# 05 — Roadmap, backlog, audit et définition de livraison

## Suivi v1.52

La [passe sur les contacts et les transferts](185_V152_CONTACTS_ET_TRANSFERTS.md) reprend les [cinq priorités après les gestes et les accès](#cinq-priorités-après-gestes-et-accès), avec les [tickets BL-COH-211 à 215](14_BACKLOG_EXECUTION.md#suivi-v152). Les contacts civils, le brancard à deux, le transfert différé du Cheyenne et les réactions du Guerrier près des cloisons disposent de leurs contrôles de prototype. La sauvegarde suit les actions engagées sans dupliquer leur résultat, leur patient ou leur colis.

Le pilote du nouveau banc fait avancer la simulation par les véritables commandes. Ses passages chronométrés ont terminé en **600,0094 s avant puis 600,0093 s après**, avec 36 000 entrées et 600 s actives chacun. Les sauvegardes Chromium avant/après sont strictement identiques et aucun incident JavaScript ou HTTP n’est signalé. Le p95 du rendu baisse de 60,8 à 51 ms, soit −16,1 % observés ; l’ordinateur partagé et l’ordre séquentiel empêchent d’attribuer cet écart au seul code. Le parcours horde assisté par l’APC ne charge aucune réaction du Guerrier et ne mesure donc pas l’optimisation de leur préchauffage. Les [preuves et limites](../qa/FULL_SIMULATION_V152.md) distinguent cette paire des trois traces fonctionnelles Node, de leurs écarts numériques avec Chromium et des mesures historiques v1.50. Playtests humains, téléphones physiques et approbation artistique restent ouverts.

### Cinq priorités après Contacts et transferts

1. **Commandes à plusieurs hauteurs.** Décliner trois hauteurs de boîtier, de clavier et de loquet avec les mêmes quatre costumes. Vérifier la distance admissible, le choix du côté, les doigts, l’interruption et la reprise avant d’étendre le système à d’autres décors.
2. **Appuis des porteurs en manœuvre.** Inspecter puis corriger le pas arrière, l’arrêt et les virages courts des six rôles avec la civière. Garder les mains fixées, comparer les pieds aux huit caps et conserver la dépose manuelle lorsque le couloir est trop étroit.
3. **Compléter les transferts du Cheyenne.** Raccorder l’exposition du pilote à sa position progressive pendant la sortie et simuler le retour physique du fret annulé. Faire ensuite attendre les personnes dans deux emplacements dégagés puis les engager une par une, avec priorité au patient. Tester un retardataire, un passage occupé et une annulation individuelle sans perdre les autres réservations.
4. **Raccords entre impacts proches.** Recevoir deux coups non fatals pendant le même retour d’appui, près d’un angle ou d’une porte mobile. Choisir les poses existantes sans saut de silhouette, déplacement des pieds, étourdissement ajouté ou modification des dégâts.
5. **Étendre les replays aux campagnes, secours et défaites.** Figer des traces d’entrée pour une mission de campagne, une évacuation médicale et une défaite réelle. Comparer les résultats avant/après, reprendre aux mêmes étapes et vérifier les migrations de sauvegarde sans réattribuer des PV ou une victoire au pilote.

## Suivi v1.51

La [passe sur les matières et le pipeline](184_V151_MATIERES_ET_PIPELINE.md) traite les [huit techniques demandées](14_BACKLOG_EXECUTION.md#suivi-v151). Elle ajoute le SSS pré-rendu à la peau des quatre civils et raccorde le spray acide au projectile et au mode allégé. Les couleurs de matériau, AgX, particules, brume et faisceaux 2D existaient déjà. GPU instancing, shadow maps et scattering volumétrique physique exigeraient un autre pipeline ; ils ne sont pas déclarés intégrés à Canvas 2D.

À l’issue de la v1.51, les cinq priorités de gameplay et d’animation de la v1.50 restaient ouvertes ; leur traitement est suivi dans le chapitre v1.52 ci-dessus. Les tests sur appareils physiques et l’approbation artistique 1:1 restent distincts des vérifications de fichiers et des parcours automatisés.

## Suivi v1.50

La [passe sur les gestes et les accès](183_V150_GESTES_ET_ACCES.md) couvre les [tickets BL-COH-198 à 202](14_BACKLOG_EXECUTION.md#suivi-v150) : gestes civils, transitions des équipiers, rampe du Cheyenne, réactions non fatales du Guerrier et banc prolongé reproductible. Les quatre premiers lots sont intégrés au prototype. Le banc a mesuré 600,125804 secondes avant puis 600,09255 après, sans erreur, sur six paires identiques. Les p95 du travail de rendu augmentent dans les six paires ; ce surcoût observé sur un ordinateur partagé ne permet pas d’attribuer l’écart au seul code. Les essais physiques mobiles de BL-COH-193 et l’approbation artistique 1:1 restent ouverts.

### Cinq priorités après Gestes et accès

1. **Contacts des civils avec les objets.** Ajouter une courte approche vers une poignée, une borne ou un coffre, puis ancrer la main sur ce point pendant le geste. Conserver la commande portative lorsque l’objet reste hors de portée ; vérifier marche, tir, interruption et reprise.
2. **Prise et pose du brancard à deux.** Raccorder les mains aux poignées pendant l’accroupissement, la levée, la pose et le changement de porteur. Conserver un seul patient et vérifier une interruption à chaque étape, avec une commande manuelle de repli.
3. **Transferts du Cheyenne avant engagement final.** Ajouter une étape d’approche et de chargement annulable avant de changer définitivement le siège ou la propriété du colis. Sauvegarder cette étape sans duplication, puis vérifier l’annulation par obstacle, fermeture, mouvement et décollage.
4. **Réactions du Guerrier près des obstacles.** Limiter le recul visuel du thorax et des membres contre une cloison, puis raccorder le retour à l’appui et à la phase d’attaque existante. Vérifier les pieds et la silhouette sans changer les volumes de collision ni les dégâts.
5. **Rejeu prolongé de la simulation complète.** Ajouter un pilote déterministe qui utilise les vrais déplacements, tirs, ordres et interactions pendant dix minutes. Comparer les résultats et le rendu sur les mêmes graines, en conservant les morts et les échecs réels ; distinguer ce parcours du banc de rendu à positions imposées.

## Suivi v1.49

La [passe sur les appuis et les impacts](182_V149_APPUIS_ET_IMPACTS.md) couvre les [tickets BL-COH-194 à 197](14_BACKLOG_EXECUTION.md#suivi-v149). Elle reprend les quatre priorités de production du lot précédent : déplacements latéraux et recul des civils, rechargements des six rôles, train du Cheyenne et démembrement du Guerrier. Les comparaisons portent sur le rendu et les états du prototype. Les mesures physiques mobiles de BL-COH-193 et l’approbation artistique 1:1 restent ouvertes.

### Cinq priorités après Appuis et impacts

1. **Interactions des civils.** Produire des gestes de porte, de prise d’objet et de protection de la tête depuis les mêmes volumes. Relier les mains à la poignée ou à l’objet et vérifier les transitions avec les pas latéraux, l’arrêt et la visée.
2. **Transitions des équipiers.** Raccorder le rechargement à la course, à la mise à couvert, au portage et à la reprise de tir. Rejouer chaque interruption avec les réserves réelles et garantir le retour des mains sans modifier la cadence de combat.
3. **Rampe du Cheyenne.** Articuler la rampe et les accès de soute pendant l’embarquement, le transfert d’une civière et la dépose du fret. Vérifier les obstacles, l’interruption et la reprise avec le train posé ou en mouvement.
4. **Réactions du Guerrier aux impacts non fatals.** Produire de vraies poses de recul du thorax et des membres depuis le modèle, puis les raccorder à la marche et à la chute. Conserver les hitboxes et les dégâts, et comparer les contacts du corps et des fragments à la taille du jeu.
5. **Banc prolongé automatisé.** Rejouer pendant dix minutes une horde, un convoi et une extraction dans le navigateur, avec les mêmes graines et entrées avant/après. Relever les temps d’image, les longs intervalles et les références retenues par les caches ; signaler toute croissance sans l’assimiler à une mesure thermique ou GPU sur téléphone physique.

## Suivi v1.48

La [passe sur le roulage et le rechargement](181_V148_ROULAGE_ET_RECHARGEMENT.md) couvre les [tickets BL-COH-189 à 193](14_BACKLOG_EXECUTION.md#suivi-v148) : seize caps par transport, train roulant de l’APC séparé, tenues civiles multivues, mains et chargeurs articulés, ressources hors ligne partagées. Les mesures de transfert et de tas JavaScript portent sur un contenu témoin v1.47 identique. Les essais prolongés sur téléphone physique et l’approbation artistique 1:1 restent ouverts.

### Cinq priorités après Roulage et rechargement

1. **Marche latérale des civils.** Ajouter des appuis et des gestes propres au recul et au déplacement latéral, avec une visée indépendante. Comparer les quatre tenues aux huit caps et à la taille du jeu.
2. **Rechargements des six rôles.** Décliner les gestes de prise, de changement de chargeur et de retour à la visée selon les armes et les paquetages. Vérifier les mains, les réserves, les interruptions et la pause sans changer les cadences de combat.
3. **Train d’atterrissage du Cheyenne.** Articuler les jambes et les patins, puis relier leur déploiement au posé et au décollage. Vérifier le contact au sol, les ombres et la reprise de partie aux seize caps.
4. **Démembrement du Guerrier.** Séparer les parties mobiles et les jets d’acide, avec une silhouette et des raccords cohérents pendant la chute. Contrôler les pivots, la dépouille, les impacts et les limites de coût en horde.
5. **Session mobile physique de dix minutes.** Sur Android et iOS, comparer les transferts, les temps d’image et la chauffe en convoi puis en extraction, avant et après dix minutes. Vérifier aussi les commandes tactiles, la rotation de l’écran, la pause et la reprise ; distinguer mesures du navigateur et mémoire réellement instrumentée.

## Suivi v1.47

La [passe sur les angles, tenues et mouvements](180_V147_ANGLES_ET_MOUVEMENT.md) couvre les [tickets BL-COH-184 à 188](14_BACKLOG_EXECUTION.md#suivi-v147). Les contrôles de rendu et de chronologie sont distincts de la certification artistique.

## Suivi v1.46

La [passe sur les cinq priorités visuelles](179_V146_CINQ_PRIORITES_VISUELLES.md) couvre les [tickets BL-COH-179 à 183](14_BACKLOG_EXECUTION.md#suivi-v146). La conformité artistique reste distincte des contrôles de rendu.

## Suivi v1.45

La [passe sur les silhouettes et matières](178_V145_SILHOUETTES_ET_MATIERES.md) traite les [écarts BL-COH-174 à 178](14_BACKLOG_EXECUTION.md#suivi-v145). Les comparaisons portent sur le prototype. La conformité artistique aux vues primaires reste ouverte.

## Suivi v1.44

[La boîte noire](177_V144_LA_BOITE_NOIRE.md) couvre les [tickets BL-COH-169 à 173](14_BACKLOG_EXECUTION.md#suivi-v144). BL-COH-168 et 173 partagent une vérification encore ouverte sur matériel mobile.

### Cinq priorités après La boîte noire

1. Permettre le partage d’un chargeur entre équipiers en vue et ajouter une consigne d’économie de munitions.
2. Créer une évacuation en deux temps avec transfert du brancard de Noa dans l’APC ou la navette après le dernier sas.
3. Donner au pilote un ordre de dépannage autonome du Loader avec approche, vérification des obstacles et reprise manuelle.
4. Exploiter le registre récupéré dans une douzième sortie dont l’objectif dépend des pertes de la campagne.
5. Mesurer la cadence et la température en début et en fin d’une session prolongée sur téléphones Android et iOS, puis ajuster les seuils automatiques.

## Suivi v1.43

La [revue des gestes et du terrain](176_V143_GESTES_ET_TERRAIN.md) couvre les [tickets BL-COH-164 à 168](14_BACKLOG_EXECUTION.md#suivi-v143). La comparaison des profils est disponible en jeu. La validation thermique sur téléphones reste ouverte.

### Cinq priorités proposées pour la suite

1. Essayer des chargeurs limités en option avec une relève de tir à deux et un ordre de ravitaillement. Vérifier le retour au mode classique et la reprise de partie.
2. Créer une évacuation jouable depuis le bloc médical, avec porteurs, franchissement de sas, blocage et choix entre deux sorties.
3. Ajouter une remorque de dépannage au Loader pour dégager un APC immobilisé, avec attelage, traction, dételage et reprise après interruption.
4. Proposer une sortie après la dixième mission qui tienne compte des survivants et des liaisons rétablies.
5. Rejouer convoi et extraction sur Android et iOS, comparer la cadence et la chauffe en début et en fin de séance et adapter les réglages.

## Suivi v1.42

La [revue visuelle](175_V142_MATIERES_ET_SPRITES.md) couvre les [tickets BL-COH-159 à 163](14_BACKLOG_EXECUTION.md#suivi-v142). Les propositions de campagne de la v1.41 restent ouvertes.

### Cinq priorités visuelles proposées

1. Dessiner des cycles de marche, de recul et de recharge propres aux six rôles. Vérifier les mains aux huit caps et les raccords de pas.
2. Donner des ensembles de mobilier distincts aux ailes médicales, aux logements et à la fonderie. Contrôler chaque passage avec un équipier et une civière.
3. Relier les empreintes, les éclaboussures et les traces de pneus à la matière du sol, à la vitesse et à la pluie. Limiter leur durée et leur coût.
4. Animer les étapes de prise en charge du blessé, de la pose des sangles au transfert à bord. Tester une interruption à chaque étape.
5. Mesurer les temps d’image et la chauffe en mission sur Android et iOS. Comparer les profils standard et allégé pendant un convoi et une extraction.

## Suivi v1.41 — 12 décembre 2026

Les [interventions de Hadley](174_V141_INTERVENTIONS_DE_HADLEY.md) ajoutent le transport médical, le trajet libre de l’APC, trois travaux et une évacuation de six habitants. La cadence est consultable en jeu. Les [tickets BL-COH-149 à 158](14_BACKLOG_EXECUTION.md#suivi-v141--12-décembre-2026) distinguent la couverture du prototype et les essais sur appareils physiques.

### Cinq priorités proposées après Interventions de Hadley

1. **Après la dixième sortie.** Proposer une nouvelle mission depuis chacun des quatre bilans, en tenant compte des liaisons, des logements et des pertes. Tester le refus, la reprise et la première extraction sans remplacer le bilan avant confirmation.
2. **Médecins et évacuation aérienne d’un groupe.** Laisser un médecin établir l’ordre des soins entre plusieurs blessés, proposer un choix au joueur puis suivre les personnes jusqu’au Cheyenne. Simuler une aire d’atterrissage occupée, un médecin blessé et un retour en deux rotations.
3. **Chantier à plusieurs étages.** Acheminer une charge depuis le quai jusqu’à un niveau supérieur avec un monte-charge. Reprendre une partie en cours de transfert, vérifier les dégagements à chaque palier et maintenir une commande de secours à pied.
4. **Mobilité en formation.** Coordonner deux engins au sol et une équipe à pied dans un passage étroit. Ordonner une mise en file, une halte et un regroupement après franchissement. Mesurer les collisions et les retardataires à la sortie.
5. **Audit sur appareils physiques.** Sur Android et iOS, comparer deux séquences de 30 secondes après dix minutes de jeu sous la pluie. Relever cadence, intervalles longs, lisibilité, erreurs tactiles et reprise après rotation, avec puis sans résolution allégée. Refaire le trajet avec une manette physique et le son coupé.

## Suivi v1.40 — 12 décembre 2026

[Dernière fréquence](173_V140_DERNIERE_FREQUENCE.md) propose cinq sorties après le bilan du convoi médical. Les [tickets BL-COH-139 à 148](14_BACKLOG_EXECUTION.md#suivi-v140--12-décembre-2026) couvrent le brancard, l’escorte sur rail, le réseau, les choix radio et les dénouements. La campagne se joue toujours seul. L’absence de recrues laisse possibles le portage et la conduite manuels.

### Cinq priorités proposées après Dernière fréquence

1. **Évacuation médicalisée.** Transférer le brancard dans l’APC ou le Cheyenne et laisser le médecin surveiller la stabilité en route. Vérifier la dépose d’urgence et la reprise sans duplication du blessé.
2. **Convois hors piste.** Poser des étapes sur la carte, répartir plusieurs véhicules et demander au conducteur de recalculer son trajet si une voie se ferme. Comparer les détours et les reprises manuelles.
3. **Travaux au Power Loader.** Enlever les décombres lourds, déplacer des groupes de secours et étayer une cloison. Vérifier l’encombrement de la charge en virage et conserver une solution à pied.
4. **Propagation dans les bâtiments.** Relier le réseau aux salles habitées, aux portes et aux ventilateurs. Observer l’évacuation des civils après fermeture d’un sas et la persistance des dommages après un changement de secteur.
5. **Lisibilité et fluidité sur appareil.** Mesurer les temps par image sur téléphones réels sous la pluie avec l’équipe complète. Observer les manœuvres au brancard et la compréhension des deux appels au toucher, à la manette et sans son.

## Suivi v1.39 — 12 décembre 2026

Le [guide de la relève](172_V139_RELEVE_ET_CONVOI.md) relie deux sorties facultatives au bilan de la troisième. La première demande de maîtriser un incident puis de protéger une escorte. Le nombre de personnes secourues détermine l’effectif du convoi médical suivant. Le treuil, les postes à bord, le moral et les secours à l’extraction concernent aussi les expéditions indépendantes à Hadley.

Les [tickets BL-COH-129 à 138](14_BACKLOG_EXECUTION.md#suivi-v139--12-décembre-2026) séparent le parcours des missions, les commandes, les conséquences pour l’équipe et les contrôles du prototype. Les mesures de la horde doivent distinguer la réussite du joueur du nombre d’équipiers effectivement évacués.

### Cinq priorités proposées après la relève

1. **Accueil et apprentissage.** Observer un premier départ sans aide. Mesurer si les joueurs trouvent le bouton de continuation et comprennent les risques d’une extraction précipitée.
2. **Escorte et soins.** Comparer le temps de prise en charge en solo, avec le trio et à six. Observer les abandons de poste et les détours autour d’un obstacle mobile.
3. **Convoi.** Vérifier les manœuvres en Cheyenne et en APC sur écran tactile. Évaluer comment mieux signaler la vitesse et la stabilité sans masquer le prochain virage.
4. **Rythme et accessibilité.** Rejouer les phases chargées à 30 et 60 Hz. Comparer les temps par image et la lecture simultanée des sous-titres, du plan et des alertes sans son.
5. **Direction artistique.** Filmer les transitions de marche, d’embarquement et de secours à la taille de jeu. Auditer les pivots, la lisibilité des rôles et les références autorisées.

## Suivi v1.38 — 12 décembre 2026

Les [dix tickets BL-COH-119 à 128](14_BACKLOG_EXECUTION.md#suivi-v138--12-décembre-2026) couvrent cinq chantiers à Hadley. La base permet de préparer une sortie. Les spécialistes et les liens modifient les choix d’équipe. Les fortifications protègent les passages. La meute réagit au bruit. La radio et les indices visuels aident à anticiper les arrivées. Le [guide de commandement](171_V138_BASE_ET_DEFENSE.md) sépare les règles de campagne des fonctions accessibles dans les trois parcours.

### Cinq axes proposés pour la suite

1. **Équilibre.** Comparer des parties humaines sans recrue, avec le trio et à six. Relever les délais d’évacuation, les pertes, les soins dépensés et les causes d’échec.
2. **Accessibilité et fluidité.** Vérifier les alertes sans son et avec effets réduits. Mesurer le 95ᵉ percentile du temps par image sur mobile et ordinateur pendant une horde avec six équipiers, sous la pluie.
3. **Secours et itinéraires.** Tester les escortes quand un verrou ferme le chemin le plus court. Prévoir un retour à pied avant d’introduire la destruction d’un engin nécessaire à la mission.
4. **Campagne.** Prototyper une quatrième mission originale et un historique des transmissions. Vérifier la reprise après interruption, les pertes et les effets d’une évacuation partielle.
5. **Animations et provenance.** Revoir les poses de secours, les transitions d’embarquement et les silhouettes des six rôles aux tailles de jeu. Consigner pour chaque révision les références, les droits et les écarts connus.

## Suivi v1.37 — 12 décembre 2026

La [campagne facultative de Hadley](170_V137_CAMPAGNE_SECOURS.md) relie trois missions par un dossier d’équipe. Chaque bilan indique les évacuations, les pertes et les blessures. Les expéditions avec escouade accueillent les ordres individuels, le secours aux civils et l’entretien des engins. À Hadley, le Power Loader peut aussi dégager le passage sud et charger les soutes.

Les [tickets BL-COH-109 à 118](14_BACKLOG_EXECUTION.md#suivi-v137--12-décembre-2026) couvrent les règles, leur reprise et les contrôles du parcours. Les prochains essais humains doivent vérifier le rappel des retardataires, la lisibilité de l’avertissement de perte, les manœuvres en espace étroit et la difficulté après un échec. La coopération, la destruction des engins et la validation artistique restent ouvertes.

## Suivi v1.36 — 12 décembre 2026

Le [mode solo des expéditions](169_V136_ESCOUADE_VEHICULES.md) permet de recruter une escouade et de lui donner des ordres à Hadley, sur Fiorina et sur Planète 4. Les véhicules transportent les équipiers qui les rejoignent. Le Power Loader ajoute à Hadley un trajet de fret facultatif pour constituer une réserve de soins.

Les [tickets BL-COH-99 à 108](14_BACKLOG_EXECUTION.md#suivi-v136--12-décembre-2026) couvrent ce premier périmètre solo. Il reste à observer les regroupements dans les couloirs et la difficulté de la horde avec une équipe complète. La v1.37 ajoute les [civils](26_SQUADS_COMPANIONS.md) et les [dégâts des véhicules](27_VEHICLES_DEPLOYABLES.md).

## Suivi v1.35 — 12 décembre 2026

Le [guide de Survie](168_V135_SURVIE_GUIDAGE.md) accompagne le joueur du relais à l’extraction. L’accalmie facilite la collecte d’XP. Les réquisitions tiennent compte de l’équipement, des blessures et des réserves. Fermer un coffre laisse le joueur repartir. Le bilan explique le coup fatal et propose de rejouer le même secteur si le profil y donne encore accès.

Les [tickets BL-COH-90 à 98](14_BACKLOG_EXECUTION.md#suivi-v135--12-décembre-2026) couvrent aussi les commandes tactiles, les sas, le rendu des hordes et les essais automatisés. Les prochaines validations concernent la lisibilité sous pression, la difficulté en partie réelle et la fluidité sur les appareils visés. La conformité graphique par pose et direction reste ouverte.

## Suivi v1.34 — 12 décembre 2026

L’[expédition de survie de Hadley](167_V134_EXPEDITION_HADLEY.md) alterne assauts et accalmies. Le joueur récupère des coffres, active trois évolutions possibles et défend la plateforme avant l’évacuation. Le profil reçoit les crédits de fin de partie. Les [tickets BL-COH-81 à 89](14_BACKLOG_EXECUTION.md) couvrent aussi les repères visuels et sonores, le ciblage du moteur principal, la consultation de l’arsenal en pause et le coût des collisions sur les grandes cartes.

La difficulté reste à mesurer en conditions de jeu, notamment à pied pendant la dernière ruée. Les tests sur appareils cibles, la revue du mixage et les validations artistiques par pose et direction restent ouverts.

## Suivi v1.33 — 10 décembre 2026

[Alerte, succès et progression](166_V133_ALERTE_SUCCES_PROGRESSION.md) : BL-COH-72 à 80 implémentés et testés dans le prototype. Alerte par objectifs sans revalorisation rétroactive, compteurs de brûlure/défense, accès aux Opérations et Archives, ordre ORI des chapitres, Rain et Horde Hadley sont reliés au profil 4. Les permissions historiques restent distinctes des nouvelles preuves ; Betty demande aussi F97. **629 tests Node, 49 validateurs Python, 58 sous-tests ciblés et 16 contrôles intégrés passent** ; neuf registres historiques et six références de film sont conservés. Les 18 replays de 30 s et les dix fixtures déclarent les kits/PV, positions et ennemis injectés. 27 groupes navigateur, 18 contrôles monde/menu et 33 contextes hors ligne passent ; les cinq exports sont vérifiés après le correctif portrait du profil. L’A/B de 20 mesures reste non conclusif sur un gain par système, sans garantie de 60 FPS ; plafond 260 conservé. L'équilibre humain et la fidélité artistique 1:1 ne sont pas homologués.

## Suivi v1.32 — 10 décembre 2026

[Ciblage, protocoles et contacts d'expédition](165_V132_CIBLAGE_PROTOCOLES.md) : BL-COH-61 à 71 implémentés et testés. Le lot relie priorités et rétention de 250 ms, groupes denses, Précision/Stabilisateur, Circuits/corrosion, déploiements évolués, chaîne IEM, protection après purge et riposte du pistolet. Radar, auto-tir et canon d'expédition partagent leurs contacts, et la sauvegarde franchit 7 200 s. **579 tests Node, 49 validateurs Python, 64 sous-tests de registre et 8 contrôles intégrés passent** ; six références de film et huit registres historiques sont conservés selon la normalisation documentée. Les essais courts accordent kits, ennemis et PV ; le test de longue horloge part d'une fixture près du seuil. Navigateur, hors ligne et charge sont suivis dans le chapitre. Alerte dynamique, succès spécifiques, progression des chapitres/modes et autres écarts de l'expédition restent ouverts. Aucun asset ni certificat 1:1 ajouté.

## Suivi v1.31 — 10 décembre 2026

[Capteurs, combat, extraction et Chasse](164_V131_GAMEPLAY_COMPLET.md) : les onze écarts BL-COH-50 à 60 sont implémentés et testés dans le moteur principal. Le lot relie demi-disque et lumière aux portées réelles, prise interruptible du facehugger, pression sur sas et maintien d'extraction, Chasse courte de la Reine, treize passifs généraux, Chargeur/Logistique, cinq protocoles d'évolution et les choix/récompenses des coffres. **525 tests Node, 49 validateurs Python et six références de cartes de film passent** ; 13 contrôles de simulation distinguent replays sans intervention et parcours structurels avec soins/étapes injectés. Les rapports navigateur, hors ligne et performance sont suivis dans le chapitre. Les expéditions à systèmes séparés restent hors périmètre. Aucun nouvel asset, aucun statut artistique promu ; les playtests humains, l'équilibre et la pose de prise dédiée restent ouverts.

## Suivi v1.30 — 10 décembre 2026

[Quatre difficultés et Infini](163_V130_DIFFICULTES_INFINI.md) : BL-COH-48 et 49 implémentés et testés dans le prototype. Les difficultés règlent horde, composition, élites et conduits ; Colonial Marine conserve la référence historique. L'Infini de Hadley's Hope se débloque après victoire en Survie, poursuit la horde après 30 min et permet un retrait volontaire ; seul le score local est récompensé. Plafond 260, migrations et restriction de récompenses contrôlés ; simulation structurelle de 60 min et sauvegardes intermédiaires réussies. Les 24 sondes vulnérables meurent avant 5 min : équilibrage non validé. Les écarts audités du radar, de la pénombre, de la prise du facehugger, des sas, du maintien d'extraction et du mode Chasse deviennent BL-COH-50 à 55. Aucun nouvel asset ni équilibrage humain validé.

## Suivi v1.29 — 10 décembre 2026

[Appuis, atelier et performance mesurée](162_V129_MOTION_GALERIE_PERFORMANCE.md) : BL-COH-38 avance avec une galerie réelle et des cycles stabilisés sur les neuf PNG existants ; les appuis douteux restent inspectables. La simulation garde 17 scénarios identiques à v1.28. Le terrain stable est mis en cache et les corps hors écran évités, avec comparaisons pixel publiées. Le banc de densité historique était en pause : ses FPS portaient sur un rendu figé. La comparaison active est refaite en ordre alterné ; le plafond reste à 260. Big Chap, cycles complets, directions, approbation 1:1, machine cible et playtests humains restent ouverts.

## Suivi v1.28 — 10 décembre 2026

[Six architectures de film et neuf PNG intégrés](161_V128_CARTES_CREATURES.md) : BL-COH-44 implémenté et testé, anciennes cartes conservées ; BL-COH-38 partiel (Runner, Protomorphe, Isolation), Big Chap toujours manquant. 397 tests, 6 000 seeds et douze simulations longues passent. Agencements ORI, poses générées de prototype ; aucun certificat 1:1 ni playtest humain.

## Suivi du 10 décembre 2026 — v1.27

[Lot livré et limites](160_V127_NAVIGATION_BISHOP_GUERRIER.md) : BL-COH-42 implémenté et testé ; BL-COH-47 résolu pour les nouveaux secteurs avec compatibilité historique ; interface BL-COH-32 livrée ; revue BL-COH-46 partielle ; trois poses de mort du Guerrier intégrées. 387 tests réussis, 7 000 seeds, contrôles navigateur clavier/tactile/manette simulée. La fidélité artistique 1:1 et les playtests humains restent ouverts.

## État au 5 décembre 2026 (prototype v1.20)

Le dépôt n'est plus une bible seule (constat initial du 29/11/2026). Il contient un prototype web jouable, ses tests Node et des sprites intégrés. Rien n'est certifié 1:1, équilibré ni testé en playtest externe.

| Domaine | Existant vérifiable | Manque principal |
| --- | --- | --- |
| Boucle survivor | Extraction, Archives : tir auto, XP, 3 offres, 1 renouvellement, 6+6, rangs 8/5, élites, coffres, évolutions, extraction | Partie de 5 min, 180 ennemis max, pas de méta |
| Arsenal | 13 armes avec comportement, mallette, bruiteur, sentinelle | Capacités de héros, choix d'évolution, aimant d'XP |
| Héros | Marine, Hicks, Hudson, Ripley, Vasquez, Drake, Rain sélectionnables | Hudson sans arme létale (COH-18), aucun passif signature |
| Bestiaire | Œuf, Facehugger, Chestburster, Guerrier, Drone, Reine (contrat), Spitter, 20 rôles KESTREL, Working Joe | Praetorian, Runner, morts et démembrements |
| Lieux | Avant-poste de test, Chambre de la Reine, Sévastopol, Auriga/Betty, Renaissance, 5 expéditions | Carte de Survie par secteur (Hadley's Hope) |
| Méta | Sauvegarde de partie versionnée | Profil, crédits, déblocages, directives |

Audit complet : [153_AUDIT_COHERENCE_CONCEPT_V121](153_AUDIT_COHERENCE_CONCEPT_V121.md).

## Recentrage v1.21 : priorités

Tant que les lots R1–R3 ne sont pas livrés, **aucun nouveau contrat narratif, monde d'expédition ou chapitre d'audit de références** n'est ouvert, sauf pour un asset en production (décision du propriétaire du 5 décembre 2026).

| Lot | Priorité | Résultat vérifiable | Contrôle |
| --- | --- | --- | --- |
| R1 — Partie de 30 min | P0 | Survie Hadley's Hope de 30 min, directeur à respiration, courbe d'XP v1.21, extraction à 25 min | 10 seeds simulées + 3 playtests filmés |
| R2 — Héros distincts | P0 | Passif signature + capacité active pour les 7 héros jouables ; Hudson au M41A | Tests unitaires + partie complète par héros |
| R3 — Densité | P0 | Benchmark 500 ennemis, plafond relevé selon la mesure, pooling | Rapport de performance publié |
| R4 — Méta | P0 | Profil, crédits, 9 réquisitions, déblocages des héros | Création de profil, mort, extraction, remboursement |
| R5 — Opérations | P1 | Chambre de la Reine et Route de la Betty avec horde continue et montée de niveau | Règle « pas de mode sans build » |
| R6 — Expéditions en trois formes | P1 | Expédition de survie (horde, XP, tir auto), Carte de campagne (choix du secteur) et Exploration libre (bonus, visée manuelle) sur la même carte | Parcours manette des trois formes ; Expédition de survie terminable sans touche de tir |
| R7 — Continuités | P1 | Extraction mono-continuité, Archives mixte avec bandeau | Revue de contenu par chapitre |
| R8 — Chapitre *Alien* (1979) | P2 | Nostromo, arsenal artisanal, Big Chap en boss d'évitement | Matrice de références |

**État prototype v1.21** ([154](154_SURVIE_CAPACITES_V121.md)) :
- **R1** : contrat Survie (30 min) implémenté ; en v1.22, 10 seeds simulées tiennent la densité (259 actifs en fin de partie) et la courbe d'XP (niveau 39–45 à 25:00) de 11. Secteur modulaire, embuscades, élites groupées ([155](155_SECTEUR_HORDE_V122.md)). Playtests filmés : 0/3.
- **R2** : 7 passifs et 7 capacités actives implémentés et testés. Hudson part au M314 avec un M41A de secours. Partie complète par héros : non faite.
- **R3** : simulation mesurée ; plafond Survie 260, 180 ailleurs. **Correction v1.29** : le banc navigateur historique restait en pause, ses 60 im/s à 300 Guerriers décrivaient un rendu figé. La comparaison active et ses limites sont dans [162](162_V129_MOTION_GALERIE_PERFORMANCE.md) ; machine de référence à faire.
- **R7** : Extraction et Survie limitées à *Aliens* (1986) ; Archives marquées « SIMULATION ». Revue de contenu : à faire.
- **R2 (v1.23)** : partie complète simulée pour les 6 héros jouables en Survie ; Hudson subit 5 à 10 fois plus de dégâts (BL-COH-29).
- **R4 (v1.23)** : profil local, crédits, 9 réquisitions remboursables sous plafond +35 %, déblocages, score ; Écarter et Passer. Dossiers, directives et alerte à faire ([156](156_META_OPERATION_V123.md)).
- **R5 (v1.23)** : Opération Chambre de la Reine avec horde et montée de niveau (16–20 montées sur 10 seeds). Route de la Betty à faire.
- **R6 (v1.23)** : Carte de campagne et étiquette Exploration libre livrées ; « Pas feutrés » limité à un secteur. Expédition de survie non commencée.
- **R2 (v1.24)** : Hudson au M41A rang 3 avec Marquage ; dégâts subis 733–1 325, dans l'écart des autres héros (bot, 3 seeds).
- **R4 (v1.24)** : directives, niveau d'alerte, défi quotidien et Dossiers livrés ; convoi APC à crédits ×1,2 ([157](157_V124_CONTRATS_META.md)). Mesure humaine : à faire (BL-COH-31).
- **R5 (v1.24)** : Opération de la Reine allégée, avec une chambre par seed ; **Route de la Betty** livrée (12–17 montées de niveau sur 10 seeds).
- **v1.25** : franchise complète en ennemis, classes USCM jouables, armes manquantes, une Survie par film sur le secteur de Hadley's Hope ([158](158_V125_FRANCHISE.md)). Cartes propres aux films, références image et équilibrage : BL-COH-35 à 41.
- **R6 (v1.24)** : Expédition de survie livrée sous deux formes : variante Survie avec APC (40 min) et horde dans le monde ouvert de Hadley (18–24 montées de niveau, sans touche de tir). Difficulté non calibrée (BL-COH-32).

## Jalons historiques (v0.1)

| Lot | Priorité | Résultat vérifiable | État v1.20 |
| --- | --- | --- | --- |
| 00 — Bible | P0 | vision, filmographie, roster, armes, plans, règles art, matrice statut | Fait, refondu en v1.21 |
| 01 — Vertical slice | P0 | 1 Marine, 1 arme, 1 passif, 3 ennemis, couloir + grande salle, mini-boss, XP, 6 min | Dépassé (prototype) |
| 02 — Arsenal | P0 | 6 armes, 6 passifs, 3 évolutions, HUD, acide, détecteur, drops | Atteint en prototype, non équilibré |
| 03 — Colonie | P0 | 3 zones enchaînées de Hadley's Hope + nid, objectifs, sentinelles, 2 personnages de plus | Partiel : zones en expédition, pas en Survie |
| 04 — Survivors 1.0 | P1 | 8+ personnages, Reine boss, 12+ armes, 12+ passifs, 4+ niveaux, standard + infini | Ouvert |
| 05 — Chapitres film | P2 | Nostromo, Fiorina, Auriga, Covenant, Romulus | Décors partiels, sans boucle de Survie |
| 06 — Extensions | P2+ | variantes originales, coop, éditeur de défis | Ouvert |

Ces quantités sont des cibles de production, **pas un % d'avancement**.

## Epics P0
- **MOTEUR-001** simulation temps fixe, rendu, spatial hash, clavier/manette/tactile, test de masse.
- **COMBAT-001** armes auto, cibles, projectiles, impacts, cooldown de collision et pooling.
- **PROGRESSION-001** XP, choix pondérés, slots, niveau 1–8/1–5, évolutions, économie de run.
- **ALIEN-001** motion tracker, conduits, facehugger, acide, nid, alarmes.
- **ALIEN-002** Warrior/Drone/œuf/facehugger et Reine multi-phase avec attaques séparées.
- **LEVEL-001** architecture de colonie à salles reliées, largeur de couloir et navigation testées.
- **ART-001** turnarounds et 8 directions, silhouettes validées, animations complètes avec alpha/pivots.
- **AUDIO-001** son original, radar lisible, ducking, télégraphie.
- **META-001** menu perso, choix de run, déblocage, sauvegarde.
- **QA-001** matrix droits/références, captures de test, compatibilité, perf, migration.

## Audit continu — champs obligatoires
| ID | Type | Œuvre / scène | Statut ref | Statut art | Statut code | QA visuelle | QA gameplay | Dépendances |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| character_hicks | perso | F86, à préciser | missing | planned | spec_only | non évalué | non évalué | portrait + move |
| weapon_m41a | arme | F86, à préciser | missing | planned | spec_only | non évalué | non évalué | tir + sons + FX |
| xeno_warrior | ennemi | F86, à préciser | missing | planned | spec_only | non évalué | non évalué | 8 dirs + IA |
| stage_hadleys | stage | F86, à préciser | missing | planned | spec_only | non évalué | non évalué | plan + collisions |

Un système de tickets/CSV pourra décliner cet exemple en centaines d'éléments. Ne pas inventer des taux de complétion à partir du nombre de lignes.

## Pipeline d'un asset
1. Recueil références autorisées, identifier œuvre/plan.
2. Turnaround de contrôle et proportions; validation de silhouette.
3. Découpage pièces indépendantes, rig/séquence, alpha/pivots.
4. Export de chaque frame PNG + atlas+metadata.
5. Inspection 1:1 comparative + variantes de costume.
6. Ajout au registre/loader, collisions, FX et audio.
7. Run réel avec tests et vérification in-game.
8. Statut `verified_in_game` et preuves associées.

## Critères de qualité
- **Combat** : tous coups visibles, hitbox cohérente, progression claire, ennemis ne se superposent pas anormalement.
- **Niveaux** : pièces réellement distinctes (un hangar > chambre), couloirs, portes fonctionnelles, aucun sas bloque la sortie.
- **Boss** : transitions et mécanique, point faible non obligatoire, grandes collisions, mort/fin de phase validées.
- **Performance** : comparaison sur scène et machine identiques avant/après, pas de « fluide » sans mesures.
- **Fidélité** : comparaison aux références d'une même œuvre et certificat humain avant le mot « conforme ».

## Risques et décisions à documenter
- IP / droit de distribution / utilisation de voix et acteurs.
- Camera 3/4 peut exiger de reconstituer les surfaces invisibles; indiquer les hypothèses.
- Mélange narratif non canonique des personnages : simuler par mode « Archives ».
- Perte de sensation horror sous des milliers d'ennemis : rythmer silences et attaques, pas seulement spawn constant.
- Références hors film : interdit de les étiqueter « film Aliens ».
- Duplication des skills IA d'autres dépôts : préserver licenses/provenance, éviter plugins factices.
