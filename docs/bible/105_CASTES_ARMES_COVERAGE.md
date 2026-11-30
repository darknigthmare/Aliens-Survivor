# 105 — CASTES ET ARMES : couverture intégrale des registres et recherches précises (v0.75)

Date : **30 novembre 2026**. Cette passe reprend les chapitres [96 (films)](96_FILM_MULTIVIEW_AUDIT.md), [97 (armes des films)](97_CASTES_ARMES_REFERENCES.md) et [98–104 (jeux)](104_GAMES_SOURCE_ATTRIBUTION_QA.md).

## Ce qui change réellement

**1. Fermeture de huit fiches biologiques sans source documentaire.** [Registre bioforms](../../data/franchise/references/bioforms.json) : 26 entrées historiques, dont **8 étaient entièrement sans lien** (Praetorian FTE, Crusher FTE, Reine FTE, Facehugger Rogue Incursion, Praetorian Dark Descent, Brute Pathogen, Scorpion et Snake Kenner/NECA). Les 26 fiches ont maintenant **52 liens documentaires supplémentaires**, tous `productionAllowed: false` et **sans vue certifiée**. Leurs photos héritées sont conservées et non promues automatiquement comme preuves 1:1.

**2. Arsenal principal** : [arsenal-master](../../data/franchise/references/arsenal-master.json) contient 200 fiches. **32 armes ont été enrichies** avec 34 nouvelles références documentaires, parmi lesquelles des objets de cinéma conservés, des noms présents dans les notes de version officielles et des armes Pathogen. L'audit trouve encore **161 entrées avec une seule source externe identifiable**, **8 sans source externe indépendante du projet**, et des cas de modèle ambigu à corriger.

**3. Armes proposées** : [weapon-research](../../data/franchise/references/weapon-research.json) compte 129 fiches, **11 enrichies** avec 9 nouveaux liens externes distincts des liens existants. **120 restent avec une seule source externe**. Les autres sont mieux documentées mais ne possèdent pas encore de vues approuvées.

**4. Armes du prototype** : les [12 profils de jeu](../../data/weapons.json) ont été audités : **9 profils possèdent maintenant des liens documentaires vers leur film ou vers une mécanique de jeu comparable**, explicitement séparés des évolutions créées pour *Survivor*. **3 restent sans lien : le pistolet générique (modèle non choisi), l'EMP tactique original et le neutralisateur d'acide original**. Aucun des 12 n'a de sprite certifié. Les armes originales restent `original_gameplay`, sans attribution frauduleuse à un studio.

