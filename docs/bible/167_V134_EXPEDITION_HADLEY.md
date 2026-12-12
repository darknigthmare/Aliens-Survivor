# 167 — Expédition de survie de Hadley, ciblage et arsenal

**Prototype v1.34 · 12 décembre 2026** · [Backlog BL-COH-81 à 89](14_BACKLOG_EXECUTION.md)

L’expédition de survie se déroule dans les 17 secteurs de Hadley’s Hope. Une victoire en Survie de Hadley ou du convoi APC y donne accès. Les anciens profils gardent leurs permissions. L’Exploration libre reste accessible dès le départ.

## Préparer l’évacuation

À pied, le tir automatique vise les contacts visibles à portée. Le détecteur, le tir automatique et les véhicules partagent les mêmes contacts. Chaque élimination donne directement de l’expérience, à raison de 2 XP pour un facehugger, 3 pour un guerrier et 18 pour une élite.

| Moment | Pression sur le joueur |
| --- | --- |
| Départ à 13 min 30 s | Six cycles de 135 s. Chaque montée de 90 s débouche sur 25 s d’assaut puis 20 s d’accalmie. Des contacts continuent d’arriver pendant le répit. |
| 13 min 30 s à 15 min | Une montée de 60 s puis un assaut de 30 s couvrent le retour vers la plateforme. |
| À partir de 15 min | La plateforme accepte l’appel. Si l’équipe tarde ou se replie, les cycles ordinaires reprennent. |
| Pendant l’appel | Défense de 20 s suivie d’une ruée finale de 10 s. |

Une élite est programmée toutes les trois minutes. Le terrain doit permettre son apparition. Le plafond de **110** s’applique aux contacts de la horde mobile, élites comprises. Les occupants fixes du secteur s’y ajoutent. Les assauts, les élites et la ruée finale ont un préavis pouvant atteindre huit secondes. L’écran indique la phase, le temps restant, les contacts du secteur, les éliminations et l’XP.

Le moteur cherche d’abord un point dégagé entre 16 et 26 m. En intérieur, si les dix essais échouent, il vérifie jusqu’à seize points à 8 m. La horde peut ainsi atteindre le centre du bar de Billy. Le [test de reprise dans cette pièce](../../prototype/world-extraction.test.mjs) vérifie que les contacts ordinaires et l’élite réapparaissent aux mêmes positions.

## Récupérer un coffre

Une élite éliminée à pied ou depuis un véhicule dépose une caisse dans son secteur. Le plan permet de la choisir comme destination. Rejoignez-la **à pied, en vue et à 2,8 m au maximum**, puis utilisez **Interagir**. Si la mort de l’élite vous fait gagner un niveau, choisissez d’abord la carte de niveau.

Le journal de pause affiche la progression des recettes sous **Évolutions de terrain**. Un coffre active une seule évolution parmi celles dont vous avez les deux prérequis. Les trois évolutions peuvent coexister au cours d’une expédition.

| Évolution | Rangs requis | Effet |
| --- | --- | --- |
| Éventail | Munitions perforantes 2 + Second canon 1 | Atteint jusqu’à deux cibles proches supplémentaires à 60 % des dégâts chacune. |
| Relais | Culasse allégée 2 + Optique 1 | Atteint à 75 % des dégâts le contact visible le plus éloigné encore disponible à portée. |
| Relève | Plastron M3 2 + Stimulants 1 | À chaque multiple de dix éliminations, le Marine reçoit 5 PV s’il est à pied, dans la limite de 100 PV. |

Chaque cible ne reçoit qu’un impact par rafale, y compris si Éventail et Relais sont actifs ensemble. Sans évolution admissible, le choix porte sur les rangs disponibles. Une fois tout acquis, la caisse soigne jusqu’à 35 PV et reste sur place si les PV sont au maximum.

**Refermer le coffre** rend la main sans dépenser la caisse. À rangs identiques, la même caisse propose les mêmes choix. La sauvegarde conserve aussi un choix laissé ouvert. La carte garde au plus 16 caisses. Si le joueur prolonge sa partie au-delà de cette limite, la plus ancienne caisse non réservée cède sa place à la suivante.

## Défendre la plateforme

À partir de 15 min, descendez du véhicule et rejoignez le cercle à **moins de 5 m du centre**. Utilisez **Interagir** une fois, puis restez dans la zone pendant **30 secondes consécutives**. La jauge et l’anneau indiquent la progression. Près du bord, un chevron pointe vers le centre.

