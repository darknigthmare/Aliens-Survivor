# 120 — Audit des oubliés sur TOUS les médias Alien (v0.90)

**30 novembre 2026** · Suite des [19 familles recensées dans le global v57](../../data/franchise/references/global-coverage-v57.json) et de la [bible KESTREL v89](119_KESTREL_ART_PRODUCTION.md). La **source de vérité documentaire** est `darknigthmare/alien_base`, et Survivor ne conserve que des miroirs vérifiés pour la recherche et la production. **Cette passe ne publie ni images ni gameplay supplémentaire.**

## Audit réellement effectué

| Indicateur | Valeur | Portée réelle |
| --- | ---: | --- |
| Fichiers archivés historiques dans `alien_base` | **175** | 97 JSON, 77 chapitres documentaires et un README |
| Registres JSON relus et empreintes vérifiées | **97/97** | SHA Git de chaque fichier correspondant au manifeste historique |
| Lignes principales des registres archivés | **4 935** | **Occurrences**, répétitions possibles entre fichiers, pas 4 935 espèces/persos |
| Clés de sources présentes dans les registres | **954** | Clés de référence, **pas** 954 auteurs ou preuves visuelles indépendantes |
| Entités canoniques/identités de la base commune existante | **652** | Historique, aucune promotion d'un skin ou d'une arme en caste |
| Familles de médias dont le statut reste « non exhaustif » | **19** | Films/séries, jeux, romans, comics, audiovisuel, plateau, jouets, etc. |
| **Nouveaux dossiers d'investigation détaillée** | **59** | Manquants fins, certains médias déjà indexés par titre |
| **Sous-tâches d'investigation prévues** | **472** | 8 contrôles par dossier, 0 tâche jouable automatiquement |
| Sprites 1:1 validés ou images d'art tiers réutilisables | **0** | Sans capture et droits suffisants, pas de certification |

Les [deux registres v0.90](../../data/franchise/references/) sont des **copies de blobs Git identiques à Alien_base** :

- [Audit du corpus archivistique (97 JSON)](../../data/franchise/references/all-media-corpus-audit-v90.json)
- [59 recherches nominatives, 19 catégories](../../data/franchise/references/all-media-specific-gaps-v90.json)

## Principaux oublis retrouvés

