# 181 — Level design : quartiers, zones qui s'ouvrent, terrain utilisable

Statut : **décidé le 12 décembre 2026, en cours de code**. Rien de ce chapitre n'est encore joué ni vu en navigateur. Valeurs provisoires, visuel BLOCKOUT. Il applique les décisions 57 à 60 du [chapitre 175 §7](175_AUDIT_LORE_CONCEPT_V141.md) et prolonge le [chapitre 18](18_PROCEDURAL_LEVEL_DESIGN.md).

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

## 8. Reste ouvert

- Taille des cartes : cinq quartiers ne tiennent pas dans 64 × 44 cases ; la taille du nouveau plan est à fixer au code.
- Coût en performance d'une grande carte avec zones éteintes : à mesurer.
- Tout réglage chiffré attend un test de jeu.
