# 121 — Audit exhaustif par intitulé de média et édition (v0.91)

**30 novembre 2026.** Ce chapitre complète la [passe v0.90](120_ALL_MEDIA_OMISSIONS_V90.md) après examen du corpus de 97 registres JSON issus de `alien_base`.

## Matrice de couverture

Le [manifeste](../../data/franchise/references/all-media-work-label-matrix-v91.json) et les six lots `audit-v91/work-label-shard-01…06.json` regroupent **333 intitulés historiques distincts** et **21 autres issus des nouvelles recherches v0.90**, soit **354 étiquettes d'œuvres, versions, plateformes, codes ou contextes**. Ces intitulés ne sont **pas 354 œuvres indépendantes** : des abréviations, alias et plateformes peuvent désigner le même jeu ou média.

Chaque ligne exige dix contrôles documentaires : édition et source ; personnages/PNJ ; Xénomorphes et cycles biologiques ; autres factions/ennemis ; armement et projectiles ; environnements/vaisseaux/planètes ; props et pièges ; cosmétiques/DLC/portages/cut content ; attaques/animations/VFX/SFX/vues ; preuves directes et droits.

| Comptage | État |
| --- | ---: |
| Étiquettes de travail distinctes | **354** |
| Axes conditionnels par étiquette | **10** |
| **Cases de recherche ouvertes** | **3 540** |
| Vérifications spécifiques RPG 2025–2026 | **31** |
| **Sous-tâches exportables au total** | **3 571** |
| Sprites approuvés | **0** |
| Nouvelles castes biologiques confirmées | **0** |

Les 59 pistes v0.90 sont rattachées exactement une fois aux libellés correspondants. Aucune case `UNASSESSED` n'est promue en asset terminé simplement par l'existence d'une entrée dans le registre.

## Focalisation supplémentaire : suppléments du RPG Alien

Le [registre RPG Evolved v0.91](../../data/franchise/references/rpg-evolved-edition-release-gates-v91.json) détaille les produits et modules. Le catalogue [Free League](https://freeleaguepublishing.com/shop/alien-rpg-2/) présente encore plusieurs **précommandes Q4 2026** au moment du relevé. Ne jamais annoncer une sortie certaine sans preuve d'expédition ou de release.

- **Operation Leading Edge** : cinq Marines prétirés, deux plans recto-verso, agenda/PNJ et tokens.
- **Chariot of the Angels Evolved** : quatre ponts du *USCSS Cronus* et cinq personnages à répertorier séparément de la version antérieure.
- **Building Better Worlds Evolved** : **36 mondes**, **7 expéditions**, **2 archétypes** et un catalogue de créatures. Le nombre d'espèces distinctes, leurs noms et leurs modèles ne peuvent être déduits d'un descriptif commercial.
- **Colonial Marines Operations Manual Evolved** : **6 missions** et inventaire d'armement/véhicules, pas nécessairement les versions de l'équipement filmique de 1986.
- **Miniatures Operation Leading Edge** : famille de sculptures distincte des cartes et modèles de cinéma.
- **Foundry Evolved Core Rules** : **61 acteurs, 274 items, 8 scènes et 102 tables** ; ces tailles informatiques ne sont pas un bestiaire de 61 nouvelles espèces.
- **Foundry Starter Set** : **12 acteurs, 34 items et 7 scènes** à recouper individuellement.
- **Rapture Protocol** : cartes du *USS Fidanza* et de Jeremiah VI, différentes des miniatures et du module virtuel.

## Export opérationnel et limites

L'[exporteur](../../scripts/export_all_media_workorders_v91.py) transforme chaque axe en une **sous-tâche de recherche**, sans modifier les **125 tâches artistiques du roster**, ni les 472 travaux documentaires v0.90, ni les sprites existants. La validation des huit fichiers identiques à `alien_base` est effectuée par [le contrôleur](../../scripts/validate_all_media_v91.py).

```bash
python3 scripts/validate_all_media_v91.py
python3 scripts/export_all_media_workorders_v91.py --summary
python3 scripts/export_all_media_workorders_v91.py --csv > /tmp/alien-media-v91.csv
```

**La fidélité 1:1 n'est pas encore acquise.** Pour chaque média, elle exige un plan/objet authentifié dans la bonne version, plusieurs vues quand elles existent, une découpe précise des pièces et une vérification des droits. Les œuvres purement textuelles ou audio ne disposent pas automatiquement d'un modèle officiel à 360°. Les figurines, DLC et variantes régionales ne deviennent pas des castes biologiques universelles.
