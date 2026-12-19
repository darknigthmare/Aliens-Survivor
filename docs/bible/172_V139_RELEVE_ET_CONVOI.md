# 172 — Relève et convoi médical de Hadley

**Prototype v1.39 · 12 décembre 2026** · [Backlog BL-COH-129 à 138](14_BACKLOG_EXECUTION.md#suivi-v139--12-décembre-2026)

**Deux sorties facultatives prolongent la [campagne de Hadley](170_V137_CAMPAGNE_SECOURS.md).** Dans la quatrième, le temps mis à maîtriser un incident décide du nombre de personnes que vous pourrez ramener. Dans la cinquième, ces personnes et Liv comptent sur vous pour rejoindre le poste médical Est.

## 1. Reprendre après Dernière transmission

Depuis l’accueil, choisissez **Campagne · Hadley**. Si vous avez terminé la troisième sortie, ouvrez **Bilan de campagne** et choisissez **Accepter la relève**. Vous pouvez encore annuler. La confirmation remplace le bilan de la troisième sortie dans la sauvegarde. Le dossier, les salles de la [base](171_V138_BASE_ET_DEFENSE.md), les liens, l’usure des engins et les pertes définitives accompagnent l’équipe.

| Parcours à Hadley | Contenu accessible |
| --- | --- |
| Campagne | Trois premières missions complètes. En optant pour la suite, intervention au monte-charge lors de la sortie 4, puis secours de Liv et transfert médical lors de la sortie 5 |
| Solo · Escouade | Incident du monte-charge et secours de Liv facultatifs en Exploration libre |
| Expédition de survie | Même possibilité de secours sur le terrain. L’échéance de 15 minutes et la défense de la plateforme pendant 30 secondes restent les conditions d’extraction |

Les trois parcours proposent les postures, le moral et les postes à bord. Le convoi médical du dernier chapitre appartient à la campagne. **Une recrue encore à terre à la fin de la sortie reste perdue pour toute la campagne, même après un échec.**

### Commandes de terrain

| Action | Clavier | Manette standard | Écran tactile |
| --- | --- | --- | --- |
| Interagir ou confirmer l’évacuation | E | A / Croix | Bouton d’action |
| Choisir une posture, vérifier un équipier | R | LB / L1 | Escouade |
| Gérer les postes, les flancs et le treuil | L | Appui sur le stick gauche, L3 | Escouade → Secours |
| Monter ou descendre | V | X / Carré | Monter ou Descendre |
| Freiner | Maintenir Maj | Maintenir RB / R1 | Maintenir Frein |
| Décoller ou atterrir en Cheyenne | F | B / Rond | Décoller ou Atterrir |

## 2. Sous pression · Sortie 4

Pour trouver la balise, choisissez **Intervenir sur la piste est** dans **Escouade → Véhicules et destinations** ou **Plan → Destination**. Avant de l’activer, repérez les deux commandes au sud de la fuite et du foyer. À pied, approchez-vous à 2,8 m au maximum avec le point d’action en vue. **La course contre la montre commence à la confirmation de l’intervention.**

1. Isolez la fuite à la vanne et éteignez l’incendie au poste de mousse. Restez à distance des deux zones dangereuses. La fuite attire le joueur vers son centre et le feu s’étend avec le temps d’exposition.
2. Brisez le capot pour dégager le relais. Une fois les deux dangers maîtrisés et le capot brisé, rétablissez le courant.
3. Rejoignez le monte-charge à l’est. Rappelez la cabine, attendez 6 secondes puis ouvrez la porte.
4. Guidez les occupants **à pied** jusqu’à l’abri au sud-ouest du monte-charge. L’escorte vous attend si vous embarquez. Quand chaque personne se trouve à 5 m au maximum de l’abri, confirmez **Évacuer le groupe**.
5. Regagnez la plateforme à pied et vérifiez l’effectif avant d’extraire.

La cabine abrite trois personnes. Chaque danger actif ajoute une demi-seconde d’exposition par seconde de jeu. À 16 secondes d’exposition, il reste deux personnes. À 32 secondes, il en reste une. La réserve d’air protège la dernière. **Si vous coupez la fuite au bout de 8 secondes puis éteignez le feu 10 secondes plus tard, l’exposition atteint 13 secondes. Les trois personnes peuvent sortir.** [Simulation de l’incident](../../prototype/world-incident.mjs)

À la relève après une victoire, chaque personne sauvée de la cabine rapporte une unité de stock supplémentaire dans la limite de 30. L’équipe gagne aussi 5 points de moral et perd 10 points de stress par personne sauvée. Le [dossier de campagne](30_NARRATIVE_CAMPAIGN.md) distingue ces effets des soins obtenus pour Mina et Ivo.

## 3. Le dernier convoi · Sortie 5

Prenez le **Power Loader** et libérez ses pinces. Rejoignez Liv à l’est du quai. Arrêtez-vous à 3,3 m au maximum et choisissez **Secourir Liv**. Ramenez la nacelle au quai. Freinez à 3 m au maximum et choisissez **Soigner Liv**.

Prenez ensuite l’APC ou le Cheyenne. Le convoi médical transporte entre deux et quatre personnes, Liv comprise. Libérez le treuil avant de stationner. Le véhicule doit être au sol et ne pas dépasser 0,4 m/s.

| Étape | Distance maximale au repère | Arrêt continu |
| --- | ---: | ---: |
| Piste de transfert, au nord du quai | 7 m | 2,5 s pour embarquer |
| Poste médical Est, 89 m plus à l’est | 10 m | 5 à 10 s selon l’état des patients |

Attendez la confirmation avant de repartir. Interrompre un arrêt remet son compteur à zéro. **Les patients restent dans le transport choisi au chargement**, même si vous en descendez. Le guide indique quel engin retrouver. Après le transfert, revenez sur la plateforme et terminez à pied.

Pour préserver la stabilité des patients, ne dépassez pas 18 m/s au sol (64,8 km/h) ou 42 m/s en vol (151,2 km/h). La présence d’Ilyas à bord réduit de moitié la perte de stabilité en cas de dépassement. Chaque tranche entamée de 20 points perdus prolonge le transfert d’une seconde. Le bilan signale l’état des patients. [Règles du convoi](../../prototype/world-relief.mjs)

En Cheyenne, visez le quart nord-est de la piste, à environ 5 m à l’est et 3 m au nord du centre. Le train d’atterrissage et la rampe resteront à l’écart de l’APC et du Power Loader stationnés au quai.

## 4. Préparer l’équipage et les secours

Dans **Escouade → Secours**, choisissez un équipier pour chaque poste. Les effets s’activent à bord de l’APC ou du Cheyenne. Un équipier peut tenir un seul poste à la fois. À la manette, passez d’un poste à l’autre avec haut et bas, choisissez une personne avec gauche et droite puis validez avec A ou Croix.

- **Navigation** augmente le freinage de 30 % et la vitesse de rotation de 15 %.
- **Mécanique** réduit de moitié l’usure de la motricité et de la direction liée au déplacement.
- **Secours** rend jusqu’à 3 PV au pilote toutes les 4 secondes. L’effet propre d’Ilyas sur le transport des patients dépend de sa présence à bord, quel que soit son poste.

Un flanc endommagé peut ralentir la rotation de son côté. Arrêtez l’engin au sol avant de choisir **Réparer un flanc**. Pour déplacer un engin immobilisé, approchez un transport au sol d’un Power Loader ou d’un APC vide et choisissez **Remorquer**. Le [guide des engins](27_VEHICLES_DEPLOYABLES.md) détaille les limites du treuil.

## 5. Garder l’équipe réunie

Dans **Escouade**, sélectionnez une recrue pour consulter son moral et son stress. **Équilibre** garde la portée habituelle. **Discrétion** limite les interventions des alliés aux menaces à 5 m au maximum. **Entraide** permet à Ilyas et Orin de se rapprocher des blessés et accélère leurs soins. Une recrue sous pression voit sa portée réduite. Les [liens actifs et le repos](26_SQUADS_COMPANIONS.md) l’aident à récupérer.

Avant le départ de la navette, choisissez **Rassembler toute l’équipe** pour rappeler les gardes. Près de la plateforme, un volontaire en **Suivre** peut rejoindre à pied un équipier à terre à 35 m au maximum du joueur. Laissez-lui le temps de faire l’aller-retour. Il faut 1,5 seconde de secours sur place pour récupérer 20 PV, une seule fois par bénéficiaire et par sortie. Le secours direct du joueur rend 40 PV.

**Vérifiez le retour sur la plateforme avant de confirmer l’extraction.** Une personne relevée loin du joueur peut encore manquer le départ. Pour compter parmi les évacués, l’équipier doit être debout à pied, dans le même secteur, en vue et à 7 m au maximum.

## Sources et limites

Le cadre de Hadley et les transports relèvent d’*Aliens* (F86). Les [références cartographiques](../art/HADLEY_WORLD.md) et le [registre des transports](../../data/expedition-vehicles.v114.json) documentent la provenance. Les deux sorties, Liv, l’incident, le déroulé du convoi, le moral et les règles de secours sont des créations originales **ORI**. [Politique de sources](06_CANON.md)

Les [poses des équipiers](../../prototype/world-crew-art.mjs), [transitions d’embarquement](../../prototype/world-boarding-art.mjs) et [repères de l’incident](../../prototype/world-incident-art.mjs) emploient les ressources du jeu et des dessins Canvas. Les [ambiances de proximité](../../prototype/world-space-audio.mjs) réagissent à la distance et aux cloisons. Les alertes radio restent sous-titrées et la voix française locale dépend de l’appareil.

Le prototype reste solo. Les parcours simulés et les contrôles du navigateur laissent à évaluer en partie humaine le délai de secours, les manœuvres, la compréhension des alertes sans son et l’équilibre de la horde. L’examen artistique des silhouettes, des transitions et des proportions reste ouvert.

## Vérification

Le [bilan de QA](../../data/qa.v139.json) regroupe **928 tests Node réussis**, dont 67 pour ce lot, et **55 validateurs Python réussis**. Le [registre de la relève](../../data/prototype-v139.json) est vérifié par `python3 scripts/validate_relief_v139.py`. Le validateur général l’exécute aussi.

### Parcours de la campagne

Le [pilote des cinq sorties](../../scripts/sim_relief_v139.mjs) rejoue deux fois la campagne à 30 pas par seconde et deux fois à 60. Il emprunte les deux itinéraires et ne change ni les positions ni les points de vie. Il connaît la carte. Les six équipiers sont rentrés à chacune des **20 extractions**. Les trois occupants de la cabine et Liv ont rejoint le poste médical avec une stabilité de 100 %. Le pilote a repris **118 sauvegardes**, dont le transport de Liv et le transfert en APC. [Journal des quatre campagnes](../../data/relief-simulation.v139.json)

Le [contrôle de migration](../../scripts/check_command_migrations_v138.py) a effectué **360 reprises** sur treize révisions Git de la v1.26 à la v1.38. Chaque ancien moteur écrit puis relit son propre état. Le moteur actuel migre la partie, avance d’un pas si elle est en cours, puis sauvegarde et relit. Le bilan de la troisième sortie de la v1.38, préparé dans ce moteur historique, donne accès aux deux choix de fin de campagne. Ce contrôle nécessite les anciens commits locaux et se lance avec `python3 scripts/check_command_migrations_v138.py --relief`. [Résultats de migration](../../data/relief-migrations.v139.json)

### Expédition de survie

Les contacts ordinaires ont une vitesse initiale réduite de 12 % si le joueur part seul. Cette réduction décroît jusqu’à la première élite à trois minutes et disparaît au premier recrutement. Les échéances de la horde restent les mêmes. Le [pilote de survie](../../scripts/sim_solo_v136.mjs) utilise le même circuit que pour la v1.38, avec trois graines et deux fréquences. Il rejoue chaque départ accompagné en file, en ligne et en triangle. Il reprend la sauvegarde toutes les trois minutes, soit 199 reprises.

| Recrues | Essais | Joueur extrait | Groupe au complet | Groupe au complet en v1.38 |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 6 | 3 | Sans objet | Sans objet |
| 3 | 18 | 17 | 17 | 16 |
| 6 | 18 | 18 | 17 | 16 |

Le joueur seul réussit trois fois contre deux auparavant. Sur 36 parties accompagnées, 34 se terminent avec le groupe entier, contre 32 dans la version précédente. Le pilote accompagné échoue une fois, contre aucune défaite en v1.38. Les résultats restent sensibles au trajet, à la formation et au pas de simulation. [Essais v1.39](../../data/relief-horde.v139.json) · [Comparaison v1.38](../../data/command-horde.v138.json)

Les volontaires ont relevé dix équipiers à l’extraction. Deux cas restent à étudier avec la graine 15 849 à 30 pas par seconde. En file à six, Orin termine à terre à 36,21 m du joueur, au-delà des 35 m de recherche. En ligne à trois, le joueur tombe après 532 secondes alors que les trois équipiers sont debout. La piste à tester est un ordre de secours ciblé qui indique la distance de retour et le temps restant avant le départ.

### Charge du moteur

Le [banc d’essai](../../scripts/bench_relief_v139.mjs) place une barricade, un générateur et 110 contacts autour du joueur. Les requêtes de visibilité réutilisent maintenant les listes de murs voisins quand le trajet traverse plusieurs cellules de la carte. Un test compare les résultats à une lecture exhaustive des murs. Le moteur évite aussi de constituer une liste de cibles quand aucun projectile ne se déplace.

Avec six recrues, la médiane des trois mesures du 95ᵉ percentile passe de **2,821 à 0,276 ms par pas**. Les deux versions sont mesurées avec le même script, sur machine partagée, avec 1 200 pas chronométrés par essai et par effectif. Le test ne mesure ni le dessin, ni l’audio, ni la fluidité sur téléphone. [Mesures brutes et méthode](../../data/relief-cost.v139.json)

### Interface et reprise

Le [parcours Chromium](../../scripts/test_relief_v139.cjs) vérifie la [version web](../../data/relief-browser.v139.json) et la [page autonome](../../data/relief-offline.v139.json) en 1440 × 900, 390 × 844 et 844 × 390. Les six parcours réussissent. Chacun part du bilan de la troisième sortie au format v1.38, annule la relève, la confirme, vérifie le repos, les postes et le treuil, puis joue les deux missions de secours. La reprise de Liv au chargeur, l’interruption du transfert en APC et la réouverture du bilan final confirment la persistance des objectifs. Les quatre patients sont arrivés avec une stabilité finale affichée de 81 à 83 %.

La sauvegarde automatique peut ajouter les champs de migration pendant la lecture de l’ancien bilan. Le contrôle de l’annulation compare donc le contenu des états décodés. Les tests préparent le moral et le stress de Neri, un flanc de l’APC et la transmission du Power Loader. Les positions et les victoires des deux nouvelles sorties sont obtenues en jouant. Le moteur simule les trois premières missions et la variante en Cheyenne.

Les 180 captures couvrent les commandes, les jauges, les alertes, la carte et les comptes rendus. Le contrôle visuel a amené à séparer les brancards et les libellés de piste. Les trois formats ont été rejoués après cette correction. Le tactile et la manette sont émulés. En mode autonome, le navigateur recharge le document en HTTP local avant déconnexion à chaque ouverture. L’ouverture directe en `file://` reste hors de ce contrôle.
