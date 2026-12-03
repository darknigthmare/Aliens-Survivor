# USM Auriga · La route de la Betty

Depuis **Accueil → La route de la Betty** ou **Cartographie → USM Auriga**, le joueur incarne un technicien de maintenance original. Le registre des cuves donne accès au couloir de détention. La commande de quarantaine ouvre le passage des cuisines. Le verrou de la gaine et celui de la passerelle permettent ensuite de rejoindre la Betty. Les trois passages se retraversent en sens inverse. La sauvegarde conserve les objectifs, les secteurs visités, la santé et la réserve d’air.

| Secteur | Repères visuels en jeu | Action |
| --- | --- | --- |
| Laboratoire de clonage | Cuves à fluide verdâtre, sol de bronze usé | Récupérer le registre |
| Couloir de détention | Volets à claire-voie, grilles et verrou à levier | Lever la quarantaine |
| Cuisines inondées | Îlots en inox, sol sous l’eau, puits de maintenance | Nager jusqu’à la gaine en évitant un xénomorphe |
| Passerelle d’évacuation | Tôles antidérapantes, accès d’embarquement | Libérer la passerelle puis embarquer |

[Quatre vues capturées pendant une traversée au clavier](AURIGA_V118.webp)

### Références et adaptation

Darius Khondji, directeur de la photographie, et l’équipe de tournage décrivent le laboratoire de l’Auriga, le mobilier et les piliers de la cuisine submergée, l’éclairage bleu-vert du fond du puits d’ascenseur et le contraste entre les deux vaisseaux. Les propos du producteur Jorge Saralegui documentent les expérimentations et la détention des créatures. [American Cinematographer](https://theasc.com/article/alien-resurrection/) · [Entretien avec Jorge Saralegui](https://www.avpgalaxy.net/website/interviews/jorge-saralegui/)

Les quatre plans au sol, leurs distances et leur enchaînement sont des reconstitutions jouables. Le technicien, son équipement, les commandes de verrouillage et les trois poches d’air relèvent de cette mission originale. L’apnée dure seize secondes de jeu et reprend progressivement dans une poche. Le nageur xénomorphe reprend l’allure brun-noir, le dôme lisse et la propulsion caudale de la créature du film. Ses deux poses de nage, le costume du technicien, les vues orientées des objets et les échelles relatives restent en revue visuelle. Le quai mène à la Betty ; l’intérieur et le pilotage du vaisseau restent à produire.

### Briefing et ambiance

L’accueil présente deux illustrations originales. Au laboratoire, le technicien cherche le registre près des cuves. Dans les cuisines, la gaine éclairée sert de repère au nageur. Le briefing accepte la lecture manuelle, la pause et le passage direct à l’expédition. Une partie sauvegardée reprend au secteur atteint. Dans les cuisines, une ambiance submergée et deux signaux de franchissement de la ligne d’eau accompagnent l’indicateur de souffle.

### Fabrication et vérification

Les quatre planches maîtresses de matières, de mobilier, de personnage et de créature ont été créées pour le jeu. Les seize exports PNG comprennent quatre sols raccordés sur leurs deux axes, cinq accessoires, cinq poses de technicien et deux poses de xénomorphe. Les poses de marche et de nage partagent chacune une échelle et un pivot. Le rendu suit le cap de nage et utilise un miroir gauche/droite pour la marche.

Depuis la racine du projet, `python masters/auriga/export.py` régénère les seize PNG à partir des WebP ainsi que le registre d’empreintes `data/auriga-transit.v118.json`. Les tests d’expédition parcourent le circuit et reprennent chaque transition. Les tests dédiés vérifient les verrous, le retour, la réserve d’air, la reprise sous l’eau et la perte de connaissance.
