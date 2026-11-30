# 99 — Jeux Alien / AVP : fiches d'assets et références multi-vues (v0.69)

**29 novembre 2026 — passe de recherche ciblée, non production finale.** Suite directe de [98 — inventaire des jeux](98_GAMES_CASTES_WEAPONS_MULTIREF.md). Source de vérité [dossiers JSON v0.69](../../data/franchise/references/games-asset-evidence-v69.json). Les anciennes **228 fiches v0.68** restent conservées ; 26 de ces cibles ont une correspondance explicite dans la nouvelle passe.

## Résultat mesuré
- **98 dossiers de recherche approfondis** couvrant **17 familles ou versions de jeux**, dont 9 nouvelles plateformes/familles auparavant absentes du v0.68.
- **51 URL de sources** : manuels, descriptions d’unités, guides de skins, studio/éditeur, captures de gameplay, catalogues de sprites. **15 pages d'assets nommées ou document schématique directement ciblées** ; ce sont des pistes précises, pas des sprites redistribuables ni des certificats de concordance.
- **7 observations visuelles effectivement examinées** : écrans/illustrations de *Extinction* (Carrier, Disc Master, K-Series et Predalien Queen), schéma officiel de la Reine Pathogen, aperçu du spritesheet Chrysalis et capture Konami. Les observations gardent `productionApproved=false`.
- **0 turnaround homologué, 0 vue certifiée conforme à un modèle de jeu, 0 sprite final exporté, 0 droit d'exploitation vérifié.** Les sources restent liées, aucune image, texture, musique ou sprite tiers n'a été dupliqué sur GitHub.

### Couverture par jeu
| Jeu / édition | Dossiers v0.69 | Ce qui est approfondi |
|---|---:|---|
| AVP10 | 22 | 6 skins Aliens, 8 Marines, 8 Predators |
| EXT03 | 23 | unités RTS, transformations, classes Predator, K-Series |
| FTE21 | 13 | Pathogen, armes DLC et effets séparés |
| CAP94 | 14 | boss et feuilles de sprites spécifiques |
| KON90 | 4 | variations numérotées des feuilles Xénomorphes |
| GEN92 | 4 | sprites Genesis Alien 3, postures et Guardian |
| SNES93 | 2 | Aliens et Alien Mother SNES |
| GB93 | 2 | vision de dessus GB, distincte des autres ports |
| NESPROT | 2 | sprites d'une version NES non publiée |
| RETRO84 | 1 | gestion/stratégie Alien 1984 |
| ED86 | 2 | Aliens Electric Dreams — version européenne |
| ACT86 | 2 | Aliens Activision — version US |
| MSX87 | 2 | Square MSX 1987 — ennemi serpents et upgrade arme |
| GBC01 | 2 | Thanatos Encounter GBC |
| INF11 | 1 | référence DS sans sheet nominatif |
| ISO14 | 1 | Working Joe modèle artiste et concept |
| ACM13 | 1 | classe MP vs cosmétiques |

## Compléments techniques prioritaires

