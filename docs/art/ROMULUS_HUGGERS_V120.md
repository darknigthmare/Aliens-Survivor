# Facehuggers de la station Renaissance

En retirant le cryocarburant dans le dépôt de Remus, Rain réveille deux parasites. Trois autres occupent la jonction vers Romulus. Au régulateur, alignez la température du couloir sur celle du corps. Gardez ensuite **C** enfoncé ou activez **Pas feutrés** et contournez les doigts tendus. Quand une créature replie sa queue, décalez-vous latéralement. Le bond suit la direction annoncée. [Six poses et trois captures en jeu](ROMULUS_HUGGERS_V120.webp)

## Références du film

Wētā Workshop a construit les cryocadres et plusieurs familles de marionnettes pour le film. L’équipe de design décrit de petits ergots ajoutés aux doigts. Les animateurs d’ILM ont étudié le poids des appuis et les doigts qui tâtonnent dans la jonction. La scène de régulation thermique du scénario lie l’approche silencieuse et la chaleur corporelle à la perception des créatures. [Fabrication chez Wētā Workshop](https://www.wetaworkshop.com/projects/alien-romulus) · [Concepts de l’atelier](https://wetaworkshopdesignstudio.artstation.com/projects/rlYBwe) · [Animation chez ILM](https://www.ilm.com/alien-romulus-sepulveda-fauser-ilm/) · [Scénario du 18 octobre 2022, pages 58 et 61](https://www.avpgalaxy.net/files/scripts/alien-romulus-2022-10-18.pdf#page=60)

## Animation et contact

| État de jeu | Pose et conséquence |
| --- | --- |
| Recherche | Le corps reste bas. L’ouverture des doigts alterne au repos. Une cloison pleine coupe la détection. |
| Approche | Trois appuis dorsaux s’enchaînent selon la distance parcourue. Les pas ordinaires trahissent Rain dans un rayon de 6,5 m. L’écart thermique étend ce rayon à 9 m. |
| Préparation | La queue se replie pendant 0,68 s. Une série de tapotements et un sous-titre préviennent du bond. Les traits sur le sol donnent le cap même lorsque les effets réduits sont actifs. |
| Bond | La queue se déploie et les doigts s’ouvrent. Le trajet reste rectiligne sur 3,6 m au maximum et s’arrête contre un obstacle. |
| Réception et prise | Un écart latéral de plus de 0,72 m au passage laisse Rain indemne. Un contact rasant enlève 14 PV. Une prise centrale recale les doigts sur la tête orientée de Rain et termine l’expédition. Un bond manqué laisse 1,3 s de répit. |

Les distances, délais, conséquences de contact et rayons de détection relèvent de l’équilibrage de *Survivor*. Les effets sonores ont été synthétisés pour le jeu. La ventilation de Renaissance, le tapotement d’alerte et le froissement de prise occupent trois plages de la même banque. [Registre des sources, exports et sons](../../data/romulus-huggers.v120.json)

## Contrôle visuel et jouable

Les deux dessins de travail présentent les sacs respiratoires, les doigts et la queue vus par-dessus. L’export corrige le nombre de doigts sur les sources, articule les huit extrémités et déploie la queue depuis son point d’attache. Chaque PNG contient un seul sujet sur fond transparent avec le même pivot de thorax. La pose de prise replie les doigts autour du visage. Les rotations de caméra, les vues ventrales et les mesures exactes des ergots demandent encore une comparaison avec la marionnette.

Sous Chromium, trois sauvegardes de rencontre ont été rejouées avec les contrôles du jeu. Rain immobile a subi la prise centrale. Une esquive tactile, avec effets réduits, a conservé 100 PV. Une traversée du couloir tempéré avec **C** et **→** a également conservé 100 PV. Les six fichiers de pose ont été observés dans les appels de dessin du jeu. Les tests de simulation vérifient en plus la réaction aux pas, le contact rasant, le blocage par un obstacle, le cap du bond et la reprise d’une attaque après sauvegarde. [Tests de la rencontre](../../prototype/world-romulus-huggers.test.mjs)
