# 100 — Jeux Alien/AVP : audit v0.70 et sortie d’Aliens: Fireteam Elite 2

**Date de référence : 30 novembre 2026.** Suite des [98 — backlog jeux](98_GAMES_CASTES_WEAPONS_MULTIREF.md) et [99 — liens d'assets](99_GAME_ASSET_EVIDENCE.md).

## Bilan
Le [registre v0.70](../../data/franchise/references/games-release-assets-v70.json) rassemble **83 fiches d'analyse** pour **5 jeux**, **26 pages de sources identifiées** et **5 corrections de provenance**. 12 sont reliées explicitement aux identifiants v0.68/v0.69. Ce sont des **preuves textuelles d'identité et des ordres de recherche**, pas des modèles 3D, des textures, des sprites ni des vues certifiées.

| Jeu / famille | Fiches | Focus |
|---|---:|---|
| Aliens: Fireteam Elite 2 (2026) | 35 | Sortie, 9 ennemis du dossier IGN, équipements, classes, DLC, Patch #4 |
| Fireteam Elite (2021) | 11 | 8 armes Pathogen, attaques dissociées, faute 2B1 vs 2N1 |
| AVP2 Primal Hunt (2002) | 11 | Faune locale, 4 équipements et attaques Alien distinctes |
| AVP 2010 | 14 | Armement Marine/Predator, projectiles et déployables |
| Aliens: Dark Descent | 12 | Titan, Guardian humain et modèles de l’artiste Tamás Kerti |

**0 vue 1:1 certifiée, 0 sprite final, 0 droit acquis.** Les animations d’artistes, screenshots illustratifs, pages presse et previews ne valent pas « model-to-screen match » sans vérification du rendu exact.

## Correction majeure : Fireteam Elite 2 est un jeu sorti en 2026

[Communiqué officiel de lancement](https://www.daybreakgames.com/press/afe2/article/dbg-afe2-now-live) daté **25 août 2026** : commercialisation sur **PC, PlayStation 5 et Xbox Series X|S**. L’édition Premium 40e anniversaire contient les packs **Ripley Hive Exterminator** et **Herk’s Mondo Pest** ; le pack **Rain’s Jackson’s Star** est une offre distincte. Les apparences Ripley, Herk ou Rain sont des **costumes d'avatar**, pas les personnages des films automatiquement jouables, et les armes inspirées des films/comics ont des modèles de ce jeu qui restent à inspecter.

La sortie Nintendo Switch 2 annoncée initialement pour **29 septembre 2026** a été **reportée à début 2027**, comme le rapportent [IGN](https://tech.yahoo.com/gaming/articles/aliens-fireteam-elite-2s-nintendo-165523715.html) et [Nintendo Life](https://www.nintendolife.com/news/2026/09/aliens-fireteam-elite-2-switch-release-suffers-last-minute-delay). Le [communiqué Daybreak de novembre](https://www.daybreakgames.com/press/afe2/article/afe2-roadmap-2027) distingue correctement le port prévu de 2027 du jeu PC/PS/Xbox déjà lancé. **Ne jamais marquer une capture Switch 2 retail de 2026 comme vérifiée.**

### Bestiaire 2026 : 7 Xénomorphes nommés + 2 menaces synthétiques

L'article [IGN First du 12 mai 2026](https://tech.yahoo.com/articles/aliens-fireteam-elite-2-meet-160000731.html) présente **Crusher, Drone, Exploder, Harbinger, Siren, Striker et Warden** comme des ennemis organiques, ainsi que le **Bulwark** (automate quadrupède blindé) et les **Synths** (combattants à couvert). Il précise que la liste de neuf n'est **pas exhaustive**. Attention : le Bulwark n'est pas une nouvelle caste xénomorphe, et une capacité d'alarme de la Siren n'est pas une arme physique. Le [Xenomorph Showcase du studio](https://www.youtube.com/watch?v=Zsv6GCQLUvc) fournit une seconde piste de séquences animées, dont les minutages devront être prélevés.

Éléments atomiques à préparer pour l'**audit**, puis la production : Warden corps/attaque acide, Exploder corps/effet explosif, Siren silhouette/cri/renforts, Harbinger corps/attaque de capture, Striker bras de combat, Bulwark plaques de jambes et mécanismes, Synth armes et couvert. Les versions des autres jeux ou de 2021 ne garantissent **aucune correspondance de mesh**.

### Patch 4 du 24 novembre 2026 — cinq armes confirmées

Source primaire : [Daybreak — notes Patch 4](https://www.daybreakgames.com/press/afe2/article/afe2-112426-patchnotes).

| Arme | Obtention officielle | Pièces/animations à distinguer |
|---|---|---|
| **M41A3 Pulse Burst** | Mission 3.1 « Bomb Squad » | Rafale de quatre projectiles, chargeur et modèle 2026 |
| **N79 EVA Laser II** | Mission 6.1 « Reckoning » | Charge, chaleur, rayon/impact incendiaire |
| **Thunderbolt Mk.3 Autocannon** | Marauder rang 9 | Recul, gros obus, détonation et étincelles |
| **CMP-1 Compass Cryo Disperser** | Mission 5.1 « Canyon Crawlers » | Dépôt cryogénique, état de gel, tir et brouillard |
| **M240A2 Incinerator Unit** | Joueur rang 20 | Cône de feu et portée distincts de Type 99 |

Le document éditeur indique que **trois armes proviennent du premier Fireteam Elite et deux sont nouvelles**. Une arme qui conserve un nom proche n'a donc pas nécessairement le même modèle ni les mêmes effets. Les **649 HEL Mk.II, F44AA, M41A classique, Type 99, L56A3 et EVI-87** sont enregistrés comme autres armes figurant dans la modification d'équilibrage, **pas cinq nouveaux ajouts supplémentaires**.

## Fireteam Elite 2021 : correction de l'intégralité des huit armes Pathogen

Les [notes officielles 2022](https://www.aliensfireteamelite.com/en/releasenotes/) identifient **quatre armes obtenues en mission** : LEM StG24 Storm Rifle, Thunderbolt Mk.2, EDS-93 Zadak et U1A2 GL Conversion (récompense Intense+). L'armurerie propose **quatre autres** : 2B1 Vajra, 4C2 Astra, 6A Jaipur et 8A7 Dambulla.

**Correction de provenance rétroactive :** le [texte d'entretien officiel](https://www.aliensfireteamelite.com/en/community/pathogen-deep-dive-an-exhilarating-new-story/) appelle une fois l'arme « 2N1 Vajra » alors que les notes officielles et la [vidéo compilant les armes du jeu (32:23)](https://www.youtube.com/watch?v=BDPjPiGj9Xs) utilisent « **2B1 Vajra** ». L'identité `v69-fte21-011` conserve ses deux graphies et un seul modèle canonique candidat.

Pour la **Pathogen Queen** : segments de carapace détachables, weakpoint et grappes de tirs acides. Pour le **Pathogen Blight** : projectile destructible, explosion et flaque corrosive sont des éléments distincts. Pour le **6A Jaipur** : sabot principal et quatre sous-projectiles après fragmentation. Ces détails doivent devenir des tâches séparées dans les plans d'assets sans prétendre que les sprites existent.

## Primal Hunt 2002 : contenus propres à l'extension

[Critique contemporaine d'AvPGalaxy](https://www.avpgalaxy.net/games/avp2/primal-hunt-review/) et [inventaire des nouveautés](https://strategywiki.org/wiki/Aliens_versus_Predator_2%3A_Primal_Hunt/New_features) : Mutated Bull, Camouflage Creature et Ground Worm sont **faune indigène à LV-1201** et non castes de Xénomorphes. Les armes et accessoires supplémentaires comportent **Energy Flechette, doubles pistolets de Dunya, sentinelle déployable, Turret Gun et Motion Tracker 360°**. Attaques du Predalien (head-bite), possibilité de briser des panneaux pendant les phases Facehugger/Chestburster et autodéstruction MP Predator nécessitent des animations et objets autonomes.

## AVP 2010 : matériel film vs jeu

[Armes Marine](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/marine-weapons-equipment/) et [armes Predator](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/predator-weapons-equipment/) : VP78, ZX-76, M41A/2, M59/B, M260B, M42C, Wrist Blades, Throwing Spear, Smart Disc, Proximity Mines, Shoulder Cannon. Le [catalogue vidéo avec chapitres horodatés](https://www.youtube.com/watch?v=DcKeuJf8EVI) donne une piste pour **tir, animation de rechargement, disc aller/retour et projectiles**. Ne pas utiliser un M41A/2 de 2010 comme sprite 1:1 du M41A2 de 2021 ou d'un objet de film.

## Dark Descent 2023 : véritables références multi-vues de modèle et pièges

Portfolio de [Tamás Kerti](https://tomycurti.artstation.com/) et fiches individuelles [Drone](https://tomycurti.artstation.com/projects/aoqlJ0), [Reine](https://tomycurti.artstation.com/projects/49rKL1), [Titan](https://www.artstation.com/artwork/BXPZEz). L'artiste explique que plusieurs présentations de modèles/animations **ne sont ni des images de gameplay final ni des animations effectivement utilisées**. Comparer les maillages à la vidéo retail avant certification. Les [concepts Titan et Ancient Citizen](https://sergeykritskiy.artstation.com/projects/8bPm2n) documentent l'orientation artistique mais pas une silhouette définitive.

Le [Titan](https://www.gamepressure.com/aliens-dark-descent/final-boss/z410d87) est un boss spécifique de fin de jeu, distinct de la Reine. Les **Guardians de Darwin Era** sont des **humains munis d'Embryostasis**, pas les Xenomorph Guardians du jeu *Alien 3* Mega Drive. [Sources supplémentaires](https://www.avpgalaxy.net/games/aliens-dark-descent/enemies/).

## Procédure de fermeture d'une fiche (pas encore remplie)

1. Confirmer œuvre, version/patch, plateforme et **identité ou alias** sur une source explicitement propre à l'objet.
2. Consigner la photo ou capture **réellement inspectée**, avec URL, angle, contexte et date, plutôt que le lien vers une galerie de studio.
3. Associer face, dos, deux profils et poses action / effets ; détailler les lacunes. Une maquette d'artiste ou concept doit être distinguée du retail.
4. Préparer les exports atomiques : personnage/arme/queue/tourelle/projectile/chargeur/SFX-VFX. **Aucun fichier audiovisuel tiers téléchargé ni ajouté dans Git**.
5. Vérifier l'intégration à l'échelle du jeu puis, séparément, les droits de publication avant de déclarer `productionReady=true`.

Les ordres d'audit sont exportables par [script v0.70](../../scripts/build_game_reference_workorders_v70.py) en JSON et CSV à travers la CI. **La conformité 1:1 visuelle reste non validée pour toutes les nouvelles fiches.**
