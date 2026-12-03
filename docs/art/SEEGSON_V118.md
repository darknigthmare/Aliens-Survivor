# Sévastopol · Atelier de transit

Dans le contrat **Transit de maintenance**, le joueur suit une technicienne en combinaison bleu-gris. Les synthétiques de Seegson portent une tenue de travail brune et des bottes sombres. Les pieds des deux silhouettes fixent leur position sur la grille. Un Joe lève les bras avant la prise, puis les tend dans la direction annoncée au sol. La décharge de l’IEM le fait plier aux genoux.

[Planche des poses et captures du prototype](SEEGSON_V118.webp) · [Registre des 78 exports](../../data/seegson-art.v118.json)

## Références et reconstruction

Dans sa présentation d’*Alien: Isolation*, Alistair Hope de Creative Assembly décrit les synthétiques rudimentaires de Seegson et leur rôle à bord de Sévastopol. La bande-annonce de SEGA donne un point de comparaison pour la lumière pratique, les coursives et les terminaux. L’apparence des Working Joes peut aussi se comparer dans leur rencontre à Seegson Communications du jeu de 2014. [Entretien de Creative Assembly](https://blog.playstation.com/2014/06/10/new-alien-isolation-details-revealed/) · [Bande-annonce de gameplay SEGA](https://www.youtube.com/watch?v=PIU541M08Z0)

| Élément | Traduction dans le prototype | Limite de la comparaison |
| --- | --- | --- |
| Working Joe standard | Crâne chauve gris clair, visage synthétique, yeux rouges, tenue de travail, mains découvertes et posture rigide. | Cinq angles dessinés pour la marche et la prise. Le moteur reflète trois angles ouest. Teinte de la tenue, visage et coutures restent à comparer à des vues homologues. |
| Technicienne de maintenance | Personnage original, cheveux attachés, combinaison à col clair, câble et outils à la ceinture. Huit angles dessinés pour deux appuis et deux phases du coup de matraque. | L’identité du personnage est propre au contrat. Le placement, l’interaction et la réaction au coup disposent d’une vue latérale déclinée par réflexion. |
| Matraque et IEM | Matraque courte, position de la main conservée par les huit dessins de frappe. IEM posée avec bobines, condensateurs et câblage apparents. | Assemblages reconstitués pour le jeu. L’échelle des pièces et les durées de contact relèvent du prototype. |
| Travée et quai | Panneaux à éclairage ambre, bouches de ventilation, pupitre CRT, établi, casiers, chariot, caisses et cabine à portes coulissantes. | Architecture originale inspirée de Sévastopol. Le plan de circulation et les distances de ce secteur sont conçus pour le contrat. |

## Ressources intégrées

| Usage | PNG | Lecture en jeu |
| --- | ---: | --- |
| Technicienne | 36 | Deux appuis, préparation et frappe dans huit directions, repos, pose d’IEM, interaction et impact. |
| Working Joe | 22 | Deux appuis, préparation et prise en cinq angles dessinés, repos et neutralisation à genoux. |
| Surfaces et habillage | 10 | Quatre sols raccordables, trois types de panneaux muraux, caisses, chariot et unité de ventilation. |
| Mobilier interactif et équipement | 7 | Établi, casier, pupitre, cabine fermée/ouverte, module IEM et matraque affichée sur la commande. |
| Spécialisations | 3 | Circuit de contact, condensateur et gants isolants dans le choix du niveau 2. |

Les acteurs occupent une cellule transparente de 384 × 320 pixels. Le pivot du pied est placé à 50 % de la largeur et 95 % de la hauteur. La technicienne utilise une cellule de 68 unités à l’écran et le Joe de 72 unités. L’animation utilise la distance parcourue pour les appuis et l’horloge de simulation pour la frappe. Le tri vertical place une silhouette derrière un pupitre quand ses pieds sont plus hauts sur la carte. Le champ de l’IEM indique sa portée maximale. La ligne de vue est contrôlée séparément dans la simulation.

L’export réunit treize masters illustrés et découpe les cellules à leur échelle commune. Le registre accompagne chaque sprite de son empreinte, de ses dimensions, de son pivot et du chemin de son master. Les quatre surfaces partagent des bords identiques sur chaque axe. Pour reconstruire les PNG, exécuter `python masters/seegson-equipment/art/export.py` avec Pillow depuis la racine du dépôt.

La planche montre l’entrée du contrat et une situation d’inspection restaurée près du pupitre pour vérifier la lecture simultanée du Joe, de son secteur de prise et du rayon de l’IEM. Restent à dessiner les réactions et interactions dans tous les angles, les appuis intermédiaires de marche et des vêtements supplémentaires. La validation visuelle plan par plan reste ouverte.
