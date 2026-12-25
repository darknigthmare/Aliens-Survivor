# 06 — Sources, continuités, provenance et fidélité

## Règle de vérité
Une **source primaire** sert à établir une apparence ou un événement visible. Un jeu, comics, guide licencié ou encyclopédie secondaire peut détailler l'univers étendu; il n'écrase pas la source film. Tout ajout conçu ici doit être étiqueté « adaptation » ou « original », pas attribué à un studio par défaut.

| Code | Œuvre / famille | Application envisagée | Priorité |
| --- | --- | --- | --- |
| F79 | Alien (1979) | Nostromo, équipage, adulte, stratégie d'évitement | P1 |
| F86 | Aliens (1986) | LV-426, Hadley's Hope, Colonial Marines, weapons, Reine | **P0** |
| F92 | Alien 3 (1992) | Fiorina 161, Runner, survie pénitentiaire | P2 |
| F97 | Alien Resurrection (1997) | Auriga/Betty, Newborn, laboratoire | P2 |
| P12 | Prometheus (2012) | vaisseau, archéologie, créatures spécifiques | P2 |
| C17 | Alien: Covenant (2017) | Covenant, créatures et équipage spécifiques | P2 |
| F24 | Alien: Romulus (2024) | station de recherche, survie, créatures spécifiques | P2 |
| G13 | Aliens: Colonial Marines (2013, jeu) | Castes (Lurker, Crusher, Boiler, Raven), M41A-E2, PMC Weyland-Yutani ; ennemis et arme du prototype v1.25 (Archives, sphère d'*Aliens*) | P2, Archives |
| G14 | Alien: Isolation (2014, jeu) | Sévastopol, Working Joes, détecteur Seegson ; contrat Transit de maintenance | P2, Archives |
| G21 | Aliens: Fireteam Elite (2021, jeu) | Précédents de gameplay (poste de soins, rôles) ; castes Prowler, Burster, Runner et Praetorian en ennemis du prototype v1.25 (silhouettes Canvas procédurales, aucun visuel repris) | Référence de design, Archives |
| EXT | Jeux, comics, romans et références secondaires licenciées | armures, créatures et variantes uniquement après vérification des droits et des sources | P2+ |
| ORI | créations originales lore-friendly | colonies inédites, personnel, boss et anomalies cohérentes ; campagne de Hadley, escouade, civils et interventions (v1.36–v1.41) | P2+ |

## Règle de mélange des continuités (v1.21)

- **Un chapitre = une continuité.** Le contrat Extraction d'un chapitre n'affiche que les héros, armes, ennemis et décors de sa source, plus les créations originales explicitement rattachées à ce chapitre.
- **Archives = simulation mixte.** Tout croisement (Rain à Hadley's Hope, Working Joe face à des Guerriers, rôles KESTREL dans le nid) y est autorisé, avec un bandeau « Simulation » à l'écran.
- **Écart constaté v1.20** : Extraction mélange Rain/F44AA (F24), Spitter (EXT), rôles KESTREL (ORI) et un synthétique de sécurité. À corriger (COH-09, [chapitre 153](153_AUDIT_COHERENCE_CONCEPT_V121.md)).
- **v1.25 (5 décembre 2026)** : l'univers d'*Aliens* (1986) admet aussi le manuel technique (EXT) et les jeux qui le prolongent (G13, G21) : c'est la **sphère F86**, permise en Extraction et dans les deux Survies d'*Aliens*. Chaque **Survie par film** n'admet que son film et les créations originales (ORI). Les Archives restent la seule simulation mixte. Détail : [chapitre 158](158_V125_FRANCHISE.md).
- Une **évolution d'arme**, une **capacité de héros** ou un **passif** est toujours ADAPTED_GAMEPLAY ou ORI_LORE_FRIENDLY, jamais VERIFIED_FILM.

## Chronologie de référence (v1.42)

Les dates servent à détecter les anachronismes, pas à écrire une histoire commune. Une date « à l'écran » est montrée ou dite dans l'œuvre ; les autres viennent de documents d'accompagnement et restent `UNVERIFIED` tant que la source n'est pas fichée.

| Année | Code | Lieu | Matériel humain de l'époque | Nature de la date |
| ---: | --- | --- | --- | --- |
| 2093 | P12 | LV-223 | Expédition scientifique privée, combinaisons, véhicules d'exploration | À l'écran |
| 2104 | C17 | Planète 4 | Équipage de colonisation et sa sécurité | À l'écran |
| 2122 | F79 | Nostromo, LV-426 | Équipage civil, lance-flammes de fortune, aucun militaire | Documents d'accompagnement |
| 2137 | G14 | Sévastopol | Personnel Seegson, outils, armes civiles | Jeu |
| 2142 | F24 | Station Renaissance | Fusil F44AA de la station, synthétique Andy | Documents d'accompagnement |
| 2179 | F86 | LV-426, Hadley's Hope | **Colonial Marines : M41A, M56, M240, M577, UD-4L, Power Loader** | Déduite des 57 ans de dérive de Ripley |
| 2179 | F92 | Fiorina 161 | Aucune arme sur place | Suite immédiate de F86 |
| 2381 | F97 | USM Auriga, Betty | Armée des Systèmes Unis, mercenaires | Environ 200 ans après F92 |

**Règle d'époque.** Le matériel des Colonial Marines appartient à 2179. Sa présence dans un lieu d'une autre époque (Nostromo, Sévastopol, Planète 4, LV-223, Auriga, Renaissance) est une **simulation** et doit être annoncée comme telle, au même titre qu'un mélange de continuités. Fiorina 161 partage l'année de F86 mais le film n'y montre aucune arme : un M577 sur le littoral est une création ORI.

## Éditions d'une même œuvre (v1.42)

Un élément vu seulement dans une édition porte le suffixe de cette édition dans sa fiche.

| Élément | Édition | Conséquence |
| --- | --- | --- |
| Sentinelles automatiques UA 571-C | *Aliens*, édition spéciale de 1991 | `F86-SE`. Absentes du montage de 1986. |
| Vie de la colonie avant l'infestation, famille Jorden, tracteur vers l'épave | *Aliens*, édition spéciale de 1991 | `F86-SE`. Source des lieux de vie de Hadley. |
| Équipage en cocon | *Alien*, version de 2003 | `F79-DC`. Incompatible avec la ponte de la Reine ([28](28_HIVE_ECOLOGY.md)). |
| Hôte bovin du Runner, tentative de capture | *Alien 3*, version de travail de 2003 | `F92-AC`. Le montage de salle montre un chien. |

## Provenance des noms (v1.42)

Le film montre l'objet ; le nom vient souvent d'ailleurs. La fiche sépare `source_visuelle` et `source_du_nom`.

| Nom employé | Objet montré par | Nom donné par |
| --- | --- | --- |
| M41A | F86 | F86 (dialogue) |
| M56, M240, M314, UA 571-C, M577, UD-4L « Cheyenne », armure M3 | F86 | Manuel technique des Colonial Marines (EXT) |
| Guerrier, Drone, Praetorian, Runner | F86, F79, jeux, F92 | Production, jouets et jeux (EXT) |
| Big Chap | F79 | Surnom de production (EXT) ; interdit dans un texte présenté comme le film |
| Protomorphe | C17 | Fans et produits dérivés (EXT) ; le film dit Xénomorphe |
| Offspring, Newborn | F24, F97 | Production |
| Chaîne et col d'Ilium, bar de Billy, casino de Tannen | — | Scénario de 1985 et jeu de rôle Free League (EXT) |
| LV-426 « Acheron » | F86 | F86 pour LV-426 ; « Acheron » vient du scénario et de l'univers étendu |

## Cadre des créations originales dans un lieu de film (v1.42)

Un scénario ORI situé dans un lieu de film déclare, dans son premier écran et dans sa fiche, **où il se place par rapport à l'œuvre**. Trois cadres sont admis :

1. **Marge** : avant ou après les événements montrés, sans les contredire.
2. **Variante** : même prémisse, autre déroulement. Le texte dit explicitement que l'œuvre raconte autre chose.
3. **Simulation** : exercice ou reconstitution, toutes époques permises.

**Hadley : décision du propriétaire (12 décembre 2026).** Trois cadres cohabitent selon la mission. *Le film* : les contrats de la sphère d'*Aliens* suivent le film. *Avant* : la campagne est une **marge** placée entre la perte de la colonie et l'arrivée de l'unité du film ; un événement déclenché à un terminal tue toute l'équipe et raccorde au film. L'équipe est un détachement de Marines ; son Cheyenne repart sans passager avant la fin, son APC et ses défenses sont détruits, l'outillage de la colonie reste. *Après* : une suite dans la période d'*Aliens: Colonial Marines* (G13). Détail et tensions restantes : [30](30_NARRATIVE_CAMPAIGN.md), [175 §3](175_AUDIT_LORE_CONCEPT_V141.md). Les expéditions hors de Hadley sont des **simulations**.

## Sources publiques de départ
- 20th Century Studios — Aliens : https://www.20thcenturystudios.com/movies/aliens
- 20th Century Studios — Alien: Romulus : https://www.20thcenturystudios.com/movies/alien-romulus
- Référence de genre indépendante — Vampire Survivors : https://store.steampowered.com/app/1794680/Vampire_Survivors/
- Dépôt adjacent du propriétaire — Aliens: Tantalus Frontier : https://github.com/darknigthmare/aliens-tantalus-frontier
- Dépôt adjacent du propriétaire — Yautja — La Longue Chasse : https://github.com/darknigthmare/yautja-la-longue-chasse

Les fiches officielles film établissent le cadre, **pas toutes les dimensions de costumes, armes, cartes ou animation**. Une fiche d'asset nécessite sa propre source image/plan, licite à consulter. Ne jamais déduire une dimension 1:1 à partir d'un synopsis.

## Échelle de vérification
- **VERIFIED_FILM** : image/plan/objet précis dans le média, concordance inspectée.
- **VERIFIED_LICENSED_EXT** : asset secondaire retrouvé, œuvre explicitement identifiée.
- **ADAPTED_GAMEPLAY** : résultat jouable compatible, mais fonctionnalité ajoutée au film.
- **ORI_LORE_FRIENDLY** : création du jeu, explicitement originale.
- **UNVERIFIED** : en attente d'une source primaire ou de la revue des droits.

## Matrice d'assignation référence — premiers exemples
| Objet | Cible | Ce qui doit être vérifié |
| --- | --- | --- |
| M41A | F86 | forme, gabarit, compartiments, tir et son recréé (non extrait) |
| M56 | F86 | harnais, canon et profil, usage à deux mains |
| Colonial Marine armor | F86 | variation réelle par individu, peinture, casque, éclairage |
| Alien Warrior | F86 | tête, dents, crête, membres, queue, démarche |
| Alien Queen | F86 | taille comparée, crête, membres secondaires, posture |
| Hadley's Hope | F86 | corridors/sas/nid, zones montrées vs reconstitutions |
| USS Sulaco | F86 | hangar, machineries, sas; ne pas inventer « plan officiel » |
| Motion tracker | F86 | forme de l'accessoire et logique d'alerte, adaptation HUD |

## Droits
Tout usage de médias protégés demande vérification des droits et de l'autorisation de diffusion. L'objectif de conformité visuelle ne constitue ni une permission de copier des textures/captures/sons, ni la preuve d'un accord des studios. Les assets utilisés en production doivent disposer de métadonnées de provenance et de licence; préférer des créations graphiques distinctes lorsqu'une distribution sans licence officielle est envisagée.
