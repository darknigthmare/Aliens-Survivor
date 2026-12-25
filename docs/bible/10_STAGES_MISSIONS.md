# 10 — Architecture des niveaux, missions et échelles

**Version v1.42 (12 décembre 2026).** Les principes et dimensions ci-dessous restent des cibles de conception. L'état réel du prototype v1.41 est en fin de chapitre.

**Principe ferme : chaque carte est un lieu crédible, pas une arène carrée repeinte.** Topographie jouable = salles de tailles différentes, corridors, portes fonctionnelles et connexions physiques, cohérentes avec bâtiment, vaisseau ou installation. Statut des plans film : **NON VÉRIFIÉ** tant qu'un dossier de plans réels n'est pas constitué.

## Dimensions de conception (hypothèses de gameplay)

La grille proposée utilise le mètre de simulation, **pas une dimension canonique prouvée** :
- petite chambre / office : **8×10 à 16×20 m**, plusieurs répétitions possibles avec identité de décor ;
- infirmerie / salle de contrôle : **18×24 à 32×36 m** ;
- restaurant, salle commune, cargaison : **35×40 à 65×70 m** ;
- hangar/processer : **70×80 à 150×160 m**, plusieurs niveaux visuels et zones de gameplay ;
- couloirs : largeur **4–10 m** selon zone, élargissement aux intersections et obstacles physiques ;
- extérieurs : secteurs modulaires **150×150 m et plus**, reliés à des sas, sans vide infini.

Ces nombres seront ajustés à la hauteur du personnage, à la largeur des véhicules, à la portée des armes et à la visibilité des 500 adversaires. Ne jamais réduire un hangar par souci de confort sans décision de design explicitée.

## Graphe de circulation

Modèle `Room {id,bounds,category,doors,obstacles,spawnSockets,verticalLayers}`, `Door {from,to,width,clearance,lockState,interactable,evacuationRule}` et `Corridor {polyline,width,hazardSlots}`.
Règles : un composant connexe du point de départ à extraction, une route sans porte définitivement verrouillable, aucune source de spawn à l'intérieur du safe corridor immédiat, au moins une dérivation accessible pour contournement d'un danger non bloquant. Sauvegarder les états des portes et parcours.

### Exemple P0 : Hadley's Hope — intérieur (reconstitution, non plan officiel)

```text
Parking/entrée ── SAS A ── Corridor central ── Operations ── Tour de contrôle
                          │               │
                          ├── Infirmerie ─┤
                          ├── 3 chambres ─┤
                          └── Atelier ─── SAS B ── Galerie technique ── Extraction
```
Le parking et Operations sont des **grands volumes** ; les chambres sont **trois pièces réelles** ; les passages sont des corridors testables, non des téléporteurs. Les pièces comportent des points d'arrivée, portes, couvertures, éclairage, props, collisions, son et conduits documentés.

## Missions et écarts canoniques

| Chapitre | Stage | Spécificité et objectif | Contrainte |
| --- | --- | --- | --- |
| F86 | hadleys_hope_exterior | périmètre, tempête, route APC, défense du sas | échelle extérieure |
| F86 | hadleys_hope_interior | rétablir l'énergie, protéger et évacuer | multi-salles / couloirs |
| F86 | atmospheric_processor | allées industrielles, tension du feu | voies d'évacuation réelles |
| F86 | queen_hive_lv426 | zone de résine, œufs, poursuite Reine | boss grande emprise |
| F86 | sulaco_hangar | hangar, obstacles mécaniques | séquence et période documentées |
| F79 | nostromo_corridors | tension et fuite, peu d'ennemis | pas de « horde de 100 Big Chap » en mode cinéma |
| F92 | fiorina_foundry | poursuite, portes/chaînes/forge | topologie fonctionnelle |
| F97 | auriga_labs | confinement, eau, laboratoires | continuité établie |
| C17 | covenant_interior | module pathogène distinct | Neomorph séparé |
| F24 | romulus_station | secteur spatial, gravité/airlock | physique locale de mission |
| ORI | original_outpost | prototype neutre d'essai | désigné comme original |

Le mode « Archive » autorise des défis croisés **explicitement non canoniques** ; la campagne cinéma respecte les acteurs/lieux/rencontres et substitue la fuite aux grands massacres incohérents.

## Fabrication des cartes

1. Plan de référence/licence + périmètre visible ; marquer les espaces inventés.
2. Blocage des volumes et connexions ; carte de navmesh et clearance pour Reine/porte.
3. Découpage `backdrop, floor, wall, overhead_occlusion, prop, collision, interactable, spawn_socket, lighting, sound_zone`.
4. Positionnement des points de missions et de la sortie ; pathfinding hors écran déterministe.
5. Script de directeur de vagues par zone ; évènements de porte/alarme/radar ; variantes de difficulté bornées.
6. Vertical slice : un couloir, une grande salle et trois petites pièces réelles, entrée/sortie, sans simple décor plat.
7. QA : chemin A* ou équivalent, navmesh, largeur de silhouette, aucune porte douce bloquée, sortie et sauvegarde reprise.

