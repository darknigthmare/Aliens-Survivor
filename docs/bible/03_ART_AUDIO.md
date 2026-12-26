# 03 — Bible visuelle, animations, VFX, SFX et conformité 1:1

## Direction artistique

La [revue v1.43](176_V143_GESTES_ET_TERRAIN.md) détaille les poses sur les six équipements, le mobilier de cinq plans, les contacts au sol et les raccords du brancard. Les gestes et les effets sont dessinés en jeu, à partir des états de l’expédition. Le [registre](../../data/prototype-v143.json) sépare les contrôles de rendu et les vérifications artistiques restantes.

La [revue v1.42 des matières et des sprites](175_V142_MATIERES_ET_SPRITES.md) décrit les cadres sources, les créations originales et la méthode de comparaison sur les deux moteurs. Les [coordonnées du nouvel atlas](../../data/prototype-v142.json) restent exprimées en pixels. Les volumes, les passages et les points d’interaction d’Expéditions restent en mètres.

- Film SF-horreur : métal peint, condensation, plastique militaire, béton industriel, résine du nid, vapeur, pluie, gyrophares, lumière utilitaire et ombres.
- Personnages **peints en 2D HD**, non des figurines génériques vues de haut ni des sprites pixel art Vampire Survivors, avec équipement et caractères distincts.
- Lire les références de production agréées **par œuvre**, ne jamais mélanger casque, arme, couleur ou architecture de productions différentes sous une même entrée.
- Caméra de jeu top-down 3/4 constante; les références cinéma de face/profil/arrière servent à reconstituer le volume. Le rendu final est une **adaptation orthographique**, jamais la copie d'un photogramme.

## Règles de fidélité 1:1
Chaque asset a une fiche avec :
1. ID stable, source/titre, scène, timecode ou document officiel exact, liens internes vers références autorisées, propriétaire de la vérification.
2. Identité et échelle : silhouette, taille relative, anatomie, casque/visage, marquages, armes et pièces démontables.
3. Vues : avant, arrière, côtés, 3/4 et palette; incohérences relevées explicitement.
4. Découpage sprites : corps, tête, mains/armes, tuyaux, chargeurs, queue, membres mobiles, ombres, VFX; pivots/occlusion.
5. Animation : listes par comportement, transitions, ancrage pieds, hitbox, orientation, cadence, frame continuity.
6. État : MISSING → REF_GATHERED → BLOCKOUT → DRAWN → REVIEWED → APPROVED → INTEGRATED → VERIFIED_IN_GAME. **Seul VERIFIED_IN_GAME clôt la tâche.**
7. Déviations et degré de certitude; « à confirmer » en l'absence de référence. Éviter score « 100 % » sans protocole documenté et validé.

## Assets humains — minimum cible
- Par personnage : idle 8 directions, walk/run 8, pivot/aim, tir, reload, impact, blessure, downed, death, interaction, victoire/évacuation, sprite portrait, sélection/désélection.
- Casque et sans casque quand film/situation le justifie; pas de toggles génériques sur des héros sans la variante.
- Arme, projectile, douille, flash, fumée, poignée/chargeur et emplacements des mains séparés si nécessaires pour animation cohérente.
- Héros jouables : stature reconnaissable même avec HUD masqué, vêtements et accessoires propres, pas de permutation de palette prise pour personnage nouveau.

## Xénomorphes — minimum cible
- Drone/Warrior : 8 dirs idle, marche, course, bond, murs/conduit, mêlée, queue, griffe, déséquilibre, mort, dégâts, déversement acide.
- Facehugger : 8 dirs course, appui, saut, prise, fuite, mort; hitbox minuscule et lisible par pose.
- Œuf : fermé, respiration légère, ouverture, déchirure, reste; œuf différent du nid et de l'embryon.
- Reine : rig 2D segmenté optionnel pour faciliter crête, bras, jambes, queue, ovipositeur, attaques, transitions de phases, collision qui reflète le corps réel.
- Projectiles, crachats, queue, chaînes et membres mobiles **toujours exportables séparément** lorsque la rotation ou l'extension l'exige.

## Taille, raster et formats
- Source de travail haute définition 2D avec alpha propre, épaisseur de traits et textures constantes; exporter sprites individuels PNG sans fond, puis atlas avec metadata JSON.
- **Proposition initiale (non verrouillée)** : cellule de travail 512 à 1024 px pour personnage standard; sur l'écran du jeu, cible d'environ 56–112 px de hauteur selon zoom et silhouette; grandes unités plus larges. Ne jamais rééchantillonner sans mesurer la lisibilité.
- Couleurs : charte extraite des références approuvées; ne pas coder une palette « officielle » à partir de l'intuition.
- Répertoire suggéré : assets/characters/<id>/<variant>/<action>/<direction>_<frame>.png ; assets/enemies/ ; assets/weapons/ ; assets/props/ ; assets/stages/ ; assets/vfx/ ; assets/audio/.
- Atlas : pivot des pieds, hitbox, hurtbox, collision terrain, angle de tir, temps par frame, animations de boucle/fin; IDs stables.
- Références et exports hors Git LFS si volumineux, avec inventaire et stockage autorisé; jamais de scans ou médias sous licence sans permission.