**5. Dossiers ciblés** : le [registre d'action v0.75](../../data/franchise/references/caste-weapon-actionability-v75.json) recense **55 dossiers**, dont **30 créatures/formes** et **25 armes/équipements**, avec **36 pages externes ou de provenance locale**. Chaque dossier spécifie la version, les vues nécessaires, les appendices mobiles, les projectiles et le niveau de preuve. **Zéro angle homologué / zéro sprite final / zéro droit acquis.**

## Audit de couverture globale — tous les registres, pas seulement les fiches enrichies

Le [script d'audit](../../scripts/audit_castes_weapons_v75.py) relit systématiquement **12 registres** (bioformes, 200 armes, 129 recherches d'armes, 12 armes du prototype, référentiel films v66, et les bibliothèques jeux v68 à v74). Le périmètre initial comporte **1 328 lignes documentaires** (les mêmes objets peuvent apparaître dans plusieurs registres). C'est un **nombre de lignes-source**, ni d'espèces uniques ni de nouveaux assets.

Le script calcule :
- Nombre de pages réellement externes (en excluant les créations locales du dépôt Tantalus) ; nombre de domaines indépendants ; présence d'une URL d'image et d'angles approuvés.
- `P0` : aucune référence externe ; `P1` : une seule page, ou plusieurs pages d'un seul domaine ; `P2` : plusieurs hôtes, mais **les vues, l'édition et les droits restent à certifier**.
- Drapeaux `PROJECT_ADAPTATION_NOT_FRANCHISE_PROOF`, `SOURCE_IDENTITY_CONFLICT`, `TOY_NOT_MOVIE_OR_GAME_MESH`, `NO_APPROVED_MULTIVIEW`, `NO_DIRECT_IMAGE_URL`, etc.

La CI produit une **file globale JSON et CSV** pour choisir l'ordre de production. Un pourcentage de couverture documentaire **ne représente jamais une fidélité graphique 1:1**.

## Résultats réels de la première exécution GitHub Actions

La **première exécution CI** a réussi et confirme exactement **1 328 lignes**, dont **1 025 appartenant aux catégories focus** (ennemis, castes, armes, skins, armes du prototype et éléments associés) :

| Statut | Nombre de lignes documentaires | Signification |
|---|---:|---|
| **P0 — aucune source externe** | **20** | 12 armes du prototype sans URL dans `data/weapons.json` et 8 créations du projet Tantalus sans preuve externe |
| **P1 — source unique ou un seul domaine** | **540** | L'identité demande une source indépendante ou une preuve individuelle plus précise |
| **P2 — plusieurs domaines** | **768** | Références diverses, mais aucun état 1:1 ne peut être déduit de ce comptage |
| **Total** | **1 328** | Lignes de sources, **pas** 1 328 assets différents |

Ventilation brute : **20 sans lien externe**, **282 à une seule page externe**, **258 à plusieurs pages issues d'un même domaine**, **768 à plusieurs domaines**. Toutes les lignes relues disposent actuellement de **0 vue explicitement approuvée** selon les champs de leurs registres.

Les huit armes du projet **sans lien externe (toujours en P0)** sont : `Compound Bow`, `Sonic Harpoon`, `Neuro-Link Disruptor`, `Ripper Acid Projector`, `Reef Caster`, `Foundry Nailgun`, `Cryo Lance` et `Pathogen Containment Projector`. Les conserver comme **créations originales**, pas armes officielles présumées. Les 12 armes du prototype demeurent des *spécifications de gameplay* sans vues visuelles certifiées ; neuf ont ensuite reçu des **pistes documentaires correctement attribuées**, sans devenir des assets prêts à la production.

### Deuxième passe : neuf armes du prototype reliées aux œuvres sources

Après le premier audit qui a révélé **20 P0**, les fiches `weapon_m41a`, `weapon_m56`, `weapon_m240`, `weapon_sentry`, `weapon_grenades`, `weapon_motion_tracker`, `weapon_flare`, `weapon_mines` et `weapon_apc_support` disposent désormais de liens commentés, en distinguant référence cinématographique et **adaptation de gameplay**. Les pages de jeux utilisées pour les grenades de proximité ou les fusées éclairantes sont des **inspirations comparatives**, pas un modèle approuvé d'Aliens 1986.

La nouvelle répartition attendue de l'audit est de **11 P0**, **548 P1** et **769 P2**, sous réserve de la nouvelle validation CI. Les P0 restants sont les huit armes originales Tantalus et les trois profils `weapon_pistol` (modèle non sélectionné), `weapon_em_pulse` et `weapon_acid_neutralizer`.

Ce rapport est émis automatiquement par `scripts/audit_castes_weapons_v75.py`, avec les lignes individuelles exportées en JSON et CSV dans les artefacts de la CI.

## Sources multi-références : les modèles les plus importants à inspecter

### Fireteam Elite (2021), Pathogen (2022) et les castes proches

[Guide du bestiaire FTE](https://www.avpgalaxy.net/games/aliens-fireteam/xenomorphs/), [notes officielles](https://www.aliensfireteamelite.com/en/releasenotes/) et [entretien Pathogen](https://www.aliensfireteamelite.com/en/community/pathogen-deep-dive-an-exhilarating-new-story/) distinguent :

- **Praetorian** : grand mini-boss avec armure, crête et cri ; différent du skin Praetorian jouable d'AVP 2010.
- **Crusher** : quadrupède à tête blindée ; ce n'est pas automatiquement la même géométrie que le Crusher d'*Aliens: Colonial Marines* (2013).
- **Reine FTE de la campagne de base** : **menace de poursuite/extraction**, pas boss normal avec barre de vie. **Pathogen Queen** est un boss de DLC avec plaques de carapace cassables, tirs acides en grappes et attaques de proximité. Ce sont deux dossiers de gameplay distincts.
- **Brute** : avant-bras massifs et onde de choc ; **Pathogen Runner** : Runner transformé, plus gros, plus résistant, plus erratique ; **Blight** : projectile destructible et flaque corrosive à sprites séparés.
- **Monica (SN/TH/340R), Spitter irradié et Elite Drone** : bosses ou états d'élite spécifiques au jeu ; **ne pas compter comme nouvelles espèces simplement parce que leur nom diffère**.
- **Snake/Scorpion Kenner** : voir le chapitre ci-dessous, aucune attribution à un film.

### Dark Descent (2023) : 12 présentations d'artiste identifiées à l'objet

Le portfolio original de [Tamás Kerti](https://tomycurti.artstation.com/) propose des fiches **individuelles** pour [Praetorian](https://tomycurti.artstation.com/projects/39GyG2), [Crusher](https://tomycurti.artstation.com/projects/Xg6rLa), [Runner](https://tomycurti.artstation.com/projects/5vw3Vg), [Facehugger](https://tomycurti.artstation.com/projects/rJrm3O), [Ovomorph](https://tomycurti.artstation.com/projects/VJxeqb), [Chestburster](https://tomycurti.artstation.com/projects/zPLvr6), [Warrior](https://tomycurti.artstation.com/projects/9EKqaN), [Drone](https://tomycurti.artstation.com/projects/aoqlJ0), [Queen](https://tomycurti.artstation.com/projects/49rKL1), [Titan](https://tomycurti.artstation.com/projects/BXPZEz), Titan Ovomorph et Guardian.

**Précaution essentielle :** l'artiste précise que les captures, poses et animations des présentations **ne sont ni des captures du jeu final ni nécessairement des animations de vente du jeu**. Elles peuvent être utiles pour la construction anatomique, les model sheets et les angles manquants, mais nécessitent une comparaison avec la version jouable avant tout export.

Les [études d'armes de Sergey Kritskiy](https://sergeykritskiy.artstation.com/projects/dKGa4X) documentent trois objets à mettre en fiches séparées : **Lacrima A20**, **mine GEM-80** et **tourelle à faisceau de particules**. L'artiste identifie les collègues chargés des modèles réellement utilisés, mais les concepts ne sont pas automatiquement les meshes finaux du jeu.

### Kenner/NECA — variantes réelles, mais continuité figurines

La [présentation officielle NECA de la série 13](https://store.necaonline.com/blogs/news/shipping-this-week-aliens-series-13-godzilla-1963) et la [galerie photographique de Toyark](https://www.toyark.com/2019/02/20/aliens-series-13-kenner-tribute-assortment-by-neca-toyark-photo-shoot-337476) couvrent le **Snake Alien** (capuche, mâchoires et très longue queue flexible) et le **Scorpion Alien** (dôme, pointes et dard caudal). Les photos de figurines ne fournissent pas de scènes de locomotion filmique ni de caste canonique d'un jeu ; ce sont des designs Kenner repris par NECA.

## Armes peu documentées : modèles et variantes qu'il faut séparer

| Modèle | Preuve spécifique | Attention 1:1 |
|---|---|---|
| **M41A (1986)** | [Royal Armouries](https://royalarmouries.org/objects-and-stories/stories/m-41a-aliens-pulse-rifle) | Prop de film, transformé pour *Alien 3*, pas M41A2 FTE |
| **M56 (1986)** | [Propstore](https://propstore.com/product/aliens-1986/lot-9-m56-smartgun/) | Harnais, marquages et pièces détachées |
| **F44AA** | [Wētā Workshop Romulus](https://www.wetaworkshop.com/projects/alien-romulus) | Physique Romulus, autre que M41/2021 |
| **M41A2, L56A3, OCAP Volcan, M42A3** | [Présentation des armes Fireteam](https://www.avpgalaxy.net/2021/03/18/ign-show-off-aliens-fireteams-colonial-marine-armoury/) | Images et lore du **jeu 2021** |
| **L59, N79, L33, Type 88, P.649 HEL** | [Notes officielles FTE](https://www.aliensfireteamelite.com/en/releasenotes/) | Les versions I/II ou Mk2/Mk3 des suites ne sont pas identiques |
| **EDS-93 Zadak, Thunderbolt Mk.2, LEM StG24, U1A2 GL** | [Notes Pathogen](https://www.aliensfireteamelite.com/en/releasenotes/) | Quatre armes obtenues par mission/DLC, effets de projectile distincts |
| **4C2 Astra, 2B1 Vajra, 6A Jaipur, 8A7 Dambulla** | [Entretien studio Pathogen](https://www.aliensfireteamelite.com/en/community/pathogen-deep-dive-an-exhilarating-new-story/) | Le studio écrit parfois `2N1 Vajra` : alias de `2B1`, pas nouvelle arme |
| **Lacrima A20 / GEM-80 / Beam Turret** | [Concepts d'auteur Dark Descent](https://sergeykritskiy.artstation.com/projects/dKGa4X) | Concepts et modèles gameplay à recouper ; mines et tirs séparés |

### Quatre identités d'armes placées en quarantaine

- `Heavy Pulse Rifle` : le registre ancien peut amalgamer **M41AE3 de Dark Descent** et **M41E4 de Fireteam Elite**.
- `ES-4 Electroshock Pistol` : l'ancienne source pointe une **catégorie générale Prometheus**, sans prouver que ce modèle apparaît réellement dans le film.
- `Compound Bow` : provient d'une **création du projet Tantalus**, non d'une arme officielle prouvée.
- `Plasma Rifle` : l'ancienne appellation générale peut masquer le **Plasma Pistol** du jeu AVP 1999. Le manuel original est une référence de comparaison, pas une homologation de l'identité « Plasma Rifle ».

Aucune de ces quatre entrées ne doit être déclarée conforme ou mise dans une liste d'armes cinématographiques authentifiées avant la résolution de sa provenance.

## Pipeline des prochaines passes

Les [55 dossiers ciblés](../../data/franchise/references/caste-weapon-actionability-v75.json) conservent, pour chaque cible, le support, le lien source, les contours de modèles séparés et les états nécessaires : front/dos/profils, tête et mâchoires, queue, attaque, mort, corps de l'arme, chargeur, douille, projectile, laser, impact, effet acide, tourelle, etc.

La [validation de ces dossiers](../../scripts/validate_caste_weapon_sources_v75.py) et [l'audit global](../../scripts/audit_castes_weapons_v75.py) vérifient que les catégories de sources, les fusions accidentelles et les anciennes images du projet ne permettent pas un statut de production artificiel. Les **artistes tiers et pages NoAI restent uniquement documentaires** ; aucune image de source commerciale n'est copiée ou utilisée comme fichier de jeu.

**État : la bibliographie et le classement de recherche progressent ; la fidélité visuelle 1:1, les sprites finals et les droits de diffusion restent à travailler.**
