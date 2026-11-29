# 10 — Architecture des niveaux, missions et échelles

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

