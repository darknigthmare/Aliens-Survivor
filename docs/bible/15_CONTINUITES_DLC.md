# 15 — Plan de chapitres et extensions de l'univers Alien

**Version v1.42 (12 décembre 2026).** Le tableau de priorités ci-dessous date de la préparation. L'état réel de chaque œuvre dans le prototype v1.41 est donné plus bas. « Présent » ne signifie ni fidèle ni validé : silhouettes en partie procédurales, aucun playtest humain.

À l'origine : **catalogue de préparation**. Les personnages, créatures, lieux, équipements et événements doivent être suivis par **œuvre et version**, avec source primaire ou licenciée. Le jeu principal prend *Aliens* (1986) comme P0 ; le reste ne modifie pas son histoire.

| Corpus | Type de gameplay proposé | Priorité | Précaution |
| --- | --- | --- | --- |
| Alien (1979) | traque solitaire, ressources rares, corridors Nostromo | P1 | Big Chap ne doit pas devenir une horde classique |
| Aliens (1986) | survivor horde, Marines, Hadley's Hope et Reine | P0 | films et extensions non fusionnés |
| Alien 3 (1992) | poursuite Runner, fonderie, pièges de zone | P2 | Runner quadrupède spécifique |
| Alien Resurrection (1997) | confinement Auriga, zones inondées, Newborn | P2 | Newborn distinct |
| Prometheus (2012) | exploration, risques biologiques et contamination | P2 | ne pas transformer chaque créature en Xéno |
| Alien: Covenant (2017) | section pathogène et Neomorph, modules vaisseau | P2 | sources et morphologies distinctes |
| Alien: Romulus (2024) | station Remus/Romulus, opérations gravité et fuite | P2 | plans exacts à sourcer |
| Alien: Isolation | fuite, détecteur, Working Joe, menace unitaire | P2+ | adaptations de jeu spécifiques |
| Aliens: Fireteam Elite | défenses et castes de jeu étendues | P2+ | ne pas attribuer ces castes aux films |
| Aliens: Dark Descent | menaces tactiques et escouades | P2+ | source propre, compatibilité balance à revoir |
| Aliens: Colonial Marines | profils, matériel et ennemis de ce jeu | P2+ | designs distincts et variantes spécifiées |
| Aliens vs. Predator (films/jeux) | défis Archives non canoniques | P3 | crossover explicitement indiqué |
| Alien: Earth / courts / romans / comics | corpus documentaire priorisé | P3 | vérifier œuvre précise et disponibilité des droits |
| DLC Aliens: Tantalus Frontier | idées de systèmes inter-jeux, jamais contenu automatiquement transféré | recherche | docs, IDs, droits et moteur différents |
| Original KESTREL-9 | 10+20+20+20 créations du jeu | P3 | original, aucun statut canon implicite |

## État par œuvre dans le prototype v1.41

| Œuvre | Année de fiction | Présent dans le prototype | Manque |
| --- | ---: | --- | --- |
| *Alien* (1979) | 2122 | Survie Nostromo, expédition des ponts, incinérateur, aiguillon, adulte, Ash | Mode traque à un seul adulte ; personnage d'équipage |
| *Aliens* (1986) | 2179 | Survie, convoi, Infini, Chasse, Opération de la Reine, expédition et campagne de Hadley, 12 héros | Sulaco jouable ; Burke ; boss à phases hors Reine |
| *Alien 3* (1992) | 2179 | Survie Fiorina, expédition, Runner, commandos | Poursuite du Runner dans la fonderie ; détenus |
| *Alien Resurrection* (1997) | 2381 | Survie Auriga, expédition, Route de la Betty, Call, nageur | Horde propre au film dans l'Opération ; Newborn à phases |
| *Prometheus* (2012) | 2093 | Survie LV-223, expédition scientifique | Dangers du liquide noir en expédition |
| *Alien: Covenant* (2017) | 2104 | Survie Planète 4, expédition, Walter, David | Spores comme danger de terrain en expédition |
| *Alien: Romulus* (2024) | 2142 | Survie Renaissance, expédition, Rain, Andy, F44AA | Apesanteur ; cocon |
| *Alien: Isolation* (2014) | 2137 | Transit, expédition, 4 armes, 3 adversaires en Archives | Survie Sévastopol ; traque |
| *Aliens: Colonial Marines* (2013) | 2179 | 5 adversaires en Archives, M41A-E2 | Sources à ficher pour deux castes ; **cadre « Après » de Hadley décidé, non conçu** (BL-LORE-16) |
| *Aliens: Fireteam Elite* (2021) | 2202 (à vérifier) | 4 adversaires en Archives | Idem |
| *Aliens: Dark Descent* (2023) | 2198 (à vérifier) | Rien | Référence de design pour l'escouade et le stress, à déclarer |
| *Alien: Earth* (2025), AVP, romans, comics | — | Rien | Hors périmètre tant que les films ne sont pas stabilisés |
| KESTREL-9 (ORI) | — | 20 rôles en Archives | Campagne propre : P3 |

**Remarque.** Le moral, le stress, les blessures durables et la base de la campagne de Hadley ressemblent aux systèmes d'*Aliens: Dark Descent*. C'est un précédent de gameplay (EXT), pas une source de lore : aucun personnage, lieu ou événement de ce jeu n'est repris. La parenté doit être déclarée dans [26](26_SQUADS_COMPANIONS.md) (BL-LORE-12).

## Fiche à établir pour chaque œuvre

`work_id, release_version, title, year, edition, primary_source, scenes, characterRoster, enemyRoster, bossRoster, weapons, vehicles, ships, places, props, vfx, costumes, cut_content, licence, source_confidence`.

Le « content cut » doit figurer sous `cut_or_unreleased` **uniquement si sa source est vérifiable**, jamais sous les événements de l'œuvre sortie. Une figurine, une variante de jeu vidéo, une affiche promotionnelle et une séquence de film ne se substituent pas les unes aux autres.

## Ordre de production proposé

1. Verrouiller Aliens 1986 et un personnage/ennemi/mécanique 1:1 par audit.
2. Préparer Alien 1979 et Aliens 1986 en deux pipelines visuels séparés.
3. Ajouter Alien 3, Resurrection, Covenant, Romulus, puis romans/jeux/AVP par source.
4. Pour chaque œuvre, générer un delta d'identités vers Alien_base, sans écraser les 652 dossiers existants ni reclassifier les 1 679 liens.
5. Exploiter les skills d'agents de Tantalus et Yautja déjà disponibles dans le dépôt pour produire/contrôler les assets, sans prétendre transférer leur moteur ou leur statut de test.

