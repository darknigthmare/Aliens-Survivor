# 181 — Level design : quartiers, zones qui s'ouvrent, terrain utilisable

Statut : décidé le 12 décembre 2026 ; Hadley, le terrain (§8), les quatre cartes fermées (§10), les Survies de film et les cartes sans fin (§11) sont codés ; les mondes de campagne le sont en partie (§12), le Derelict a sa Survie (§13) ; second constat en navigateur au §14. Rien de ce chapitre n'est encore joué par un joueur ; une partie a été vue en navigateur par constat automatisé (§9, §14). Valeurs provisoires, visuel BLOCKOUT. Il applique les décisions 57 à 60 du [chapitre 175 §7](175_AUDIT_LORE_CONCEPT_V141.md) et prolonge le [chapitre 18](18_PROCEDURAL_LEVEL_DESIGN.md).

## 1. Constat de départ

- La Survie de Hadley est un avant-poste fixe de 64 × 44 cases, avec trois à cinq modules et des barricades. Tout est accessible dès la première seconde.
- Les lieux nommés de la v1.43 sont des emplacements posés par la graine, pas des salles.
- Rien dans le décor ne se manœuvre : pas de porte à fermer, pas de danger, pas de zone sombre.
- Le constat en navigateur montre un pilote qui meurt collé au décor : l'espace ne donne ni boucle évidente ni point d'appui.

## 2. Ce que le genre apporte, et ce que la franchise impose

Mécaniques de genre retenues, sans reprendre aucun niveau, nom ou visuel d'un jeu existant :

- de la place pour tourner devant la horde, et toujours une seconde sortie ;
- des repères lisibles de loin, qui donnent une raison de traverser la carte ;
- un espace qui grandit avec la partie ;
- un décor qui punit ou récompense le placement.