## Niveaux
- Architecture fidèle au cadre filmique : largeur de porte utilisable, lien entre pièces, parois réelles et couloirs non décoratifs; présence d'angles morts volontaire et fair-play.
- Séparer éléments de fond, collisions, premier plan/occlusion, éclairage, signal radar, prop destructible, télégraphie acide, zone de spawn.
- Au moins un chemin de secours et des contournements pour chaque boss; frontières naturelles ou sas à la place du « vide infini ».
- Effets de monde : pluie, fumée, clignotement, alarmes, ventilateurs, électricité, particules au plafond, parallax léger. Préserver lisibilité ennemis, objectif et sorties.
- Do not imply a stage is a 1:1 reconstructed film set without a verified floor plan. Si le plan réel est indisponible, l'indiquer « reconstitution lore-friendly ».

## Audio
- Catégories : détecteur de mouvements, alarmes, grilles, radiocomm, gouttes, respirations, rugissements et cris, tissus/cuirasses, M41A, M56, flamme, marche, acide, boss, évacuation.
- Origine de son : enregistrement propre ou banque libre correctement licenciée; ne pas distribuer d'audio extrait des films sans droits.
- Mix dynamique : radar et télégraphies audibles par-dessus tirs, atténuation de la masse, stop/ducking à l'extraction. Option réduction des fréquences agressives et sous-titres d'événements.
- Boucles musicales originales inspirées de l'horreur industrielle, sans reprendre les thèmes protégés.

## Repères de Hadley en v1.41

Le [brancard](../../prototype/world-stretcher-art.mjs) et les [gestes des porteurs](../../prototype/world-team-art.mjs) partagent un même axe. Vérifier au départ, en virage et à la reprise que les mains atteignent les poignées, que le blessé apparaît une seule fois et que le cartouche du quai laisse la croix du poste visible.

Les [effets de pluie](../../prototype/world-storm-art.mjs) associent aux feux de position des reflets au sol. Les ombres des équipiers tiennent compte de la lumière de chantier ou du générateur proche. Examiner les transitions au faible zoom et avec **Réduire les effets**, en particulier près du [rail](../../prototype/world-driver-art.mjs), des [cellules](../../prototype/world-grid-art.mjs) et des [postes radio](../../prototype/world-frontier-art.mjs).

Les [annonces de terrain](../../prototype/world-atmosphere.mjs) distinguent la panne du réseau, une brèche et le retour du courant. Les transmissions de la [suite de campagne](173_V140_DERNIERE_FREQUENCE.md) restent consultables dans le Journal radio. Ces repères et les scènes de secours sont des créations originales **ORI**.

### Interventions et lecture du terrain

Le [caisson de soins](../../prototype/world-medevac-art.mjs) remplace la civière visible pendant le transport. Contrôler que la croix, la jauge de stabilité et la barre de transfert restent distinctes du poste de soins aux deux niveaux de zoom des véhicules. Les [repères du convoi](../../prototype/world-convoy-art.mjs) doivent permettre de suivre l’escorte avant et après un détour. Au [chantier](../../prototype/world-works-art.mjs), comparer la position de la charge entre les pinces avec celle de son berceau lors de la reprise.

Dans les [logements](../../prototype/world-colony-art.mjs), examiner les sources de danger, les ventilateurs et les départs des habitants, y compris sans son. La radio signale l’alerte et la mise à l’abri des six personnes. Dans **Pause → Fluidité de l’appareil**, comparer la même scène avant et après activation de **Résolution allégée**. Vérifier que la carte et les jauges gardent leur netteté. [Protocole sur appareil](174_V141_INTERVENTIONS_DE_HADLEY.md#mesurer-la-fluidité)

## QA visuelle
Comparer (A) référence approuvée, (B) turnaround, (C) sprites en atlas, (D) capture en jeu à zoom nominal. Relever erreurs de silhouette, couleur, arme, sangle, sens du casque, bras inversés, lignes des pieds, alpha, ombre et échelle. Une image IA générée peut servir de brouillon mais **jamais de preuve** de conformité.

## Corrections visuelles v1.45

La [revue des silhouettes et matières](178_V145_SILHOUETTES_ET_MATIERES.md) confronte huit directions des paquetages, du Loader et de la Reine, puis les mêmes scènes à l’échelle de jeu. Le [registre](../../data/prototype-v145.json) conserve la provenance des sources et les limites de la comparaison.
