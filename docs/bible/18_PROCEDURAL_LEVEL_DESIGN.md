# 18 — Génération hybride : blocs fixes et modules procéduraux

**[proto v1.22]** Premier secteur HYBRID en Survie : avant-poste fixe, 6 modules originaux, 12 sites de barricades, 64 tentatives puis repli, validation BFS sur 1 000 seeds en CI, modules sauvegardés ([155 §2](155_SECTEUR_HORDE_V122.md)). Sockets typés, hauteur et sous-flux RNG séparés : non implémentés.

**[proto v1.24]** Chambre de la Reine par seed, pour l'Opération seulement : 2 à 4 galeries parmi 5 modules originaux, 1 à 3 colonnes de résine parmi 6 sites, 64 tentatives puis repli. Le validateur dédié vérifie la connexité avant et après la rupture, les accès de la Reine, deux passages par colonne et 40 % de sol libre ([157 §7](157_V124_CONTRATS_META.md)). Route de la Betty : carte fixe originale découpée par deux sas qui s'ouvrent avec les objectifs.
## Contrat
Un stage est un graphe spatial de bâtiments, salles, corridors, sas, extérieurs et niveaux de hauteur. Les blocs emblématiques verrouillés sont des scènes authored : géométrie, orientation, accessoires structurants et sorties ne sont pas randomisés. Leur statut de fidélité reste non vérifié tant que les plans autorisés ne sont pas audités. Un bloc fixe original peut aussi être verrouillé pour une scène narrative.
Trois modes : CINEMA (plan authored, variations de menaces seulement), HYBRID (ancres fixes + modules compatibles), EXPEDITION (graphe procédural complet original). Les modules d'une autre œuvre sont exclus sauf Archives explicitement non canonique.
## Algorithme
1. Seed monde + version du générateur + chapitre + difficulté. Flux RNG indépendants pour topologie, décor, loot, menaces.
2. Placer ancres obligatoires : entrée, scène emblématique, objectif, extraction, boss si applicable. Respecter enveloppe et orientation.
3. Construire chemin critique avec distances minimales/maximales et ajouter boucles, branches optionnelles, raccourcis conditionnels.
4. Choisir modules par fonction, taille, biome, tags, budget, sockets compatibles ; backtracking borné (64 essais, hypothèse).
5. Résoudre corridors orthogonaux ou authored, largeur, portes, intersections, transitions de hauteur. Interdire superposition de volumes incompatibles.
6. Ajouter décor par zones libres, réservations de collision et accessibilité. Les props ne bloquent jamais sockets, sortie ou largeur minimale.
7. Distribuer événements et spawns sur surfaces navigables ; exclusion de la zone de départ, distance de sécurité et télégraphie.
8. Valider connectivité, dégagement, état des portes, route alternative, boss clearance, visibilité et budget. En échec : régénérer avec sous-seed bornée, puis fallback authored déterministe.
## Dimensions candidates (mètres de simulation)
Chambre 8×10–16×20 ; bureau 12×16 ; infirmerie 24×32 ; restaurant 40×55 ; hangar 80×120 ; corridor 4–10 ; extérieur 150×150+. Une grande salle reste une seule grande salle si sa fonction l'exige. Les quartiers peuvent comporter de nombreuses chambres reliées. Aucun plan officiel inventé.
## Sockets
Chaque socket : position locale, normale, largeur, hauteur, type (porte, sas, corridor, rampe, conduit), niveau, sens, clearance, état, tags de pression. Compatibilité par type, orientation opposée, largeur utile et continuité de niveau ; conduits ennemis distincts du réseau humain. Les transitions de hauteur sont des rampes/ascenseurs jouables, pas des téléportations invisibles.
## Contraintes de mission
Chemin critique accessible sans drop aléatoire ; clé avant serrure ; aucune porte à sens unique ne condamne l'extraction ; au moins une zone de respiration par secteur ; route alternative pour les zones dangereuses non narratives. La Reine exige une arène dédiée, jamais un corridor humain. Sauvegarder le graphe généré et les états, pas seulement la seed si la version change.
## Tests
1000 seeds par profil en CI cible, échec borné et fallback, graph BFS par état de portes, collision raster/navmesh, clearance joueur/boss, densité de props, temps de génération p95, reproduction seed et migration. Export debug avec graphe, sockets, raisons de rejet, heatmap et seed. Aucun test runtime revendiqué.
