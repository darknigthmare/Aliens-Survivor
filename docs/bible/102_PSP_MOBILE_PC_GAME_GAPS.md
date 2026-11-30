# 102 — Jeux oubliés : PSP 2007, mobiles 2003–2007, Game Boy, AVP 1999/2001

**30 novembre 2026 · Passe documentaire v0.72.** Suite de [101](101_ROGUE_INFESTATION_ACM_AUDIT.md), sans mélanger les designs des films, des ports et des versions rétro.

## État réel et métriques

Le [registre structuré](../../data/franchise/references/games-mobile-psp-evidence-v72.json) contient **127 fiches de recherche** sur **9 versions/familles**, avec **47 pages sources**, dont **21 pages pointant vers une capture individuelle**, **33 liens vers des ID hérités**, 4 exclusions documentées et 4 contradictions ou distinctions de version. Les **15 missions PSP** ont des repères de vidéo issus d'une description, mais pas un contrôle image par image.

| Version | Fiches | Focus |
|---|---:|---|
| PSP07 | 36 | 15 missions, ennemis, boss et équipements |
| AVPRM07 | 18 | campagnes vue du dessus, score asynchrone, captures |
| UNLEASH03 | 14 | petits écrans J2ME 128×128, Synth Hugger/Drone |
| AVP2DM04 | 10 | plateforme Superscape 2004 (3 races) |
| AVPFIGHT04 | 6 | combat Wicked Witch 2004 distinct |
| AVP3DB06 | 10 | rail shooter BREW 2006, 5 niveaux |
| LASTGB93 | 12 | The Last of His Clan Game Boy 1993 |
| AVP2PC01 | 15 | PredAlien, exosuits et boss Windows 2001 |
| AVP99PC | 6 | Xenoborg, Praetorian et Queen 1999 |

Tous les statuts restent **non certifiés 1:1** : 0 sprite final, 0 turnaround homologué, 0 autorisation d'usage des visuels. Une page de capture **nommée** ne signifie pas que ses pixels ont été réellement comparés ; les liens servent d'ordres de vérification.

## AVP: Requiem PSP — les véritables ennemis et le véritable boss

