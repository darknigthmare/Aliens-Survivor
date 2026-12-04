# Hadley’s Hope · accueil et opérations

Les trois illustrations de l’accueil et les seize images de terrain équipent le prologue et l’expédition sur LV-426. La façade, la cabine et le bureau ont été composés pour ce point de vue. Les deux états du sectionneur et des conduits répondent au déroulement du transfert dans le bloc E.

## Références et interprétation

Le scénario de James Cameron décrit la colonie basse, son brise-vent et la salle d’Opérations. Les lampes de service, les écrans cathodiques et les claviers reprennent le vocabulaire matériel d’*Aliens* (1986). Le dessin exact des objets, les cadrages, la météo du plan d’accueil et l’éclairage de secours relèvent de cette adaptation. La géographie à l’échelle du jeu est documentée séparément. [Scénario de tournage, scènes 10–13](https://www.avpgalaxy.net/files/scripts/aliens-1985-09-23.pdf#page=12) · [Film, 20th Century Studios](https://www.20thcenturystudios.com/movies/aliens) · [Sources de la carte et de la colonie](HADLEY_WORLD.md)

| Image d’accueil | Composition originale | Export |
| --- | --- | --- |
| Extérieur de la colonie | Brise-vent incliné, modules bas et accès éclairé à droite. Le côté gauche porte le titre et les choix. | [Extérieur](../../assets/briefing/hadleys-hope-exterior.webp) |
| Approche en Cheyenne | Travée de transport, banquettes opposées, sangles, rampes et plafonniers de soute. | [Soute](../../assets/briefing/cheyenne-approach.webp) |
| Opérations | Moniteur à tube, combiné décroché et seconde rangée de consoles dans un poste vidé de son personnel. | [Salle](../../assets/briefing/hadleys-hope-operations.webp) |

Les trois fonds WebP mesurent 1 672 × 941 pixels. Les sous-titres et commandes sont composés par le jeu dans la langue du menu.

## Images d’expédition

| IDs des exports PNG | Dimensions en pixels | Placement et comportement |
| --- | --- | --- |
| `wetScree`, `wetConcrete`, `colonyDeck`, `serviceGrating` | 256 × 256 chacun | Éboulis humides en surface, béton sur les voies, plaques sur la plateforme et à Opérations, caillebotis dans le tunnel. Le motif est ancré dans le monde. |
| `freightCase`, `workLight`, `cableReel` | 320 × 203, 320 × 286, 320 × 276 | La caisse près de l’APC situe le fret sur la plateforme. La lampe et le touret signalent aussi les installations de maintenance. |
| `operationsCRT` | 320 × 319 | Console du plan à transférer. Après rétablissement du courant, un trait apparaît sur le verre. Le balayage se déclenche pendant le transfert. |
| `breakerOff`, `breakerOn` | 218 × 320 chacun | Même boîtier et même point d’appui, levier baissé puis relevé avec voyant ambre. |
| `surgicalTable`, `surgicalMultilight` | 320 × 178 et 287 × 320 | Dans la chirurgie du bloc E, la table à plusieurs segments et le scialytique sur bras articulé occupent le centre de la pièce, à côté du lit existant. |
| `bishopConduit`, `portableTerminal` | 320 × 177 et 320 × 301 | Au Medlab, une plaque déplacée découvre une brèche du plancher et un conduit sous-jacent. La mallette du terminal est posée à côté. Le repère figure sur le plan. |
| `ventClosed`, `ventOpen` | 320 × 295 chacun | Même cadre au sol. Chaque grille s’ouvre lorsque son propre contact sort du conduit. L’état est rétabli à la reprise de la sauvegarde. |

Les accessoires sont des vues de jeu à trois quarts. La couleur des isolants, le gabarit des leviers, les ouvertures des conduits et les métrés des accessoires sont des choix de production. Une comparaison plan par plan reste nécessaire pour homologuer une identité visuelle 1:1. [Images d’expédition](../../assets/environment/hadley_operations/)

## Chirurgie et conduit de Bishop

Dans la scène 130 du scénario, un trou creusé par l’acide donne accès aux conduits sous le Medlab. Ripley passe un terminal portable à Bishop. Il rampe ensuite vers la tour de liaison. Dans les scènes 143 et 145, la table opératoire et les bras du scialytique apparaissent séparément dans la chirurgie. Les quatre sprites conservent cette distinction. La position exacte des objets et leur projection sont reconstituées. L’ouverture du Medlab est un repère visuel, et le passage de maintenance jouable vers le processeur reste à l’autre extrémité du bloc E. [Scénario de James Cameron, scènes 130, 143 et 145](https://www.avpgalaxy.net/files/scripts/aliens-1985-09-23.pdf)

![Captures en jeu. À gauche, la table opératoire et le scialytique. À droite, la brèche du conduit et le terminal portable.](HADLEY_MEDLAB_IN_GAME.webp)

## Masters et vérification

Les sept masters PNG originaux sont conservés avec leur script d’export. Les décors ont été générés avec une composition cinématographique 16:9, les quatre matériaux en vue de dessus et les accessoires sur fond transparent. La découpe garde un fichier par état. Les deux paires animées partagent un gabarit et un point d’appui. Les raccords des textures sont préparés avant le redimensionnement. Pour régénérer les dix-neuf exports avec Python et Pillow, exécuter `python masters/hadley-operations/export.py` depuis la racine du dépôt. [Sources et export](../../masters/hadley-operations/)

Contrôle réalisé sous Chromium sur la plateforme et dans le bloc E. Le rendu de la plateforme a chargé la caisse, le touret et la lampe. Une sauvegarde de test a placé le Marine devant le sectionneur, puis devant la console. Deux interactions au clavier ont déclenché le changement de levier et l’ouverture du premier conduit pendant le transfert. Les quatre sprites supplémentaires ont été affichés en chirurgie et dans le Medlab. La comparaison des coordonnées des murs et des portails des 17 secteurs avec la version précédente a donné une correspondance exacte. Le journal de ce parcours a relevé zéro erreur JavaScript et zéro requête HTTP en échec.
