# 104 — Audit des références des jeux Alien / AVP (v0.74)

**Date : 30 novembre 2026** · Suite du [chapitre 103](103_CLASSIC_GAMES_ASSET_QA.md).

## Bilan vérifiable

Le [registre v0.74](../../data/franchise/references/game-frame-evidence-v74.json) contient **79 nouveaux dossiers** sur **7 jeux/familles**, avec **29 références documentaires**, cinq observations d'images en **vignettes seulement** et sept divergences explicites de version.

Surtout, **87 fiches du catalogue v0.68, réparties sur huit familles de jeux, avaient une deuxième référence appartenant au mauvais jeu**. Elles ont été corrigées en conservant leurs identifiants et l'historique de leurs anciens liens. Le catalogue v0.68 contient désormais **43 URLs**, contre 30 avant cette passe.

| Jeu concerné | Dossiers v0.74 |
|---|---:|
| EXT03 | 15 |
| TRILOGY96 | 16 |
| KON90 | 18 |
| ED86 | 13 |
| ACT86US | 6 |
| MSX87 | 3 |
| ACM02PS2 | 8 |

**État de conformité : 0 sprite final, 0 vue homologuée 1:1 et 0 droit de réutilisation acquis.** Une page de capture, un manuel ou une vignette ne garantissent pas une vue arrière, une animation ou un asset exact.

## Les huit erreurs d'attribution corrigées

| Jeu cible | Ancienne seconde source incorrecte | Nouvelle piste correcte |
|---|---|---|
| AVP2 (2001) | Extension Primal Hunt | Captures du jeu de base |
| Aliens Konami (1990) | Boss d'AVP Capcom (1994) | Captures Konami GX875 |
| AVP 1999 / Classic 2000 | AVP2 de 2001 | Captures du jeu 1999 |
| Dark Descent | Fireteam Elite | Bestiaire Dark Descent |
| Rogue Incursion VR | Alien Isolation | Fiche officielle PS VR2 |
| Alien 3: The Gun | Aliens Konami | Fiche de la borne Sega |
| Alien Trilogy | Boutique AVP Classic et **mauvais ID MobyGames** | MobyGames **1267** et captures propres à Trilogy |
| AVP Evolution | Galerie AVP 2010 | Archive du jeu mobile Evolution |

Le registre [v0.68 rectifié](../../data/franchise/references/games-castes-weapons-multiref-v68.json) conserve `originalSourceIdsBeforeV74` pour reconstituer les erreurs, et les contrôles CI interdisent leur retour.

## AVP: Extinction (2003) — anatomie et gameplay des unités