[Archive du jeu PSP](https://www.avpgalaxy.net/games/avp-requiem/), [Bestiaire détaillé](https://www.avpgalaxy.net/games/avp-requiem/enemies/) et [Arsenal complet](https://www.avpgalaxy.net/games/avp-requiem/predator-weapons-equipment/) confirment :
- **Warrior** : silhouette combinant des références *Resurrection* et *Requiem*, attaques de saut.
- **Praetorian à crête** : design plus lourd avec queue en massue. La dénomination biologique exacte reste l'appréciation de l'archive et doit être recoupée avec le jeu.
- **Humains** : Garde nationale, police et civils/soignants, tous différents des militaires USCM.
- **APC/tank** : affrontement du niveau *Main Street* utilisant l'environnement ; pas un mini-boss Xénomorphe.
- **Hélicoptère** : dernier boss réellement affronté, présent également dans *The Power Station*.

**Exclusions critiques pour la production** : aucun **Predalien**, aucun **Runner** et aucun **Facehugger vivant ennemi des niveaux** dans la version PSP commerciale documentée. Les corps de Facehuggers sont des objets de mission. La **Reine** apparaît dans la **cinématique finale**, elle n'est **pas** le dernier boss jouable. Ces quatre corrections sont consignées dans `exclusions` et ne doivent pas supprimer les mêmes organismes d'autres jeux.

### Arsenal du Wolf PSP

[Guide des armes](https://www.avpgalaxy.net/games/avp-requiem/predator-weapons-equipment/) : lames de poignet, Shoulder Cannon simple/double, Combistick, Shuriken, Smart Disk, canon portable, casque et visions Predator, invisibilité, carte et mines de mission. **Un double Shoulder Cannon ne produit pas automatiquement deux tirs simultanés** : le jeu alterne les canons, et des tirs pleinement chargés peuvent fusionner. Le **Smart Disk** a des états charge, vol et récupération ; le **Trip Mine** sert aux deux grandes destructions de décor précisées par le guide, pas à une boucle de mines de défense générique.

### Les 15 missions PSP ont désormais des chapitres

[Longplay NTSC indexé](https://www.youtube.com/watch?v=rkQhiTiLQuI) : `Arrival 00:01:14`, `Crash Site 00:08:28`, `Upper/Deep Sewers`, `Suburbs`, `Forest`, `High School`, `Power Station Exterior/Interior`, `Cemetery`, `Back Streets`, `Store`, `Main Street`, `Hospital Exterior/Interior`. Les repères détaillés sont dans `missionsPSP`. Une [deuxième capture longplay](https://www.youtube.com/watch?v=5po3lZoIX3M) permet de recouper, mais ses minutages varient selon le cheminement. Les chapitres proviennent des **descriptions vidéo**, pas de photogrammes certifiés.

## AVP: Requiem mobile 2007 — autre moteur, autre roster

[Fiche J2ME/BREW](https://www.mobygames.com/game/53286/avp-requiem/) et [entretien du créateur Greg Herboek](https://www.avpgalaxy.net/website/interviews/greg-herboek-2/) : jeu **2D top-down**, campagnes Alien et Predator. Les **10 catégories d'ennemis** annoncées ne sont **pas toutes nommées**, et ne doivent pas être inventées. Les captures originales [combat Predator contre Marine](https://www.mobygames.com/game/53286/avp-requiem/screenshots/j2me/529460/), [départ Predator](https://www.mobygames.com/game/53286/avp-requiem/screenshots/j2me/529464/) et [confrontation Alien-Predator](https://www.mobygames.com/game/53286/avp-requiem/screenshots/j2me/529463/) sont en **240×320**.

Le classement **Tournament** est **asynchrone** : scores téléchargés et compétition de factions, rafraîchis toutes les deux semaines ; ce n'est **pas un mode PvP en temps réel**. Le designer explique le déblocage du Predator après **trois niveaux Alien**, tandis que l'archive indique une structure de **5 niveaux Alien + 6 niveaux Predator**. Ce n'est pas nécessairement contradictoire (déblocage avant la fin de campagne), mais le seuil doit être vérifié sur une version de téléphone précise. L'entrée `mega-mobile-043` du registre 2026 précédent est reliée à cette résolution documentaire.

## Aliens: Unleashed 2003 J2ME — captures précises 128×128

[Index de douze écrans](https://www.mobygames.com/game/45263/aliens-unleashed/screenshots/) et des pages individuelles pour [Synthetic Hugger](https://www.mobygames.com/game/45263/aliens-unleashed/screenshots/j2me/421581/), [attaque du Hugger](https://www.mobygames.com/game/45263/aliens-unleashed/screenshots/j2me/421574/), [Drone](https://www.mobygames.com/game/45263/aliens-unleashed/screenshots/j2me/421584/), [ennemi ressemblant à un primate](https://www.mobygames.com/game/45263/aliens-unleashed/screenshots/j2me/421577/), [équipement après combat](https://www.mobygames.com/game/45263/aliens-unleashed/screenshots/j2me/421576/) et [coup critique](https://www.mobygames.com/game/45263/aliens-unleashed/screenshots/j2me/421583/). La créature décrite comme un singe n'est **pas** attribuée à une nouvelle caste. L'index de captures ne fournit pas les images de face/dos de tout le bestiaire : seules les légendes sont retenues, sans extrapoler un modèle HD.

## Les trois jeux AVP mobiles 2004–2006

- [AVP Superscape 2D (2004)](https://www.mobygames.com/game/183031/avp-alien-vs-predator/) : plateforme latérale, trois factions jouables dont deux à débloquer, illustrées par [sélection des races](https://www.mobygames.com/game/183031/avp-alien-vs-predator/screenshots/j2me/1110824/), [niveaux](https://www.mobygames.com/game/183031/avp-alien-vs-predator/screenshots/j2me/1110825/) et [début de la mission](https://www.mobygames.com/game/183031/avp-alien-vs-predator/screenshots/j2me/1110827/) en **176×208**. L'ice pick, le disque, le canon plasma et le filet restent des armes candidates à recouper dans les captures.
- [AVP Wicked Witch (2004)](https://www.mobygames.com/game/183076/avp-alien-vs-predator/) : **jeu de combat 2D différent**, avec [début d'un round](https://www.mobygames.com/game/183076/avp-alien-vs-predator/screenshots/j2me/1110818/) et [combat Predator (version espagnole)](https://www.mobygames.com/game/183076/avp-alien-vs-predator/screenshots/j2me/1110822/). Le texte traduit n'implique pas de variation d'anatomie ni de nouveau costume.
- [AVP Superscape 3D BREW (2006)](https://wakkatobakka.github.io/qualcomm-brew-archive/games/aliens-vs-predator-3d--avp/index.html) : **rail shooter**, cinq niveaux, modes histoire/chrono/survie et Reine en fin de jeu. [Démonstration précoce E3 2005](https://www.gamespot.com/articles/alien-vs-predator-3d-e3-2005-impressions/1100-6125815/) annonçait **sept armes planifiées**, tandis que [la description commerciale](https://www.mobygames.com/game/183038/avp-alien-vs-predator/) évoque **cinq armes humaines et Alien**. La première valeur est **un objectif de développement**, pas une preuve de sept armes dans le jeu distribué.

## Game Boy 1993 — The Last of His Clan

[Description de la version Game Boy](https://www.mobygames.com/game/24743/alien-vs-predator-the-last-of-his-clan/) : Predator survivant, Warrior, Facehugger, Chestburster, Reine, œufs, lames, canon d'épaule, disques, bombes, invisibilité et radar. [Le catalogue de sprites disponible](https://www.spriters-resource.com/game_boy_gbc/alienvspredatorthelastofhisclan/) n'expose **qu'une feuille d'introduction/écran-titre**. Il serait donc incorrect de prétendre que toute l'anatomie des ennemis et les attaques sont déjà récupérées. Collecter des captures originales du vrai jeu avant de produire des sprites reconstruits.

## AVP 1999 et AVP2 2001 — fiche d'asset avec capture exacte

Le [catalogue AVP2 2001](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/) contient des scènes d'objets différents. Les dossiers individuels distinguent :
- [PredAlien](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/windows/25438/), [Praetorian sous le feu](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/windows/25440/) et [attaque du Praetorian](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/windows/25444/).
- [Exosuit Weyland-Yutani ennemi](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/windows/25439/) et [exosuit ALICE des Marines](https://www.mobygames.com/game/5493/aliens-versus-predator-2/screenshots/windows/25445/) : **deux types de matériel**, pas un changement de couleur.
- **Queen et Empress**, dénommées séparément dans l'album : aucun regroupement biologique imposé sans comparaison du modèle.
- Dr. Eisenberg, General Rykov, Motion Tracker, Net Gun, Charge Emitter, DM Auriga et DM Leadworks : versions jeu/MP, **pas copies fidèles des lieux des films**.

Pour **AVP 1999**, l'[album original](https://www.mobygames.com/game/1127/aliens-versus-predator/screenshots/) distingue Xenoborg, PredAlien et Reine ; la [capture Android/Praetorian](https://www.mobygames.com/game/1127/aliens-versus-predator/screenshots/windows/6132/) est une référence 800×600 explicitement attachée au jeu 1999. Les versions *Classic 2000* et *AVP2 2001* ne peuvent hériter automatiquement du même modèle.

## Contrôles et livraisons

- [Validateur v0.72](../../scripts/validate_mobile_psp_references_v72.py) : IDs originaux, 127 dossiers, 15 missions, 4 exclusions, provenance de chaque image/vidéo, distinction versions et 0 faux résultat visuel certifié.
- [File de travail JSON / CSV](../../scripts/build_mobile_psp_workorders_v72.py) : rang P0/P1, nombre de domaines réellement indépendants, présence d'une page de capture spécifique, angles manquants, pièces mobiles à produire.
- Un écran de catalogue, une miniature de recherche ou un nom de fichier **ne sont pas une homologation d'image**. Les poses arrière et les animations invisibles sont à reconstituer et à noter comme hypothèses. Aucun contenu de film, jeu ou artiste n'est copié dans le dépôt.
