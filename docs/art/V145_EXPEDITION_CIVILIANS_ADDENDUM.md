# V145 — Addendum des quatre civils de l’Expédition

Cet addendum couvre **quatre identités supplémentaires, hors des 178 entrées du premier inventaire v145**. Il ne modifie pas le comptage historique de cet inventaire. Les PNG et métadonnées sont inclus dans le registre individuel global après fusion du partial.

## Identités et sources du projet

Les quatre personnages sont des créations originales **ORI**, documentées dans [02_CONTENT](../bible/02_CONTENT.md), [26_SQUADS_COMPANIONS](../bible/26_SQUADS_COMPANIONS.md) et [170_V137_CAMPAGNE_SECOURS](../bible/170_V137_CAMPAGNE_SECOURS.md). Leurs identifiants, lieux et règles proviennent de [world-civilians.mjs](../../prototype/world-civilians.mjs), leurs deux couleurs principales du rendu préexistant [world-civilian-art.mjs](../../prototype/world-civilian-art.mjs).

| Personnage | ID natif conservé | ID du sprite | Lieu et cadre | Palette préexistante |
| --- | --- | --- | --- | --- |
| Mina | `mina` | `world_civilian_mina` | Hadley, campagne « Avant », bord de piste | `#df8835`, `#995029` |
| Ivo | `ivo` | `world_civilian_ivo` | Hadley, campagne « Avant », tour de contrôle | `#55a3ba`, `#35627b` |
| Elio | `elio` | `world_civilian_elio` | Fiorina 161, simulation d’expédition, piste des derricks | `#b58567`, `#724d35` |
| Sora | `sora` | `world_civilian_sora` | Planète 4, simulation d’expédition, près des blés | `#be8568`, `#744831` |

Les fiches ne fixent **aucun âge exact ni métier individuel**. Les images proposent des adultes en vêtements de travail civils ; cette apparence constitue une interprétation visuelle ORI, sans créer une biographie. Les noms ne désignent pas des personnages des films. Elio et Sora restent expressément dans les simulations du jeu.

## Exports et raccordement

Chaque fichier `assets/characters/individual_v145/world_civilian_<id>.png` contient une seule pose debout, entière, dorsale, orientée est, sur alpha transparent. Le template de caméra est `assets/characters/colonial_marine_original/aliens_1986/unarmed_patrol_a/east_000.png`. Les quatre sorties ont été inspectées visuellement ; leur validation finale reste `GENERATED_REVIEW_PENDING`. Les prompts et sources complets figurent dans [V145_FACTION_NPC_PROMPTS](V145_FACTION_NPC_PROMPTS.md).

Le rendu conserve les ID natifs des sauvegardes. Une table locale traduit seulement ces ID en ID d’asset. Le sprite est dessiné dans les états debout et pendant le passage d’embarquement, avec une cellule de 2,6 m et les marges transparentes du template. Ce sont des poses fixes orientables : aucune marche complète ni animation à huit directions n’est revendiquée.

La pose **à terre** reste le dessin procédural préexistant : une pose debout ne représente pas un blessé couché. Les marqueurs de secours, jauges, balises non lues, abris, filtrage par visibilité et transfert du rendu au gestionnaire d’embarquement sont conservés. Une image absente, en chargement ou en erreur reprend le vêtement procédural. Les civières suivent leur système propre et ne sont pas modifiées.

Aucune collision, dimension physique d’acteur, vitesse, règle de soin, perte de PV, navigation ou donnée de sauvegarde n’est changée. La correction associée du fallback de Stompy dans `world-render.mjs` utilise désormais `fr_isolation_drone` pendant le chargement à Sévastopol.

## Vérification

Les tests ciblés de `world-civilian-art-v145.test.mjs` couvrent les quatre chemins d’image, le chargement et l’erreur, la taille en unités monde, la pose à terre, les états masqués, les repères et la jauge de secours, l’unicité du rendu pendant l’embarquement et l’absence de mutation de l’acteur. Exécutés avec les tests existants de civils, d’embarquement, de civières, d’escouade et de créatures de film : **43 tests réussis, zéro échec**.

Ces contrôles de rendu utilisent un contexte Canvas instrumenté. Ils ne constituent pas une validation visuelle complète d’une partie dans un navigateur.