Le [manuel officiel PlayStation 2 EA](https://gamingalexandria.com/ps2/Aliens%20Versus%20Predator%20Extinction/Aliens%20Versus%20Predator%20Extinction%20-%20Manual.pdf), [guide d'unités](https://www.avpgalaxy.net/games/avp-extinction/aliens/) et [entretien du studio Zono](https://www.avpunknown.com/games/2000/avpextinction) permettent d'isoler les étapes suivantes :

- **Praetorian Egg → Praetorian Facehugger → Praetorian**, puis possibilité de transformation en **Queen**, **Carrier** ou **Ravager**.
- **Carrier** : transport de **6 Facehuggers** (jusqu'à **12 après amélioration**) ; décès sous certaines armes entraînant sortie des Facehuggers et projection d'acide, distinct d'une mort par feu.
- **Ravager** : lames corporelles et état de récupération après blessures graves lorsque l'amélioration est acquise.
- **Drone** : transport d'hôtes et création de Hive Nodes ; **Runner** : spores empoisonnées et mort explosive par feu ; **Warrior** : projections acides, récupération de membres.
- **Predgun** : états replié/déployé et projectiles distincts. **Shrine** : unité de soutien Predator avec champs de recharge et multi-rayons.

La capture visuelle du PDF EA n'a pas pu être effectuée (fichier de 36,6 Mo au-delà de la limite). Les faits du manuel sont référencés en **texte**, mais les illustrations ne sont pas certifiées comme vues 1:1.

## Alien Trilogy (1996) : la censure allemande varie selon la plateforme

[Archive des éditions](https://www.mobygames.com/game/1267/alien-trilogy/), [fiche allemande PlayStation SLES-00246](https://ogdb.eu/index.php?gameid=12688&section=game) et [capture Saturn allemande](https://www.mobygames.com/game/1267/alien-trilogy/screenshots/sega-saturn/317107/) montrent des écarts substantiels.

**DOS allemand :** les ennemis humains et cyborgs sont globalement remplacés par des créatures. **PlayStation allemande :** les Company Soldiers et Security Guards manquent, mais certains **Company Synthetics et Alien Handlers demeurent présents, notamment aux niveaux 17 et 18**. Les captures de l'édition Saturn allemande documentent encore des substitutions dans des scènes particulières.

Le [cyborg DOS](https://www.mobygames.com/game/1267/alien-trilogy/screenshots/dos/34090/), la [Reine DOS](https://www.mobygames.com/game/1267/alien-trilogy/screenshots/dos/34102/) et les [Facehuggers PlayStation](https://www.mobygames.com/game/1267/alien-trilogy/screenshots/playstation/193863/) sont trois sources d'images indépendantes **par objet et version**. Seule la vignette PlayStation a été partiellement observée, montrant le HUD et des formes au sol : aucun arrière d'animal ou turnaround certifié.

## Konami Aliens (1990) : deux versions régionales à garder séparées

Selon [l'archive de la carte GX875](https://www.arcade-history.com/game/63/aliens-model-gx875) et [la comparaison des versions](https://www.avpcentral.com/aliens-the-arcade-game) :

- **Hors Japon : huit étapes**, dont deux passages en APC ; Newt intervient dans l'histoire.
- **Japon : six étapes**, sans les séquences APC ni Newt ; changements de fréquence, de couleurs et de comportement des ennemis.
- Des adultes roses/marron deviennent violets et des Facehuggers verts deviennent couleur chair dans certains écrans japonais. L'attaque finale de la Reine peut projeter des **images d'elle-même** plutôt qu'un tir conventionnel.
- Les Aliens orange bondissants, volants et surgissant des murs ou du sol appartiennent aux variantes **du jeu**, pas au bestiaire filmique 1:1.

Cinq vignettes ont fait l'objet d'une observation limitée, dont le [boss rose/organique et la structure biomécanique](https://nosolobits.com/es/publicacion/1660/recordando/retro-review-de-aliens-arcade), le [Power Loader doré](https://thegamehoard.com/2020/03/30/aliens-arcade/) et l'[Alien ailé magenta](https://www.avpcentral.com/pink-xenomorph-rarest-xenomorph-color). Leurs formes et leurs couleurs sont décrites dans le registre, mais **les deux boss représentés ne reçoivent pas de nom de caste inventé**. La [capture Final Boss](https://www.mobygames.com/game/63151/aliens/screenshots/arcade/858763/) doit encore être comparée au jeu de la région exacte.

## Aliens 1986–1987 : deux jeux différents, pas un recolor

[Aliens Electric Dreams britannique (Spectrum, 1986)](https://www.zx-spectrum-archive.uk/titles/115-aliens) dispose d'un équipage de six personnes contrôlées via des **portraits, caméras et moniteurs** : Ripley, Hicks, Gorman, Vasquez, Bishop et Burke. Les ennemis apparaissent sur les écrans de caméra. Ces portraits ne prouvent pas la présence de corps complets pour des sprites de gameplay. Les critiques contemporaines donnent deux tailles de carte incompatibles, **255 et 248 salles** : la carte exacte reste non vérifiée.

[Aliens US Version Spectrum (1987)](https://www.zx-spectrum-archive.uk/titles/116-aliens-us-version) est l'adaptation d'un autre jeu Activision sorti sur Commodore 64 en 1986. Il se compose de plusieurs séquences de gameplay, contrairement au grand labyrinthe du jeu britannique. [L'archive US](https://worldofspectrum.net/item/0000163/) mentionne un refus de distribution des supports : la bible en conserve la provenance, **sans récupérer ni publier les binaires**.

La version [Square sur MSX (1987)](https://files.techinfo.newmsx.nl/Magazines/JP/MSX%20Fan/MSXFAN198704.pdf) possède encore une autre filiation. Le magazine japonais a été indexé en texte, mais son PDF n'a pas été inspecté comme référence graphique de sprites.

## Colonial Marines Check Six / EA (PS2, annulé en 2002)

Le [dossier historique](https://www.avpgalaxy.net/games/aliens-colonial-marines-ps2/), les [concepts retrouvés en 2021](https://www.avpgalaxy.net/2021/09/06/check-out-a-cinematic-trailer-screenshots-and-concept-art-for-the-cancelled-ps2-aliens-colonial-marines/) et la [confirmation de l'annulation en 2002](https://www.gamespot.com/articles/aliens-colonial-marines-canceled/1100-2885319/) concernent un FPS PS2 jamais commercialisé, indépendant de l'épisode Gearbox 2013. Les nouveaux Xénomorphes non nommés, la salle des œufs, le scénario du Sulaco et l'animatique sont des **pistes de préproduction**. Il ne faut ni leur inventer une apparence finale ni les présenter comme des assets supprimés d'une sortie retail.

## Pipeline de production

Le [validateur v0.74](../../scripts/validate_game_frame_evidence_v74.py) interdit les sources issues du mauvais jeu, les identifiants non résolus et les statuts visuels artificiellement validés. Le [générateur de tâches](../../scripts/build_game_frame_orders_v74.py) fournit des exports **JSON et CSV** avec l'édition, la preuve exacte, les vues manquantes, les composants mobiles/projectiles et la vérification des droits.

**Suite prioritaire :** comparer les assets aux captures originales de leur région/plateforme, recueillir face, dos, profils et phases d'attaque, puis produire des sprites atomiques après contrôle. Aucun média commercial tiers n'est copié dans GitHub.