**Romans Titan 2025 — 16 profils.** [*Seventh Circle*](https://titanbooks.com/71734-alien-seventh-circle/) : Mae Hendricks, Jackals, Guelph Station, pathogen-dark. [*Perfect Organisms*](https://titanbooks.com/71030-alien-perfect-organisms/) : Cynthia Goodwin, Chariot, Roman Fade, New Providence, Corinth Bloch. [*Cult*](https://titanbooks.com/8789-alien-cult/) : Tyler Matterton, Serena, Alexandria Colony, Hume City et FBI Esoteric Crime Unit. **Un texte n'est pas un turnaround 1:1** ; toute forme proposée pour ces personnages doit rester une *adaptation artistique originale fondée sur le texte* et non une image « officielle ».

**Jeux de rôle Free League — 15 profils.** Les titres [Rapture Protocol](https://freeleaguepublishing.com/shop/alien-rpg-2/rapture-protocol/), [Evolved Core](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-evolved-edition-core-rules/) et [Operation Leading Edge](https://freeleaguepublishing.com/shop/alien-rpg-2/operation-leading-edge/) sont déjà dans la bible, mais leurs personnages pré-tirés, maps du Fidanza et de Jeremiah VI, tokens, objets et [20 figurines 28 mm Rapture](https://freeleaguepublishing.com/shop/alien-rpg-2/miniatures-set-rapture-protocol/) restent à individualiser. **Operation Leading Edge : précommande d'après l'éditeur**, aucun asset final non consulté ne sera inventé. Les figurines et règles ne sont pas un nouveau stade biologique.

**Marvel 2025–2026 — 5 dossiers.** *Alien: King Killer*, *The Friendliest Facehugger Infinity Comic*, *Alien vs. Captain America*, *Alien vs. X-Men* et une anthologie Alien/Predator/Planet of the Apes sont **déjà connus au niveau titre** de [l'index Marvel](https://www.marvel.com/comics/series). Les planches et numéros précis restent à dépouiller. Une illustration de crossover ne devient pas un modèle du film et **King Killer n'est pas une nouvelle caste Alien King par son titre**.

**Jeux, adaptations et curiosités — 23 dossiers.** [*Aliens vs. Pinball*](https://zenstudios.com/news/aliens-vs-pinball-launches-today/) : trois tables distinctes (**Aliens, Isolation, AVP**) et audio à traiter séparément. [*Operation: Aliens* Tiger](https://pexy.io/game/operation-aliens-tiger-handheld/) : écran LCD à segments fixes, pas des sprites CPS2. [*Fate of the Nostromo*](https://boardgamegeek.com/boardgame/332321/alien-fate-nostromo) : pièces/plateau/mission plutôt que nouvel univers visuel. [Kenner Hive Wars Acid Alien](https://www.2000collectabletoys.jp/product/16351) : jouet 1998, moule et emballage à comparer avant toute conversion. [Les trois drames audio Audible](https://www.audible.fr/series/Alien-The-Audible-Original-Dramas-Livres-Audio/B071DDRV7F) : descriptions/sons, pas de visage 3D authentifié.

**Retours sur les références déjà présentes.** Les deux builds *Aliens Unleashed* J2ME/BREW, la version Game Boy/Game Gear d'*Alien 3*, *A Comic Book Adventure*, la série *Alien: Earth*, les costumes de *Romulus*, les cartes, attractions et concepts annulés ont des registres historiques, mais les captures détaillées restent **non homologuées par support et version**. Le [manifeste](../../data/franchise/references/all-media-specific-gaps-v90.json) conserve explicitement les liens vers l'archive et l'état d'incertitude.

## Priorités de production et règles de fidélité

1. **Nom précis + continuité + édition + source officielle** avant la moindre image, un mauvais lien est éliminé, pas « compensé » par une figure d'un autre support.
2. **Comics / tabletop / produits** : séparer dessin original, figurine peinte, sprite de jeu, capture de film, prototype et édition. Les modèles ne sont pas interchangeables, même avec le même nom.
3. **Romans/audio** : écrire un portrait textuel fidèle puis créer éventuellement une illustration *originale*, sans inventer des angles officiellement vus.
4. **Jeux rétro / mobile / arcade** : comparer ROM, région, build, mode, écran, projectiles détachés et poses réelles. Des segments LCD ne sont pas des animations 16-bit.
5. **Gameplay** : les 59 éléments sont des **dossiers de recherche** ; aucun ne rejoint les listes de spawn, d'armes actives ou de personnages sélectionnables sans une étape de design et implémentation explicite.
6. **Droits et QA** : conserver les URL de provenance, valider les vues une à une, demander les droits nécessaires à la réutilisation d'images tierces avant publication.

## Fichiers et vérifications

```bash
python3 scripts/validate_all_media_v90.py
python3 scripts/build_production_workorders.py --csv > /tmp/alien-survivor-workorders.csv
```

La validation contrôle les SHA des deux miroirs, 59 dossiers, 19 familles, la non-livraison d'art et **472 nouvelles étapes** sans altérer les **125 tâches artistiques** ni les **20 rôles originaux déjà prototypés**. Le corpus entier est audité à travers le référentiel central ; les données ne prétendent pas que toutes les œuvres jamais publiées ont été lues, ni qu'une image ou un build rare a été personnellement inspecté.


## Correctifs de provenance vérifiés

La sortie commerciale de **Operation: Aliens** (Tiger LCD, modèle souvent daté de 1994) est **contestée** : l'existence d'un programme émulé et de l'appareil photographié n'est pas une preuve suffisante d'une commercialisation générale. La file d'audit porte explicitement `DISPUTED_SECONDARY_SOURCES`.

La publication Marvel **Alien, Predator & Planet of the Apes CGD 2026** est un recueil de récits séparés, non un crossover cinématographique unique. Le vaisseau du jeu de rôle *Rapture Protocol* est identifié par Free League comme **USS Fidanza**, et les vingt miniatures sont un produit indépendant. *Operation Leading Edge* demeure étiqueté précommande par l'éditeur à la date du relevé.
