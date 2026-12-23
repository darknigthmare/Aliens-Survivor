# 213 — Fidélité à la franchise : anatomies et armes V1.76

Statut : **DRAWN**, tracé par code, testé, vu en captures fixes ; revue artistique et essai en jeu à faire. Aucun appel payant, aucune image générée, aucun photogramme ni modèle copié. Les règles de jeu, les identifiants et les sauvegardes ne changent pas.

## Constat

Sur 94 créatures du registre, 17 n'avaient aucune image, ni Big Chap. En vue trois quarts, 33 autres n'ont que leur sprite vu de dessus, inutilisable sous cet angle. Le jeu dessinait alors un hexagone, un losange, un disque ou un xénomorphe unique, avec tubes dorsaux et queue pour tout le monde. Dans cette même vue, les armes hors dotation de base étaient un rectangle, et les 16 armes de la v1.25 n'étaient pas dessinées du tout.

## Ce qui change

- `prototype/silhouettes-v176.mjs` : 63 anatomies, en vue de dessus et debout en trois quarts (larves et facehuggers restent au sol), et 50 profils d'armes.
- **Un sprite existant garde toujours la priorité.** Ces tracés ne servent que lorsqu'il manque, charge encore ou échoue.
- Seize poses par espèce sont calculées une fois. Pour 180 corps, en rendu logiciel : 4,5 ms par image vu de dessus et 8 ms debout, contre 35 et 22 ms sans ce cache.

## Traits par espèce

« Source » : confirmé par une source secondaire consultée pour ce lot. « Mémoire » : à contrôler sur l'œuvre avant toute validation.

| Créature | Avant | Trait retenu | Appui |
|---|---|---|---|
| Big Chap (1979) | silhouette commune | dôme lisse, deux paires de tubes dorsaux, debout | dôme : source ; tubes : mémoire |
| Clones de l'Auriga (1997) | sprite de dessus seul | brun, dôme lisse, pattes digitigrades | dôme et pattes : source ; brun : mémoire |
| Reine clonée (1997) | hexagone violet | vert et brun, grande collerette, seconde paire de bras | couleur : source ; bras : mémoire |
| Embryon de 1979 | triangle | corps de ver, sans bras | source |
| Embryon de *Covenant* | triangle | membres déjà formés | mémoire |
| Jeune coureur (1992) | chevron | quatre pattes, pas de tubes dorsaux | mémoire |
| Ingénieur (2012) | pentagone | très grand, pâle, chauve, combinaison nervurée | mémoire |
| Deacon, Newborn (secours du sprite) | avec queue | sans queue | mémoire |
| Protomorphe (secours du sprite) | tubes dorsaux | sans tubes, membres fins | mémoire ; les sources consultées ne tranchent pas |
| Crusher (G13, G21, G23) | hexagone ou ovale | quadrupède bas, bouclier frontal ; crête bronze pour G13 et G23 | source |
| Rôdeur (G21) | vert | rougeâtre | source |
| Boiler (G13) | corps gonflé | carapace faible couverte de pustules d'acide | source |
| Facehuggers | trois disques | huit doigts, queue, poches latérales | mémoire |
| Rook (2024) | sprite de dessus seul | buste sans jambes, fluide blanc | mémoire |

Restent génériques, faute de source consultée : Titan, Lurker, Raven, et les tenues des humains hostiles. Leurs couleurs viennent du registre.

Sources consultées, toutes secondaires : [Monster Legacy, *Resurrection*](https://monsterlegacy.net/2015/08/07/starbeast-alien-resurrection/), [avpcentral, types de xénomorphes](https://www.avpcentral.com/xenomorph-types-and-subspecies), [avpcentral, Crusher](https://www.avpcentral.com/crusher-xenomorph), [Weyland-Yutani Wiki, Boiler](https://weyland.fandom.com/wiki/Xeno_Boiler), [TheGamer, Prowler](https://www.thegamer.com/the-prowler-xenomorph-is-the-best-thing-about-aliens-fireteam-elite/), [Inverse, biologie](https://inverse.com/article/13764-a-complete-guide-to-alien-xenomorph-biology). Lues par extraits de recherche, pas en entier.

## Armes

Chaque profil a au moins trois pièces et aucun n'est en double. Repères retenus, tous de mémoire : Ithaca 37 raccourci à garde-main en bois, aiguillon à deux électrodes, incinérateur du Nostromo à réservoir et veilleuse, matériel blanc du *Prometheus*, double canon de Johner, tubes lance-roquettes, bandes jaunes et noires du Power Loader. Les fusils des jeux récents ne diffèrent que par la longueur, la lunette, le chargeur et la couleur.

## Autorisation

Le propriétaire a déclaré le 23 décembre 2026 disposer des autorisations explicites sur la franchise. C'est sa déclaration : aucun document n'est versé au dépôt. L'avertissement « fan-game non affilié » du README reste donc en place.

## Écarts connus, non traités

- « Fidélité absolue » n'est pas atteinte : ces dessins sont stylisés, bien moins détaillés que les sprites peints, et la différence se voit quand les deux se côtoient.
- Le chargeur du M41A tient 30 coups dans le jeu, contre 99 dans la fiche connue de l'arme (mémoire) : équilibrage, à trancher par le propriétaire.
- Les créatures uniques en horde (Big Chap, Deacon) restent une convention assumée, voir LORE-11 au [chapitre 175](175_AUDIT_LORE_CONCEPT_V141.md).
- Sprites peints manquants : Big Chap et les 17 créatures sans image, puis 33 vues de trois quarts.
