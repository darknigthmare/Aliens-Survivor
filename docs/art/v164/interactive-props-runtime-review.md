# V164 — Relais et archives dans la vraie passe de mission

## Résultat

Dix vues natives sont contrôlées : relais en veille et actif dans Extraction, Archives et Patrouille du hangar ; caisse fermée et ouverte dans Extraction et Archives. Les cinq transitions viennent des fonctions d’interaction existantes. La Patrouille conserve sa branche sans caisse d’archives.

Les quatre nouvelles vues sont sélectionnées explicitement depuis `terminal.activated` et `cache.claimed`. Elles sont dessinées avec leur ratio original, sans compression verticale, puis triées avec les acteurs sur leur point d’interaction existant. Les empreintes de simulation avant et après dessin restent identiques.

## Appuis et lisibilité

La largeur utile cible du relais est 41 px et celle de la caisse 39 px. Chaque paire conserve une seule échelle. Pour la caisse ouverte, l’ancre est déplacée de 15.5 px source vers le haut afin de réaligner la coque, en excluant les loquets pendants. Les deux contacts mesurés sont alignés à ±0.0209 px de jeu, sous la tolérance de 0.1 px retenue pour cette comparaison 2D. Le centre de l’emprise et l’angle demandé restent des estimations visuelles.

Le libellé BALISE est droit et son fond se termine 8 px au-dessus de la silhouette du relais. Il est peint après les corps. La scène de stress montre qu’il peut croiser le torse d’un acteur immédiatement derrière le prop ; aucun évitement dynamique du texte n’est revendiqué.

## Régression et chargement

Vingt comparaisons de pixels sont strictement identiques à V163 (`eb86d7f5a494b55cf3ef288bfe9c80b32eb58b48`) : cinq scènes de référence dans quatre conditions, vue du dessus et vues complémentaires en attente, en erreur ou aux métadonnées invalides. Dans chaque cas, le secours V113 correspondant à l’état reste affiché. Le chargement différé remplace le secours à caméra immobile, sans tick de simulation.

Sept nouveaux tests ciblés passent, ainsi que les trois tests historiques du hangar. Ils couvrent les vrais changements d’état, les métadonnées invalides, le choix explicite sans variante générique, les secours, la file de profondeur, le ratio et le libellé.

## Portée de la preuve

Ces planches utilisent le vrai plan et la vraie passe `view.mjs` avec Canvas natif. Deux copies Bishop sont placées sur des cellules praticables pour rendre l’ordre de profondeur inspectable. Elles remplacent les hostiles générés après l’interaction dans ces captures uniquement. Les commandes HTML, le navigateur, les entrées tactiles et un téléphone humain ne sont pas testés ici. Les PNG et les règles de simulation sont inchangés par cette intégration.
