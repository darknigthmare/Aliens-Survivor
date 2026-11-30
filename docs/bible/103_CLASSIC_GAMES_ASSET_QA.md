# 103 — Preuves précises : AVP 1999, AVP2 démo/retail et Alien 3 multi-plateformes

**30 novembre 2026 — passe v0.73.** [Registre v0.73](../../data/franchise/references/game-classic-platforms-v73.json) : **130 obligations documentaires** couvrant 12 familles/éditions de jeux, **45 pages originales et secondaires**, dont 58 dossiers orientés *source d'asset nommé ou manuel*. 16 liens pointent sur des identifiants plus anciens, sans les dupliquer comme personnages.

**Aucun sprite 1:1 certifié, aucune autorisation d'usage, aucun rendu réutilisé.** Les manuels prouvent des armes/règles et les pages de sprites prouvent les noms de feuilles et plateformes, mais les personnages ne possèdent pas tous des vues arrière ni des animations directement inspectées. Les nombres d'obligations ne sont pas des nombres d'espèces uniques.

| Jeu / version | Dossiers à vérifier | Statut de preuve |
|---|---:|---|
| AVP99 | 29 | Documentation versionnée, vue finale en attente |
| AVP2MP | 24 | Documentation versionnée, vue finale en attente |
| AVP2DEMO | 9 | Documentation versionnée, vue finale en attente |
| AVP2GAME | 4 | Documentation versionnée, vue finale en attente |
| ALIEN3SMS | 14 | Documentation versionnée, vue finale en attente |
| ALIEN3GG | 5 | Documentation versionnée, vue finale en attente |
| ALIEN3NES | 4 | Documentation versionnée, vue finale en attente |
| ALIEN3GEN | 6 | Documentation versionnée, vue finale en attente |
| ALIEN3SNES | 8 | Documentation versionnée, vue finale en attente |
| ALIEN3GB | 7 | Documentation versionnée, vue finale en attente |
| ALIEN3GUN93 | 9 | Documentation versionnée, vue finale en attente |
| UNLEASH03 | 11 | Documentation versionnée, vue finale en attente |

## 1999 / Classic 2000 — armes et comportements qui manquaient à la bible
Le [manuel officiel distribué avec Classic 2000](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3730/manuals/Aliens%20Versus%20Predator%20Classic%202000%20Manual.pdf?t=1579791217) a été lu et **quatre pages PDF capturées et examinées** : indices PDF 2, 3, 4 et 8 (pages imprimées 5–10, puis 17–18). Ceci valide le **texte du manuel et ses illustrations d'interface**, **pas** les pixels d'un sprite final.

Détails à conserver séparément par arme et effet :
- **Pulse Rifle** : 99 cartouches, lancement de grenades sous le canon (pickup distinct).
- **Smartgun** : tambour de 300 cartouches, auto-ciblage et réticules de verrouillage rouge/vert, pas la mécanique du M56 filmique.
- **Grenade Launcher** : trois munitions *standard, fragmentation, proximité* ; les projectiles, états armés et shrapnels sont distincts.
- **SADAR** : tube antichar à usage unique, pas de rechargement standard.
- **Minigun** : six canons, recul important, tir précis plutôt en position fixe.
- **Skeeter** : disque projectile **ricocheur qui vise puis tire ses propres bolts**, différent du *Smart Disc* Predator. Prévoir `skeeter_body`, `ricochet_disc`, `secondary_bolt` et VFX.
- **Double Pistol** : possible avec deux armes ramassées, poses main gauche/droite séparées.
- **Jet Pack** et **Grappling Hook Predator** : équipements *d'épisodes bonus*, pas équipement par défaut.
- **Smart Disc Predator** : lancer, retour, possibilité de rester fiché au décor et rappel consommant de l'énergie ; le pistolet, le Speargun et le Disc désactivent l'invisibilité lorsqu'ils tirent, contrairement à certaines attaques aux lames et au canon d'épaule.

Dans le bestiaire, le **Xenoborg** est un Xénomorphe doté d'implants cybernétiques et d'armes, et non un Working Joe. **Predalien, Praetorian, Queen, Android humain** sont aussi des catégories du jeu 1999 : ne pas les fusionner avec les versions 2001, films, *Fireteam Elite* et costumes multijoueur. La Reine peut quitter son ovipositeur dans le jeu. La présentation du manuel n'est pas un turnaround de la créature.

