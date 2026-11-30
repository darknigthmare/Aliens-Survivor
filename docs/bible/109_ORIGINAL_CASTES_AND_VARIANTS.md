# 109 — Audit des castes et variantes originales oubliées (v0.79)

**30 novembre 2026 — Référentiel commun :** `darknigthmare/alien_base`, commit `bf5498a13061c0601ddc6b4455aaa1a983e27b70`, PR #34 fusionnée.

Cette vérification porte sur les **originaux propres aux jeux officiels ou à leurs figurines** et, séparément, sur les **créations originales de Survivor**. Le [registre JSON](../../data/franchise/references/original-caste-variant-gap-v79.json) est une **copie exacte de la recherche centrale** (blob SHA `b00cc74245a7d688f5ef1e3ff7ff29cef45ed1c3`). Il ne produit aucun sprite ni forme jouable.

## Bilan

- **37 formes/variantes propres à leur média** à individualiser ou vérifier dans `alien_base` : elles ne sont **pas** 37 nouveaux Xénomorphes canoniques, car une partie correspond à des boss, mutations, host morphs, skins, figurines ou noms non officiels.
- **20 ennemis originaux KESTREL-9** : déjà planifiés dans [l'extension](../../data/original-expansion.json), mais définis comme **spécialisations d'espèces existantes** ; aucune nouvelle caste biologique n'est pour le moment homologuée par une fiche anatomique et un cycle de vie.
- **0 vue validée 1:1**, **0 sprite final**, **0 droit d'exploitation ou de reproduction transféré**.

| Origine / œuvre | Candidats à individualiser | Références déjà trouvées ? |
|---|---:|---|
| *Aliens: Armageddon* arcade | **9** | Oui, dans le registre v28, mais pas d'identités centrales propres |
| *AVP* Capcom 1994 | **6** | Oui, dans v24/v69, sans dossier d'identité centrale séparé |
| *Aliens* Konami 1990 | **4** | Partiel ; Shrinky-Dink et variation japonaise à revoir |
| *AVP: Extinction* 2003 | **3** | Oui, profils K-Series et Predalien Queen à distinguer |
| *AVP: Evolution* 2013 | **1** | Piste Berserker Alien issue d'une source secondaire, nom non certifié |
| *Aliens: Infestation* DS | **2** | Oui, Jockey-Xeno et Gorilla Praetorian |
| *AVP* SNES 1993 | **3** | Oui, Aquatic/Bat/Snake, versions de jeu séparées des jouets |
| Figurines Kenner | **9** | Partiel, à classer collection plutôt que caste filmique |
| **Total** | **37** | Aucun sprite approuvé |

## Les véritables angles morts importants

**1. Armageddon :** Flying Facehugger, Brown Drone, Hexapodal Flying Drone, Hexapedal Alien, quadrupède lanceur d'épines, Giant Crested et **Giant Flying Queen**, plus les formes larvaires royales et géantes. La Reine volante d'Armageddon n'est **pas** la Flying Queen Kenner.

**2. Capcom :** **Chrysalis**, **Razor Claws**, **Arachnoid**, **Defender**, **Smasher**, **Royal Guard**. Elles existent comme personnages de jeu sous licence, mais leurs noms ne doivent pas être rabattus automatiquement sur les castes de films ; leurs attaques et palettes demandent des animations séparées.

**3. Konami :** le **« Shrinky-Dink Alien Quartet »**, le petit variant entouré d'un bouclier dans la version japonaise, l'Alien volant et les humains mutants. Les deux premiers sont des appellations documentaires à contrôler visuellement ; **les mutants humains ne sont pas une caste Xénomorphe**.

**4. Extinction et Evolution :** K-Series Praetorian, K-Series Queen, Predalien Queen et le **Berserker Alien** supposé d'*AVP: Evolution* (hybride lié à un Super Predator). Le dernier doit être confirmé par une séquence de gameplay de l'édition 2013, pas seulement par un surnom externe.

**5. Infestation et SNES :** Jockey-Xenomorph et Gorilla Praetorian sur DS ; Aquatic, Bat et Snake sur SNES. La ressemblance avec une figurine Kenner ne prouve **ni la même sculpture, ni la même continuité**.

**6. Kenner :** King Alien, Flying Queen, Queen Facehugger, Rhino, Killer Crab, Wild Boar, Night Cougar, Swarm et Acid Alien. Designs originaux **de figurines sous licence**, pas une garantie de castes reproductrices de films. Night Cougar peut relever d'une variante de couleur Panther.

## Comment transformer les originaux KESTREL-9 en véritables castes

Dans le registre de jeu, les ennemis actuels tels que **Ouvrier de résine**, **Gardien de chambre**, **Coureur de saumure**, **Rempart de laitier**, **Guetteur de gaines** et **Embusqué corrosif** ont déjà un nom, un rôle et un parent.

Il manque encore pour chacun que l'on voudrait qualifier de caste : une **morphologie originale claire**, une **fonction biologique de ruche** (et non un simple bonus tactique), des **capacités et faiblesses propres**, des **animations de profil/opposées**, et une séparation des **projectiles, appendices et impacts**. Sans cela, on doit continuer à parler de *variante de gameplay originale*, pas de nouvelle caste.

## Production et QA

Le nouvel audit reste **non canonique et non approuvé**. Les noms d'usage des fans sont étiquetés « à confirmer ». Les photos de figurines et les sprite sheets tiers ne sont pas copiés dans le jeu. Les nouvelles fiches sont créées dans `alien_base` d'abord, puis leur snapshot vérifié est exporté vers Survivor. Le validateur `scripts/validate_original_castes_v79.py` vérifie l'intégrité du snapshot, les 37 dossiers et les 20 spécialisations KESTREL.

Prochaine priorité documentaire : captures du bon build pour les modèles **Armageddon** et **Capcom**, fiches propres aux **3 hybrides Extinction**, puis identité du Berserker Alien. Aucun des 20 ennemis KESTREL ne doit être affiché comme nouvelle espèce officielle ou caste existante dans les films.
