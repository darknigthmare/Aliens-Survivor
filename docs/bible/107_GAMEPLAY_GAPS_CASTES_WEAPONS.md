# 107 — Audit **GAMEPLAY** des castes, variantes et armes insuffisamment couvertes (v0.77)

**Date : 30 novembre 2026 · Périmètre : Aliens: Survivor / Alien Base · Type de livraison : bible, inventaire de séquences et ordres de production 2D.**

Suite des chapitres [98–106](106_UNDERREFERENCED_CASTES_ARMS.md), cette passe change de stratégie : partir des **campagnes filmées, combats de boss, inventaires en jeu, armes réellement équipées, portées des projectiles et états jouables** plutôt que d'étendre uniquement les listes de castes nominatives. Les noms et les rôles sont comparés aux registres v0.68, v0.69, v0.74 et v0.76 existants.

## Bilan vérifiable

- **[277 fiches de manque gameplay](../../data/franchise/references/gameplay-gap-frames-v77.json)** distribuées sur **19 jeux/familles ou versions** ; ceci correspond à des **détails de gameplay/états/FX/armes/attaques et obligations de recherche**, pas 277 castes ou armes officielles nouvellement découvertes.
- **58 pistes sources** : vidéos complètes, guides de jeu, bestiaires, notes de développeur, critiques contemporaines, supports originaux, captures de gameplay ou prévisualisations. Toutes sont liées à une édition/version ; des sources documentaires seules n'ont pas statut de « gameplay visualisé ».
- **105 repères chronologiques d'auteur de vidéo**, vers les campagnes, boss, arsenaux et variantes ; horodatages **non vérifiés sur la vidéo à l'image**.
- **17/17 familles du catalogue v0.68** possèdent désormais au moins une piste de vidéo, sans conclusion exhaustive sur toutes leurs variantes, plateformes ou mises à jour. [Matrice de couverture](../../data/franchise/gameplay-coverage-v77.json), avec **12 familles de médias/ports supplémentaires à capturer**.
- Un audit des captures web a distingué un HUD **« Cystic Warrior »** d'*AVP: Extinction* et une capture des **Aliens roses volants/au sol de Konami**. Ces images n'apportent qu'une observation d'état ou couleur, **ni un turnaround ni une comparaison homologuée 1:1**.
- Correction de provenance : la capture *Cystic Warrior* n'étaye **plus** les quinze autres fiches *Extinction* qui l'héritaient par erreur ; la capture Konami rose ne sert **plus** aux seize autres éléments Konami.
- **Zéro vidéo complète regardée image par image, zéro frame de vidéo homologuée, zéro sprite final 1:1, zéro licence de redistribution**. Les éléments de jeu et de patch cités doivent passer les portes de QA détaillées ci-dessous.

## 1. Périmètre : 277 fiches réellement créées

