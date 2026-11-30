# 106 — CASTES ET ARMES PEU DOCUMENTÉES : AVP2, AVP2010, ISOLATION, FIRETEAM ET KENNER (v0.76)

**Date : 30 novembre 2026.** Suite du chapitre [105](105_CASTES_ARMES_COVERAGE.md), exclusivement documentaire. La v0.75 a été fusionnée avant cette passe. Objectif : combler les sources mono-page, séparer les éditions et obtenir des commandes de production 2D atomiques. **Aucune fidélité 1:1 validée à ce stade.**

## Livrables réellement ajoutés

- [Registre v0.76](../../data/franchise/references/underreferenced-castes-arms-v76.json) : **65 dossiers** liés à **14 pages sources** contextualisées. Dossiers = obligations de recherche/production, pas 65 castes nouvelles.
- [Armes candidates](../../data/franchise/references/weapon-research.json) : **33 lignes retouchées**, dont **32 liens actifs ajoutés ou corrigés** et **3 erreurs AVP2 corrigées**. Les pages de provenance retirées restent consignées en quarantaine, jamais effacées sans trace. Nombre d'armes avec **une seule référence** : **94 sur 129** après mise à jour, contre 120 dans la passe précédente. Plusieurs nouveaux liens restent purement documentaires.
- [Générateur/validateur](../../scripts/export_underreferenced_v76.py) : commandes d'assets individuels JSON/CSV et contrôles de continuité ; aucune promotion automatique d'une photo ou page de manuel au statut sprite homologué.
- **Zéro sprite final, zéro angle 1:1 approuvé, zéro clearance obtenue.** Aucun média tiers n'a été copié dans le dépôt.

## 1. Registre des 65 dossiers, avec périmètre exact

| Groupe / version | Dossiers | Différence critique |
|---|---:|---|
| Kenner revisité par NECA, série 10 (2016) | 3 bioformes | Gorilla / Mantis / Queen Facehugger **figurines**, pas film ou carte de caste universelle |
| AVP2 (PC 2001), classes Alien | 6 bioformes | Facehugger et Chestburster sont des **phases** jouables ; Drone, Runner, Predalien, Praetorian sont des classes de cette version |
| AVP2 (2001), Marines | 9 armes | M-4A4, M-37A2, M-41A, M-240A1, M-56, WY-102, M-92, M-90, M-6B |
| AVP2: Primal Hunt (2002), Marines | 2 pièces déployables | Sentry et Turret Gun **extension seulement**, pas arsenal base 2001 |
| AVP2 (2001), Predator | 8 armes | Wristblades, Combstick, Speargun, Netgun, Plasma Pistol, Shoulder Cannon, Smart Disc, Remote Bomb |
| AVP2: Primal Hunt (2002), Predator | 2 équipements | Energy Flechette et Self Destruct (multijoueur) ; pas présents tels quels dans la version de base |
| AVP 2010 (Rebellion/SEGA), Marines | 6 armes | VP78, ZX-76, M41A/2, M59/B, M260B, M42C ; designs 2010 **distincts** des props de 1986 |
| AVP 2010, Predator | 5 équipements | Wristblades, Plasma Caster, Combi Stick, Proximity Mines, Smart Disc ; mécaniques 2010 différentes de 2001 |
| Alien: Isolation (2014) | 8 | Flamethrower, Bolt Gun, Pipe Bomb, Molotov, EMP Mine, Flashbang, Noisemaker, Smoke Bomb |
| Aliens: Fireteam Elite (2021 / Pathogen) | 16 armes | Noms de patch vérifiés, versions/meshes distincts de Fireteam Elite 2 (2026) |
| **Total** | **65** | **9 formes / 56 armes et équipements** |

**Interprétation :** « Caste » et « classe jouable » ne sont pas synonymes ; un *skin* et un spécimen nommé ne créent pas mécaniquement une espèce supplémentaire. L'ontologie `alien_base` reste la référence d'identité, tandis que les modèles et comportements restent versionnés dans Survivor.

