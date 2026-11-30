# 101 — Jeux Alien / AVP : passe de précision v0.71

**Date : 30 novembre 2026.** Suite des [98](98_GAMES_CASTES_WEAPONS_MULTIREF.md), [99](99_GAME_ASSET_EVIDENCE.md) et [100](100_GAMES_UPDATED_2026_AFE2.md).

## Résultat livré

[Registre vérifiable v0.71](../../data/franchise/references/games-specific-audit-v71.json) : **87 fiches documentaires**, **28 sources externes**, **14 repères vidéo issus de descriptions**, six corrections/règles de provenance. Ce nombre représente des **objets à investiguer, variantes, scènes et armes**, pas des entités uniques. **Aucun sprite fini, aucun angle 1:1 certifié, aucun droit d'exploitation acquis.** Les sources de gameplay doivent encore être ouvertes et rapprochées des modèles réels frame par frame.

| Jeu ou édition | Fiches | Lacune principale |
|---|---:|---|
| Alien: Rogue Incursion **Evolved Edition (2025)** | 22 | Distinguer 2025 non-VR / 2024 VR ; M41 ≠ M41A |
| Aliens: Infestation **Nintendo DS (2011)** | 27 | Cinq boss et sprites pixel-art propres à cette édition |
| Aliens: Colonial Marines **2013 MP** | 22 | Noms exacts des skins/têtes, attaques et états bêta |
| Aliens: Dark Descent **2023** | 8 | Modèles d'artiste ≠ captures de jeu, noms Guardian ambigus |
| AVP2: Primal Hunt **2002** | 8 | Faune et équipement propres à l'extension |

## Rogue Incursion : second jeu/édition de référence

