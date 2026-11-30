# 130 — Fandom P2 : tous les médias, variantes, équipements et source 1:1 (v0.98)

**30 novembre 2026.** Après [P0 #128](128_FANDOM_P0_IDENTITY_GATES_V96.md) et [P1 #129](129_FANDOM_P1_PRIMARY_MEDIA_V97.md), les **128 fiches P2 de la v0.92** sont indexées dans la [copie locale de `alien_base`](../../data/franchise/references/fandom-p2-media-edition-triage-v98.json). SHA du blob central et de cette copie : `10e89e2ce441a556ec7ae9b53951cd337ce377e9`. Le moteur n'interroge jamais le dépôt privé.

## Récapitulatif des 128 fiches

| Nature originale | Nombre | Registre destiné à... |
| --- | ---: | --- |
| Faune et flore **non-Xénomorphes** | 30 | Biomes, interactions, ennemis possibles uniquement après preuve |
| Individus Xénomorphes | 33 | Boss/PNJ/noms narratifs par œuvre, **pas castes** |
| Véhicules Alien RPG | 15 → **17** | Références de véhicules, variantes de modèle, tourelles et projectiles |
| Hôtes | 10 | Personnages et sources d'incubation, pas aliens adultes |
| Figurines / gammes de jouets | 12 → **10** | SKU, années, peinture, accessoires et moules |
| Mécanismes biologiques | 10 | Sang acide, gelée royale et autres systèmes |
| Crossovers séparés | 8 | Campagnes tierces, hors continuité filmique |
| Boss/ennemis de jeux | 5 | Modèles spécifiques au titre, région et version |
| Armes et équipements | 4 | Corps, projectile, impacts et logique de déploiement |
| Synthétiques | 1 | Android Xéno XL1 (Norbert), pas biologie |

**Deux corrections concrètes** : `MX11A1 Hovertread` et `XT-37 Stinger` étaient placés par les catégories wiki parmi les *toys* ; l'[index du Colonial Marines Operations Manual](https://anyflip.com/voqqd/rcai/basic/) les décrit comme des véhicules de l'ALIEN RPG. L'original de 2021 est distinct de la [réédition Evolved Edition annoncée en précommande Q4 2026](https://freeleaguepublishing.com/shop/alien-rpg-2/colonial-marines-operations-manual/). **11 désignations** du livre de base sont rapprochées, mais les captures des illustrations ou modèles physiques ne sont pas certifiées.

## Références à traiter prioritairement dans les sprites

### Jeux 1990, 2001, 2002, 2010 et Evolution

- **[Winged Alien Head](https://avp.fandom.com/wiki/Winged_Alien_Head)**, *Aliens* arcade Konami 1990 : tête, ailes gauche/droite, cycle de battements, palettes foncée/brun clair. Ne pas inventer d'hôte chauve-souris ; ne pas assimiler à un Facehugger.
- **[Predalien LV-1201](https://avp.fandom.com/wiki/Predalien_%28LV-1201%29)**, *AVP2: Primal Hunt* 2002 : identité du Predalien jouable différente des **Predaliens du jeu de base 2001**. Le [manuel commercial AVP2 2001, imprimé p.35](https://manuals.plus/m/80b7f8b338cc0a93dfd1de5b751b4d6e271e91eed31f934119d52710179952f2.pdf), inspecté, interdit le headbite au Predalien dans cette version. Le Headbite avec mandibules évoqué pour *Primal Hunt* reste à contrôler dans le jeu 2002.
- **[Matriarch](https://avp.fandom.com/wiki/The_Matriarch)**, *Aliens vs Predator* 2010 : Queen boss de BG-386, corps, crête, interactions avec incendie et états de boss ; **chambre de captivité coupée** = concept séparé, jamais décor automatiquement livré.
- **[Smart Shield](https://avp.fandom.com/wiki/Smart_Shield)**, 2010 : concept **abandonné**, système de déploiement et bouclier imaginés, **non intégré au jeu retail**. Le [Predator Mine](https://www.moddb.com/games/avp2010/features/avp-abilities-weapons-equipment) est en revanche un équipement décrit dans le gameplay 2010.
- **[Super Predator-controlled Aliens](https://avp.fandom.com/wiki/Super_Predator-controlled_Xenomorphs)**, *AVP Evolution* : le Drone, Warrior, Runner et Praetorian sous contrôle et leurs **marquages rouges** restent quatre présentations à comparer au build exact, pas une nouvelle caste commune.
- **[Queen San Drad](https://avp.fandom.com/wiki/Queen_%28San_Drad%29)**, arcade Capcom 1994 : reine individuelle, **deux rencontres** ruche/vaisseau ; plusieurs phases de gameplay, pas deux individus.
- **Faune LV-1201** : [chameleon indigène et arthropodes](https://avp.fandom.com/wiki/LV-1201), pas le *Alien Chameleon* du scénario Twohy ni le Winged Alien Head Konami.

### BD, roman, biologie et fabrication

- **Norbert XL1** : synthétique Xénomorphe d'*Aliens: Hive* / *Harvest*, [bibliographie des rééditions](https://my.comics.org/issue/418670/) ; ne pas assimiler à un Drone organique et conserver les différences comics / roman.
- **Queen (Acheron) 1986** et **Queen (Antarctica) 2004** : deux **personnages/représentations cinématographiques**, rig/palette pratiques et CGI non interchangeables. Les scènes de mise à mort/ovipositor ont leurs own references distinctes.
- **Royal Jelly / Xenomorph blood** : props, VFX et gameplay de ressources/risques biologiques ; **pas deux nouvelles créatures**.
- **King**, **ReAction**, **M.U.S.C.L.E.** : noircir/dorer un jouet ou changer de blister ne démontre ni nouvelle caste biologique ni variante officielle du film. Pour toute figurine, enregistrer produit, SKU, année, sculpture, peinture et packaging.
- **AURORA** (CommTech, *Extinction* 2003) : frappe orbitale, marqueur et laser, pas fusil. **Blazer** : arme/émetteur porté par la classe militaire Predator du jeu, et non sa silhouette complète.

## Production : file de 768 tâches de preuve, sans asset copié

L'exporteur `python3 scripts/export_fandom_p2_v98.py --summary` et `--csv` décline les **128 sujets × 6 étapes** (identité source, titre/édition, frame d'origine, découpe anatomique/mécanique, multivues, droit/QA) en **768 ordres de contrôle**. Chaque tâche garde `RESEARCH_ONLY`, `productionAllowed=false`, `approvedSpritePNG=false`.

Les **21 sujets ciblés**, **11 rapprochements de sommaire** et **96 pistes encore sans source spécifique** ne sont **pas** des éléments livrés ; cela mesure uniquement la précision du travail documentaire. **Aucun PNG final, vue 1:1 certifiée, caste officielle, nouveau boss codé ou droit d'exploitation livré.**

CI : `python3 scripts/validate_fandom_p2_v98.py` contrôle les 128 identités et la parité du blob Alien Base, puis exporte les files CSV pour la revue humaine. Le contenu d'une URL tiers, des images et le gameplay du prototype ne sont pas certifiés par ce test.

## Faux positif visuel détecté et écarté

Une recherche d'images destinée au jeu **Aliens versus Predator 2 (2001)** renvoie du matériel promotionnel [« AVP 2 » de Manabu Inada](https://inadastudio.com/avp2-key-visuals), qui est en réalité le visuel japonais du **film *Aliens vs. Predator: Requiem* de 2007** ([identification de la campagne](https://www.avpgalaxy.net/forum/index.php?topic=65322.0)). Ne pas réutiliser cette silhouette pour le **Predalien jouable de *Primal Hunt* 2002** ou les personnages du jeu de 2001. [Référence rejetée et enregistrée](../../data/franchise/references/avp2-image-title-collision-v98.json), parité SHA `32741b152f4f31372937c28f70c162f0985607e8` ; **aucune image copiée** et **aucune vue certifiée**. Le validateur v98 vérifiera aussi cette quarantaine.