| Jeu, plateforme et édition | Fiches v0.77 | Gameplay à comparer en priorité |
|---|---:|---|
| *Aliens versus Predator: Extinction* 2003 PS2/Xbox | 45 | Warrior cystique, évolutions Praetorian → Carrier/Ravager, charges Facehuggers, armes + upgrades Predator, Marine et déployables |
| *Alien vs Predator* Capcom arcade 1994 CPS2 | 20 | Chrysalis et Royal Guard de couleur différente au stage 7, Queen liée/détachée de son sac, armes de ramassage et animations des boss |
| *Aliens* Konami arcade 1990 | 19 | Pink flyers/ground, facehugger vert, sauteurs, boss biomécaniques, projectiles acides/électriques, M56 arcade et armes temporaires |
| *Aliens: Colonial Marines* 2013 MP | 19 | Soldier/Lurker/Spitter et déblocages de coups, Crusher/Boiler cartes limitées, mods d'armes Marine ; exclure les mods de fans |
| *Aliens: Fireteam Elite 2* 2026 | 22 | 6 pistes de gameplay prérelease + **16 éléments Patch 4** textuellement attestés, dont **5 armes** distinctes de 2021 |
| *Aliens vs Predator* Rebellion 2010 | 15 | Specimen 6, Matriarch, Abomination, six armes Marine, quatre armes Predator, skins/animation 2010 distincts |
| *Aliens vs Predator 2* PC 2001 | 13 | acquisition de Combstick, Netgun, Speargun, Disc, Remote Bomb, Energy Sift et la Reine ; pas le contenu Primal Hunt |
| *AVP: Primal Hunt* extension PC 2002 | 11 | Predalien jouable, Corporate Dunya, Predator et artéfact, Energy Flechette, défenseurs déployables |
| *Aliens: Dark Descent* 2023 | 12 | Crusher, Guardian, cinq rencontres Queen, géant final, attaques et états spécifiquement datés par mission |
| *Alien Trilogy* 1996 PS1 + versions DOS/Saturn | 12 | trois rencontres Queen, portage et censure allemande, Dog Alien juvénile, armes FPS et charges |
| *Aliens versus Predator Classic 2000 / Gold* | 12 | Skeeter, Smartgun, SADAR, armes et bonus, Praetorian/Xenoborg/Predalien ; Gold/Classic à comparer |
| *AVP: Evolution* mobile 2013 + remaster iOS 2015 | 11 | Facehugger Call, netgun, mines, améliorations ; ne pas projeter un modèle remaster 3.0 sur le build original |
| *Alien: Isolation* 2014 | 10 | Flamethrower, Bolt Gun, quatre dispositifs artisanaux et états de leurres, traqueur, IA Alien |
| *Aliens: Fireteam Elite* 2021/Pathogen 2022 | 10 | Burster, Prowler, Spitter, Monica, Irradiated Spitter, Queen base vs Pathogen |
| *Alien: Rogue Incursion* PS VR2 2024 | 13 | **M41 Prototype**, shotgun, revolver, Tacticals, motion tracker posable, plasma torch, gestes des deux mains, Warrior/Facehugger |
| *Alien: Rogue Incursion — Evolved Edition* 2025 | 9 | Warrior/Praetorian, œufs sur toute surface, contrepartie non-VR ; pas les interactions PS VR2 |
| *AVP Jaguar* 1994 Atari | 8 | armes et respawn spécifiques aux campagnes Alien, Predator et Marine |
| *Alien 3: The Gun* Sega arcade 1993 | 8 | deux embranchements distincts, jauge de puissance/fuel, bombe, giant Facehugger |
| *Aliens: Infestation* 2011 Nintendo DS | 8 | boss Jockey-Xeno, Gorilla Alien, deux Queen, « Uber Queen » = **nom de vidéo non homologué** |
| **Total** | **277** | Un même parent peut apparaître plusieurs fois pour des animations/variantes réellement distinctes |

## 2. Séquences de gameplay : où trouver les formes et armes

Les liens ci-dessous renvoient aux **vidéos sources**, et non à des sprites copiés. Les repères complets sont dans `gameplay-gap-frames-v77.json`.

### [AVP Extinction — Alien, Marine et Predator (2003)](https://www.youtube.com/watch?v=Ll905Ds3pUY)

