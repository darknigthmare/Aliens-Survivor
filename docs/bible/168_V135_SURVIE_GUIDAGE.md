# 168 — Survie, guidage et bilan de mission

**Prototype v1.35 · 12 décembre 2026** · [Backlog BL-COH-90 à 98](14_BACKLOG_EXECUTION.md#suivi-v135--12-décembre-2026)

Les neuf contrats de Survie regroupent Hadley’s Hope, le convoi APC, l’Infini et six secteurs de film. Dans ces contrats, le guide indique le prochain passage vers le relais puis vers la plateforme. L’[expédition en monde ouvert](167_V134_EXPEDITION_HADLEY.md) conserve ses propres règles.

## Du relais à la plateforme

Suivez la flèche et la distance en cases. À un angle, la flèche peut d’abord vous inviter à vous recentrer dans le couloir. Si un sas fermé bloque la route, le guide préfère un détour de deux cases au plus. Sinon, il vous conduit au panneau central du sas. Ouvrez-le pour poursuivre. La route tient compte des obstacles fixes et change à l’ouverture du sas. Elle ne révèle aucun ennemi et ne garantit pas un chemin sans danger.

| Action | Clavier | Manette standard | Écran tactile |
| --- | --- | --- | --- |
| Activer le relais ou lancer l’extraction | E | A / Croix | Interagir |
| Ouvrir ou fermer le sas | G | B / Rond | Sas |
| Fermer un coffre sans choisir | Échap | B / Rond | Fermer le coffre |
| Rouvrir le coffre sur place | E | A / Croix | Interagir |
| Choisir une carte | 1 à 3 | Croix directionnelle et A / Croix | Toucher la carte |

Une fois le relais activé, surveillez les phases de montée, de pic et d’accalmie. Le guide peut annoncer une transition ou l’arrivée du chef jusqu’à dix secondes à l’avance. Après la chute du chef, rejoignez le cercle. Attendez l’ouverture, utilisez **Interagir** une fois, puis restez à moins de 40 px du centre pendant **30 secondes**. Sortir annule le maintien. La pause et les choix le suspendent.

| Contrat | Chef | Ouverture |
| --- | --- | --- |
| Hadley et six secteurs de film | 24 min | Extraction à partir de 25 min |
| Convoi APC | 34 min | Embarquement à partir de 35 min |
| Infini | Premier chef à 24 min | Retrait facultatif à partir de 25 min |

## Récupérer l’XP et choisir ses cartes

Les losanges ambrés représentent les échantillons d’XP. Tant que vous avez une ligne de vue, ils avancent vers vous à **240 px/s**. Sans bonus, l’attraction commence à moins de **96 px**, ou **192 px en accalmie**. La difficulté Recrue ajoute 48 px à ces deux portées. Le ramassage intervient à moins de 48 px de base. Le [chapitre 11](11_SYSTEMES_EQUILIBRAGE.md#2-xp-par-ennemi) précise les effets du passif Ramassage et de l’amélioration permanente Aimant de terrain.

Une caisse d’aimant ramasse les échantillons du secteur entier pendant deux secondes. Les aimants supplémentaires restent au sol pendant cet effet. Une caisse de soins attend que vous ayez perdu des PV. Aucun de ces objets ne se ramasse à travers un mur. La sauvegarde conserve la position et la valeur des échantillons qui se rapprochent. Une mort interrompt la collecte.

Au premier niveau gagné avec le départ standard, à pleine santé et sans soutien, le jeu propose de renforcer l’arme de départ, d’ajouter une arme offensive ou de prendre le passif lié. Le convoi dispose déjà d’un soutien APC qu’il peut améliorer. Les blessures, les réserves de la mallette et du bruiteur peuvent modifier ces priorités.

Pour préparer une évolution, consultez **Pause → Arsenal et passifs**. Lorsqu’une arme atteint le rang 8, son passif lié devient prioritaire jusqu’au rang 3 s’il reste accessible. Deux armes qui demandent le même passif peuvent bénéficier d’une seule carte. **Renouveler** recherche d’abord les cartes absentes du choix précédent. Les restrictions du contrat, les directives, les emplacements et les cartes écartées restent en vigueur.

## Quitter un coffre sans perdre son choix

En Survie, en Chasse et dans les Opérations de la Chambre et de la Betty, le contact avec un coffre visible déclenche son ouverture. Si le jeu demande un choix, **Fermer le coffre** rend la main sans attribuer de récompense. Ce coffre reste fermé tant que vous êtes à portée, même après une sauvegarde et une reprise. Utilisez **Interagir** pour le rouvrir ou quittez son rayon puis revenez. Les autres coffres restent accessibles. Extraction et Archives conservent l’ouverture manuelle.

Sur écran tactile, utilisez le même bouton **Interagir** pour le relais, la plateforme ou le coffre. Si un coffre refermé recouvre un objectif, la première pression rouvre ce coffre. Après votre choix, appuyez de nouveau pour activer l’objectif. Relâcher une direction au moment où le choix apparaît ne valide aucune carte.

## Comprendre le dernier coup et rejouer

Le bilan indique la durée, le niveau, les neutralisations, l’arme de départ, les élites éliminées, les évolutions et la graine du secteur. Après une défaite, il identifie le coup fatal et propose une parade. Une projection d’acide et une flaque au sol donnent deux conseils différents. Si un second souffle vous relève, le jeu attend le coup qui termine réellement la partie. Une ancienne sauvegarde sans cette information affiche une origine inconnue.

**Rejouer ce secteur** reprend le contrat, la graine, la version du plan, le personnage, l’arme de départ, la difficulté et les règles. Vous repartez au niveau 1 avec les avantages permanents autorisés par le profil actuel. Les choix, blessures et objectifs de la tentative précédente sont effacés pour la nouvelle partie. La sauvegarde manuelle précédente reste disponible jusqu’au prochain enregistrement.

Le jeu vérifie les accès au moment du nouveau départ. Une permission ancienne accordée pour terminer une sauvegarde ne débloque pas une nouvelle partie. Le défi quotidien reste rejouable le jour même avec sa graine et son équipement imposés.

## Rendu et portée des essais

Le moteur évite de dessiner certains ennemis hors champ tout en conservant une marge pour les membres et les avertissements d’attaque. La [comparaison de rendu](../../scripts/check_renderer_parity_v135.mjs) confronte les pixels de la couche procédurale sur les mêmes états de simulation. Elle exclut les sprites chargés, le décor et l’interface. Elle ne mesure ni la cadence d’affichage ni la fidélité aux œuvres.

Les [tests de guidage](../../prototype/survival-guide.test.mjs) suivent les flèches avec les collisions du jeu, sans combat. Ils couvrent notamment l’approche latérale du grand sas de Planète 4. Le [parcours navigateur](../../scripts/test_survival_v135.cjs) part de sauvegardes préparées pour isoler les choix, le relâchement tactile, le sas, l’extraction et le bilan, en ligne et hors ligne.

La [simulation comparative](../../scripts/sim_survival_v135.mjs) part de nouvelles parties sur Hadley et les six secteurs de film. Le bot peut subir des dégâts, se soigner et mourir. Il consulte directement la grille et les positions. Une partie encore en cours à la limite du test ne compte pas comme une extraction. La difficulté ressentie, la fluidité sur appareils physiques et la validation graphique par pose et direction restent à évaluer.

Le [registre de la version](../../data/prototype-v135.json) fixe les paramètres de référence vérifiés par `python3 scripts/validate_survival_v135.py`. Le [second bot](../../scripts/sim_vulnerable_bot.mjs) permet d’observer la survie sans recours à la mallette. Il suit une autre stratégie et ses résultats doivent être lus séparément.

## Vérification

Le 12 décembre 2026, les 705 tests Node et les 51 validateurs Python ont réussi. Les [37 tests ciblés](../../scripts/validate_survival_v135.py) font partie du total Node. Les parcours du guide utilisent les commandes de déplacement et de sas sur neuf contrats, avec quatre graines et deux destinations par contrat, soit 72 trajets sans combat.

### Ce qu’on peut reproduire dans Chromium

Les contrôles sur le [jeu web](../../data/survival-browser.v135.json) et le [jeu autonome](../../data/survival-offline.v135.json) utilisent des sauvegardes préparées et retardent les apparitions ordinaires. L’essai autonome coupe le réseau après le chargement du document. Chacun couvre les formats 1 440 × 900, 390 × 844 et 844 × 390.

- Un échantillon placé à 90 px se rapproche du personnage immobile. À 290 px, le second reste au sol. À 160 px, l’accalmie permet de le récupérer.
- Dans le format paysage, le doigt qui quitte la flèche de gauche après l’ouverture du coffre ne sélectionne plus la première carte. **Recharger** occupe la case libre en bas à droite. Sur le pad de Hadley, la commande la plus proche laisse environ 12 px entre son bord et le cercle d’extraction.
- Après une mort sur une flaque d’acide, le bilan identifie la source et permet de rejouer sans écraser la sauvegarde. Dans un [essai de victoire distinct](../../data/survival-win.v135.json), la partie reprend à 25 min 29 s, avec une seconde à tenir. La première extraction rapporte 700 crédits. Après rechargement du même point et nouvelle extraction, le profil conserve une partie, une victoire et 700 crédits.

Les tests de régression couvrent aussi 27 contrôles de progression et de combat, 33 contextes hors ligne et la navigation entre les cinq pages du ZIP extrait avec le même espace de sauvegarde local.

### Deux façons de jouer en difficulté Colonial

La [comparaison avec la v1.34](../../data/survival-bot.v135.json) utilise les mêmes commandes disponibles, la même stratégie et les mêmes graines. Le pilote lit les positions et la grille, cherche les échantillons, choisit ses améliorations, utilise les soins et rejoint les objectifs. Il ne modifie ni les PV ni l’état des objectifs. Chaque version comprend trois parties sur Hadley et dix-huit parties limitées à dix minutes sur les six autres secteurs.

| Graine de Hadley | v1.34 | v1.35 | Niveau final en v1.35 |
| --- | --- | --- | --- |
| 2000 | Toujours en jeu à 30 min | Extraction à 25 min 43 s | 58 |
| 9919 | Extraction à 25 min 52 s | Extraction à 25 min 30 s | 56 |
| 17838 | Extraction à 26 min 42 s | Extraction à 25 min 38 s | 57 |

Les 18 parties des six autres secteurs atteignent dix minutes dans chaque version. Elles ne mesurent donc pas la capacité à vaincre leurs chefs. Le [pilote historique](../../data/vulnerable-bot.v135.json) commence avec le relais activé et privilégie l’évitement. Il ne cherche pas activement les échantillons et n’utilise pas la mallette. Il meurt avant l’ouverture de l’extraction lors de ses 21 essais. Dans l’expédition en monde ouvert, son parcours distinct aboutit cinq fois sur cinq.

L’écart entre les stratégies justifie de mesurer avec des joueurs quand ils comprennent le rôle de l’XP, des accalmies et de la mallette. La difficulté générale reste inchangée. Il reste à évaluer la prise en main sur téléphone et manette physiques, la lisibilité en combat, le mixage et les poses manquantes.

### Rendu

La [comparaison sur Canvas](../../data/renderer-parity.v135.json) donne des pixels identiques sur les 21 vues de la couche procédurale. Sur les 18 vues de densité, les appels de dessin des corps passent de 11 702 à 9 757, soit une baisse de 16,62 %. La mesure exclut les sprites décodés et les autres couches du jeu.

Le [banc de rendu complet](../../data/render-comparison.v135.json) mesure les deux versions sur la même machine partagée dans Chromium, en 1 280 × 900. Chaque case présente la moyenne de deux essais de quatre secondes après deux secondes de chauffe, en inversant l’ordre de passage. La simulation avance pendant les vingt mesures. Les densités correspondent au départ de la scène de test.

| Contacts au départ | Commandes | v1.34 en images/s | v1.35 en images/s |
| --- | --- | ---: | ---: |
| 100 | Sans déplacement | 58,7 | 58,4 |
| 260 | Sans déplacement | 57,4 | 57,9 |
| 500 | Sans déplacement | 35,8 | 36,4 |
| 500 | Diagonales alternées | 30,9 | 30,9 |
| 1 500 | Sans déplacement | 10,5 | 10,5 |

La réduction des commandes de dessin ne se traduit pas par un gain net de fluidité sur ces essais courts. Les scènes à 500 et 1 500 contacts restent coûteuses. Le plafond de jeu demeure inchangé.

Le [rapport de vérification](../../data/qa.v135.json) réunit les résultats, les conditions d’essai et les liens vers les relevés. Pour rejouer la sélection automatisée depuis la racine du dépôt, exécuter `python3 scripts/validate_survival_v135.py` avec Node 22 récent ou Node 24.
