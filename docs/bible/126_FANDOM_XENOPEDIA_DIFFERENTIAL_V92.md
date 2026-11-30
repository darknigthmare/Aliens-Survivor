# 126 — Fandom / Xenopedia : oublis, alias et variantes de tous les médias (v0.92)

**30 novembre 2026.** [Audit central Alien_base](https://github.com/darknigthmare/alien_base/pull/49). Les catégories communautaires servent de **pistes de recherche**, jamais de preuve qu'un design est canonique ou peut être reproduit en sprite 1:1.

## Couverture recoupée

[Les 214 dossiers classés](../../data/franchise/references/fandom-audit-triage-v92.json) proviennent de 13 catégories Fandom et de pages de comparaison spécialisées. Ils ont été recoupés avec 652 entités déjà indexées dans `alien_base`, les 97 JSON historiques (175 fichiers archivés au total) et 16 registres additionnels récents.

| État après comparaison de noms | Entrées | Ce que cela signifie |
| --- | ---: | --- |
| Correspondance littérale dans la base centrale | 24 | Le nom est connu ; identité et édition restent à confirmer |
| Correspondance structurée dans une archive | 33 | Au moins un registre décrit un nom identique |
| Mention dans un texte libre uniquement | 13 | La mention seule ne crée pas une identité documentaire |
| Aucune correspondance exacte parmi les données parcourues | 144 | **Alias ou oublis possibles**, pas 144 espèces inédites |
| Total des pistes | **214** | Tous les designs demeurent non certifiés visuellement |

Le [registre de triage](../../data/franchise/references/fandom-audit-triage-v92.json) classe **11 urgences P0**, **26 P1**, **128 P2** et **49 P3**. Le [fichier de sources communautaires](../../data/franchise/references/fandom-media-taxonomy-seed-v92.json) conserve les 13 catégories et 224 mentions brutes avant déduplication.

## Priorités de références par support

| Média | Sujet à contrôler | Pièces et détails à séparer |
| --- | --- | --- |
| **Alien³ SNES** | [Dog Queen](https://avp.fandom.com/wiki/Dog_Queen) | Boss, silhouettes canines, acide et nuages, animations propres à la cartouche |
| **Aliens Konami 1990** | [Egg-shaped Alien](https://avp.fandom.com/wiki/Egg-shaped_Alien), [Starry-faced alien](https://avp.fandom.com/wiki/Starry-faced_alien), [Walled alien](https://avp.fandom.com/wiki/Walled_alien) | Organisme central distinct des satellites, des orbes, des tentacules et de l'acide ; région JP/World à distinguer |
| **Aliens: Dark Descent** | [Titan Xenomorph](https://avp.fandom.com/wiki/Titan_Xenomorph) | Boss hôte Ancient Citizen ; [concepts crédités](https://sergeykritskiy.artstation.com/projects/8bPm2n) à comparer au modèle livré |
| **AVP Capcom** | [Defender](https://avp.fandom.com/wiki/Defender), Arachnoid, Razor Claws | Ces trois noms ont des pistes structurées existantes ; ne pas recopier une sculpture de figurine pour des frames CPS2 |
| **Comics / RPG Queen Mother** | [Palatine](https://avp.fandom.com/wiki/Palatine), Queen Mother, gardes royaux | Individualiser les sources et corriger les alias avant d'ajouter une nouvelle caste |
| **Alien vs Predator PC** | [Xenoborg](https://avp.fandom.com/wiki/Xenoborg) | Cybernétique au combat et état décoratif/inerte selon l'édition ; déjà connu dans la base |
| **Mortal Kombat X** | [Symbiotic Xenomorph](https://avp.fandom.com/wiki/Symbiotic_Xenomorph) | Fin non canonique, personnage joué et hybride uniquement comme référence de crossover |

## Alien: Earth — pas sept nouvelles castes

Le [registre Maginot](../../data/franchise/references/alien-earth-maginot-entity-separation-v92.json) prépare des dossiers pour cinq spécimens liés au vaisseau et deux Drones Prodigy. Parmi les cinq pistes du Maginot, le Drone est un individu Xénomorphe ; le [Trypanohyncha Ocellus](https://avp.fandom.com/wiki/Trypanohyncha_Ocellus) est un parasite oculaire, la [Drosera Plumbicare](https://avp.fandom.com/wiki/Drosera_Plumbicare) une plante carnivore, et les pistes Fly/Tick concernent d'autres organismes. **Le tout demande vérification des épisodes** et aucune autre espèce ne doit être qualifiée de Xénomorphe par commodité.

## Armes, figurines, véhicules et continuités

Les catégories [armes d'Extinction](https://avp.fandom.com/wiki/Category%3AAliens_versus_Predator%3A_Extinction_weapons), [AVP 2010](https://avp.fandom.com/wiki/Category%3AAliens_vs._Predator_2010_weapons), [armes du film Alien](https://avp.fandom.com/wiki/Category%3AAlien_%28film%29_weapons) et [véhicules Alien RPG](https://avp.fandom.com/wiki/Category%3AAlien_RPG_vehicles) sont incluses. Une même dénomination ne garantit pas la même arme, le même modèle ni la même animation entre supports. Les variantes de moules et de peinture Kenner/NECA restent des produits physiques, non une nouvelle caste filmique.

## Ordres de contrôle, pas art livré

L'exporteur [`export_fandom_v92.py`](../../scripts/export_fandom_v92.py) produit **1 284 tâches de recherche conditionnelles** (214 pistes × 6 étapes). Il exige une identité exacte, une source primaire, une revue des alias et de la continuité, plusieurs vues authentifiées lorsque possibles, une liste de parties/attaques et la validation de droits. Il **ne produit aucun PNG**, ne modifie pas les **125 tâches historiques** et n'ajoute pas d'ennemi jouable automatiquement.

Validation : `python3 scripts/validate_fandom_v92.py`, puis `python3 scripts/export_fandom_v92.py --summary` et `--csv` pour exporter les tâches.

**État réel :** zéro nouvelle caste officielle confirmée par ce travail, zéro vue homologuée 1:1, zéro sprite et zéro droit d'art tiers acquis. Les noms manquants peuvent être des synonymes déjà documentés sous d'autres noms ou de simples créations communautaires.