## 2. Sources et niveau de preuve

### Kenner et NECA : sous-documentation visuelle

- [Annonce officielle NECA série 10 (19 décembre 2016)](https://store.necaonline.com/blogs/news/shipping-this-week-aliens-series-10-freddy-s-revenge-1-4-scale-freddy-and-foam-space-jockey) : fabricant, **Gorilla Alien**, **Mantis Alien** translucide vert, **Queen Facehugger** et réimpressions des mini-comics Dark Horse d'origine. 
- [Toyark, packaging préliminaire](https://www.toyark.com/2016/11/12/neca-aliens-series-10-packaging-previews-230520) : source de contrôle de l'édition/reproduction, **pas** un film, un mesh retail de jeu ou une animation. Les croquis d'emballage préliminaires et les figurines vendues doivent être comparés, jamais confondus.
- **À produire après vérification des droits** : corps, queue, mandibules, doigts/griffes et tête sous plusieurs angles, posture repliée/déployée et variante de matière translucide Mantis. La Queen Facehugger ne remplace pas automatiquement le Facehugger d'Alien 1979.

### AVP2 2001 et Primal Hunt 2002 : version et faction

- [Guide classes Alien AVP2](https://www.avpgalaxy.net/games/avp2/alien-player-classes/) et [critique japonaise de 2001](https://game.watch.impress.co.jp/docs/20011227/avp2.htm) : cycles Facehugger → Chestburster → Drone et autres classes. Ces articles ne fournissent pas des vues homologuées à 360°.
- [Armes Marines AVP2](https://www.avpgalaxy.net/games/avp2/marine-weapons/) : types de munitions distincts, par exemple le **M-92** (temporisée, proximité, intelligente, EMP) ; pièce projectile, état armé, éclair et explosion à séparer.
- [Armes Predator AVP2](https://www.avpgalaxy.net/games/avp2/predator-weapons/) : Speargun, Netgun et Plasma Pistol. **Correction dans weapon-research** : ces trois noms étaient renvoyés vers le guide Marines ; celui-ci est désormais mis en quarantaine pour ces entrées. Leur version 2001 n'est pas un modèle de film.
- [Annonce de la démo multijoueur (19 octobre 2001)](https://www.shacknews.com/article/16609/avp2-multiplayer-demo) : périmètre **démo**, roster et armement limités. Ne jamais l'utiliser comme preuve exhaustive du jeu commercial.
- Séparer **Primal Hunt uniquement** (Energy Flechette, Self Destruct multijoueur, tourelles spécifiques) des mécaniques du jeu de base. Les fonctions auto-guidage, rappel de projectile, zones de filet, munitions et drones doivent avoir des exports distincts.

### AVP 2010 : source primaire réellement inspectée

- [Manuel officiel PC SEGA/Rebellion hébergé sur Steam](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/10680/manuals/AVP_G4W_MG_UK_DD.pdf?t=1763676764) : **pages PDF index 9 et 15** consultées en capture, soit pages imprimées **8** et **14**.
  - **Page 8** : six armes Marines, avec silhouettes imprimées — VP78, ZX-76, M41A/2, M59/B, M260B, M42C.
  - **Page 14** : Wristblades, Plasma Caster, Combi Stick, Proximity Mines, Smart Disc.
- [Guide 2010 Marines](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/marine-weapons-equipment/) et [Guide 2010 Predator](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/predator-weapons-equipment/) servent de contrôle fonctionnel. Le Smart Disc 2010 **ne fonctionne pas identiquement** à celui d'AVP2 ; le M260B introduit une attaque secondaire de nappe de carburant à enflammer, à différencier du M240.
- **Limite** : une silhouette monochrome du manuel atteste le design illustré, pas les quatre côtés du modèle commercial. Requiert captures de gameplay propres à 2010 et autorisations avant intégration.

### Alien: Isolation : séparer armes et dispositifs artisanaux

- [Inventaire et mécaniques Sevastopol](https://www.avpgalaxy.net/games/alien-isolation/weapons/) et [catégories d'objets](https://alienisolation.fandom.com/wiki/Items) : le Noisemaker est une diversion, la Smoke Bomb masque la vision, l'EMP Mine immobilise certains synthétiques, le Flamethrower repousse temporairement le Xénomorphe ; ne pas leur attribuer gratuitement un rôle d'arme létale sur Alien.
- **Pipeline 2D** : gadget tenu → jeté → posé/armé → déclenchement → effet/particules → destruction ; aucun effet ne doit être peint dans le sprite de base si réutilisé à plusieurs orientations.
- L'appellation **« DV-303 Bolt Gun »** n'est pas prouvée par la seule source supplémentaire consultée (qui mentionne *Bolt Gun*). Garder la désignation entière en **identité non homologuée**, plutôt que déduire un modèle.

### Fireteam Elite : noms vérifiés, modèle 2026 séparé

- [Notes officielles du développeur](https://www.aliensfireteamelite.com/en/releasenotes/) et [inventaire récapitulatif](https://strategywiki.org/wiki/Aliens:_Fireteam_Elite/Weapons) permettent de relier notamment Halberd, Kramer, M42A2, X46, X43, Medved, Twinhammer, Heirloom, L56A3, M95 et d'autres **au jeu d'origine**.
- Les pages de patch décrivent des changements de dégâts, de cadence, de visée ou de projectiles ; **ce ne sont pas des tours de modèle**. Un même nom dans *Fireteam Elite 2* requiert une nouvelle fiche 3D/2D, sans attribution automatique.
- **M10 Auto Pistol** est nommé dans les notes ; l'attribut *Armat* ne doit pas être présenté comme confirmé par ces notes seules. **M12A1** et **L56A3** présents dans le répertoire 2026 conservent cette provenance mais leur version 2021 est recherchée séparément.

## 3. Hiérarchie de production des sprites

1. **P0 — identité et continuité** : vérifier famille/édition réelle, différencier source faible, figurine, art concept, asset final, mécanique inventée et contenu coupé ; corriger les croisements 2001/2002/2010/2021/2026 avant production.
2. **P1 — modèle** : côté gauche/droit, face, dos, dessus, dessous lorsque nécessaire ; proportions des crêtes et dômes, carapace, évents dorsaux, mains, queue, harnachement et sockets de l'arme.
3. **P1 — mouvement** : locomotion au sol et mur, apparition, pounce, attaques, stun, mort ; armes tenues/tir/recharge/holster/changement de mode.
4. **P1 — assets atomiques** : tirs, grenades, mines, flèches/harpons, disques en vol, câbles/filets, acide, flammes et nappe inflammable séparés de la base.
5. **P2 — QA pixel** : comparaison sous même vue, pose et éclairage ; contrôles anatomiques/review humaine ; licence et provenance séparées du score visuel.

**Ordres de travail** : lancer `python3 scripts/export_underreferenced_v76.py --summary`, `--csv`, ou sans option pour JSON complet. La CI enregistre les deux formats et échoue en cas de collision d'identité, fausse approbation visuelle, attribution Marines/Predator erronée ou mélange Primal Hunt/base.

## 4. Ce qui reste délibérément ouvert

- 94 fiches `weapon-research` avec une référence unique : recherche multi-vues spécifiques et seconde provenance encore requises. La faiblesse des sources n'est pas maquillée par des URL génériques.
- Rhino, Bull, Scorpion, Snake, Flying Queen, Arachnid et autres figurines : poursuivre séparément les rééditions, variantes de peinture et versions Kenner d'origine ; ne pas compter celles déjà documentées comme créations inédites.
- Comparaison frame par frame de copies/vidéos autorisées des jeux, revue des altérations régionales, mise en conformité des proportions et du gameplay.
- **Pas de sprites homologués ni importés dans le prototype** dans cette livraison.

La règle reste : *référence repérée ≠ vue vérifiée ≠ sprite conforme ≠ droit d'utilisation*.
