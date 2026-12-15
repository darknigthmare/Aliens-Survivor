# V166 — revue des trois props ORI retenus

La paire de clapets et la palette de fret sont acceptées pour leur intégration technique, avec les limites de projection décrites ci-dessous. Les trois PNG sont copiés à l’identique depuis les sorties reçues. Aucun pixel source, axe ou ratio n’a été retouché pour forcer la pose.

**Preuves finales :** la passe séquentielle du script est terminée avec le code 0. Les six planches ont été inspectées, y compris les détails de fret recadrés, la paire de clapets et les compositions alpha. Les empreintes du script, des sources et des images concordent avec les rapports.

Cette revue compare les sorties produites par root aux dessins ORI existants, puis mesure leur pose en deux dimensions. Son auteur a également réalisé l’intégration des props ; la revue indépendante du code est attribuée séparément dans [runtime-independent-review.json](runtime-independent-review.json). L’acceptation technique ne transforme pas ces dessins en reproduction métrique de props de film et ne vaut pas certification artistique globale du projet.

## Références et identité

Les clapets viennent des deux masters `masters/outpost_containment_vent_closed.png` et `masters/outpost_containment_vent_open.png`, ainsi que de leurs exports historiques `assets/props/outpost_containment_vent/{closed,open}/fixed_000.png`. Le contrat V109 les définit comme un équipement affleurant au sol. Leur ancien dessin zénithal était donc légitimement comprimé par la caméra du terrain.

Le fret vient de `masters/outpost_fixtures_v114/freight_stack.png` et de son export `assets/environment/colony_hangar/v114/freight_stack.png`. Ces références sont des dessins originaux du jeu. Le guide de projection ajouté au dernier essai est une construction géométrique originale, documentée dans [freight-projection-guide.json](freight-projection-guide.json), destinée à l’angle de vue ; ce n’est ni une photo canonique ni un sprite livré.

Le contrôle des 27 historiques locaux et des alias des deux sujets ne révèle aucun refus correspondant. Le rafraîchissement central est consigné séparément dans [central-refresh-check.json](central-refresh-check.json). Le journal V166 compte six appels réels, six sorties, trois retenues, trois écartées en revue et aucun refus. Aucun personnage n’a été généré pour ce lot.

## Clapet : un cadre fixe et deux états lisibles

Les deux images conservent le cadre métallique gris bas, ses quatre vis et son témoin ambre au nord-ouest. L’état fermé montre deux panneaux à cinq nervures chacun et une couture centrale. L’état ouvert montre le retrait latéral des panneaux et un creux sombre à l’intérieur du même bâti. La silhouette reste celle d’une trappe au sol ; aucune porte verticale ni nouvelle articulation n’est ajoutée.

Les deux canevas mesurent 1 647 × 955 pixels. Leur ancre commune est `[830,488]`, avec une largeur de dessin de `53,58789334522981` unités. La largeur opaque utile est d’environ 46,72 pixels pour le fermé et 46,79 pour l’ouvert. Les repères de vis et du voyant se déplacent au maximum de 0,03254 pixel à l’échelle de jeu ; la tolérance de mesure est de 0,3 pixel. L’intersection sur union des silhouettes alpha ≥ 32 est de 0,995739.

Ces mesures établissent la stabilité de la pose, sans prétendre que le métal est identique pixel par pixel. La perspective conserve un léger élargissement vers l’avant. À largeur opaque égale, la profondeur opaque est environ 1,68 pixel plus courte que celle de l’ancien export projeté. Cette différence est acceptée après composition native. L’angle exact du dessin n’est pas certifié.

Voir [prop-placements.json](prop-placements.json), [shutter-placement-pair.png](shutter-placement-pair.png) et [environment-props-containment.png](environment-props-containment.png).

## Fret : cinq caisses sur l’emprise existante

Le candidat retenu contient quatre grandes caisses disposées deux par deux, plus une petite caisse sur celle du nord-est : cinq corps de caisse distincts sur une palette basse. Les deux tons bleu-gris et les deux tons olive, les directions de nervures, les deux sangles ocre nord-sud et leurs boucles avant restent lisibles. Le renfort et l’éclat métallique du coin nord-est diffèrent légèrement du master. Ils ne constituent pas une sixième caisse fermée ; cette variation est explicitement acceptée.

Le canevas mesure 1 448 × 1 086 pixels. L’ancre `[726,1052]` suit le bord sud de la palette. La largeur de dessin est d’environ `125,91304347826087` unités. L’enveloppe extérieure de palette entre x = 174 et x = 1 278, soit 1 104 pixels source, correspond aux 96 unités de largeur de l’obstacle existant. Ce segment est l’enveloppe de pose, pas la distance entre les extrémités des pieds, qui sont en retrait. Les trois groupes de contact avant sont enregistrés séparément dans les mesures.

L’emprise reste de 96 × 96 unités, soit 96 × 55,06 pixels avec la caméra du jeu. Les repères visuels des dessus suggèrent une profondeur de 56,0 à 57,48 pixels. L’écart d’environ un à deux pixels et l’incertitude de huit pixels source des repères sont acceptés après composition. Ces valeurs sont des estimations 2D et ne certifient pas un angle de caméra.

Sur les compositions natives, les pieds de palette restent posés et le dessin couvre naturellement les neuf cases. L’acteur arrière est partiellement masqué ; l’acteur avant passe devant. La composition RGBA sur damier, fond clair et fond sombre ne révèle pas de halo visible : au-delà de l’enveloppe alpha ≥ 4, avec une marge d’un pixel destination, la différence résiduelle maximale est d’un niveau RGB. Une prévisualisation du RGB seul ne représente pas ce résultat transparent.

Voir [freight-placement-review.png](freight-placement-review.png), [freight-alpha-native-probe.json](freight-alpha-native-probe.json), [freight-alpha-native-probe.png](freight-alpha-native-probe.png) et [environment-props-freight.png](environment-props-freight.png).

## Pourquoi les trois autres sorties de fret sont écartées

Le premier dessin restait trop proche d’une vue zénithale. La première correction a au contraire produit des dessus trop courts : leur rapport profondeur/largeur apparent d’environ 0,43 à 0,45 rendait la palette trop peu profonde sur la grille projetée, et l’acteur arrière semblait perché. La preuve native de ce défaut est conservée dans [freight-camera-rejection.json](freight-camera-rejection.json) et sa [planche](freight-camera-rejection.png). Sa transparence composait correctement ; elle n’est pas la raison du rejet.

Root a écarté la correction suivante, redevenue trop zénithale. Ce troisième candidat n’a pas été réinspecté indépendamment par l’auteur de la présente revue ; cette attribution est conservée dans le JSON. Le dernier dessin, guidé par la construction géométrique, a été mesuré et inspecté indépendamment avant son acceptation.

## Limites de portée

Ce lot apporte des états statiques, sans animation du retrait des panneaux. Il conserve les règles de capture, les deux obstacles de fret et les collisions historiques. Les mesures de pose sont des repères 2D, sans calibration 3D ni fidélité métrique 1:1 à un accessoire de film. Les scènes préparées en Canvas natif prouvent les comportements comparés ; elles ne constituent pas un essai humain dans un navigateur ou sur téléphone.
