# 177 — Code v1.42 : lore appliqué, campagne de rang 1, fin de campagne

**Statut :** codé et testé automatiquement, 12 décembre 2026. **Rien n'a été vu dans un navigateur, aucun playtest, aucun équilibrage mesuré.** Suite Node : 1 109 tests réussis sur 1 109 (1 066 avant). Les 57 validateurs passent. Les valeurs chiffrées ci-dessous sont provisoires.

## 1. Lot A — corrections de lore

| Ticket | État | Ce qui est fait | Ce qui manque |
| --- | --- | --- | --- |
| BL-LORE-01, 03 | Codé | `mission-frame.mjs` donne le cadre d'une mission : « Le film », « Avant le film », « Simulation ». Affiché à l'accueil, en expédition et à la console de déploiement | Test navigateur sur trois formats. Le Transit de Sévastopol n'a pas de cadre décidé |
| BL-LORE-02 | Codé | En campagne, les deux lieux de Hadley qui portaient le nom d'un personnage du film ont un nom neutre, à l'affichage seulement. Un test cherche seize noms du film dans les textes de la campagne | Textes de l'accueil et des pages HTML non balayés |
| BL-LORE-04 | Codé en partie | Le héros par défaut porte le libellé d'époque ([175 §4](175_AUDIT_LORE_CONCEPT_V141.md)). Le héros du film passe en tête de liste | Pas présélectionné ; pas de silhouette d'époque ; pas de héros de film pour le Nostromo |
| BL-LORE-05 | Codé | Ferro se débloque par « Survie : convoi APC ». Les profils qui l'ont la conservent | — |
| BL-LORE-06, 07 | Codé en partie | Les quatre synthétiques originaux ne sont plus en `film_seen`. Pistolet et mines alignés entre registre et code. Matraque déclarée G14 | Fusée éclairante encore EXT au registre et ORI dans le code : la corriger ferait refuser des sauvegardes. Statuts séparés pour Rook, Andy, David, Ash. Source du Drone |
| BL-LORE-10 | Non fait | — | Libellés et durées à l'écran et dans le code |
| BL-LORE-17 | Codé en partie | Un nouveau déploiement de Bishop reçoit la sentinelle au rang 3 | Une partie en cours garde son fusil. Aucune partie complète rejouée |
| BL-LORE-20 | Codé | Quatre héros jouables, registre `data/prototype-v142.json` | Partie complète par héros, équilibrage |

### Quatre héros (BL-LORE-20)

Seuls les noms viennent d'*Aliens* (1986). Passifs, capacités et conditions sont des règles originales du jeu (ORI). Aucun dessin propre : le dessin de Marine existant est réutilisé.

| Héros | Arme de départ | Passif | Capacité | Déblocage |
| --- | --- | --- | --- | --- |
| Carter Burke | Pistolet | +8 % d'XP | Repli calculé : 4 s, vitesse +40 %, −30 % de dégâts reçus | Niveau 30 |
| Spunkmeyer | Pistolet | Rechargement 12 % plus rapide | Cadence de soute : 6 s, armes 25 % plus rapides | Ouvrir 5 caisses en une partie |
| Wierzbowski | M41A | −10 % de dégâts reçus | Tir de barrage : 6 s, ennemis proches ralentis de 40 % | Survivre 15 min en Survie |
| Crowe | M41A | Rayon des explosions +10 % | Avant-garde : 5 s, +30 % de dégâts de près | Détruire 25 œufs en une partie |

À confirmer par le propriétaire : le pistolet de Burke et de Spunkmeyer est une attribution de jeu, le film ne les montrant pas armés (à vérifier par plan).

## 2. Lot B — campagne de rang 1 (BL-LORE-18)

Module `world-progression.mjs`. La horde, l'XP et les offres réutilisent le moteur de l'Expédition de survie (`world-horde.mjs`, `world-rewards.mjs`) ; rien n'est dupliqué.