Sortir, changer de secteur ou embarquer annule l’appel. Il faut alors le relancer. La pause, les choix de niveau et les coffres suspendent le décompte. Une reprise conserve le temps déjà tenu. Une mort au dernier instant entraîne la défaite.

| Action | Clavier | Manette | Écran tactile |
| --- | --- | --- | --- |
| Interagir | E | A / Croix | Interagir |
| Choisir une carte | 1 à 3 ou flèches et Entrée | Croix directionnelle et A / Croix | Toucher la carte |
| Refermer le coffre | Échap | B / Rond | Refermer le coffre |
| Afficher le plan | M | Affichage / Create | Icône de carte |

Le HUD affiche aussi les alertes de phase et de danger lorsque le son est coupé. Les alertes sonores réutilisent la banque du jeu. La réduction des effets stabilise les balises et supprime l’onde lumineuse du coffre. Le journal de fin affiche les évolutions et le règlement en crédits.

## Crédits et reprise

La [règle économique](22_MODES_META_ECONOMY.md#11-expéditions-décision-du-5-décembre-2026) donne 1 crédit par groupe de cinq éliminations et 10 par minute entière, avec un plafond de 15 minutes pour cette seconde composante. Le coefficient de l’expédition est de 1,2. Une évacuation réussie double le versement. Seul le résultat final est arrondi à l’entier inférieur.

Le jeu écrit d’abord le résultat et son reçu dans la sauvegarde locale de l’expédition. Le profil enregistre ensuite le numéro du reçu avec les crédits. Une nouvelle lecture du même reçu ne répète pas le versement. Une écriture du profil interrompue peut être retentée depuis la sauvegarde de fin encore disponible. La synchronisation entre appareils reste hors périmètre.

Une ancienne partie en cours reprend avec ses rangs, ses contacts et son horloge. Les nouveaux compteurs de défense, coffres et évolutions démarrent à zéro. Les anciens résultats terminés restent consultables sans paiement rétroactif. Les [règles d’accès des profils et reprises](166_V133_ALERTE_SUCCES_PROGRESSION.md) continuent de s’appliquer.

## Ciblage et arsenal du moteur principal

Dans les contrats du [moteur principal](01_GAMEPLAY.md#5-ciblage-automatique), les urgences et le verrou de 250 ms restent prioritaires. Pour choisir une nouvelle cible ordinaire, le moteur part de la distance au contact visible le plus proche et y ajoute **32 px**. Dans cette bande, une élite marquée passe en premier, suivie d’un assaillant en vue et à **96 px au maximum** de la position défendue. La distance puis l’identifiant départagent les égalités.

La défense doit être en cours sur la plateforme, à un objectif de la Betty ou sur un sas. Une cible immobilisée ou incapable d’infliger des dégâts ne bénéficie pas de cette priorité. Le cône dense, les groupes et les armes dotées de leur propre suivi gardent leurs règles.

**Pause → Arsenal et passifs** présente les six emplacements d’armes et les six passifs des contrats à progression. Les rangs, places libres et conditions manquantes indiquent ce qui peut encore évoluer. L’affichage identifie aussi un passif écarté et les évolutions prêtes ou acquises. Il réutilise les illustrations des réquisitions, dont certaines représentent une catégorie entière.

## Géométrie des grandes cartes

Pour les secteurs contenant au moins 64 parois fixes, le moteur indexe les rectangles dans des cellules de 32 m de côté. Une collision ou une ligne de vue contenue dans une cellule ne consulte que les rectangles qui la recoupent. Une requête traversant plusieurs cellules consulte la liste complète. Le [test de parité](../../prototype/world-geometry.test.mjs) compare les requêtes locales à la même géométrie répartie en petits groupes, y compris aux coins, tangences, limites de cellule et sur les longues diagonales.

## Vérifications et limites

Les [résultats de QA](../../data/qa.v134.json) regroupent **670 tests Node** et **50 validateurs Python**. Les 44 tests ciblés lancés par `python3 scripts/validate_expedition_v134.py` font partie de cette suite Node. Les tickets BL-COH-81 à 89 ont le statut de prototype testé.

| Parcours | Résultat et conditions |
| --- | --- |
| [Expédition avec dégâts](../../data/vulnerable-bot.v134.json) | 5 évacuations sur 5 en 932 s. Le bot tourne autour de la plateforme, prend le premier choix et ne reçoit aucun soin injecté. Il atteint le niveau 22, élimine entre 1 824 et 1 829 contacts et active une à trois évolutions. |
| [Expédition sans coffres](../../data/expedition-horde.v134.json) | 5 évacuations sur 5, 21 montées de niveau par essai. Le script restaure les PV, ce qui limite ce test à la progression et à l’extraction. |
| Survie classique et six autres contrats | Le bot vulnérable meurt dans les 21 essais, comme sur le commit `a68508f`, aux mêmes secondes et niveaux. Le relais est préactivé. Le bot évite les contacts, ignore les orbes d’XP comme destinations et n’utilise ni portes ni objets. L’essai s’arrête au seuil de disponibilité de l’extraction, sans chercher à l’appeler. |
| [Expédition web](../../data/expedition-browser.v134.json) et [autonome](../../data/expedition-offline.v134.json) | Trois formats chacun, avec victoire F86 simulée, rangs et élite placés. Reprise, coffre refermé, Éventail acquis, sortie et retour dans la zone, bilan de victoire ou de défaite, crédits conservés après rechargement. Le cas web 1 440 × 900 attend les 30 s. Les cinq autres reprennent à 29 s. Les vagues sont différées pendant ces parcours. |
| [Arsenal](../../data/arsenal-browser.v134.json), [HUD](../../data/horde-interface.v134.json) et [radar](../../data/world-radar.v134.json) | Clavier, tactile et manette simulés. Douze emplacements, retour sans mutation du profil ni de la partie. Le contrôle du radar démarre à 7 201 s sur une sauvegarde synthétique. |
| [Régression du jeu principal](../../data/gameplay-browser.v134.json), [accès](../../data/world-gate.v134.json) et [exports](../../data/offline-bundle.v134.json) | 27 parcours, 18 contrôles de verrouillage et compatibilité, 33 contextes pour les cinq pages autonomes. Chromium est déconnecté après le chargement HTTP local. |

### Coût du jeu et de la géométrie

[Comparaison du moteur principal](../../data/render-comparison.v134.json) avec la v1.33 sur Chromium sans fenêtre, 1 280 × 900, deux paires alternées par scénario, 2 s de chauffe et 4 s de mesure. Chaque scène de densité avance réellement avec des PV renforcés. Les valeurs sont des moyennes d’images par seconde sur la machine de test partagée.

| Contacts au départ | Entrée | v1.33 | v1.34 |
| ---: | --- | ---: | ---: |
| 100 | Immobile | 59,4 | 58,6 |
| 260 | Immobile | 57,9 | 53,2 |
| 500 | Immobile | 35,0 | 33,8 |
| 1 500 | Immobile | 10,2 | 10,2 |
| 500 | Diagonales alternées | 28,2 | 29,9 |

La baisse mesurée à 260 contacts doit être reproduite sur le matériel cible. Le plafond courant reste inchangé. Le [banc de géométrie de l’expédition](../../data/geometry.v134.json) isole 25 000 collisions et 25 000 lignes de vue près de la plateforme sur les 193 parois de LV-426. Les six paires alternées sous Node donnent les mêmes réponses, avec une médiane de 562,37 ms puis 111,69 ms par lot. Ce gain concerne uniquement les requêtes de géométrie de l’expédition.

### Rejouer les contrôles

Pour tester le jeu localement, exécuter `python3 scripts/build_web.py`, puis `python3 -m http.server 8765 --bind 127.0.0.1 --directory dist`. Les scripts Playwright prennent l’origine et le chemin de Chromium en arguments. Le [lanceur hors ligne](../../scripts/launch_offline.py) utilise uniquement les cinq pages HTML sur une même origine. Le [README](../../README.md) décrit la construction du ZIP. Pour vérifier le paquet extrait, lancer `python3 Jouer.py --no-browser` puis, dans le dépôt, `node scripts/test_offline_launcher.cjs /usr/bin/chromium`.

Le [registre v1.34](../../data/prototype-v134.json) détaille les paramètres et le périmètre des tests. Les scénarios de pression comptent les apparitions sur terrain dégagé en retirant les contacts après chaque mesure. Les essais de reprise et de règlement utilisent notamment des horloges positionnées et un stockage isolé. Ces essais couvrent les transitions de jeu. La difficulté d’une expédition entière reste à vérifier avec des joueurs.

Les recettes, distances, rythmes et coefficients sont des créations de gameplay ORI. Les repères de terrain utilisent le dessin Canvas. Les poses et directions manquantes, l’approbation visuelle sur références, l’écoute du mixage et les performances sur appareils cibles restent à valider.
