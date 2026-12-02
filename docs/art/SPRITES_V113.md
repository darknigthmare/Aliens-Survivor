# Marine articulé, Cracheur et hangar · v1.13

Le prototype utilise 137 PNG. Les 35 nouveaux fichiers comprennent 18 calques du Marine, neuf éléments de décor, sept poses du Cracheur et son projectile acide. Les 13 anciens Marines dessinés d’un seul tenant restent dans le dépôt comme sources de production.

## Comparer les appuis et la visée

Dans **Patrouille du hangar**, activez la balise puis déplacez-vous latéralement quand le M41A acquiert une cible. Les chaussures poursuivent leur cycle et le buste se tourne vers le contact. En reculant face au contact, la séquence de marche défile en sens inverse. Contre une paroi ou à l’arrêt, les pieds reprennent leur pose de repos.

Les neuf images du bas du corps et les neuf du haut utilisent un canevas transparent de 512 × 512 et le même centre de rotation au bassin. La distance réellement parcourue commande les huit appuis. Le jeu dessine le bas du corps puis le buste dans une cellule de 56 × 56. L’angle maximal entre les deux calques maintient l’armure au-dessus des hanches. Le M41A, le M240 et le pistolet possèdent chacun une pose de tir. Le détecteur alterne lecture et balayage, y compris pendant la marche.

[Voir l’animation du pas de côté et de la marche arrière](SPRITES_V113.webp)

La galerie peut masquer un calque, figer un appui, puis changer l’orientation et l’équipement pour inspecter les superpositions en grand et à la taille du jeu. [Ouvrir la galerie du Marine](https://aliens-survivor-nine.vercel.app/prototype/galerie-marine.html) · [Voir la planche des calques](MARINE_LAYERS_V113.webp) · [Registre du Marine](../../data/marine-layers.v113.json) · [Registre du pistolet de service](../../data/marine-service-pistol.v113.json)

## Décor de l’avant-poste

Les sas conservent leurs montants à l’ouverture, le relais passe de l’ambre au vert quand on l’active et les caisses d’archives restent ouvertes après récupération. Le coffre d’évolution porte des bandes ocre. Les deux dalles, en tôle ou en caillebotis, suivent la position dans le niveau. Dans **Archives**, G manœuvre le sas le plus proche et E permet d’utiliser le relais ou une caisse. [Registre des neuf décors, masters et références](../../data/hangar-props.v113.json)

## Cracheur

Dans **Extraction** et **Archives**, le Cracheur peut apparaître après 90 secondes. Ses appuis de poursuite, sa préparation et son émission accompagnent l’attaque à distance déjà présente dans la simulation. Le trait d’annonce indique toujours la trajectoire avant le tir. Le modèle de la figurine NECA d’*Aliens: Fireteam Elite* guide le crâne, les glandes et la silhouette du dos. La vue du dessus et le mouvement sont reconstitués pour le prototype. [Registre du Cracheur et de son projectile](../../data/spitter-art.v113.json)

## Fidélité visuelle

Le casque, la cuirasse et les accessoires du Marine reprennent les dessins des versions précédentes. La marche, la vue plongeante et le pistolet de service sont des reconstitutions pour Survivor. Les sources du décor identifient des accessoires et des scènes de la colonie du film de 1986. Le plan, les textures et les couleurs interactives de cet avant-poste sont propres au jeu. Le Cracheur a sa propre référence de jeu vidéo.