## AVP2 (2001) — une démo multijoueur n'est pas le jeu commercial
Sources : [Shacknews, 19 octobre 2001](https://www.shacknews.com/article/16609/avp2-multiplayer-demo), [archive de la démo 1.0.9.2](https://www.gamefront.com/games/aliens-vs-predator-2/file/aliens-vs-predator-2-multiplayer-demo), [guide retail multijoueur](https://strategywiki.org/wiki/Aliens_versus_Predator_2/Multiplayer) et [roster complet](https://avp.fandom.com/wiki/Aliens_versus_Predator_2).

| Dimension | Démo de 2001 | Jeu complet |
|---|---|---|
| Personnages sélectionnables | **Drone Alien, Predator, Harrison, Dunya** | **16 classes**, 4 pour chacune des factions Alien, Predator, Marines et Corporates |
| Modes | Deathmatch et Team Deathmatch | Deathmatch, Team Deathmatch, Hunt, Survivor, Overrun et Evacuation |
| Carte documentée | **A Lesser Fate** | Plusieurs cartes, y compris spécialisées par mode |
| Réglage | Arsenal limité à la démo | Les classes s'appliquent si `Class weapon sets = ON`; cycle de vie Alien optionnel |
| Portée graphique | Démo spécifique | Modèles/textures retail à recouper, sans recopier automatiquement une variante démo |

Noms documentaires des **16 classes retail** : Drone/Runner/Predalien/Praetorian ; Harrison/Jones/Johnson/Ichiro ; Rykov/Dimitri/Ivan/Dunya ; Predator/Light/Heavy/Assault. Les personnages ne constituent pas seize castes biologiques, puisque la plupart sont des humains ou des versions d'équipement. [MobyGames](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/) fournit des captures précises pour [Predalien](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/windows/25438/), [Praetorian](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/windows/25440/), [exosuit Weyland-Yutani](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/windows/25439/) et [ALICE USCM](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/windows/25445/) ; ces dernières sont **deux exosquelettes différents**.

## Alien 3 : sept corpus distincts au lieu d'une « bibliothèque Alien 3 » commune

**Master System (1992)** : [fiche technique SMS Power](https://www.smspower.org/Games/Alien3-SMS) : **15 niveaux**, **deux joueurs en alternance**, et non coopération simultanée. [Catalogue d'images nommées](https://www.smspower.org/Sprites/Alien3-SMS) : Ripley (debout, courant, rampant, grimpant), état avec Facehugger, **Alien**, Alien sautant, Facehugger, œuf fermé/ouvert, **Mother Alien** et otage. Ce sont des **poses et objets** ; l'Alien sautant n'est pas une autre caste.

**Game Gear** : [fiche de port distinct](https://www.smspower.org/Games/Alien3-GG) ; résolution et cadrage réduits, certains assets hérités à comparer réellement, pas de garantie de pixels 1:1 avec SMS. [Analyse comparative](https://retroarchives.fr/alien%C2%B3-probe-software/).

**Mega Drive / Genesis** : [index de 8 planches](https://www.spriters-resource.com/sega_genesis/alien3/) avec pages individuelles [Ripley](https://www.spriters-resource.com/sega_genesis/alien3/asset/30170/), [œuf/Facehugger](https://www.spriters-resource.com/sega_genesis/alien3/asset/8624/), [Xéno debout](https://www.spriters-resource.com/sega_genesis/alien3/asset/30172/), [Xéno accroupi](https://www.spriters-resource.com/sega_genesis/alien3/asset/30173/) et [Guardian](https://www.spriters-resource.com/sega_genesis/alien3/asset/30174/). Les positions debout/accroupie ne prouvent pas deux morphotypes.

**NES** : [fiche Ripley](https://www.spriters-resource.com/nes/alien/asset/471699/page-1/) étiquetée *Alien 3* NES ; date de soumission 2025 ≠ date du jeu. La version NES a sa propre palette et ses niveaux. Les animations des ennemis NES restent sans fiche individuelle certifiée.

**SNES** : [manuel PAL](https://www.retrogames.cz/manualy/SNES/Alien_3_-_Manual_-_SNS.pdf), [planche mixte Aliens](https://www.spriters-resource.com/snes/alien3/asset/40934/) et [Alien Mother](https://www.spriters-resource.com/snes/alien3/asset/40940/). Le manuel spécifie les terminaux d'objectifs, le Motion Tracker `SELECT`, le fusil `A`, le lance-grenades `X`, et le lance-flammes/chalumeau `Y`. Ce sont des fonctions de la version SNES, **pas** des propriétés transférées à la Mega Drive. La capture PDF a été refusée par le serveur, ses illustrations ne sont pas marquées contrôlées.

**Game Boy** : [index de 12 planches](https://www.spriters-resource.com/game_boy_gbc/alien3/) : [Ripley en vue du dessus](https://www.spriters-resource.com/game_boy_gbc/alien3/asset/122656/), [planche Aliens regroupés](https://www.spriters-resource.com/game_boy_gbc/alien3/asset/122655/), [prisonniers](https://www.spriters-resource.com/game_boy_gbc/alien3/asset/122657/), [inventaire](https://www.spriters-resource.com/game_boy_gbc/alien3/asset/122654/), [carte](https://www.spriters-resource.com/game_boy_gbc/alien3/asset/122653/). Une seule planche mixte ne valide pas séparément toutes les espèces : reprendre le jeu et comparer les frames individuellement.

## Alien 3: The Gun, arcade Sega (1993)
[Manuel industriel Sega](https://www.gamesdatabase.org/Media/SYSTEM/Arcade/Manual/formated/Alien3-_The_Gun_-_1993_-_Sega.pdf) et [copie texte](https://manuals.plus/m/22ab08a6f51da90d9325b125b0f18b4a859b1a513699fc03a6df8d05745dcfc8) : deux **contrôleurs physiques**, chacun avec jauge de santé et **Gun Power Gauge**. La puissance épuisée ralentit la rafale de mitraillette, tandis que le lance-flammes montre un niveau de combustible différent. Le jeu contient des bonus de santé 25 % / 100 %, ravitaillement en grenades et amélioration d'armes; la défaite d'un boss termine un niveau.

Ce manuel de service **ne certifie pas le modèle visuel des créatures ni une arme M41A de film**. Les captures directes du PDF ont échoué, et le texte doit être vérifié contre des scènes authentiques du rail shooter.

## Aliens: Unleashed (J2ME 2003) — faux Aliens à ne pas promouvoir en castes organiques
[Captures MobyGames](https://www.mobygames.com/game/45263/aliens-unleashed/screenshots/), [analyse française](https://perdudansla5edimension.com/aliens-unleashed-2003/) et [archive](https://www.avpunknown.com/games/2000/aliensunleashed) décrivent les **Synth Hugger, Drone et formes d'entraînement artificielles** de New Quantico dans le système Hixxo 53. Ce sont des **robots de simulation**, malgré leur apparence inspirée des Xénomorphes, et non des colonies biologiques. Les ennemis « monkey-like » de légende demeurent sans nom d'espèce authentifié.

Une contradiction de **taille d'écran** est mise en attente : l'archive de captures montre une petite présentation J2ME (128×128 dans les rapports antérieurs), tandis que [la fiche d'émulation](https://j2me.one/game/aliens) annonce **240×320** mais précise **non testée**. Il serait incorrect de déclarer que tous les téléphones disposent d'une version 240×320 du jeu, ou de redessiner une vue manquante depuis cette métadonnée.

## Ordres de production et limites
Le [validateur v0.73](../../scripts/validate_classic_game_reference_v73.py) vérifie les identifiants, les sources, les variantes, les liens v0.69/v0.72 et les déclarations visuelles non certifiées. Le [générateur de tâches v0.73](../../scripts/build_classic_game_orders_v73.py) produit **JSON et CSV**, avec priorité P0/P1, source exacte, domaines réellement distincts, liste de vues manquantes, parties atomiques et exclusions de réutilisation.

Cette passe n'intègre **aucun** sprite commercial, modèle, son, animation, image d'artiste ni fichier de jeu. Aucun asset n'est classé `productionReady` : il manque encore les screenshots/angles inspectés, le recoupement du build, et les droits de réutilisation.