[Page de distribution Steam](https://store.steampowered.com/app/3655390/Alien_Rogue_Incursion_Evolved_Edition/) : **sortie Evolved Edition non-VR le 30 septembre 2025**. Elle doit être suivie **à côté de Rogue Incursion VR (2024)**, sans considérer les captures d'une édition comme validant les textures et animations de l'autre. [Site de l'éditeur](https://alienrogueincursion.com/evolved/) : Zula Hendricks, Davis 01, Benjamin Carver, Warrior Xenomorph, **Praetorian Xenomorph**, Facehugger et Ovomorph sont des entrées distinctes de présentation. Le site distingue aussi Purdan et **Castor's Cradle**, et annonce pour certaines éditions des skins Blue Camo et un bonus inspiré de *Romulus* associé à Switch 2. L'existence de ces pages n'homologue pas les variations visibles in-game.

**Correction de nomenclature :** [entretien des développeurs Survios](https://www.avpgalaxy.net/website/interviews/survios/) : **M41 Pulse Rifle** dans ce jeu, pas **M41A** du film *Aliens* ; la chronologie justifie la distinction. Le nom `M41A` n'est donc pas utilisé comme ID de modèle graphique ici. [Vidéo de l'arsenal en jeu](https://www.youtube.com/watch?v=18I_NoeSx94) publie des repères descriptifs :
- `00:02` M41 Pulse Rifle, `00:42` Spearhead Riot Shotgun, `01:20` Spearhead .357 Heavy Bore Revolver.
- `01:52` grenade HEDP, `02:02` ME2 Hand Torch, `02:45` X-Stim, `02:51` ARMAT M314S Motion Tracker, `03:00` Datapad, `03:17` lampe.
- Ces repères **n'ont pas encore fait l'objet d'un arrêt sur image et d'une homologation des deux côtés de l'arme**. Conserver les pièces séparées : chargeur, canon, projectile, grenade au sol, lampe et interface du tracker.

## Infestation DS : cinq boss, plusieurs apparences mais pas cinq nouvelles castes

[Nintendo](https://www.nintendo.com/fr-fr/Jeux/Nintendo-DS/Aliens-Infestation-270000.html) confirme le jeu Nintendo DS 2D, les **20 Marines**, les lieux et la date de sortie française du **30 septembre 2011**. [La critique AvPGalaxy](https://www.avpgalaxy.net/games/aliens-infestation/review/) décrit **cinq combats de boss**; [la vidéo de campagne](https://www.youtube.com/watch?v=deZMyVTMW6M) fournit des repères dans sa description :

| Combat | Repère annoncé | Statut |
|---|---|---|
| Première Reine — Sulaco | 41:42 | Boss no 1 |
| Jockey-Alien — LV-426 | 1:36:38 | Boss no 2 ; forme propre au jeu |
| Deuxième Reine — airlock Sulaco | 2:22:11 | Boss no 3 ; mécanique des terminaux |
| Hybride Gorilla/Rhino — Phobos | 3:05:51 | Boss no 4 ; nom courant divergent |
| Reine finale / Empress — Sulaco | 4:56:52 | Boss no 5 ; épithète exacte à vérifier |

La graphie **Gorilla / Rhino Alien** est une divergence de sources sur **un seul boss**, pas deux ennemis garantis. Les trois rencontres de Reine peuvent avoir des mécaniques et tailles différentes, **sans preuve qu'il s'agisse de trois castes**. Les noms *Empress* et les désignations d'armes plus précises issues des guides communautaires restent des étiquettes à confronter au menu ou à une capture authentique.

Autres tâches DS : M41A, VP70, M37A2 shotgun, M240, Smartgun et grenades ; sprites de tir, recul, rechargement et munitions séparés. [Galerie DS](https://www.mobygames.com/game/53230/aliens-infestation/screenshots/) et [captures publiées en 2011](https://www.gamesradar.com/aliens-infestation-review/) documentent le **pixel art d'origine** (portraits Cameron, Whistler, Johnston, Paulson notamment). Ne pas reconstruire une vue arrière UHD à partir d'une vue latérale DS en la déclarant 1:1.

## Colonial Marines : variantes MP jusqu'ici insuffisamment nommées

[Guide de défis et récompenses AvPGalaxy](https://www.avpgalaxy.net/games/aliens-colonial-marines-sega/challenges/) et [guide succès complémentaire](https://www.trueachievements.com/game/Aliens-Colonial-Marines/walkthrough/3) détaillent les **vrais noms d'éléments débloquables** :
- Soldier : têtes `Ceratos` (défi MP 2), `Diabolus` (3), `Stegos` (6).
- Lurker : têtes `Cristatus` (2), `Cataphractus` (3), skin `Wasp` (8).
- Spitter : têtes `Nexus` (3), `Spicalus` (4), skin `Hibernus` (7).

Ces **neuf cosmétiques** ne sont pas neuf castes biologiques. Les mécaniques `Acid Spit`, `Acid Rebound`, `Acid Trap`, `Rupture`, `Speed Pounce`, `Shockwave Pounce`, `Flurry`, `Whirlwind` donnent des besoins en sprites de projectiles/attaques distincts, et non des identités d'armes supplémentaires. Les teintes de fusil (Old Glory, Hot Rod, Gold Rush) sont des **skins de modèle**, non des nouvelles armes du canon.

**Contenu de développement :** [inventaire communautaire des builds de préproduction](https://www.avpgalaxy.net/forum/index.php?topic=68845.0) décrit un menu d'apparence xénomorphe désactivé en mai 2011, alors que le [jeu commercial 2013](https://www.avpgalaxy.net/games/aliens-colonial-marines-sega/challenges/) propose des personnalisations Xéno. Il s'agit d'un état de bêta **pas d'une preuve que les skins aliens auraient été supprimés**. Poursuivre la comparaison par build daté.

## Dark Descent : le piège des références d'atelier

[Tamás Kerti](https://tomycurti.artstation.com/) présente des modèles de Drone, Reine, Praetorian, Crusher, Runner, Guardian, Titan, Facehugger, Ovomorph et autres. Dans la [fiche Reine](https://tomycurti.artstation.com/projects/49rKL1), l'artiste indique que des images et animations de présentation ne proviennent pas du jeu final. Les vues peuvent être utiles pour comprendre la construction, mais **ne certifient aucune animation retail**.

[Guide des ennemis du jeu](https://strategywiki.org/wiki/Aliens%3A_Dark_Descent/Enemies) classe les **Guardians de Darwin Era** parmi les adversaires humains à caractère xénomorphique. Un modèle d'artiste nommé *alien Guardian* n'est donc **pas automatiquement identique** à ce rôle ; vérifier la scène, le modèle et la traduction. Le Titan possède également une [étude conceptuelle dédiée](https://sergeykritskiy.artstation.com/projects/8bPm2n) distincte du [modèle présenté par l'artiste](https://www.artstation.com/artwork/BXPZEz).

## Primal Hunt : faune, armes et scènes propres à l'extension

[Galerie de screenshots MobyGames](https://www.mobygames.com/game/8449/aliens-versus-predator-2-primal-hunt/screenshots/) et [présentation de la campagne](https://avp.fandom.com/wiki/Aliens_versus_Predator_2%3A_Primal_Hunt) : Ancient Predator, Dunya et Predalien appartiennent au DLC Primal Hunt et ses séquences, non au casting identique d'AVP2 (2001). L'arme Energy Flechette, les doubles pistolets et la traversée de grilles du Chestburster doivent être individualisées. Une image de **jaquette** du Predalien n'est pas une vue certifiée de son modèle en jeu.

## Validation 1:1 et ordres de production

Le [validateur](../../scripts/validate_game_specific_audit_v71.py) contrôle les 87 fiches, les IDs, éditions, variantes, minutages de descriptions et les statuts de preuve. Le [générateur de tâches](../../scripts/build_game_specific_orders_v71.py) produit JSON/CSV par priorité. **La CI vérifie seulement la cohérence documentaire.** Chaque fiche contient `verifiedViews=[]`, les angles encore nécessaires, les modules mobiles et les étapes de QA.

Critères pour déclarer un asset final : une source attachée à un objet **précis**, la scène/version originale, vues avant/profils/dos réellement inspectées ou reconstructions notées comme telles, animations et échelle du jeu, puis autorisation de diffusion de l'asset produit. **Pas d'image ou de sprite tiers embarqué.**