### AVP Extinction 2003 — les unités manquantes du RTS
[Manuel officiel EA](https://gamingalexandria.com/ps2/Aliens%20Versus%20Predator%20Extinction/Aliens%20Versus%20Predator%20Extinction%20-%20Manual.pdf), [contexte du jeu](https://www.avpcentral.com/aliens-vs-predator-extinction), [Carrier illustré](https://www.avpcentral.com/images/xenomorph-dorsal-tubes/carrier-xenomorph.webp), [Disc Master illustré](https://www.avpcentral.com/images/predator-smart-disc/predator-disc-master.webp), [K-Series](https://www.avpcentral.com/images/xenomorph-hybrids/k-series-xenomorph.webp), [Predalien Queen](https://www.avpcentral.com/images/predaliens/predalien-queen.webp).

Le manuel distingue **Praetorian → Carrier/Ravager** après amélioration (Carrier transporte des Facehuggers, Ravager a des lames et un état de récupération). Les formes **K-Series** et **Predalien Queen** appartiennent à l'univers du jeu, distinct des canons du cinéma. **Vanguard**, avec faux et générateur antimissiles, ainsi que **Disc Master**, **Stalker**, **Hydra**, **Blazer**, **Predgun**, **Shrine**, **Brawler**, **Hunter** et **Spear Master** sont séparés. Documenter le projectile de chaque outil comme un asset distinct (disques aller/retour, missiles, gerbes, feu, lames) sans en faire de nouvelles espèces.

La capture PDF du manuel est inaccessible via le lecteur graphique (ressource trop volumineuse), malgré son texte indexé : **aucun sprite de manuel n'a été homologué**.

### AVP 2010 — corriger les 22 apparences multijoueur
Le [guide visuel](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/), sa [liste parallèle](https://avp.fandom.com/wiki/Aliens_vs._Predator_multiplayer_skins) et la [vidéo de déblocages](https://www.youtube.com/watch?v=j1PTSeKUhGU) recensent 6 skins Alien, 8 Marines, 8 Predators, soit **22 références cosmétiques**. Chaque entrée du guide signale deux captures de gameplay, mais l'angle de ces captures n'est **pas encore certifié**.

Le **Praetorian multijoueur** est de taille standard, contrairement au boss Praetorian solo. Le **Nethead** reprend des cicatrices d'une autre source mais est un skin du jeu 2010. Le skin **Number 6** (précommande) est distinct de l'identité jouable de campagne seulement par son design marqué; pas une caste additionnelle.

**Conflit documenté :** le Stalker Predator est indiqué **rang 9** dans le guide AvPGalaxy, contre **rang 7** sur la vidéo et chez [3DJuegos](https://www.3djuegos.com/juegos/aliens-vs-predator/guias-y-trucos/desbloquea-skins-multijugador-y-todos-los-logros-100215-1803). Ne pas choisir silencieusement un rang. Une capture du menu du jeu dans un build daté doit départager.

### Fireteam Elite Pathogen — différences biologiques et projectiles
[Entretien officiel Cold Iron](https://www.aliensfireteamelite.com/en/community/pathogen-deep-dive-an-exhilarating-new-story/), [correctifs officiels](https://www.aliensfireteamelite.com/en/releasenotes/), [entretien artiste](https://news.xbox.com/en-us/2022/08/30/the-aliens-fireteam-elite-pathogen-expansion-is-available-now/amp/) et [schéma officiel Queen](https://www.aliensfireteamelite.com/images/uploads/746bcc8d8ec4478b41ede93c4e7c2205.jpg).
- **Pathogen Runner** : Runner transformé.
- **Blight** : projectile corrosif temporisé *interceptible* puis zone persistante au sol : **deux sprites distincts + VFX d'explosion**.
- **Brute** : avant-bras massifs et onde de choc du sol : **vues de poings et effet de rayon séparés**.
- **Queen Pathogen** : plaques de carapace détachables, impacts de carapace, acide en grappes, corps/hurtbox, et attaque de sol. Le schéma 2D ne remplace pas un turnaround.
- **Stalker et Poppers** mentionnés dans l'extension ne sont pas nécessairement de nouvelles formes mutées : correction rétroactive dans le registre v0.68 (entrée `v68-fte21-011` renommée).

Les quatre armes spécifiquement décrites par l'équipe : **4C2 Astra** (rafales répétées de trois), **2N1 Vajra** (lanceur de petites grenades), **6A Jaipur** (munition sabot divisée en **quatre** fragments après tir) et **8A7 Dambulla** (pistolet-mitrailleur). Le même dossier annonce **huit** armes dans l'extension, mais **les quatre autres ne sont pas identifiées ici** : ne pas inventer leurs noms ni les mettre en jeu avant recoupement.

### Capcom 1994 / Konami 1990 — planches distinctes
Pour **Capcom 1994**, le [catalogue arcade](https://www.spriters-resource.com/arcade/alienvspredator/) comprend 24 feuilles publiées, dont [Chrysalis](https://www.spriters-resource.com/arcade/alienvspredator/asset/55354/), [Razor Claws](https://www.spriters-resource.com/arcade/alienvspredator/asset/102110/), [Reine](https://www.spriters-resource.com/arcade/alienvspredator/asset/102122/) et [Alien générique](https://www.spriters-resource.com/arcade/alienvspredator/asset/21042/). L'[enregistrement du gameplay](https://www.youtube.com/watch?v=NVyv_4CWA94) a des repères de boss Chrysalis (~3:14), Razor Claws (~8:00), Arachnoid (~10:17), Power Loader (~21:50), Mad Predator (~29:42), Reine finale (~46:23). Des fiches supplémentaires pour **Defender, Smasher, Stalker, Royal Guard et Royal Facehugger** restent à rapprocher d'une planche et d'une animation exacte ; les noms d'archives ne valent pas réutilisation autorisée.

Pour **Konami 1990**, les feuilles [Type 1](https://www.spriters-resource.com/arcade/aliens/asset/121367/), [Type 3](https://www.spriters-resource.com/arcade/aliens/asset/121374/) et [Type 8](https://www.spriters-resource.com/arcade/aliens/asset/121412/) sont des désignations d'archivistes de sprites, **pas des castes officielles**. Une [capture de Ripley face aux Xénos violets](https://thekingofgrabs.com/2022/08/09/aliens-arcade/) est visible, mais aucun type numéroté ne lui a été arbitrairement attribué.

### Alien 3 et les titres antérieurs à 2000
**Alien 3 Genesis/Mega Drive** : [Xénomorphe debout](https://www.spriters-resource.com/sega_genesis/alien3/asset/30172/), [accroupi](https://www.spriters-resource.com/sega_genesis/alien3/asset/30173/) et [Guardian](https://www.spriters-resource.com/sega_genesis/alien3/asset/30174/) ; attention, debout et accroupi peuvent être des états d'animation, pas deux castes biologiques. **SNES** : [Aliens](https://www.spriters-resource.com/snes/alien3/asset/40934/) et [Alien Mother](https://www.spriters-resource.com/snes/alien3/asset/40940/) ont leurs pixels propres. **Game Boy** : [catalogue spécifique](https://www.spriters-resource.com/game_boy_gbc/alien3/) pour l'affichage du dessus, à ne pas reconstituer depuis Genesis.

**Aliens NES prototype** : [Xénomorphes](https://www.spriters-resource.com/nes/aliensprototype/asset/80839/) et [Chestburster](https://www.spriters-resource.com/nes/aliensprototype/asset/91554/) sont des plans d'un **jeu non publié**. Les inscrire dans les archives alternatives/cut et non comme modèle d'un jeu NES commercialisé.

**Éditions micro-ordinateurs** : [Alien 1984](https://www.mobygames.com/game/30151/alien/releases/), [Aliens 1986 Electric Dreams](https://www.computinghistory.org.uk/det/37365/Aliens/) et [Aliens Activision 1986 dite US Version](https://www.c64-wiki.com/wiki/Aliens_%28Activision%29) ont des moteurs/visuels différents. [Square MSX 1987](https://strategywiki.org/wiki/Aliens) est un autre titre japonais encore ; distinguer ses serpents de jeu des morphotypes de Xénomorphes. [Thanatos Encounter GBC](https://www.mobygames.com/game/52553/aliens-thanatos-encounter/screenshots/gameboy-color/522098/) est du pixel art top-down en **160 × 144**, pas les sprites de l'Infestation DS.

## Pipeline d'audit pour la suite
Priorité P0 : pages d'assets **nommées**, séquences animées, captures comparables, partie séparée par effet/mobile, vérification des plateformes et versions. Priorité P1 : portraits/skins et références de galerie à vérifier angle par angle. Chaque dossier a `verifiedViews=[]` tant qu'aucun contrôle humain film/jeu + modèle original + droits n'est terminé. En particulier :
- Objectif de recherche : **face, profils, dos, trois-quarts, détail tête, queue, armes et animations**. Les feuilles 2D de profil ne garantissent pas le dos.
- Rejet des mélanges : Capcom/Konami, NES prototype/retail, Genesis/SNES/Game Boy, film/jeu, MP/campagne, concept/rendu final, et fan-art/model moddé.
- Les pages de sprites tiers sont consultées pour comparer **sans exporter ou recopier leurs planches**. Les portfolios portant NoAI restent documentaires, non utilisés pour alimenter une génération sans consentement.

## Livrables techniques
[Validateur v0.69](../../scripts/validate_game_asset_evidence_v69.py) ; [ordres de recherche CSV/JSON](../../scripts/build_game_asset_orders_v69.py), publiés comme artefacts de CI. Cette passe n'ajoute **aucun sprite jouable au prototype** ; elle approfondit le catalogue d'exécution et corrige les identités insuffisamment référencées.