Ce que la franchise impose : des coursives étroites, des portes qui cèdent, des conduits par où tout arrive, le noir, et des lieux qui ont une fonction (on vit, on travaille, on produit de l'air).

## 3. Décision 57 : une carte est un assemblage de quartiers

Une carte n'a pas une seule forme. Elle enchaîne des **quartiers**, chacun avec sa grammaire, comme le lieu réel enchaîne ses bâtiments. Les plans sont **originaux** : ils suivent la fonction des lieux telle que les œuvres la montrent, pas un plan publié. Toute correspondance précise avec une œuvre reste « à vérifier ».

| Grammaire | Forme | Effet de jeu |
| --- | --- | --- |
| **Bloc de vie** | couloirs qui desservent des pièces ; certaines pièces ont une seconde porte vers l'extérieur ou vers un autre bloc | boucles courtes, pièces à tenir, portes à sceller |
| **Extérieur** | grand espace ouvert, peu de murs, quelques épaves et réservoirs | manœuvre large, visibilité réduite par la tempête |
| **Dédale industriel** | coursives serrées, passerelles, machines | goulets, dangers de décor, peu de recul |
| **Ruche** | galeries organiques irrégulières, colonnes de résine | pas de porte, bouches nombreuses, pas de lumière |
| **Épave** | salles hautes reliées par des boyaux courbes | grandes salles séparées par des passages uniques |

Quartiers par lieu (source du lieu ; plan original) :

| Lieu | Quartiers, dans l'ordre d'ouverture |
| --- | --- |
| Hadley's Hope (F86) | bloc des opérations (noyau) → blocs d'habitation et infirmerie → extérieur et garage → processeur atmosphérique (dédale) → ruche sous le processeur |
| Derelict (F79, G13) | extérieur de l'épave → boyaux d'accès → salle du pilote → soute |
| Sulaco (F86) | hangar (noyau) → coursives et armurerie → baie d'hypersommeil |
| Fiorina 161 (F92) | réfectoire (noyau) → quartiers et infirmerie → fonderie (dédale) |
| Betty et Auriga (F97) | pont de la Betty (noyau) → soute → coursives de l'Auriga |
| Nostromo (F79) | pont et mess (noyau) → coursives et conduits → salle des machines |

## 4. Décision 58 : les zones s'ouvrent

- La partie commence dans le **noyau**. Chaque quartier suivant est fermé par un **sas de quartier**.
- Un sas s'ouvre à une minute fixe, annoncée trente secondes avant, ou plus tôt si le joueur active sa commande (objectif court près du sas).
- Un quartier ouvert apporte du butin, un lieu nommé et des bouches de conduit : plus d'espace, mais plus d'entrées pour la horde.
- Minutes provisoires pour une Survie de 30 minutes : 4:00, 10:00, 16:00, 22:00. En Survie de quinze minutes, elles sont divisées par deux.
- Aucune zone ne se referme (la variante « carte qui se dégrade » n'est pas retenue).

## 5. Décision 59 : terrain utilisable

Les quatre familles sont retenues.

| Élément | Règle | Limite |
| --- | --- | --- |
| **Porte à sceller** | le joueur la ferme au contact ; elle tient un temps limité sous les coups puis cède et reste ouverte un moment | jamais deux portes scellées qui enferment le joueur sans issue |
| **Bouche à souder** | même geste ; la bouche ne donne plus d'ennemis tant que la soudure tient | une bouche au moins reste ouverte par quartier |
| **Flaque d'acide** | laissée par certains ennemis tués ; blesse qui la traverse, joueur compris ; s'évapore | n'apparaît pas sur un sas ni sur une extraction |
| **Jet de vapeur** | conduite percée par un tir : cône qui blesse et repousse un court moment | dédale industriel seulement |
| **Cuve inflammable** | explose sous le feu ; souffle qui blesse tout le monde | une seule explosion |
| **Zone éteinte** | quartier sans courant : vue réduite autour du joueur, le détecteur garde sa portée | le noyau est toujours éclairé |
| **Générateur** | à relancer en restant à côté ; rallume le quartier et réveille ses sentinelles fixes | la ruche et l'épave n'ont pas de générateur |
| **Point d'appui** | lieu nommé dessiné comme une vraie salle à deux sorties, avec un socle de sentinelle ou un angle de tir | les lieux nommés de la v1.43 deviennent ces salles |

## 6. Décision 60 : toutes les cartes

Ordre de travail : Hadley d'abord (cinq quartiers), puis les quatre cartes fermées, puis les Survies de film et les cartes sans fin, puis les mondes de campagne. Chaque carte reçoit un nouveau plan sous une **nouvelle révision** ; les parties de référence gardent l'ancien plan et ne changent pas.

## 7. Contraintes de validation

- Chaque quartier est relié au noyau une fois son sas ouvert ; aucune poche isolée où une élite tient.
- Chaque salle de plus de 6 × 6 cases a au moins deux sorties, sauf la salle du pilote de l'épave.
- Aucun cul-de-sac de plus de huit cases dans un bloc de vie.
- Le chemin du noyau à l'extraction existe quel que soit l'état des portes scellées.
- Mille graines par plan, avec repli déterministe.

## 8. État du code (12 décembre 2026)

Codé et testé hors navigateur (1 692 tests, 77 validateurs avec les §10 à §23). **Rien n'a été vu à l'écran ni joué.**

**Plan de Hadley en quartiers** (`prototype/quartiers-v144.mjs`, registre `data/level-quartiers.v144.json`) :

- Carte de 128 × 88 cases (64 × 44 avant). Noyau « opérations », habitation et infirmerie (4:00), extérieur et garage (10:00), processeur (16:00), ruche (22:00). Sept sas de trois cases ; trois quartiers ont deux sas, ce qui boucle les quartiers entre eux.
- Ouverture anticipée en restant 3 s près d'une commande de sas ; les commandes de trois quartiers sont dans le noyau, donc l'ordre n'est pas imposé.
- Plan original tiré de la graine par un générateur dérivé ; 1 000 graines valides sans repli ; contraintes du §7 testées chacune par un cas négatif.
- Nouveau plan par défaut dans la vue, ancien plan par `&plan=ancien`. Défi quotidien, convoi, Infini et Survies de film gardent l'ancien plan. Parties de référence inchangées.

**Terrain utilisable** (`prototype/terrain-v144.mjs`, registre `data/level-terrain.v144.json`) : les huit éléments du §5, touche T pour sceller et souder. Choix du code à confirmer : la porte se déverrouille seule après 30 s et peut être rouverte par le joueur ; les xénomorphes sont blessés par les flaques ; le socle allonge la portée de la sentinelle (420 px au lieu de 300).

Limites connues :

- Terrain et plan sont branchés : le plan fournit son descripteur, une porte scellée mure les trois cases du passage, et l'ouverture d'un quartier rend ses bouches, cuves et générateur utilisables (un quartier fermé est inerte). Sur les anciennes cartes le terrain garde un découpage d'essai en trois bandes.
- Le pad d'extraction est dans l'extérieur : injoignable avant l'ouverture de ce quartier.
- La ruche n'a pas de règle propre ; pas de salle de nid sur ce plan.
- Soudure : seules les embuscades par conduit sont bloquées, pas les apparitions ordinaires ni les événements de vague.
- Geste au clavier seulement ; une mort par vapeur ou cuve est rangée sous « contact rapproché » au bilan.
- Coût, indice sans rendu et non un benchmark : pas de surcoût tant que seul le noyau est ouvert ; tous quartiers ouverts, le recalcul de navigation passe d'environ 0,2 ms à 0,8 ms et le pas le plus lent observé de 3,6 ms à 13,6 ms. Le rendu de la grande carte et du voile d'obscurité n'est pas mesuré.
- Avant l'ouverture de l'extérieur, s'enfermer dans une salle à une porte reste permis si la poche fait au moins 40 cases : à confirmer.
- Une sauvegarde du plan en quartiers antérieure au branchement reprend sans terrain.

## 9. Constat en navigateur (12 décembre 2026)

Constat automatisé, partiel : Chromium piloté par script, fichiers servis par interception, fenêtre 1280×800, graine 12345, difficulté Colonial Marine. Aucune erreur de console ni requête en échec. Ce n'est ni un test de jeu par un joueur ni un équilibrage ; les captures restent hors du dépôt.

Conditions : seules les dix premières secondes (noyau, marche jusqu'à la commande, ouverture de l'habitation) et l'ancien plan sont joués sans aide. Tout le reste est **assisté** : pilote invulnérable, téléporté dans chaque quartier et près de chaque élément, horloge accélérée. Le jet de vapeur a été forcé par l'état du moteur.

| Point | Résultat |
| --- | --- |
| Noyau, portes de trois cases, sas hachurés, commande de sas, caméra sur 128 × 88 | Vu |
| Ouverture par commande | Vu sans aide pour l'habitation, assisté pour les trois autres |
| Ouverture à l'heure et annonce 30 s avant | **Non vu** (erreur du script de constat) |
| Habitation, extérieur, processeur, ruche | Vu, assisté |
| Porte scellée puis forcée par les ennemis ; bouche soudée et refus de la dernière bouche | Vu, assisté |
| Flaque d'acide, cuve qui explose | Vu, non forcés |
| Jet de vapeur | Dessin vu, forcé ; **aucun tir n'a percé la conduite en 40 s** |
| Zone éteinte, générateur relancé, point d'appui et socle | Vu, assisté |
| Sentinelle posée sur un socle, porte qui se déverrouille seule, refus « sans issue », extraction | Non vu |
| Ancien plan par `&plan=ancien` | Vu |
| Fluidité | Environ 16,7 ms par image partout, mais avec moins de vingt ennemis ; foule de fin de partie non mesurée |

Défauts relevés (aucun bloquant), non corrigés :

1. **Point d'appui encadré deux fois et nommé trois fois** : le terrain et le plan dessinent chacun la salle et le socle.
2. **Libellé du geste T** masqué par le personnage, ou posé sur la jauge de la porte.
3. **Libellés du monde sous le HUD** en haut à gauche.
4. **« Itinéraire indisponible »** s'affiche dès qu'on se scelle dans une salle, sans dire pourquoi.
5. **Dédale et ruche éteints** : hors du disque de vue de 150 px, murs et sols ne se distinguent presque plus ; la ruche n'a pas de générateur et reste ainsi.
6. **Conduite de vapeur** : à rejouer à la main pour savoir si un tir peut vraiment la percer.

Constat du rédacteur sur trois captures (noyau, porte scellée, processeur) : le plan était alors un damier nu aux murs noirs, nettement moins habillé que la carte qu'il remplace par défaut.

**Correctifs et habillage du 12 décembre** (`prototype/quartiers-art-v144.mjs`), revus à l'écran sur Hadley et sur la carte du Sulaco, pilote assisté, sans erreur de console :

- Défaut 1 : un seul cadre, un nom et un socle par point d'appui. Le marqueur carré du lieu nommé reste dans la salle.
- Défaut 2 : le libellé du geste T est sur une plaque, du côté opposé au joueur, hors de la jauge. Vu pour « sceller » et « rouvrir » ; le libellé de refus et celui du réarmement ne sont pas vus.
- Défaut 3 : les libellés du monde ne s'écrivent plus dans les zones du HUD. Ces zones sont des constantes calées sur 1280 × 800 ; le cadre « SAS » lui-même n'est pas masqué.
- Défaut 4 : le bandeau dit « Itinéraire coupé par une porte scellée » ou « Extraction derrière un sas fermé ». Le premier est vu ; il s'affiche dès qu'une porte est scellée quelque part et qu'il n'y a plus d'itinéraire, même si c'est l'objectif qui est enfermé. Le second n'est testé que hors navigateur.
- Défaut 5 : voile des zones éteintes à 0,72 au lieu de 0,9, et contour des murs hors du disque. Vu dans le processeur et la ruche.
- Défaut 6 (vapeur) : non traité.
- Habillage BLOCKOUT par grammaire, purement visuel et tiré de la graine : dalles, plinthes et mobilier schématique en bloc de vie ; poussière et traces à l'extérieur ; caillebotis, tuyaux et marquages dans le dédale ; sol irrégulier dans la ruche ; marquages dans les grands halls. Murs avec face et arête. Le mobilier se traverse. Le grand hall garde la teinte de l'extérieur et ne s'en distingue que par ses marquages.
- La touche T figure dans l'aide des commandes.

Constat du rédacteur sur deux captures après correctif (noyau, processeur) : pièces meublées et murs épais dans le noyau ; dans le processeur éteint, coursives et murs se devinent hors du disque. Non vu après correctif : Fiorina 161, Betty, Nostromo (la capture existe mais le plan en quartiers n'y était pas actif), la fluidité.

## 10. Cartes fermées en quartiers (12 décembre 2026)

Module `prototype/quartiers-cartes-v144.mjs`, registre `data/level-quartiers-cartes.v144.json`. Codé et testé hors navigateur ; **rien vu à l'écran, aucune victoire rejouée sur ces plans**.

| Carte | Taille | Noyau | Quartier 2 | Quartier 3 | Extraction |
| --- | --- | --- | --- | --- | --- |
| Sulaco | 96 × 64 | hangar | coursives et armurerie | baie d'hypersommeil (éteinte) | retour au hangar |
| Fiorina 161 | 104 × 70 | réfectoire | quartiers et infirmerie | fonderie (dédale, éteinte) | monte-charge de la fonderie |
| Betty et Auriga | 96 × 58 | pont de la Betty | soute | coursives de l'Auriga (dédale, éteintes) | retour au pont |
| Nostromo | 88 × 58 | pont et mess | coursives et conduits (dédale) | salle des machines (éteinte) | retour au pont |

- La balise tenue dans un quartier ouvre les deux sas du suivant ; une minute limite les ouvre aussi, à **5:00 et 10:00**, annoncée 30 s avant.
- La structure v1.42 est gardée : trois balises, deux élites, chef au dernier maintien, extraction, même horde et même arme de départ. Les libellés des balises ont été réécrits pour suivre l'ordre des quartiers : **à valider**.
- 1 000 graines valides par carte, sans repli ; une vingtaine de cas négatifs par carte.
- Nouveau plan par défaut dans la vue, ancien plan par `&plan=ancien`. Le pilote des cartes fermées et les registres v1.42 ne changent pas.

Limites : hangar, soute et salle des machines empruntent la grammaire « extérieur », faute de grammaire de grand hall ; les palettes et tuiles v1.42 de ces cartes ne servent pas sur le nouveau plan ; les règles de terrain n'y sont pas rejouées (seules la création, l'ouverture d'un quartier et la reprise le sont) ; une bouche soudée n'arrête pas la horde ordinaire.

## 11. Survies de film et cartes sans fin en quartiers (13 décembre 2026)

Module `prototype/quartiers-survies-v144.mjs`, registre `data/level-quartiers-survies.v144.json`. Codé et testé hors navigateur ; **rien vu à l'écran, rien joué**.

| Lieu | Taille | Quartiers, dans l'ordre d'ouverture |
| --- | --- | --- |
| Nostromo (F79) | 88 × 58 | pont et mess → coursives et conduits (dédale) → salle des machines (éteinte) |
| Fiorina 161 (F92) | 104 × 70 | réfectoire → quartiers et infirmerie → fonderie (dédale, éteinte) |
| Auriga (F97) | 96 × 58 | pont de la Betty → soute → coursives de l'Auriga (dédale, éteintes) |
| LV-223 (P12) | 112 × 64 | rampe d'accès et campement → galeries (dédale) → chambre du dôme → crypte (éteinte) |
| Planète 4 (C17) | 102 × 64 | site d'atterrissage → citadelle → atelier et nécropole (dédale, éteint) |
| Renaissance (F24) | 116 × 64 | quai d'amarrage → contrôle et médical → coursives de maintenance (dédale) → laboratoires (éteints) |

- Les trois premiers reprennent le plan de la carte fermée du même lieu, sans balises ; les trois autres sont des plans originaux nouveaux. Noms de lieux de mémoire, à vérifier sur l'œuvre.
- Survie de film : ouverture à 4:00, 10:00 et 16:00 selon le nombre de quartiers, ou par commande de sas ; ici la commande est dans le quartier précédent, donc l'ordre est imposé.
- Cartes sans fin : elles prennent le plan de leur lieu ; ouverture aux paliers 2, 4 et 6 (4:00, 8:00, 12:00), sans commande de sas. **Choix du code, à confirmer.** Le mode Infini garde l'ancien plan.
- 1 000 graines valides par plan, sans repli.
- **Derelict** : au moment de ce lot, aucune partie ne s'y déroulait et aucun plan d'épave n'existait ; c'est fait depuis au §13 (le module et le registre de ce lot gardent l'ancienne mention).

Limites : pas de modules de secteur, de barricades ni d'archives sur ces plans ; sur LV-223 et Planète 4 les installations des Ingénieurs empruntent la grammaire « dédale », donc avec conduites de vapeur, et la crypte a un générateur (**à confirmer** ; la grammaire « épave » conviendrait peut-être mieux) ; en carte sans fin la pose des élites lisait la navigation sur 64 cases de large (corrigé, §16) ; à Fiorina 161 l'extraction est injoignable avant l'ouverture de la fonderie ; règles de terrain non rejouées sur ces plans.

## 12. Mondes de campagne et d'expédition (13 décembre 2026)

Autre moteur (`world-engine.mjs`), mesuré en mètres. Module `prototype/monde-quartiers-v144.mjs`, registre `data/level-monde-quartiers.v144.json`. Codé et testé hors navigateur ; **rien n'a été vu à l'écran**.

État de départ : 13 mondes, 78 zones (49 distinctes) déjà reliées par portails, donc des quartiers de fait. L'Auriga et la Renaissance ouvraient déjà leurs accès par objectif ; Hadley avait déjà ses verrous d'accès et son réseau électrique.

Ce qui est codé :

| Élément | Portée | Règle |
| --- | --- | --- |
| Grammaire et repères | les 78 zones | grammaire déclarée, noyau = zone de départ, ordre d'ouverture, deux repères nommés au moins |
| Portes à sceller | 18 portes : Nostromo (9), Sévastopol (9) | geste sur E (T est pris par le détecteur) ; mêmes chiffres que le terrain des Survies, convertis à 0,048 m par pixel |
| Zones éteintes | 11 zones distinctes | vue réduite à un disque de 7,2 m ; quatre ont un tableau à relancer en 3 s (fonderie de Fiorina, machines du Nostromo, production Seegson, baie d'hypersommeil d'« Après ») |
| Accès par objectif | 13 verrous : Fiorina 161 (3), Planète 4 (2), Nostromo (3), LV-223 (2), « Après » 2 à 4 (1 chacun) | lus sur les objectifs faits, sans état sauvegardé ; le retour n'est jamais verrouillé |

Activation par la vue (`&quartiers=0` pour s'en passer) ; une sauvegarde antérieure se relit et reprend sans quartiers.

Non codé, faute de support dans ce moteur :

- portes hors Nostromo et Sévastopol : l'escouade et certaines créatures ne passent pas par la collision du moteur et traverseraient la porte ;
- bouches à souder, flaques d'acide, vapeur, cuves, points d'appui : ce moteur n'a ni bouches génériques, ni effet au sol, ni sentinelle ;
- ouverture à minute fixe : la campagne n'a pas d'horloge de partie ; l'ouverture suit les objectifs.

Limites connues : un ennemi peut frapper à travers une porte si le joueur est à moins de 1,2 m derrière ; les ennemis ne contournent pas une porte ; le guide d'itinéraire ignore portes et verrous ; avec un ou deux ennemis par zone, l'intérêt d'une porte reste à juger en jeu.

À confirmer par le propriétaire : l'ordre de visite désormais imposé sur Fiorina 161, Planète 4, le Nostromo et LV-223 ; ruche et épaves de Hadley éteintes toute la partie ; le geste sur E ; le tableau relancé par simple présence.

## 13. Survie sur le Derelict (13 décembre 2026)

Module `prototype/quartiers-derelict-v144.mjs`, registre `data/level-quartiers-derelict.v144.json`. Codé et testé hors navigateur ; **rien n'a été vu à l'écran**. Source : le lieu vient des films (F79, F86 ; références à vérifier) ; le plan intérieur détaillé et la Survie sont des créations du jeu (ORI).

Ce n'est pas un contrat nouveau : c'est la Survie de LV-426 (`mission_survival`) sur un autre plan, lancée par `?contrat=mission_survival&lieu=derelict` ou par la rubrique « Derelict » de l'accueil. Raison : les listes de Survies sont tenues par des registres verrouillés. Conséquences : aucun chiffre de règle nouveau ; la horde, le briefing et l'intitulé restent ceux de la Survie de Hadley (**à confirmer**).

Plan original de 128 × 88 cases, cinq quartiers, huit sas :

| Quartier | Grammaire | Ouverture | Contenu |
| --- | --- | --- | --- |
| Plateau rocheux et point de pose | extérieur, éclairé | noyau | rochers, point d'appui, deux cuves, extraction |
| Abords de l'épave | extérieur, éclairé | 4:00 | rochers |
| Entrée et galeries | épave, éteinte | 10:00 | cinq salles ovales, boyaux courbes, deux puits vers la soute |
| Salle du pilote | épave, éteinte | 16:00 | couloir annulaire, grande salle à passage unique (exception du §7), siège en bloc plein |
| Soute aux œufs | épave, éteinte | 22:00 | deux paliers, grande salle, couvoir, colonnes de résine |

Terrain : ni porte, ni générateur, ni conduite dans l'épave ; cuves et point d'appui au point de pose seulement ; acide selon la règle commune ; les trois quartiers de l'épave restent éteints toute la partie.

Non fait : œufs posés dans la soute (il faudrait inventer un nombre et un accès aux apparitions) ; habillage propre à l'épave (fait depuis, §14) et silhouette extérieure du vaisseau ; carte sans fin du Derelict ; règles de terrain rejouées sur ce plan.

À confirmer par le propriétaire : habillage de la Survie de LV-426 plutôt que contrat distinct ; la soute ouvrable avant la salle du pilote (leurs commandes sont toutes deux dans la galerie) ; l'extraction au point de pose ; cuves et socle de sentinelle présentés comme matériel débarqué ; les brèches de la coque se soudent comme des bouches ; une salle du pilote où l'on peut se faire enfermer.

## 14. Second constat en navigateur et corrections (13 décembre 2026)

Constat automatisé, en grande partie assisté (état lu et modifié par un accesseur injecté, quartiers ouverts de force, pilote déplacé, ennemis retirés) : ce sont des constats d'affichage, pas des parties. Aucune erreur de console ni de page sur les écrans chargés.

| Carte | Vu |
| --- | --- |
| Survie du Derelict | plateau du point de pose ; galerie de l'épave après correction. Abords, salle du pilote et soute capturés mais non regardés |
| Cartes fermées Fiorina 161, Betty, Nostromo | quartiers présents, salles, sas, mobilier, flèche de balise |
| Monde de campagne du Nostromo | invite de scellement, porte ouverte et scellée (scellement obtenu par écriture d'état, pas par le geste), zone éteinte |
| Accueil | rubrique « Derelict » et son lien (dialogue ouvert par script ; le chemin par « Commencer » n'est pas vérifié) |
| Survies LV-223 et Planète 4 | **pas vues** : verrouillées sur profil neuf, le profil fabriqué n'a pas levé le verrou |

Défauts relevés puis corrigés :

| Défaut | Correction | Revu à l'écran |
| --- | --- | --- |
| Rien ne nommait le Derelict ; plateau dessiné comme un intérieur de colonie | bandeau « LV-426 / Derelict · Survie » ; habillages BLOCKOUT `roche` (plateau, abords) et `coque` (épave), distincts de la ruche | oui, noyau et galerie |
| Aucun quartier nommé à l'écran en Survie | plaque de deux lignes en haut au centre (nom, grammaire), dessinée après le voile, sur tous les plans en quartiers | oui sur le Derelict et Fiorina 161 ; pas sur Hadley ni les Survies de film |
| Flèche d'objectif dessinée sur la barre d'XP (cartes fermées) | flèche ramenée hors des zones du HUD | oui, Fiorina 161 |
| Porte de campagne réduite à un trait pointillé | montants, vantaux, états ouvert / scellé / réarmement, étiquette | oui pour ouvert et scellé |
| Plaque de quartier de campagne collée au bas de l'écran | remontée en haut, sur fond sombre | oui |
| Libellé du tableau illisible en zone éteinte | écrit après le voile | oui |
| Accueil : note périmée et badge « Le film » sur le Derelict | note corrigée ; nouveau cadre « Création du jeu » (`mission-frame.mjs`) | lu dans le DOM, capture non regardée |

Pour le bandeau, le plafond de lignes de crochet de `view.mjs` dans `validate_level_quartiers_v144.py` passe de 6 à 7.

Reste visible : dans l'épave, hors du disque de lampe, les parois sont très sombres ; le texte des plaques ressort gris clair plutôt que blanc cassé ; en jeu, le bandeau de cadre de la Survie du Derelict dit encore « Le film ».

Le cadre « Création du jeu » a été confirmé par le propriétaire (décision 62, §15).

## 15. Décisions 61 à 64 (13 décembre 2026)

Réponses du propriétaire aux points laissés « à confirmer » aux §12 à §14 ([chapitre 175 §7](175_AUDIT_LORE_CONCEPT_V141.md)).

| Décision | Contenu | État |
| --- | --- | --- |
| 61 | Le Derelict existe sous trois formes en parallèle : habillage de la Survie de LV-426, contrat distinct, carte sans fin | les trois formes sont codées (§13, §18) ; le contrat distinct est un enrobage |
| 62 | Cadre « Création du jeu » confirmé, à afficher aussi dans le bandeau en jeu | fait (§14, §18) |
| 63 | L'ordre de visite par objectif est gardé en campagne | codé (§12) |
| 64 | Suite : œufs et épave lisible, vue de LV-223 et Planète 4, terrain en campagne, défauts restants | œufs et épave (§18), terrain en campagne (§17), défauts (§16 et chapitre 180 §10) faits en partie ; vue de LV-223 et Planète 4 faite (§19) |

Restent « à confirmer » : la soute ouvrable avant la salle du pilote, l'extraction au point de pose, le geste sur E en campagne, le tableau relancé par simple présence.

## 16. Correctifs de terrain (13 décembre 2026)

Codés et testés hors navigateur, non revus à l'écran.

- **Élites en carte sans fin** : la pose lisait la navigation sur 64 cases de large ; elle lit maintenant la largeur réelle de la grille (test sur LV-223, 112 colonnes). Constat annexe non modifié : tant que les quartiers sont fermés, aucun point de pose n'est assez loin du joueur et l'élite reste en attente.
- **Conduites de vapeur** : les conduites étaient posées, mais leur zone d'impact tenait dans la seule case collée au mur, sur une coursive de trois cases. Mesure : 6 perçages sur 18 tirs le long de la coursive avant, 18 sur 18 après. La conduite traverse désormais le passage sur trois cases au plus (`conduiteTravee: 3`, `data/level-terrain.v144.json`). C'est une extension de règle, valeur provisoire, **à confirmer**.

## 17. Terrain utilisable en campagne (décision 64, 13 décembre 2026)

Complète le §12, dont les mentions « non codé » et la limite du coup à travers la porte sont dépassées par ce qui suit. Codé et testé hors navigateur ; **rien de ce lot n'a été vu à l'écran**.

| Élément | Ce qui est codé |
| --- | --- |
| Portes | 33 au total : 15 nouvelles sur Fiorina 161 (3), l'Auriga (1), la Renaissance (3) et Hadley (8 portes de coursive). Une porte scellée retient maintenant aussi l'escouade, les civils et les créatures à déplacement propre ; la pression compte toutes les listes d'ennemis ; un ennemi ne frappe plus à travers une porte |
| Flaques d'acide | une mort sur quatre laisse une flaque de 12 s, hors grammaire « extérieur » ; elle blesse le joueur à pied et les ennemis ; jamais sur un accès, une porte ni près de l'extraction |
| Vapeur | 16 conduites fixes dans 8 zones « dédale industriel » ; un tir du joueur les perce ; jet de 4 s en cône, puis 10 s de repos |
| Points d'appui | **non fait** : ce moteur n'a ni sentinelle ni défense à portée de tir à étendre |

Tous les chiffres de règle viennent de `data/level-terrain.v144.json`, convertis à 0,048 m par pixel et 60 pas par seconde. Le registre se régénère par `node scripts/build_level_monde_quartiers_v144.mjs`. `world-engine.mjs` passe de 9 à 10 lignes de crochet, plus cinq conditions de coup qui appellent la nouvelle fonction de vue.

Limites connues : un équipier ou un civil dont la route traverse une porte scellée piétine devant elle ; les tirs de l'escouade ne sont pas arrêtés par une porte et ne percent pas une conduite ; flaques et vapeur n'agissent que dans la zone du joueur et ignorent l'invulnérabilité brève après un coup ; équipiers et civils ne sont pas blessés par une flaque ; la retenue des créatures est testée avec un corps déplacé à la main, pas avec le nageur ou le parasite dans leur propre logique.

À confirmer par le propriétaire : les 8 portes de coursive de Hadley, qui s'ajoutent aux verrous d'accès déjà présents ; le tirage des flaques par hachage de l'état, ce moteur n'ayant pas de graine de partie ; flaques et vapeur qui blessent malgré l'invulnérabilité après un coup.

## 18. Derelict : trois formes, œufs, épave lisible (décisions 61, 62, 64 ; 13 décembre 2026)

Module `prototype/derelict-formes-v144.mjs`. Codé et testé hors navigateur ; deux captures assistées regardées (galerie, soute).

| Forme | Lancement | Ce qu'elle est |
| --- | --- | --- |
| Habillage | `?contrat=mission_survival&lieu=derelict` | la Survie de LV-426 sur le plan du Derelict (§13) |
| Contrat distinct | `?contrat=mission_survival_derelict` | intitulé « Survie du Derelict (30 min) », briefing original, records propres ; **enrobage** de la Survie de LV-426, pas un contrat nouveau du moteur |
| Carte sans fin | `?contrat=mission_survival&lieu=derelict&sansfin=1` | septième carte sans fin, tenue hors de la liste contrôlée à six, avec son propre meilleur score |

- **Pourquoi un enrobage** : un vrai contrat du moteur demanderait de l'ajouter à une douzaine de listes de fichiers antérieurs. Conséquences : la forme vient de l'adresse, donc une sauvegarde reprise redevient l'habillage ; crédits, déblocages et score du profil restent ceux de la Survie de LV-426 ; les records propres s'y ajoutent. La horde est celle que cette Survie fait déjà naître (œufs, parasites, guerriers, élites), vérifiée par test et non filtrée.
- **Cadre** : les trois formes affichent « Création du jeu » dans le bandeau de cadre (lu dans le DOM pour le contrat distinct, non vu à l'écran).
- **Œufs** : 8 œufs du moteur posés dans la soute à son ouverture, positions dérivées de la graine. Chiffre de plan nouveau, provisoire, jamais joué. Ils valent pour les trois formes. Vu sur capture assistée (horloge avancée à 22:00).
- **Épave lisible** : dans un quartier d'habillage `coque`, le contour des murs est renforcé et doublé d'un halo ; l'obscurité est gardée. Vu sur capture (galerie, soute).
- **Non fait** : la silhouette extérieure du vaisseau.

Vu sur la capture de la soute, non corrigé : le panneau « Ordres en vigueur » recouvre le radar.

À confirmer par le propriétaire : l'enrobage plutôt qu'un vrai contrat du moteur ; les œufs présents aussi dans l'habillage ; le nombre de 8 œufs, dont certains éclosent dès l'arrivée par les puits ; le classement des records du contrat (extraction, puis temps tenu, puis éliminations).

## 19. Troisième constat en navigateur (13 décembre 2026)

Constat automatisé, assisté (profil fabriqué pour lever les verrous, pilote déplacé sur des ancres réelles du plan, état modifié pour sceller une porte et percer une conduite). Aucune erreur de console ni de page. Captures regardées : LV-223 (noyau, crypte), Planète 4 (noyau, citadelle), Hadley (conduite du processeur), Fiorina 161 en campagne (porte scellée, jet de vapeur), Derelict en contrat distinct (noyau).

| Écran | Constat |
| --- | --- |
| Survie LV-223 | **affichée pour la première fois** ; quartiers présents, plaque « Rampe d'accès et campement », bandeau « LV-223 / Survie » |
| Survie Planète 4 | **affichée pour la première fois** ; plaque « Site d'atterrissage », puis « Citadelle » |
| Hadley, processeur | plaque « Processeur atmosphérique · Dédale industriel » ; la conduite traversant la coursive **n'est pas reconnaissable** à l'écran |
| Campagne, Fiorina 161 | porte du réfectoire scellée lisible (« Porte scellée · 18 s ») ; jet de vapeur lisible (« Vapeur · 4 s », cône clair) |
| Derelict, contrat distinct | intitulé « Survie du Derelict (30 min) », plateau rocheux ; le cadre « Création du jeu » **ne se voit pas** à l'écran de jeu |

Défauts relevés :

1. **Incohérence de lore** : la crypte de LV-223 et la citadelle de Planète 4, des sites des Ingénieurs, sont dessinées avec la grammaire « bloc de vie » et son mobilier de colonie (couchettes, casiers, caisses). Elles appellent un habillage propre, de la même façon que l'épave a reçu le sien.
2. La conduite de vapeur de Hadley n'est qu'une rangée de petits traits ; rien ne la désigne comme conduite à percer.
3. Le cadre « Création du jeu » du Derelict n'apparaît pas en jeu ; il se lit seulement dans la page.
4. Sur le Derelict, un dessin du décor passe sous le titre en haut à gauche.
5. Rappel (§18) : le panneau « Ordres en vigueur » recouvre le radar.

## 20. Corrections du troisième constat (13 décembre 2026)

Dessins et textes seulement ; règles, terrain et parties de référence inchangés. Vu sur captures assistées.

| Défaut (§19) | Correction | Revu à l'écran |
| --- | --- | --- |
| 1. Sites des Ingénieurs meublés comme une colonie | nouvel habillage BLOCKOUT `ingenieur` (pierre sombre, grandes dalles, piliers et niches, aucun mobilier humain) sur LV-223 (galeries, dôme, crypte) et Planète 4 (citadelle, atelier) ; rampe et site d'atterrissage restent dehors | oui, crypte de LV-223 |
| 2. Conduite de Hadley illisible | tuyau traversant la coursive, brides, vanne, voyant ; brèche et voyant orange quand elle est percée, ambre au repos | oui, au repos et percée |
| 3. Cadre « Création du jeu » invisible en jeu | aucune mission n'affichait son cadre en jeu (il n'est que dans le panneau de briefing) ; pour le Derelict, le bandeau dit « LV-426 / Derelict · Survie · Création du jeu » | oui |
| 4. Dessin sous le titre (Derelict) | **non corrigé** : c'est le terminal du relais et les restes du guerrier, neuf rangées au-dessus du départ ; il faudrait déplacer le relais dans le plan ou décaler la caméra | — |
| 5. « Ordres en vigueur » sur le radar | le panneau se place sous le radar | oui |

Reste : la plaque de quartier lit la grammaire, pas l'habillage, et affiche donc « Crypte · Bloc de vie » ; D3 (libellé de ruée sous la foule) n'est pas traité.

À confirmer par le propriétaire : la liste des quartiers des Ingénieurs (notamment les galeries de LV-223 et l'atelier de Planète 4) ; une plaque qui nommerait l'habillage (« Structure des Ingénieurs ») ; pour le défaut 4, déplacer le relais ou décaler la caméra.

## 21. Décisions 65 à 68 (13 décembre 2026)

Réponses du propriétaire ([chapitre 175 §7](175_AUDIT_LORE_CONCEPT_V141.md)).

| Décision | Contenu | État |
| --- | --- | --- |
| 65 | Le Derelict et Hadley sont deux cartes différentes sur le même sujet : la Survie du Derelict devient un vrai contrat, avec sa progression propre | fait (§22) ; remplace l'enrobage du §18 |
| 66 | Plus d'œufs dans la soute, à l'écart des puits | fait (§22) |
| 67 | La plaque de quartier nomme le lieu d'après l'habillage | fait (§22) |
| 68 | Portes de coursive de Hadley gardées ; D3, D4, D7, D8 à finir | portes gardées ; défauts traités ([chapitre 180 §11](180_V143_MECANIQUES_GENRE.md)) |

Lecture du §68 : déplacer le relais du Derelict et la vapeur sur toute la coursive n'ont pas été retenus à ce tour. La vapeur étendue (§16) reste en place, puisque l'ancienne règle ne perçait presque jamais, mais elle est **non confirmée** ; le relais ne bouge pas.

## 22. Derelict, contrat propre ; plus d'œufs ; plaque nommant le lieu (décisions 65 à 67, 13 décembre 2026)

Codé et testé hors navigateur ; deux captures assistées regardées (départ du contrat, soute à 22:00). Rien n'est joué.

**Vrai contrat `mission_survival_derelict` (décision 65).** Le Derelict n'est plus un enrobage de la Survie de Hadley :

- identifiant propre dans l'état et dans `MISSION_DEFS` (« Survie du Derelict (30 min) ») ; une sauvegarde le reprend comme Derelict (aller-retour testé, instantané identique) ;
- crédits, verrous d'armes, déblocage en cas de victoire et meilleur score propres (`meta.mjs`), présent dans les listes de difficulté, d'alerte dynamique, de caisse de terrain, de leurre sonore, de purge et d'événements de vague ;
- horde et chronologie **reprises de la Survie de LV-426**, sans aucun chiffre nouveau ;
- plan en quartiers activé par l'identifiant (plus besoin de `&lieu=derelict`) ; bandeau « LV-426 / Derelict · Survie · Création du jeu » ;
- option « Survie du Derelict (30 min) » dans le sélecteur du groupe Survie, et briefing original dans `index.html` ; le lien de l'accueil y menait déjà ;
- aucune condition de déblocage propre : le contrat est libre, comme la Survie de LV-426 ;
- l'habillage `?contrat=mission_survival&lieu=derelict` et la carte sans fin restent tels quels (décision 61).

Registres : les registres historiques verrouillés ne sont pas modifiés. L'ajout est déclaré dans un registre v1.44 non verrouillé, `data/prototype-v144-derelict.json` (groupe de menu et position, ensembles ajoutés aux règles, à la méta, aux verrous, aux dossiers, aux listes d'alerte et de Survie). `validate_prototype_v121.py` et `validate_survival_v135.py` unissent les ensembles attendus à ce registre, sur le modèle des ajouts v1.30 et v1.31 ; l'égalité reste stricte et aucune vérification n'est retirée.

**Plus d'œufs (décision 66).** 15 œufs dans la soute au lieu de 8, positions toujours dérivées de la graine, et aucun à moins de 12 cases de l'arrivée d'un puits (première case de sol sous chaque sas). Deux chiffres nouveaux, **provisoires, jamais joués**. Validateur sur 1 000 graines : 15 œufs, tous au sol de la soute, tous hors de la zone des puits. Vu sur capture : plusieurs œufs dans la soute, plaque « Soute aux œufs · Épave ».

**Plaque nommant le lieu (décision 67).** La plaque des Survies en quartiers lit d'abord l'habillage : `ingenieur` → « Structure des Ingénieurs », `coque` → « Épave », `roche` → « Extérieur rocheux » ; sans habillage, elle garde la grammaire. Test : la crypte de LV-223 affiche « Crypte · Structure des Ingénieurs ». Vu sur capture pour l'épave et l'extérieur rocheux ; la crypte n'a pas été revue. La plaque des cartes de campagne (`monde-quartiers-v144.mjs`) lit toujours la grammaire.

Reste : le guide de Survie est actif sur le Derelict avec des flèches pensées pour Hadley (non vérifié) ; aucun chapitre ni dossier de campagne pour le Derelict dans la progression ; le défi quotidien ne le propose pas.

À confirmer par le propriétaire : aucune condition de déblocage propre ; 12 cases d'écart entre œufs et puits ; `&plan=ancien` n'a plus d'effet sur le contrat propre (il garde le sien sur l'habillage).

## 23. Décisions 69 à 72 (13 décembre 2026)

Réponses du propriétaire ([chapitre 175 §7](175_AUDIT_LORE_CONCEPT_V141.md)).

| Décision | Contenu | État |
| --- | --- | --- |
| 69 | Survie du Derelict libre dès le départ | confirmé, déjà en place (§22) |
| 70 | Derelict : dossier de lieu, chapitre de campagne, défi quotidien | fait, testé ; lu dans la page, non vu (ci-dessous) |
| 71 | 12 cases entre œufs et puits | confirmé (reste provisoire tant que non joué) |
| 72 | Flèches de ruée au bord du HUD, plaque BRÈCHE écartée, précision de l'accueil sous le titre, guide adapté au Derelict | fait, vu sur captures (ci-dessous) |

**Décision 72, ce qui a été fait** (dessins et textes seulement ; règles et parties de référence inchangées ; `view.mjs` et `core.mjs` non modifiés) :

- **Flèches de ruée** : une flèche qui tomberait sur le HUD ou le journal est ramenée au bord de la zone libre, orientation gardée, au lieu d'être omise (`placerFlecheVague`). Vu : une ruée nord montre ses trois flèches, aucune sur le HUD.
- **Plaque BRÈCHE** : les plaques et flèches de vague évitent aussi la plaque de quartier, avec une marge `ZONES_VAGUE.ecart` de 10 px (marge d'affichage, provisoire). Vu : « BRÈCHE NORD » ne touche plus la plaque de quartier, mais reste proche (environ 14 px).
- **Accueil** : chaque lien empile titre, précision, cadre (« LE FILM ») et raison d'accès. Vu sur la Carte de campagne.
- **Guide sur le Derelict** : le guide visait déjà le relais et le pad du plan du Derelict (vérifié par simulation) ; seul le libellé était générique. Il nomme désormais le quartier réel : « Activer le relais · Plateau rocheux et point de pose ». Vu. Le guide ne désigne ni la soute ni les puits (ce serait une règle de guidage nouvelle) ; l'étape « Ouvrir le sas » ne se déclenche pas, le Derelict n'ayant pas de porte de colonie.
- **Incohérence relevée, non corrigée** : le registre du Derelict annonce l'extraction au point de pose, mais l'ancre de sortie est environ 9 cases sous le rectangle du point de pose.

Tests : `correctifs-v144o.test.mjs` (5 tests) ; suite complète 1 686 tests, 77 validateurs, aucun échec.

**Décision 70, ce qui a été fait** (codé et testé hors navigateur ; aucun registre verrouillé modifié) :

- **Dossier de lieu** `place:mission_survival_derelict` : fiche propre, classée création originale, cadre « Création du jeu », sujet LV-426 / *Alien* (1979). Texte original : il dit que le plan est inventé sur le sujet de LV-426 et de l'épave, nomme les cinq quartiers par leur fonction (plateau du point de pose, abords rocheux, galeries, salle du pilote, soute aux œufs), précise que formes, dimensions, lumière et emplacements sont des choix de jeu, et que horde, horloge et extraction sont celles de la Survie de Hadley's Hope.
- **Chapitre « Derelict · LV-426 »** (identifiant `DER`) : chapitre libre, **hors de la chaîne** Nostromo → Renaissance, dont l'ordre reste celui du registre v1.33. Il ne verrouille ni n'ouvre de chapitre. Ses preuves reprennent celles des Survies (15 min tenues, victoire, victoire en Colonial Marine ou plus), sans chiffre nouveau ; un profil existant sans ce chapitre reste valide. Lu dans la page : « Derelict · LV-426 — Accessible », dans un volet replié, non vu à l'écran.
- **Défi quotidien** : il n'y avait pas de tirage (le défi était la seule Survie de Hadley). Un second bouton « Défi du jour sur le Derelict » lance le défi sur le contrat propre, avec la même graine du jour et le plan du Derelict ; l'habillage reste exclu. Aucun jour passé ne change. Lu dans la page, non vu.
- Déclaré dans `data/prototype-v144-derelict.json` ; validateur du Derelict étendu (sonde « décision 70 »). Tests : `derelict-campagne-v144.test.mjs` (6 tests) ; suite complète 1 692 tests, 77 validateurs, aucun échec.

À confirmer par le propriétaire : l'identifiant et l'intitulé du chapitre ; le Derelict qui compte comme un chapitre pour les preuves existantes (15 min ouvrent les Opérations, une victoire compte parmi les deux chapitres qui ouvrent les Archives), ce qui ouvre un nouveau chemin d'accès ; un seul meilleur score du jour partagé entre les deux défis ; la même graine du jour pour les deux.

## 24. Derelict, fin du plan (15 décembre 2026)

Codé et testé hors navigateur ; deux captures vues (départ, silhouette). Plan ORIGINAL, sur la fonction des lieux.

- **Sortie** : l'ancre passe de [20,56] à [17,45], dans le rectangle du point de pose ; elle était environ 9 cases dessous (incohérence du §23). Marche du point de pose à la sortie : 18 → 4 cases.
- **Relais** : de [9,34] à [26,46] ; marche depuis le départ 15 → 14 cases. Il n'est plus sous le HUD. Vu sur la capture de départ : relais à droite, point de pose dans le cadre.
- **Silhouette de l'épave** : coque ovale en BLOCKOUT (centre [95,44]), dessinée seulement quand le pilote est dans un quartier rocheux, sur les murs. Crochet `dessus` ajouté à `quartiers-v144.mjs`. Vu : un bord sombre courbe à droite et une étiquette pâle ; l'épave n'est pas visible depuis le plateau au départ.
- **Registre** : `data/level-quartiers-derelict.v144.json` est épinglé par SHA-256 dans les registres de sprites v1.63 à v1.69 ; il n'est pas modifié. Les nouvelles ancres sont dans un correctif, `data/level-quartiers-derelict-ancres.v144p.json`, lu par le plan, le test et le validateur.

À confirmer : positions de sortie et de relais ; correctif à part plutôt que mise à jour des épingles des registres de sprites ; silhouette réduite à un bord.

## 25. Campagne, points d'appui (15 décembre 2026)

Remplace la mention « non codé » des points d'appui (§12). Codé et testé hors navigateur ; vu sur une capture du Nostromo (« POINT D'APPUI · Atelier · 59 s · 42 tirs »).

- Cinq points d'appui, chacun déclaré sur un repère de quartier : Hadley Opérations, Fiorina Réfectoire, Nostromo Atelier, Sévastopol Soins, Auriga Poche d'air de service. Aucun sur Renaissance.
- Touche E près du repère, une fois par partie : une tourelle de garde s'installe. Chiffres de la tourelle de Survie convertis en mètres et secondes : portée 20,16 m, 60 s, 45 tirs, 7 dégâts, un tir toutes les 0,3 s. Valeurs PROVISOIRES.
- Option `activerMondeAppuis`, éteinte par défaut, allumée avec les quartiers de campagne ; `&appuis=0` l'éteint. Sauvegarde : champ facultatif `mondeQuartiers.appuis` ; une sauvegarde ancienne reste valide.
- Registre `data/level-monde-quartiers.v144.json` et son validateur mis à jour ; aucune ligne de crochet ajoutée au moteur de monde.

À confirmer : les cinq lieux, l'usage unique, les 7 dégâts.

## 26. Reste ouvert

- Corriger les défauts du §9 et voir ce qui ne l'a pas été ; habiller le nouveau plan.
- En campagne : ce que le §12 liste comme non codé. Sur le Derelict : ce que le §13 liste comme non fait, hors fin du plan (§24) ; en campagne, les points d'appui sont faits (§25).
- Tout réglage chiffré attend un test de jeu.
- V1.75 : les plans en quartiers sont remaniés (issues, places, abris, couverts, nid, lignes au sol) et la campagne gagne sept points d'appui ; voir le [chapitre 212](212_V175_REMANIEMENT_NIVEAUX.md).