Le longplay Alien décrit le bestiaire à **2:24:05** ; facehugger à **2:32:40**, Warrior **2:44:40**, Praetorian **2:53:19**, Queen **2:57:08**, Carrier **3:01:05** et Ravager **3:04:58**. À recouper avec le [longplay Predator](https://www.youtube.com/watch?v=Gz_bXpglOjI) (bestiary **2:44:18**, Stalker 3:03:38, Disc Master 3:07:21, Hydra 3:14:35, Blazer 3:18:45, Predgun 3:22:18) et [Marine](https://www.youtube.com/watch?v=Uh2BDj5nU5Y) (SADAR 3:17:23, ExoSuit 3:20:25). Chaque entrée doit détailler **base / upgrade / projectile / FX / mort / morphing** et distinguer **« Cystic Warrior »** comme état potentiellement amélioré, pas espèce nouvelle présumée.

### [Capcom 1994 — Arcade CPS2](https://www.youtube.com/watch?v=UvtOs1B1Mrg)

**8:23** (première Queen et sac), **30:39** (début stage 7), **42:44** (combat final). Le [guide gameplay](https://gamefaqs.gamespot.com/arcade/583716-alien-vs-predator/faqs/34476) indique des palettes tardives de Chrysalis et Royal Guard ; captures à vérifier avant de figer une palette, et **ne pas réutiliser les sprites historiques hébergés par des tiers**.

### [Konami arcade 1990](https://www.youtube.com/watch?v=Ugh9Xhrrb7g)

Des images de gameplay identifient des créatures roses volantes/au sol et des attaques visuellement étrangères au film de 1986. Les **timestamps fournis par ce longplay sont des placeholders**, donc le registre ne possède **aucun ancrage temporel falsifié** pour ses dix-neuf fiches. Définir un double suivi Japon/monde (APC, boss et séquence de niveaux).

### [AVP2 retail 2001 — séquence d'acquisition Predator](https://www.youtube.com/watch?v=S9mZQa7ZdIc)

Repères publiés dans la description : Combstick **7:11**, Netgun **50:57**, Plasmacaster/Medicomp/Energy Sift **56:07**, Speargun **58:35**, Disc **1:16:00**, Queen **1:46:12**. La bible doit extraire **chaque projectile, filet, lance, cône de visée et mouvement de retour** ; ces armes n'appartiennent ni à l'inventaire Marine ni automatiquement aux versions 2010.

### [Primal Hunt 2002 — jeu autonome d'extension](https://www.youtube.com/watch?v=BFL4u_7Yd0Q)

La [compilation avec chapitres](https://www.youtube.com/watch?v=aHLIChEjr8M) croise les deux jeux : **1:09** Predator Primal mission 1 ; **47:10** Corporate mission 1 ; **1:38:33** Predalien mission 2. Seuls les chapitres explicitement désignés « Primal Hunt » peuvent servir à certifier l'identité d'édition. Energy Flechette et Self Destruct restent **expansion-only**, le second relevant du multijoueur et **non prouvé par le longplay campagne**.

### [AVP 2010 — campagnes complètes Xbox 360](https://www.youtube.com/watch?v=20Rb_PdyTHU)

Début Marines **0:00:57**, Predator **2:05:28**, Alien **3:22:15**, Survival **4:07:56**. Le [guide d'époque](https://www.moddb.com/games/avp2010/features/avp-abilities-weapons-equipment) couvre les armes et capacités. Séparer **Specimen 6 / Matriarch / Abomination** et les modes tir/chauffe/plasma, pas un seul mesh réutilisé.

### [Dark Descent — combats de boss 2023](https://www.youtube.com/watch?v=sq3mvlXHK5I)

Crusher **28:42**, Queen **29:50** puis **34:55**, **36:54**, **42:38**, **1:13:58**, Guardian **31:11**, géant final **1:29:13**. Plusieurs rencontres ne signifient **pas** plusieurs nouvelles reines. Le nom officiel du géant final et du Guardian doit être vérifié au HUD et dans le jeu commercial.

### [Infestation DS — boss](https://www.youtube.com/watch?v=deZMyVTMW6M)

Queen **41:42**, Jockey-Xenomorph **1:36:38**, deuxième Queen **2:22:11**, Gorilla **3:05:51**, boss final **4:56:52**. Le titre « Uber Queen » provient de l'auteur de la vidéo, pas d'une preuve nommée en jeu.

### [Isolation — gameplay PS4 2014](https://www.youtube.com/watch?v=4MBCalcTyko)

Repères des **missions**, non des armes : M3 0:43:37, M7 2:04:00, M10 2:56:53, M14 5:06:25. Pour chaque objet : **tenu → jeté/posé → armé → activé → projectile/FX → consommé**. Le Noisemaker ne tire pas et le Flamethrower doit rester un outil de dissuasion contre l'Alien, pas une arme létale canonique.

### [Rogue Incursion VR 2024](https://www.youtube.com/watch?v=6hz8E9lHGDY) et [Evolved Edition 2025](https://www.youtube.com/watch?v=cmxXTowroyU)

Le [développeur sur PlayStation](https://blog.playstation.com/2024/11/18/alien-rogue-incursion-new-story-trailer-gameplay-details/) détaille précisément **M41 Prototype Pulse Rifle / Shotgun / Revolver / Tacticals** et **Motion Tracker / Plasma Torch / Health Stims / Tablet**. Le jeu VR original utilise des saisies corporelles et rechargements physiques. **Ne pas copier cette mécanique à l'édition à écran plat de 2025 sans preuve.**

### [Evolution 2013 — remaster iOS 3.0 montré en 2015](https://www.youtube.com/watch?v=O2pv55_oZ8E)

La vidéo porte sur les premières missions Alien du **remaster**, et non nécessairement sur les fichiers de lancement 2013. [Guide de 2013](https://www.pocketgamer.com/alien-vs-predator-evolution/which-side-are-you-on-in-aliens-vs-predator-evolution-for-ios-and-android/) pour Facehugger Call, Netgun, mines et évolution du personnage ; pas de modèle multi-vues certifié.

### [AVP Classic2000 / Gold — trois campagnes](https://www.youtube.com/watch?v=jKiaeJ1VK6Y)

Le créateur signale que sa vidéo **n'inclut pas les missions bonus**. Il faut donc capturer les formes Xenoborg, Predalien, Praetorian et les armes selon leur apparition attestée en édition Gold/Classic, et **chercher les niveaux bonus à part**.

### [Fireteam Elite 2 — source éditoriale post-lancement du 24 novembre 2026](https://www.daybreakgames.com/press/afe2/article/afe2-112426-patchnotes)

C'est une **source primaire écrite, pas du gameplay filmé**. Elle confirme cinq ajouts : **M41A3 Pulse Burst**, **N79 EVA Laser II**, **Thunderbolt Mk.3**, **CMP-1 Compass Cryo Disperser** et **M240A2**. Warden, Gasbag, Engineer Husk, Bulwark, Igniter, Bombadier (orthographe de la source), Enforcer, Containment et les tourelles présentent des états particuliers à capturer. Un **ennemi synthétique/hybride/nommé** ne doit pas être classé Xénomorphe par supposition. Ne pas fusionner les modèles 2026 avec leurs noms voisins du jeu 2021.

## 3. Classification des manques : ne pas multiplier les castes artificiellement

**Parent biologique** : une caste attestée pour un jeu/continuity donnée. Ex. Warrior, Praetorian, Queen. Les noms identiques de *Colonial Marines*, *AVP2*, *Fireteam* et *Dark Descent* ne prouvent pas un mesh identique.

**État jouable / upgrade** : Cystic Warrior, Carapace upgrade, Carrier avec 6/12 Facehuggers, Ravager qui se régénère, Lurker Shockwave Pounce, Spitter Acid Rebound, Queen sac attaché ou détaché. Enregistrer `parentName`, une animation et des VFX, pas une nouvelle espèce par défaut.

**Variante palette / édition** : boss Capcom stage 7, sprites Konami roses, ennemis remplacés dans la censure allemande de Trilogy, AVP Evolution iOS 3.0 comparé à 2013, VR 2024 vs Evolved 2025. Le choix édition/région est obligatoire.

**Arme/équipement atomique** : arme portée, charge, tir, projectile, dispersion, dégâts, impact, gaine/chargeur, bonus, retour du Disc, chaine/câble/net, pompe et cartouches, trainée de missile, tourelle/visée, souffle de flamme, puddle acide et hôte/facehugger séparés.

**Contenu concept/coupé/moddé** : marquage distinct du jeu vendu. Un fan mod 2026 ne prouve pas l'existence de Praetorian dans le MP commercial 2013 ; un bonus absent d'un longplay ne doit pas être présenté comme absent du jeu.

## 4. Priorité opérationnelle et export

La source doit être conservée avec son **URL, édition, vidéo, horodatage, niveau de preuve, vues et parties mobiles**. [Validateur](../../scripts/validate_gameplay_gap_v77.py) :

```bash
python3 scripts/validate_gameplay_gap_v77.py --validate
python3 scripts/validate_gameplay_gap_v77.py --summary
python3 scripts/validate_gameplay_gap_v77.py --csv > workorders-v77.csv
python3 scripts/validate_gameplay_gap_v77.py > workorders-v77.json
```

**P0 :** version/continuity impossible à homologuer ; noms de boss douteux ; contenu bonus non filmé ; ennemis synthétiques vs Xénomorphes ; projet WIP vs release. **P1 :** vidéo chapitre connu mais capture exacte non relevée, repérer plans et attaques. **P2 :** URL de vidéo repérée mais item sans minute fiable, identifier la bonne séquence. La CI fabrique la file, pas des sprites.

Exigences de QA avant passage au dessin définitif : (1) capture de gameplay du **bon jeu, bon build, bonne plateforme** et provenance, (2) vues comparables et anatomie/armes visuellement contrôlées, (3) mouvements par direction, (4) sprites séparés du corps/arme/projectiles/VFX, (5) droits d'utilisation contrôlés. **Rien de cela n'a été homologué par cette passe de recherche.**

## 5. Reste de la franchise : 12 lots hors catalogue principal à traiter en gameplay

Voir [matrice de couverture v0.77](../../data/franchise/gameplay-coverage-v77.json) : *AVP Requiem* PSP vs J2ME, *Aliens Unleashed*, *Thanatos Encounter*, *AVP* SNES, *AVP* Superscape/BREW, *Alien 3* NES/Genesis/Game Gear/SMS/GB, les deux *Aliens* 1986/1987, Square MSX, le projet PS2 2002 **annulé** (pas de retail gameplay), et les différences de versions régionales. Ce registre est une **file de recherches**, pas une déclaration que toutes les versions sont couvertes visuellement.

**Conclusion de production :** la bible peut maintenant cibler les **277 tâches de gameplay sur 19 familles**, avec une comparaison explicite des **17 jeux du catalogue de base**. Aucune nouvelle ligne n'est classée automatiquement comme sprite final ou espèce canonique. Le prototype jouable n'a pas été modifié dans cette livraison.
