# 171 — Base de commandement et défense de Hadley

**Prototype v1.38 · 12 décembre 2026** · [Backlog BL-COH-119 à 128](14_BACKLOG_EXECUTION.md#suivi-v138--12-décembre-2026)

Pour préparer une équipe sur plusieurs sorties, choisissez **Campagne · Hadley** à l’accueil. Pour essayer les renforts et les fortifications sans risquer de perdre un équipier pour la suite, choisissez **Solo · Escouade**. Les deux parcours ont des sauvegardes distinctes.

| Parcours à Hadley | Objectif | Équipement disponible |
| --- | --- | --- |
| [Campagne](170_V137_CAMPAGNE_SECOURS.md) | Sauver un civil, dégager la voie de service puis protéger la liaison d’Opérations au cours de trois sorties | Base et dossier du personnel, en plus des renforts et des défenses |
| [Exploration libre](169_V136_ESCOUADE_VEHICULES.md) | Rétablir les communications, explorer la ruche et le Derelict, puis rentrer sur la plateforme | Renforts et défenses |
| [Expédition de survie](167_V134_EXPEDITION_HADLEY.md) | Survivre 15 minutes, appeler le dropship à pied et défendre la plateforme pendant 30 secondes | Renforts et défenses, niveaux, coffres et évolutions de la horde |

**En campagne, tout équipier encore à terre à la fin de la sortie est perdu pour le reste de la campagne, même après un échec.** Avant d’extraire, vérifiez l’état du groupe et rappelez les gardes restés en arrière. Vous pouvez effectuer les trois sorties sans appeler les spécialistes.

## Commandes utiles

| Action | Clavier | Manette standard | Écran tactile |
| --- | --- | --- | --- |
| Interagir ou recruter à pied | E | A / Croix | Bouton d’action |
| Ouvrir les ordres du groupe | R | LB / L1 | Escouade |
| Consulter les salles en campagne | Dans Escouade, choisir Base | Dans Escouade, choisir Base | Escouade → Base |
| Ouvrir les fortifications | G | Appui sur le stick droit, R3 | Escouade → Fortifications |

Le [guide de campagne](170_V137_CAMPAGNE_SECOURS.md#commandes-des-expéditions) détaille les commandes des véhicules, du fret et des affectations sur le plan.

## 1. Préparer la sortie à la base

Ouvrez **Escouade → Base** à pied, en vue du départ ou du point d’extraction, à 8 m au maximum. Vous disposez de **12 unités de stock** au début de la campagne. Chaque salle commence au niveau 1. Passer au niveau 2 coûte 4 unités, puis au niveau 3 coûte 6 unités. Les améliorations persistent entre les sorties.

Pour une première mission de secours, vous pouvez améliorer les Dortoirs pour 4 unités, y appeler les trois spécialistes gratuitement, puis prendre un repos pour 2 unités. Le repos apporte alors 20 points de lien aux paires valides, réserve comprise. Préparer le soutien Secours dans Opérations coûte 2 unités supplémentaires. Il vous reste 4 unités avant le départ.

| Salle | Action | Effet aux niveaux 1, 2 et 3 |
| --- | --- | --- |
| Opérations | Choisir un soutien pour 2 unités avant de quitter la plateforme | Renforce le soutien et apporte 0, 1 ou 2 unités supplémentaires au retour d’une mission réussie |
| Infirmerie | Traiter le groupe pour 4, 3 ou 2 unités | Rétablit vos PV et ceux des équipiers debout, soigne leurs blessures persistantes. À la relève, traite automatiquement 0, 1 ou 2 blessés |
| Hangar | Réviser le parc pour 3 unités | Restaure jusqu’à 45, 70 ou 100 points sur chaque jauge des trois engins. À la relève, ajoute 0, 15 ou 30 points |
| Dortoirs | Appeler les spécialistes ou prendre un repos pour 2 unités | Un repos par sortie ajoute 10, 20 ou 30 points de lien entre équipiers valides |

Dans **Opérations**, le choix du soutien est définitif pour la sortie. Améliorez la salle avant de choisir pour profiter du nouveau niveau. Après avoir quitté la zone de départ, vous pouvez revenir utiliser les autres services. La fenêtre de préparation du soutien reste fermée.

- **Fortification** livre immédiatement 5, 7 ou 9 matériaux supplémentaires.
- **Secours** rend 30, 40 ou 50 PV la première fois que votre santé tombe à 45 PV ou moins, tant que vous êtes encore en vie.
- **Dépannage** rend 50, 60 ou 70 points aux trois jauges du premier engin que vous pilotez avec une jauge à 35 % ou moins.

Le stock de la [base](../../prototype/world-base.mjs) est plafonné à 30. Une victoire suivie d’une relève rapporte 6 unités, plus 2 par civil nouvellement évacué, 1 par caisse livrée au quai et le bonus d’Opérations. Un échec ne rapporte aucune unité. Les matériaux de défense et les soins du dossier ont leurs propres compteurs. [Bilan et persistance](30_NARRATIVE_CAMPAIGN.md)

## 2. Constituer une équipe de six

Neri, Ilyas et Voss attendent à proximité du point de départ. Recrutez-les individuellement avec **Interagir**. Pour compléter le groupe, choisissez **Escouade → Appeler les renforts**, à pied près du départ ou de la plateforme. En campagne, **Dortoirs → Appeler les spécialistes** donne le même résultat.

Paz répare les engins à proximité. Orin relève les équipiers à terre. Vale économise le carburant quand elle voyage à bord de l’APC ou du Cheyenne. Les trois spécialistes reçoivent les mêmes ordres individuels que les premières recrues. À la sortie suivante, les survivants redeviennent disponibles au départ. Le [dossier d’équipe](26_SQUADS_COMPANIONS.md) précise les effets et les limites de chaque rôle.

Pour former un binôme, placez deux équipiers en vue l’un de l’autre, à moins de 4 m. Les partenaires les plus proches gagnent 2 points de lien par seconde. Un soin ou un secours entre équipiers rapporte 8 points. Les partenaires doivent rester à pied, debout, en vue et à 6 m au maximum pour bénéficier des effets.

| Lien | Seuil | Effet |
| --- | ---: | --- |
| Confiance | 20 sur 100 | Chaque partenaire subit 1 point de dégâts en moins au contact |
| Binôme | 60 sur 100 | Le délai entre les interventions au combat diminue aussi de 10 % |

## 3. Protéger un passage

À pied, ouvrez **Fortifications** et consultez la direction proposée avant de confirmer. Le groupe dispose de **10 matériaux au départ** et peut conserver six installations simultanées dans l’ensemble des secteurs de la sortie. Paz réduit chaque coût de pose d’une unité quand elle reste à pied à proximité et en vue.

Près du bloc E, placez une barricade sur l’approche et un générateur à 18 m au maximum. Les dégâts reçus par la barricade diminuent de moitié tant qu’elle reste alimentée. Une attaque peut aussi viser le générateur. Surveillez l’intégrité des deux installations et dépensez un matériau pour réparer celle qui est endommagée.

**Condamner** ferme le passage dans les deux sens. Avant de le faire, vérifiez que les civils et les alliés ont rejoint votre côté. Pour rouvrir gratuitement, approchez-vous du verrou et choisissez **Décondamner**. Une affectation de l’autre côté reste en attente si aucun autre accès n’est disponible. [Coûts, distances et alimentation](27_VEHICLES_DEPLOYABLES.md)

## 4. Rompre la piste de la meute

Dans un secteur exposé, un sprint prolongé ou des tirs peuvent annoncer une embuscade. Le message **Conduit** affiche le temps restant avant la sortie d’un contact. Regardez le repère au sol ou sur le plan, mettez les civils à l’écart et choisissez de défendre le passage ou de décrocher.

En Exploration libre et en campagne, marchez et changez de direction derrière une cloison pour quitter le dernier point entendu. Les contacts gardent une piste sonore pendant 6 secondes. À partir de trois adversaires, surveillez les côtés. Les [règles de la meute](23_AI_DIRECTOR_MISSIONS.md) distinguent les embuscades locales, les deux arrivées prévues à la console d’Opérations et l’approche de la horde.

## 5. Lire les alertes et régler la radio

Les messages de **Veille**, **Garage**, **Secours** et **Opérations** signalent les événements du terrain. L’alerte de conduit est prioritaire. Les sous-titres indiquent l’émetteur et la consigne. Si le navigateur dispose d’une voix française locale, vous pouvez activer **Voix radio locale** dans les options. Les messages restent lisibles si la voix est indisponible.

La pluie, la brume et les éclairages suivent le temps de jeu. La fumée utilise plusieurs couches en 2D pour donner une impression de profondeur. **Réduire les effets** limite les animations. Ces effets d’ambiance ne modifient ni les collisions ni le calcul des lignes de vue.

## Origine, sauvegarde et limites

Le site de Hadley et les transports s’inscrivent dans le cadre d’*Aliens* (F86). Les [références cartographiques](../art/HADLEY_WORLD.md) et les [règles de provenance](06_CANON.md) distinguent ce cadre des créations du jeu. Les équipiers, les liens, le fonctionnement de la base, les règles de défense, les réactions de groupe et les messages radio sont des adaptations originales **ORI**.

Les [schémas de la base](../../prototype/expedition-base.mjs) sont dessinés en SVG. Les [installations](../../prototype/world-defense-art.mjs) et les [effets d’ambiance](../../prototype/world-atmosphere-art.mjs) utilisent Canvas. Les [indicatifs radio](../../prototype/radio-audio.mjs) sont synthétisés. La voix optionnelle dépend du système de l’appareil.

Le [moteur](../../prototype/world-engine.mjs) ajoute les données de commandement aux sauvegardes compatibles. L’exploration, la campagne et l’expédition de survie gardent leurs propres parties. À la relève, la campagne conserve notamment les salles, le stock disponible après bilan, les liens et le dossier des survivants. Les installations restent attachées à la sortie où elles ont été posées.

Le jeu reste solo. Les coûts, les distances, le comportement des alliés en espace étroit et la difficulté avec six équipiers demandent encore des essais humains. L’évaluation artistique des tenues, des poses et des engins reste distincte des contrôles du moteur.

## Vérification

Le [bilan des tests](../../data/qa.v138.json) distingue les commandes simulées, les états préparés et les contrôles du navigateur. Les paramètres du [registre v1.38](../../data/prototype-v138.json) sont contrôlés par `python3 scripts/validate_command_v138.py`. Ce contrôle exécute 65 tests ciblés et les deux parcours de campagne à six.

Le [test de migration](../../scripts/check_command_migrations_v138.py) couvre [324 reprises sur douze révisions de la v1.26 à la v1.37](../../data/command-migrations.v138.json). Il utilise les modules historiques de chaque révision pour produire les sauvegardes. Le bilan de campagne comporte une évacuation et une perte préparées. Pour le reproduire, lancez `python3 scripts/check_command_migrations_v138.py` dans une copie contenant l’historique Git complet.

### Campagne de Hadley

Le [pilote de campagne](../../scripts/sim_command_v138.mjs) dirige le groupe par les commandes du jeu à 30 puis à 60 pas par seconde. Il enchaîne le sauvetage de Mina, la manutention des trois bobines et la défense de la console. Il utilise les dortoirs et le hangar, choisit successivement les trois soutiens et pose une barricade et un générateur pendant la liaison. [Résultats détaillés](../../data/command-simulation.v138.json)

Les six équipiers rentrent à chacune des six extractions. Le pilote reprend une sauvegarde 19 fois par parcours. Il connaît le tracé de la carte. Sa réussite ne mesure donc pas la difficulté d’une première partie. Le [parcours à trois](../../scripts/sim_career_v137.mjs) reste couvert par la validation précédente.

### Expédition de survie

La [comparaison des formations](../../data/command-horde.v138.json) utilise `node scripts/sim_solo_v136.mjs --command`. Le pilote suit un circuit à pied, évite les contacts proches et choisit la première amélioration proposée. Les essais associent trois graines aux deux cadences de simulation. Avec les recrues, chaque combinaison est rejouée en file, en ligne et en triangle.

| Équipiers recrutés | Essais | Joueur extrait | Toute l’équipe extraite |
| ---: | ---: | ---: | ---: |
| 0 | 6 | 2 | Sans objet |
| 3 | 18 | 18 | 16 |
| 6 | 18 | 18 | 16 |

Sur ces 42 essais, 195 reprises ont préservé les données du groupe, les liens, la horde, les installations et les indices de la meute. Les quatre évacuations partielles utilisent la graine 15 849. Trois se produisent en triangle et une en file. Les essais utilisent un seul comportement de déplacement. Vérifier en partie humaine le retour de la dernière ligne et le niveau de pression sans recrue avant de modifier les dégâts ou la cadence des vagues.

### Commandes et affichage

Le [scénario Chromium](../../scripts/test_command_v138.cjs) vérifie le [jeu web](../../data/command-browser.v138.json) et le [HTML autonome](../../data/command-offline.v138.json) en 1440 × 900, 390 × 844 et 844 × 390. Il exerce l’appel des renforts, les liens, l’embarquement à six, les constructions, les alertes, le détecteur et la préparation de campagne. Un achat dans la base doit conserver la sélection de Paz pour lui donner un ordre individuel au retour. En mode autonome, le navigateur charge la page en HTTP local puis coupe le réseau entre deux ouvertures. Les six parcours ont réussi et produit 180 captures. Un essai sous charge avait dépassé le préavis de 2,5 secondes. La série autonome a été rejouée avec le même script.

Les tests utilisent le clavier, la souris et une émulation tactile. La manette standard est simulée dans les tests de commandes. Certaines positions, blessures et pannes sont préparées. Les contrôles audio utilisent des doublures logicielles. L’écoute sur appareil, la fluidité sur téléphone physique, les essais humains et la revue artistique restent à réaliser.