| Sujet | Décision du propriétaire | Réalisation |
| --- | --- | --- |
| Tir | Manuel et automatique | Tir manuel conservé ; tir automatique à pied ajouté |
| Intensité de la horde | Selon la difficulté, et croissante sur la campagne | Table par difficulté, montée linéaire de la sortie 1 à la sortie 10 |
| Progression | Étalée sur dix sorties | Courbe propre à la campagne, environ 10 000 XP pour 25 rangs |
| Élites, coffres, évolutions | Dès maintenant | Actifs en campagne ; élite toutes les trois minutes |
| Mort du joueur | Au choix au lancement | « Normale » ou « mort définitive », stocké dans la sauvegarde, non modifiable ensuite |

| Difficulté | Plafond d'ennemis, sortie 1 → 10 | Cadence, sortie 1 → 10 |
| --- | --- | --- |
| Recrue | 30 → 60 | ×0,4 → ×0,7 |
| Colonial Marine | 40 → 80 | ×0,5 → ×0,85 |
| Vétéran | 50 → 95 | ×0,6 → ×0,95 |
| Cauchemar | 60 → 110 | ×0,7 → ×1 |

Autres points :

- L'XP se gagne à l'élimination ; il n'y a pas d'orbe à ramasser.
- Niveau, rangs, évolutions et éliminations passent d'une sortie à la suivante. L'horloge de horde repart de zéro à chaque sortie.
- Une sauvegarde ancienne se charge au niveau 1, en campagne normale, difficulté Colonial Marine.
- Ordre d'escouade contextuel sur la touche X du clavier. Pas de bouton manette ni tactile.
- **Power Loader : décidé, à recoder (BL-LORE-24).** Le code actuel laisse le tir automatique continuer aux commandes de l'engin. Le propriétaire a retenu autre chose : le Power Loader se bat avec ses propres attaques, le pilote ne tire pas, l'escouade continue de tirer autour.

## 3. Lot C — fin de campagne (BL-LORE-15)

Module `world-ending.mjs`.

| Sujet | État | Détail |
| --- | --- | --- |
| Terminal de fin | Codé | Salle des Opérations de la base. Invisible tant que rien n'est débloqué. Deux temps : armer, puis confirmer. Jamais automatique |
| Déblocage : dixième sortie accomplie | Codé | — |
| Déblocage : un seul membre valide | Codé | Le chef compte pour un |
| Déblocage : générateur principal détruit | Codé | Voir §5, BL-LORE-25 et 28 |
| Déblocage : alerte maximale | Codé | Voir §5, BL-LORE-26 |
| Effet | Codé dans la sauvegarde | Campagne close ; sort du matériel inscrit ([175 §3](175_AUDIT_LORE_CONCEPT_V141.md)). La scène derrière le panneau montre encore l'APC et l'escouade |
| Bilans intermédiaires | Codé | Les quatre dénouements ne ferment plus la campagne. Textes réécrits en rapport de sortie : ce qui est tenu pour un temps, sans évacuation annoncée (`INTERIM_TEXTS`). Un message radio de la dixième sortie parle encore de familles rejoignant la piste : à reprendre |
| Bilan final | Codé | Texte original, sans nom de personnage du film |
| Après la dixième sortie | Codé | Sorties libres sans fin : voir §5, BL-LORE-27, 29 et 31 |

Une campagne se ferme donc par deux voies : le terminal, ou la mort définitive. Dans les deux cas elle ne repart plus et son bilan reste consultable, jusqu'à ce qu'une nouvelle campagne l'écrase.

## 4. Risques pour les sauvegardes

- Une sauvegarde écrite par cette version est refusée par une version antérieure du code.
- Une sauvegarde de campagne ancienne en cours de sortie voit la horde démarrer dès le chargement.
- « Nouvelle campagne » écrase une campagne close, bilan compris.

## 5. Décisions du 12 décembre, codées

Toutes ces mécaniques sont des créations du jeu (ORI). Toutes les valeurs sont provisoires : aucune n'a été réglée en jeu.

