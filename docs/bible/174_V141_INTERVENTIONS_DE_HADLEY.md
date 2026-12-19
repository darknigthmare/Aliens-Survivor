# 174 — Interventions de Hadley

**Prototype v1.41 · 12 décembre 2026** · [Suivi BL-COH-149 à 158](14_BACKLOG_EXECUTION.md#suivi-v141--12-décembre-2026)

Pour essayer les interventions avec le temps de préparer l’équipe, choisissez **Solo · Escouade — Exploration libre** à Hadley’s Hope. Recrutez Ilyas près de la plateforme, puis ouvrez **Secours**. Chaque panneau mène à une intervention différente.

| Entrée de Secours | Objectif | Conseil de départ |
| --- | --- | --- |
| Brancard puis Évacuation | Ramener Sacha ou une recrue à terre au poste de soins | Garez un transport près du blessé avant la prise en charge |
| Convoi | Faire conduire l’APC par un équipier sur un trajet libre | Montez avec au moins une recrue et tracez deux étapes en terrain dégagé |
| Chantier | Dégager l’accès, alimenter les ventilateurs et étayer la cloison | Prenez le Power Loader au quai ou utilisez les treuils à pied |
| Logements | Faire sortir les six habitants des blocs A, B et D | Achevez le chantier avant de donner l’alerte pour limiter les dégâts |

En **Expédition de survie**, la horde reste active. Avant de partir au chantier en Power Loader, recrutez une équipe pour surveiller les abords pendant les manœuvres. En **Campagne**, les interventions complètent les [dix sorties de Hadley](30_NARRATIVE_CAMPAIGN.md). Sacha apparaît lors de la sixième sortie de campagne et dans les deux modes indépendants. Après son transfert, rejoignez la plateforme à pied pour conclure la mission.

## Commandes

| Action | Clavier | Manette standard | Tactile |
| --- | --- | --- | --- |
| Ouvrir Secours | L | Appui sur le stick gauche, L3 | Escouade → Secours |
| Interagir, charger ou débarquer le blessé | E | A / Croix | Bouton d’action |
| Monter ou descendre, y compris avec la civière prête | V | X / Carré | Bouton du véhicule ou action d’évacuation |
| Freiner | Maintenir Maj | Maintenir RB / R1 | Maintenir Frein |
| Décoller ou atterrir en Cheyenne | F | B / Rond | Décoller ou Atterrir |
| Viser une étape dans le tracé du convoi | Flèches | Croix directionnelle | Toucher le plan |
| Ajouter l’étape | Entrée | A / Croix | Ajouter |
| Retirer la dernière étape | Retour arrière | X / Carré | Retirer |
| Quitter le tracé en conservant les étapes | Échap | B / Rond | Terminer |

## Du brancard au poste de soins

1. **À pied**, rejoignez Sacha à 2,8 m au maximum et choisissez **Secourir Sacha**. Pour une recrue à terre à l’extérieur, sélectionnez son nom dans **Secours → Brancard**. Attendez la [stabilisation](26_SQUADS_COMPANIONS.md) avec deux porteurs ou à la main.
2. **Approchez un véhicule posé et arrêté.** Placez-vous à 2 m au maximum de la coque de l’APC ou du Cheyenne. Le blessé doit rester à 5 m au maximum de vous et de la coque, en vue directe. Choisissez **Embarquer** par l’action de proximité ou dans **Évacuation**. Les volontaires libèrent les poignées. Vérifiez le nom du médecin avant de partir.
3. **Surveillez la stabilité.** Visez au maximum 15 m/s en APC ou 35 m/s en vol. Prenez les virages en douceur. Ilyas à bord réduit de moitié la perte de stabilité et rend 4 points par seconde en conduite douce. Sans médecin, l’arrêt au sol rend 1 point par seconde jusqu’à 45 %. Ces valeurs s’appliquent au jeu.
4. **Approchez le poste de soins au sud du quai.** Posez le Cheyenne ou freinez l’APC. Gardez le bord du véhicule en vue du poste, à 3 m au maximum, pendant **3 secondes consécutives**. Repartir ou redécoller interrompt le transfert. Une recrue soignée redevient passagère et descend avec vous.

**Astuce pour le Cheyenne.** Depuis la plateforme, partez vers l’est. Au-dessus du repère de Sacha, avancez encore d’environ 14 m puis posez-vous, nez vers l’est. Vous sortirez par la rampe arrière à quelques pas de la civière. Après l’embarquement, décollez puis reculez doucement d’une dizaine de mètres. Posez-vous dès que la coque arrive à portée du poste.

**En cas de panne**, vous pouvez encore livrer le blessé au poste ou choisir **Débarquement d’urgence** à l’arrêt au sol. Si la sortie ou l’espace nécessaire au brancard est bloqué, le patient reste à bord. Déplacez l’engin vers un espace dégagé puis réessayez. À pied, le portage reprend à la main. À 20 % de stabilité ou moins, restez près du blessé le temps de le stabiliser.

Le [transport médical](../../prototype/world-medevac.mjs) accueille un seul brancard. Pendant la [sortie 5](172_V139_RELEVE_ET_CONVOI.md), le véhicule déjà chargé des patients du dernier convoi leur reste réservé. Le Power Loader garde son intervention spécifique pour Liv.

## Un itinéraire libre en APC

Dans **Secours → Convoi → Tracer sur le plan**, placez jusqu’à **huit étapes** à l’extérieur. Laissez 6 m autour de chaque point et entre deux étapes successives. Après **Terminer**, choisissez un conducteur valide à bord, puis l’allure et la position de l’escorte aérienne. Sélectionnez **Départ**.

| Allure demandée | Vitesse cible | Usage conseillé |
| --- | ---: | --- |
| Prudente | 7 m/s | Passage encombré ou virages avec un blessé |
| Croisière | 13 m/s | Trajet courant sur terrain dégagé |
| Rapide | 20 m/s | Ligne droite sans blessé |

Le conducteur attend la navette, adapte sa vitesse et cherche un détour si nécessaire. L’escorte vole en file, à gauche ou à droite. En arrivant, l’APC ralentit et attend d’être à l’arrêt près de l’étape avec l’escorte en place. Le tableau de bord indique la progression.

- **Arrêt** freine et garde les étapes. Une commande de direction, de marche ou de freinage vous rend le volant.
- **Voie bloquée** indique qu’il faut vérifier le trajet. Dégagez l’obstacle, déplacez l’APC ou corrigez les dernières étapes, puis choisissez **Recalculer**.
- **Annuler le convoi** efface le trajet et rappelle l’escorte. Descendre de l’APC rappelle aussi la navette.

La [navette d’escorte](../../prototype/world-convoy.mjs) est autonome. Le Cheyenne reste disponible séparément. La mission **Le rail nord** conserve son [convoi de fret](173_V140_DERNIERE_FREQUENCE.md#7--le-rail-nord) dans le panneau **Conduite**. Terminez cette escorte ou libérez le treuil de dépannage avant de demander un trajet libre.

## Trois travaux sur la piste Est

Suivez **Secours → Chantier**. Immobilisez le Power Loader, pinces vides, face à la première charge à 3,5 m au maximum. Saisissez-la avec l’action de proximité. À chaque arrivée, approchez les pinces à 2,35 m au maximum du point de pose puis interagissez. Gardez l’engin immobile **2 secondes**. Un départ interrompt la pose et laisse la charge entre les pinces.

| Étape | Action à destination | Effet |
| --- | --- | --- |
| Décombres | Vider la benne | Donner accès à la manutention du générateur |
| Générateur | Brancher le groupe | Augmenter le débit de ventilation dans les logements |
| Étai | Étayer la cloison | Réduire les pertes de pression et l’attraction près des fuites |

En cas d’erreur, revenez au berceau de départ avec la charge puis choisissez **Reposer sur le berceau**. À pied, vous pouvez aussi lancer le treuil depuis le pupitre de chaque berceau libre et rester à 2,8 m au maximum pendant **10 secondes**. Vous pouvez alterner les deux méthodes d’une étape à la suivante. Les [travaux terminés](../../prototype/world-works.mjs) persistent entre les sorties de campagne. Une charge en suspens revient au berceau à la relève.

## Sauver les habitants

Rejoignez le repère **Logements** à pied et choisissez **Alerter les logements**. Un feu se déclare en A et la pression baisse en D. Les échanges d’air continuent pendant vos déplacements. Au second pupitre, choisissez **Fermer les sas de liaison** pour isoler les quartiers. Un passage fermé doit être rouvert sur place pour le franchir.

Un parcours possible passe par le brise-vent à l’est, le bloc **A**, la **poste**, le bloc **B** puis le bloc **D**. Dans chaque bloc, suivez ces étapes.

1. Évitez les zones brûlantes et les fuites qui vous attirent. Actionnez le ventilateur.
2. Rejoignez les deux habitants. Attendez la fin de la purge. Si les dégâts atteignent 75 points, choisissez **Soigner le groupe** avant l’évacuation.
3. Choisissez **Évacuer le groupe**. Les habitants marchent jusqu’à leur sortie, même après votre départ du secteur. Si une défense ferme leur accès extérieur, décondamnez cette porte.
4. Vérifiez le nombre de personnes à l’abri. L’intervention prend fin à **6 / 6**.

Le [réseau des logements](../../prototype/world-colony.mjs) tient compte du générateur du chantier et des circuits préservés après remise en service du [réseau électrique](23_AI_DIRECTOR_MISSIONS.md). Les dommages et les habitants déjà à l’abri passent à la sortie suivante. Les six habitants ont un décompte distinct de Mina, Ivo et des patients du convoi médical.

## Mesurer la fluidité

Ouvrez **Pause → Fluidité de l’appareil** après quelques secondes de déplacement. Le [panneau de mesure](../../prototype/expedition-performance.mjs) utilise jusqu’à **30 secondes de jeu actif**. Il indique la taille du terrain en pixels, la durée observée, la cadence moyenne et le nombre d’intervalles supérieurs à 50 ms entre deux images. Le 95ᵉ percentile donne la durée sous laquelle se situent 95 % des intervalles. Une moyenne stable peut donc masquer quelques à-coups.

Sur un écran à haute densité, cochez **Résolution allégée** pour plafonner la densité du terrain à 1 au lieu de 2. La carte et les jauges conservent leur résolution. Rejouez le même trajet pendant 30 secondes et comparez la cadence, les intervalles longs et la lisibilité des personnages. Un changement de taille du terrain redémarre la mesure. L’option est conservée localement. Les relevés restent dans l’onglet.

## Origine et limites

Les [références cartographiques](../art/HADLEY_WORLD.md) et le [registre des véhicules](../../data/expedition-vehicles.v114.json) décrivent les sources du site et des transports dans le cadre d’*Aliens* (F86). Le caisson de soins, l’escorte, les chantiers, le réseau d’air et les six habitants sont des créations originales **ORI**. Distances, capacités et durées sont des choix de conception. [Politique de provenance](06_CANON.md)

Les [repères visuels et sonores](03_ART_AUDIO.md) comprennent le module de soins, les gestes au sol, les indications du convoi, les commandes de chantier et les alertes dans les bâtiments. Pour évaluer leur lisibilité, comparer les modes avec et sans effets réduits, en particulier de nuit, sous la pluie, au recul de la caméra en véhicule et avec les commandes tactiles. Une capture de navigateur ne permet pas de conclure à la fluidité sur téléphone réel.

Le jeu reste solo. Le trajet libre confie un APC à un équipier avec une seule navette d’escorte. Le chantier suit trois postes installés à l’extérieur. Le parcours des habitants concerne les blocs A, B et D et leurs passerelles. Les [priorités suivantes](05_ROADMAP.md#cinq-priorités-proposées-après-interventions-de-hadley) restent à étudier.

## Vérification

Le [bilan des essais](../../data/qa.v141.json) recense 1 066 tests Node, dont 66 ciblés, et 57 validateurs Python. Pour rejouer les contrôles de cette version depuis la racine du dépôt, lancez `python3 scripts/validate_response_v141.py`. Le [registre](../../data/prototype-v141.json) fixe les paramètres des interventions et les contrôles minimaux.

### Ce que changent les travaux

Le [pilote du jeu](../../scripts/sim_response_v141.mjs) suit le même chemin après l’alerte, à 30 et à 60 pas par seconde. Chaque ligne part d’une nouvelle exploration libre. Le pilote emprunte les coursives, soigne les groupes qui en ont besoin et fait sortir les six personnes. Le tableau indique les dégâts cumulés de chaque bloc à la fin du trajet. Plus le chiffre est bas, mieux le bloc a résisté.

| Préparation | Bloc A | Bloc B | Bloc D |
| --- | ---: | ---: | ---: |
| Aucune | 62 | 0 | 100 |
| Trois circuits seuls | 31 | 0 | 62 |
| Trois travaux au Loader ou au treuil | 62 | 0 | 62 |
| Circuits et travaux | 31 | 0 | 30,5 |

Les [28 parcours du moteur](../../data/response-simulation.v141.json) utilisent les commandes normales depuis la plateforme ou un bilan de campagne obtenu en jouant. Ils comprennent les cas suivants.

- Les 20 départs sur le terrain couvrent 16 évacuations complètes, deux convois en Horde et deux échecs en Horde. Le pilote solitaire a succombé dans le Loader pendant le troisième travail à environ 33 secondes. Avec trois recrues, il a terminé le chantier et l’évacuation. À pied au treuil, il a réussi seul. Le parcours combiné en exploration libre a enchaîné trois étapes en APC sur environ 308 m, le chantier et les six évacuations en 184 secondes.
- En campagne, quatre transports de Sacha en APC confirment la transmission du soin de la sixième à la septième sortie. À chaque cadence, il reste 68 % de soins en solo et 100 % avec six recrues sur ce parcours. Les quatre vols en exploration libre posent le Cheyenne près du brancard et atteignent 100 % dans les deux configurations. Les distances de portage diffèrent entre les deux parcours.
- Le [contrôle des reprises](../../data/response-migrations.v141.json) couvre 473 sauvegardes issues de 15 versions archivées de la v1.26 à la v1.40, dont 67 cas de la v1.40. Les [42 essais de Horde](../../data/response-horde.v141.json) reproduisent les résultats de la version précédente, avec 38 extractions réussies. Les pilotes connaissent les plans. La difficulté pour un joueur reste à mesurer.

### Interface, rendu et limites

Les essais [web](../../data/response-browser.v141.json) et [autonomes](../../data/response-offline.v141.json) couvrent chacun trois formats Chromium, avec 33 captures et dix reprises par format. Le convoi à deux étapes part d’un profil vierge. Quatre positions préparées facilitent les contrôles du brancard, du chantier et du bloc A. Le navigateur vérifie la sortie de deux habitants et la simulation du moteur couvre les six. Le pilote tactile a dépassé l’étai au premier passage en portrait. Il a réussi le parcours complet après ajout d’une marche arrière à ses commandes. Le HTML autonome est chargé par HTTP local avant déconnexion à chaque ouverture.

Dans le [banc de rendu](../../data/response-render.v141.json), avec 100 contacts visibles, le temps médian de dessin passe de 32,8 à 24,1 ms en portrait et de 24,5 à 19,7 ms en paysage avec effets réduits. Sur ordinateur, il passe de 26,6 à 27 ms. À 500 contacts en paysage, le 95ᵉ percentile augmente de 65,7 à 69 ms. Les charges de 500 et 1 500 contacts sont synthétiques. Le plafond de la Horde reste à 110.

Le [temps de simulation hors rendu](../../data/response-cost.v141.json) dépend fortement de la charge de la machine partagée. Avec six recrues et 110 contacts au départ, le 95ᵉ percentile atteint 0,822 ms pendant les autres essais, puis 0,255 ms après leur arrêt. Le [contrôle de résolution](../../data/response-density.v141.json) vérifie séparément le terrain, la carte, le compteur et la mémorisation de l’option en portrait et paysage. Le tactile et la manette sont émulés. Les tests sur appareils physiques, l’écoute, l’équilibrage avec des joueurs et la revue artistique restent ouverts.
