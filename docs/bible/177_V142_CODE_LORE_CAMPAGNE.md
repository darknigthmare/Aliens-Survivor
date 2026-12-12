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
| Déblocage : générateur principal détruit | **Non codé** | Aucun générateur de base n'existe : les générateurs actuels sont des défenses posées, recréées à chaque sortie |
| Déblocage : alerte maximale | **Non codé** | Aucun niveau d'alerte de campagne n'existe |
| Effet | Codé dans la sauvegarde | Campagne close ; sort du matériel inscrit ([175 §3](175_AUDIT_LORE_CONCEPT_V141.md)). La scène derrière le panneau montre encore l'APC et l'escouade |
| Bilans intermédiaires | Codé en partie | Les quatre dénouements changent de titre et ne ferment plus la campagne. Leurs textes parlent encore de familles évacuées : à réécrire |
| Bilan final | Codé | Texte original, sans nom de personnage du film |
| Après la dixième sortie | Non conçu | Ni onzième sortie ni rejeu : « continuer » se limite à choisir le moment du déclenchement |

Une campagne se ferme donc par deux voies : le terminal, ou la mort définitive. Dans les deux cas elle ne repart plus et son bilan reste consultable, jusqu'à ce qu'une nouvelle campagne l'écrase.

## 4. Risques pour les sauvegardes

- Une sauvegarde écrite par cette version est refusée par une version antérieure du code.
- Une sauvegarde de campagne ancienne en cours de sortie voit la horde démarrer dès le chargement.
- « Nouvelle campagne » écrase une campagne close, bilan compris.

## 5. Décisions du 12 décembre, à coder

| Ticket | Décision | État |
| --- | --- | --- |
| BL-LORE-24 | Power Loader : attaques propres à l'engin, sans tir du pilote ; l'escouade tire autour | À faire |
| BL-LORE-25 | Générateur principal : objet fixe de la base, points de vie persistants, attaqué par les ennemis, réparable ; détruit, il débloque le terminal | À faire |
| BL-LORE-26 | Niveau d'alerte de campagne : monte avec le bruit et les pertes, baisse un peu après une sortie réussie, persiste ; au maximum, il débloque le terminal | À faire |
| BL-LORE-27 | Sorties libres sans fin après la dixième sortie, de plus en plus dures | À faire |

## 6. Reste à faire

1. Voir chaque écran dans un navigateur : cadres, écran de lancement, panneau de choix, jauge d'XP, terminal, bilan final.
2. Créer un générateur principal de base et un niveau d'alerte de campagne, puis brancher les deux conditions.
3. Réécrire les textes des quatre bilans.
4. Rejouer une partie complète pour Bishop et pour chacun des quatre héros.
5. Équilibrer les dix sorties aux quatre difficultés.
6. Trancher la source de la fusée éclairante avec une migration de sauvegarde.