| Ticket | Décision | Module | Ce qui est codé |
| --- | --- | --- | --- |
| BL-LORE-24 | Power Loader : attaques propres à l'engin, sans tir du pilote ; l'escouade tire autour | `world-loader-combat.mjs` | Frappe des pinces : toutes les 0,7 s, portée 3,4 m, demi-plan avant, 60 points de dégâts à chaque contact de l'arc. Automatique dès qu'un contact est dans l'arc ; la touche de tir frappe aussi à vide |
| BL-LORE-30 | Les améliorations de niveau s'appliquent à la frappe | `world-loader-combat.mjs` | Dégâts, cadence et portée de la frappe suivent les mêmes rangs que le tir à pied, dans la même proportion (+25 % de dégâts, −12 % d'intervalle, +13 % de portée par rang) |
| BL-LORE-25 | Générateur principal : objet fixe, points de vie persistants, réparable ; détruit, il débloque le terminal | `world-generator.mjs` | Un seul générateur, près de la plateforme. 600 points de vie, reportés d'une sortie à l'autre. Réparation à pied : 2 unités de stock pour 150 points. Destruction définitive |
| BL-LORE-28 | Le générateur est une cible de la horde et un obstacle | `world-generator.mjs`, `world-horde.mjs` | Un contact de horde sur quatre, à moins de 40 m du générateur, marche sur lui au lieu du Marine. Dégâts par seconde au contact : 2 (guerrier), 1 (facehugger), 6 (élite). Ni les contacts ni les personnages à pied ne le traversent |
| BL-LORE-32 | Un véhicule qui percute le générateur s'arrête et l'abîme | `world-generator.mjs`, `world-engine.mjs` | Au sol, un véhicule qui s'approche est arrêté au contact. Au-dessus de 1 m/s, le choc retire 8 points de vie par m/s. L'engin peut toujours repartir en arrière |
| BL-LORE-26 | Niveau d'alerte de campagne : bruit et pertes | `world-alert.mjs` | De 0 à 100. +1 par 20 s de bruit fort (15 au plus par sortie), +8 par équipier perdu, −5 après une sortie réussie. À 100, il débloque le terminal |
| BL-LORE-27 | Sorties libres sans fin après la dixième sortie | `world-freeplay.mjs` | Bouton au bilan de la dixième sortie. Chaque sortie libre accomplie ajoute 5 contacts au plafond (110 au plus) et 0,05 à la cadence (×2 au plus). Une sortie perdue se rejoue au même rang |
| BL-LORE-31 | Temps minimal en sortie libre | `world-freeplay.mjs` | L'extraction s'ouvre après 2 min à la première sortie libre, 15 s de plus à chaque sortie suivante, 5 min au plus. Le compte à rebours s'affiche à côté du titre de la sortie |
| BL-LORE-29 | Au-delà du plafond : ennemis plus forts et élites plus fréquentes, en alternance | `world-freeplay.mjs`, `world-horde.mjs` | Une sortie sur deux : +8 % de points de vie et de dégâts pour tous les contacts. L'autre : 10 s de moins entre deux élites, jusqu'à une élite par minute ; ensuite seule la robustesse monte. Arrêt de la montée au rang 120 |

Limites connues de ces lots :

- Un véhicule en vol passe au-dessus du générateur.
- Les contacts de la meute (hors horde) ne visent pas le générateur et ne savent pas le contourner proprement.
- Les sorties libres n'entrent pas dans le journal des sorties. Le terminal n'est pas accessible après une sortie libre perdue.
- L'ordre contextuel (touche X) n'a ni bouton tactile ni touche de manette.
- Aucune de ces règles n'a été vue dans un navigateur.

## 6. Reste à faire

1. Voir chaque écran dans un navigateur : cadres, écran de lancement, panneau de choix, jauge d'XP, terminal, bilan final.
2. Régler en jeu les valeurs du générateur, de l'alerte, de la frappe du Power Loader et des sorties libres.
3. Reprendre le message radio de la dixième sortie qui annonce encore un départ des familles.
4. Rejouer une partie complète pour Bishop et pour chacun des quatre héros.
5. Équilibrer les dix sorties aux quatre difficultés.
6. Trancher la source de la fusée éclairante avec une migration de sauvegarde.