## Extension originale

Les **20 cartes inédites** (station KESTREL-9, lune non nommée) et leurs boss locaux sont définies dans [data/original-expansion.json](../../data/original-expansion.json) et [13_EXTENSION_ORIGINALE.md](13_EXTENSION_ORIGINALE.md). Aucune ne prétend être une carte de film officielle.


## État réel du prototype v1.41

Sources : `world-hadley.mjs`, `world-sites.mjs`, `world-prometheus.mjs`, `world-auriga.mjs`, `world-renaissance.mjs`, `core.mjs:97-114`, `dossier-sheets.mjs:42-55`. Les cartes sont des **reconstitutions jouables**, jamais des plans officiels.

### Mondes d'expédition

| Monde | Source | Zones | Lieux principaux | Véhicules | Cadre |
| --- | --- | ---: | --- | --- | --- |
| Hadley's Hope, LV-426 | F86, F86-SE, scénario de 1985, jeu de rôle Free League (EXT) | 17 | Surface de 4 000 × 3 100 m, blocs A à E, Opérations, Medlab, processeur, ruche, Derelict | M577, UD-4L, Power Loader | Trois cadres selon la mission : le film, avant (campagne), après (à concevoir) |
| Hadley's Hope · Expédition de survie | F86 + mécanique ORI | 17 | Mêmes lieux, horde continue | Idem | Rang 1 |
| Fiorina 161 | F92 | 4 | Littoral et épave de la capsule, cour, infirmerie, fonderie | M577 (ORI) | Simulation |
| Planète 4 | C17 | 4 | Vallée, cité des Ingénieurs, laboratoire de David, épave | UD-4L (ORI) | Simulation |
| USCSS Nostromo | F79 | 4 | Ponts A, B et C, navette | Aucun | Simulation tant que le personnage est un Marine (LORE-03) |
| Sévastopol | G14 | 3 | Transit, hôpital, usine de synthétiques | Aucun | Idem |
| LV-223 | P12 | 4 | Sas, vallée, galerie, chambre des ampoules | Aucun | Équipe scientifique de 2093, non armée |
| USM Auriga | F97 | 6 | Laboratoire, détention, cuisines inondées, Betty | Aucun | Technicien non armé |
| Station Renaissance | F24 | 3 | Dépôt, jonction, monte-charge | Aucun | Rain non armée, Andy à la radio |

### Contrats de combat

| Contrat | Lieu | Règle de continuité | Durée codée | Fin |
| --- | --- | --- | --- | --- |
| Survie | Hadley, secteur modulaire | Sphère d'*Aliens* | 30 min, élite à 24:00, extraction à 25:00 | Extraction |
| Survie : convoi APC | Hadley | Idem | 40 min | Extraction |
| Infini | Hadley | Idem | Cycles de 30 min | Retrait ou mort |
| Extraction (banc d'essai) | Hadley | Idem | 6 min | Extraction |
| Six Survies de film | Nostromo, Fiorina, Auriga, LV-223, Planète 4, Renaissance | Film + ORI | 30 min | Élite finale puis extraction |
| Chasse : Reine de LV-426 | Chambre de la Reine | Sphère d'*Aliens* | 8 à 15 min | Reine abattue et fuite |
| Opération : Chambre de la Reine | Processeur | Aucun filtre, M41A imposé | 12 min de descente puis Reine | Fuite par le monte-charge |
| Opération : Route de la Betty | Auriga | Aucun filtre, M41A imposé, horde de 1986 | 11 min de maintiens | Rampe de la Betty ; **simulation** (LORE-06) |
| Archives | Site ORI | Aucun filtre | 6 min, 2 caisses | Simulation annoncée |
| Transit de maintenance | Sévastopol | Aucun filtre, matraque imposée | Non chronométré | Quai |
| Cinq exercices | Hangar | Arme imposée | Moins de 3 min | Tutoriel |

### Écarts d'échelle assumés

- **Derelict.** Le film le place au-delà d'une chaîne de montagnes, à une distance non donnée. La carte le rend accessible par une route secondaire : compression de gameplay, pas une distance canonique.
- **Processeur.** Le repère du processeur est à 2 000 m du bloc B, d'après le scénario de 1985 (EXT), non d'après une mesure à l'écran.
- **Blocs, bar et casino.** La disposition suit la carte du jeu de rôle Free League (EXT). Le film n'en montre qu'une partie.
- **Sulaco.** Le hangar sert aux exercices. Aucun plan de pont n'est présenté comme officiel.

### Règle par site

Un site hors de 2179 ne reçoit de matériel des Colonial Marines que sous bandeau « Simulation » ([06](06_CANON.md)). Fiorina 161 n'a ni arme ni civil libre dans le film ; Planète 4 n'a aucun habitant humain. Tout PNJ ajouté y est ORI et déclaré comme tel.
