# V145 — Sprites individuels des armes et équipements

Date : 13 décembre 2026. Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c` (PR #120, base de la branche `codex/v145-individual-sprites`).

## Résultat et statut

38 PNG originaux générés et enregistrés dans `assets/weapons/individual_v145/`. Les 38 fichiers possèdent un véritable canal alpha avec au moins un pixel entièrement transparent. Aucun détourage, recadrage ou repeint par script n’a été appliqué : les PNG sont copiés tels que renvoyés par imagegen.

Les 56 entrées du périmètre ont chacune un résultat explicite : 38 fichiers, 17 refus effectifs du service imagegen et 1 demande non soumise à nouveau, car le même modèle avait déjà été refusé sous un autre ID. Un refus ne vaut pas production de fichier.

| Périmètre | Générés | Refus effectifs | Non soumis, refus lié | Total |
|---|---:|---:|---:|---:|
| Ajouts v142/v143 | 25 | 8 | 1 | 34 |
| Armes de base et équipements portés | 4 | 2 | 0 | 6 |
| Armes v125 | 9 | 7 | 0 | 16 |

Tous les fichiers produits restent `GENERATED_REVIEW_PENDING`. Ce statut atteste la production d’un fichier, pas une validation canonique ou une fidélité 1:1. Les projections supérieures sont reconstruites depuis des photographies de profil, des captures de jeux ou des illustrations. La galerie et une vérification en situation de jeu restent nécessaires pour approuver chaque silhouette à sa taille finale.

## Choix de rendu et raccordement

La convention demandée est une vue de dessus orthographique, extrémité active vers la droite (+x), sans mains ni personnage. Pour les armes tenues verticalement, la caméra observe le dessus du boîtier ; poignée et chargeur doivent disparaître sous le corps. Plusieurs premiers rendus trop proches du profil ont été corrigés via imagegen, avec conservation du prompt précédent ci-dessous. Les surfaces invisibles dans la référence restent interprétées.

Les champs `drawWidth` et `offset` sont une calibration visuelle du canvas. Repères : héros de largeur 56, M41A de largeur 32 et décalage [12,7]. Les offsets sont [avant,côté]. Les pistolets utilisent environ 13–14 unités, les armes longues 25–39, les armes lourdes 40. Ces valeurs ne sont pas des dimensions physiques certifiées.

Le P5000 est un exosquelette complet, de largeur proposée 86 : il est réservé à la galerie, pas dessiné à la taille d’un fusil. Le M56 détaché est également réservé à la galerie dans V145, car ses porteurs existants disposent déjà de couches M56 animées. Le plomb de Fiorina est un effet environnemental de galerie, jamais un objet tenu en main.

Le raccordement des couches, les corrections du registre central, les fallback et les alias sont gérés séparément par le coordinateur. Ce document décrit uniquement les fichiers générés ici. L’alias éventuel du pistolet générique vers le M4A3 de Colonial Marines est un choix d’apparence explicite ; il ne rend pas le M4A3 équivalent au VP70/88 Mod4.

## Limites de provenance à garder visibles

- AK-4047 et M83 SADAR : créations originales de silhouette dans le lore, faute de référence visuelle vérifiée utilisée pour ces deux modèles. Leur identité détaillée ne doit pas être certifiée.
- Plomb de Fiorina : effet de jeu original inspiré de la fonderie, pas relevé exact d’un plan du film.
- Sécurité du Prometheus : la source primaire identifie un fusil à pompe Benelli M3T à crosse orange. Le vieil ID `weapon_prometheus_carbine` et son motif de rafale ne sont pas des identifications canoniques.
- `weapon_xm99a` : la capture du codex de Dark Descent identifie XM99A1. L’ID historique est conservé sans nier cette différence.
- M41AE2 : illustration vérifiée du jeu de rôle ; l’attribution G13 du registre ancien n’est pas confirmée par cette référence.
- Harpon : photographie de l’accessoire reconstitué pour Aliens (1986), utilisé comme référence rapprochée du modèle de la navette de 1979.
- Captures de jeu, photogrammes et photographies d’accessoires hébergés sur des sites communautaires sont distingués des sources éditeur/fabricant. Les images de référence ne sont pas copiées dans les assets publics.

## Audit raster et calibration

Contrôle effectué avec Pillow en lecture seule : existence, dimensions, mode, plage alpha, nombre de pixels transparents et SHA-256. Le P5000 a un maximum alpha 254 ; cela conserve une véritable transparence et ne constitue pas un fond opaque. Les autres fichiers ont une plage alpha [0,255]. Des franges semi-transparentes fines peuvent demander une revue visuelle au fond choisi.

| ID | Taille PNG | Alpha | Largeur canvas | Offset | Usage | SHA-256 PNG |
|---|---|---|---:|---|---|---|
| `weapon_hand_welder` | 2172×724 | [0, 255] | 14 | [6, 5] | Couche individuelle | `711fd277d616a62c0333bf518263e96bf0e14946330b597a632ea2eb3095a556` |
| `weapon_l33_pike` | 2172×724 | [0, 255] | 39 | [14, 7] | Couche individuelle | `094b1e60783cc97a088886b7812f868daa37403beeff826366ca26c86724ad1c` |
| `weapon_maintenance_jack` | 2172×724 | [0, 255] | 23 | [10, 7] | Couche individuelle | `3ed57ce7b566f14532a8360fd1d2724116f13bfcade80ee12423ec095b605ffb` |
| `weapon_ion_torch` | 2172×724 | [0, 255] | 17 | [7, 5] | Couche individuelle | `aa9b42dd455ed43db3f6c00f31363415323030fd6cc44d37a688f98b563623d3` |
| `weapon_fiorina_torch` | 2172×724 | [0, 255] | 24 | [10, 7] | Couche individuelle | `09de899ab30523496365f4fc6368feff3bf8f3a8401fd4edf4a78a70c21faf17` |
| `weapon_kramer_ar` | 2172×724 | [0, 255] | 33 | [12, 7] | Couche individuelle | `c01d03a9348b74b5d8ddbb816391c4f3dd14bac3956d911ac619be0542f793af` |
| `weapon_m41a2` | 2194×717 | [0, 255] | 33 | [12, 7] | Couche individuelle | `bbbf9d7e82df2bb8e8e70b61e9d268fffdf92cd8aaa65ed2fbc41cb41278affd` |
| `weapon_type88_har` | 2172×724 | [0, 255] | 39 | [14, 7] | Couche individuelle | `8ba3aadb5dcde874b3e23cf4b7a7d1961a7233b3a810d3b0a2b60f579bfd4b5f` |
| `weapon_dt57_medved` | 2172×724 | [0, 255] | 31 | [11, 7] | Couche individuelle | `c774b774d8d0c864441c5ba13d28050d461ad1098a0c07ef6d900b42c4028507` |
| `weapon_kramer_magnum` | 2172×724 | [0, 255] | 14 | [6, 5] | Couche individuelle | `b1ae25908b3474e449aaa09afce5955915df0f5a89f46f747ccfd53735a19a98` |
| `weapon_ocap91_volcan` | 2172×724 | [0, 255] | 40 | [14, 8] | Couche individuelle | `d58c7541f078ed24c832a5f9fffaa9daf2c8cf44b8a31d3560c91544666d0757` |
| `weapon_m41a_mk2` | 2152×731 | [0, 255] | 32 | [12, 7] | Couche individuelle | `d376cb7fead01cbae108eb17e55a5ac2a4ab4ebb4dcabdae7fcd092d8fe1960e` |
| `weapon_nsg23` | 2172×724 | [0, 255] | 33 | [12, 7] | Couche individuelle | `92320aa1e25a2fc6a48e1c5cdb707fd7ddd3eb479bf282edc9b434640d8cd14b` |
| `weapon_m39_smg` | 2172×724 | [0, 255] | 25 | [9, 6] | Couche individuelle | `c9a47f418ea577f274dbfec49c4c62e889fbb2b07a7183054c13674ab48d0ca7` |
| `weapon_m41a` | 2172×724 | [0, 255] | 32 | [12, 7] | Couche individuelle | `33b4e8bf77c755409d08ee0e9018a1c7b3aa490922cad9ed3f888adf92998efc` |
| `weapon_ithaca37` | 2172×724 | [0, 255] | 31 | [11, 7] | Couche individuelle | `eb52f6e7d08be0d120134ff177eedb95d215f804f32407b993e23bdb23bd0479` |
| `weapon_m56` | 2172×724 | [0, 255] | 40 | [14, 8] | Galerie | `2428c3b1dcc99b1c113b0bae3769473212ee9a79483050317156ddcbb2f9a8b0` |
| `weapon_m4a3` | 2172×724 | [0, 255] | 13 | [6, 5] | Couche individuelle | `2e45d788511c4f4bbef8ea319fdd300ed0ce9429b7db5296071e13eaf0f051d5` |
| `weapon_power_loader` | 1536×1024 | [0, 254] | 86 | [0, 0] | Galerie | `86275e1978b75e7a62c083433ff8229905a735e259601fff90e4b4802959aff5` |
| `weapon_fiorina_axe` | 2172×724 | [0, 255] | 28 | [11, 7] | Couche individuelle | `addf4d3fc54ace4f4d60f59536f4ec91f54a6e2483e664e785c78228de7fb7da` |
| `weapon_m5_rpg` | 2172×724 | [0, 255] | 40 | [14, 8] | Couche individuelle | `4d5a4ff9e8a0ba05548226b11e1f83c00bee4222e77e56d7c953bcb87b2b5230` |
| `weapon_sevastopol_flamethrower` | 2172×724 | [0, 255] | 28 | [11, 7] | Couche individuelle | `c3e30e0384bd484cb5155c546ea662feaacf69a18fef00c505246c0f92d167e0` |
| `weapon_seegson_revolver` | 1254×1254 | [0, 255] | 13 | [6, 5] | Couche individuelle | `95aea5f4f2aff80d9aec1a90eb734718f5856ce5d77f51e0b9da624f50efeb61` |
| `weapon_bolt_gun` | 2172×724 | [0, 255] | 23 | [9, 6] | Couche individuelle | `036d7cd4a97a2aea11be915d9c53adb28bc287badb96e9207f97183417b5fd84` |
| `weapon_f44aa` | 2172×724 | [0, 255] | 34 | [12, 7] | Couche individuelle | `4fdec2f4e8df8bd15fe3d50aabb8696a5572e70a285ecdf888e5de8067d20d21` |
| `weapon_motion_tracker` | 2172×724 | [0, 255] | 18 | [7, 6] | Couche individuelle | `7388917081b2b1529fc5d323d2acd675edfa83cebc954d2f07b4a00b101dd141` |
| `weapon_harpoon_gun` | 2172×724 | [0, 255] | 27 | [10, 7] | Couche individuelle | `8d554601e99d9b6a5ac21e031d655b6a760e629563014bf49c1625876dcdec70` |
| `weapon_prometheus_carbine` | 2172×724 | [0, 255] | 31 | [11, 7] | Couche individuelle | `bdf8cc1c4fd2858670ce7c310133904c33075d134c44eb7f7195f30b2ce61e55` |
| `weapon_auriga_pistol` | 2172×724 | [0, 255] | 13 | [6, 5] | Couche individuelle | `d08cf1c1dfc8d487ee37c928903c8b95af498e00c4235d63f48f3d72cc549bed` |
| `weapon_christie_sleeve_guns` | 1774×887 | [0, 255] | 16 | [7, 0] | Couche individuelle | `87950f8b74b1e29705021c5f44294aab5b7edf839b605678a41a62b22b938e16` |
| `weapon_xm99a` | 2172×724 | [0, 255] | 39 | [14, 7] | Couche individuelle | `dec7793a5bd6b768c4615830033edf4bf0862ca0f6cc40851f459a2cd5c302b5` |
| `weapon_m41ae2` | 2172×724 | [0, 255] | 36 | [13, 7] | Couche individuelle | `0e93b2427ec415b3b6be4e63abb508b669076f19848b190f76af3c1a668ea4e7` |
| `weapon_cattle_prod` | 2172×724 | [0, 255] | 31 | [12, 7] | Couche individuelle | `d14231558032d83961af3e1ec144fb507f231cdfc668f44a56e99498b02fcaeb` |
| `weapon_backup_pistol` | 2172×724 | [0, 255] | 13 | [6, 5] | Couche individuelle | `dd931ec82ec30f1cf711ac8c3c1c826b19cb6a452d78d07dbc69301d38fa8c0e` |
| `weapon_u1_launcher` | 2172×724 | [0, 255] | 18 | [8, 7] | Couche individuelle | `d13e49de4a88e02ff9c0265aeba8e65e13f1d1d5db8e7c111360311cd8c1d0f6` |
| `weapon_m83_sadar` | 2172×724 | [0, 255] | 34 | [12, 8] | Couche individuelle | `e8eff019d7a75145b4e81f886d17b507dd011e1f7aa1402de59f6f4b93d37260` |
| `weapon_ak4047` | 2172×724 | [0, 255] | 33 | [12, 7] | Couche individuelle | `e4c675c4f9360ff79fa16e02c30c0bc9264c1d8d4bc2aa770d4096940eaf1eb7` |
| `weapon_fiorina_lead` | 1774×887 | [0, 255] | 48 | [0, 0] | Galerie | `9670ab9946252b69cfe2e51d9dd406f1f0ebb8e000a33525de76cad8e4521cec` |

## Prompts exacts des fichiers produits

Chaque section conserve le prompt envoyé et les éventuels prompts précédents de correction. Les liens établissent la provenance visuelle ou l’œuvre de référence ; ils n’impliquent pas une validation des surfaces reconstruites.

### weapon_hand_welder — Chalumeau portatif des Marines

- Fichier : `assets/weapons/individual_v145/weapon_hand_welder.png`.
- Œuvre : Aliens (1986).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Pas de chemin d’image jointe conservé dans le manifeste ; voir provenance et prompt.

Sources :

- https://propstore.com/product/aliens-1986/uscm-hand-welder/

Limites :

- Une pose indépendante; validation artistique 1:1 non achevée.
- Vue adaptée depuis une photographie du prop.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual game sprite, USCM hand welding tool from Aliens (1986). The input production prop photo is the identity reference. Recreate this SAME welding tool for a top-down 2D game: olive drab ribbed long handle and housing, small red control button, metal side clip, short transverse dark nozzle near the rectangular protective viewing shield. Preserve distinctive silhouette and dimensions from the reference. View from directly above as the operator would carry it horizontally, tool nozzle/front pointing exactly right (+x), handle on left. Orthographic overhead view, realistic painted HD 2D materials, neutral diffuse light and readable details. A single whole object centered, fully visible, 10 percent empty margin. Genuine transparent alpha background. No hands, no flame, no sparks, no labels, no border, no UI, no floor, no shadow plane, no montage. This is a standalone sprite to attach to a character, not a diagram.
```

### weapon_l33_pike — Fusil L33 Pike

- Fichier : `assets/weapons/individual_v145/weapon_l33_pike.png`.
- Œuvre : Aliens: Fireteam Elite (2021).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `l33_pike.jpg` (fichier de travail, non publié).
- SHA-256 référence : `b80f8d1e15348865e07ba7b947d295452537d182133c5cb27d39fb3892f7d663`.

Sources :

- https://www.artbully.co/aliens-fireteam-elite

Limites :

- Une pose indépendante; validation artistique 1:1 non achevée.
- Vue de dessus reconstruite depuis référence photographique ou de production.

Prompts antérieurs, remplacés par la correction :

**Étape 1**

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: L33 Pike rifle from Aliens Fireteam Elite, recreate ONLY one L33 Pike shown in this studio asset reference. Faithful long slim scope rifle silhouette and precise distinct receiver/stock/barrel layout. Choose standard base material colors of the supplied source, no skin invented. The input image is a visual identity reference, not a requested scene. Reconstruct one complete object in a DIRECTLY OVERHEAD orthographic view, as seen looking straight down on equipment carried level by a top-down game character. Barrel/nozzle points horizontally to RIGHT (+x). No perspective convergence. Preserve proportions and silhouette, visible top surfaces, game-ready painted HD 2D realism, neutral diffuse light and subtle wear. Entire object centered with 8 percent margin, genuine transparent alpha around object. No character, no hands, no floor or backdrop, no shadow plane, no labels/logos/watermark, no schematic, no muzzle flash, no montage. One sprite only.
```


Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: L33 Pike rifle from Aliens Fireteam Elite, recreate ONLY one L33 Pike shown in this studio asset reference. Faithful long slim scope rifle silhouette and precise distinct receiver/stock/barrel layout. Choose standard base material colors of the supplied source, no skin invented. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve game proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_maintenance_jack — Clé de maintenance

- Fichier : `assets/weapons/individual_v145/weapon_maintenance_jack.png`.
- Œuvre : Alien: Isolation (2014).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Pas de chemin d’image jointe conservé dans le manifeste ; voir provenance et prompt.

Sources :

- https://www.avpgalaxy.net/games/alien-isolation/weapons/
- https://www.mobygames.com/game/68903/alien-isolation/screenshots/windows/736060/

Limites :

- Une pose indépendante; validation artistique 1:1 non achevée.
- Référence documentaire; vue de dessus et détail exact non homologués.

Prompt final exact :

```text
Use case: stylized-concept. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Amanda Ripley's maintenance jack from Alien Isolation (2014), a long industrial levering tool, recognizable yellow rubber handle with diagonal black grip bands, dark weathered steel shaft, blunt square hammer head with forked hooked jaw at the front. It must read as the game door opening maintenance tool. Reconstruct one complete object in a DIRECTLY OVERHEAD orthographic view, looking down on the object carried horizontally. Its working/front end points exactly RIGHT (+x), grip at left. No perspective convergence. Preserve plausible film/game proportions and distinctive materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Whole object centered with 8% margin and genuinely transparent alpha background. One sprite only. No person, no hand, no scenery, no floor or shadow plane, no UI, no logo, no text, no blueprint, no annotations, no montage.
```

### weapon_ion_torch — Chalumeau ionique de Sévastopol

- Fichier : `assets/weapons/individual_v145/weapon_ion_torch.png`.
- Œuvre : Alien: Isolation (2014).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Pas de chemin d’image jointe conservé dans le manifeste ; voir provenance et prompt.

Sources :

- https://www.avpgalaxy.net/games/alien-isolation/weapons/

Limites :

- Une pose indépendante; validation artistique 1:1 non achevée.
- Référence documentaire; vue de dessus et détail exact non homologués.

Prompt final exact :

```text
Use case: stylized-concept. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Sevastopol ion cutting torch from Alien Isolation, compact retro industrial hand tool with red cylindrical casing, brass housing, short turned metal nozzle at front, black ridged grip. No active beam or flame; whole tool by itself. Reconstruct one complete object in a DIRECTLY OVERHEAD orthographic view, looking down on the object carried horizontally. Its working/front end points exactly RIGHT (+x), grip at left. No perspective convergence. Preserve plausible film/game proportions and distinctive materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Whole object centered with 8% margin and genuinely transparent alpha background. One sprite only. No person, no hand, no scenery, no floor or shadow plane, no UI, no logo, no text, no blueprint, no annotations, no montage.
```

### weapon_fiorina_torch — Torche de Fiorina

- Fichier : `assets/weapons/individual_v145/weapon_fiorina_torch.png`.
- Œuvre : Alien 3 (1992).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Pas de chemin d’image jointe conservé dans le manifeste ; voir provenance et prompt.

Sources :

- https://www.mephitsu.co.uk/post/review-neca-alien-3-ellen-ripley-fiorina-161-prisoner-aliens-series-8

Limites :

- Une pose indépendante; validation artistique 1:1 non achevée.
- Référence documentaire; vue de dessus et détail exact non homologués.

Prompt final exact :

```text
Use case: stylized-concept. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Fiorina 161 handheld industrial gas torch carried by Ripley in Alien 3, a simple long weathered metal torch shaft with compact dark canister grip and small front burner. Subtle small orange flame at the tip, not a medieval wooden fantasy torch, faithful industrial prison equipment. Reconstruct one complete object in a DIRECTLY OVERHEAD orthographic view, looking down on the object carried horizontally. Its working/front end points exactly RIGHT (+x), grip at left. No perspective convergence. Preserve plausible film/game proportions and distinctive materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Whole object centered with 8% margin and genuinely transparent alpha background. One sprite only. No person, no hand, no scenery, no floor or shadow plane, no UI, no logo, no text, no blueprint, no annotations, no montage.
```

### weapon_kramer_ar — Kramer Assault Rifle

- Fichier : `assets/weapons/individual_v145/weapon_kramer_ar.png`.
- Œuvre : Aliens: Fireteam Elite (2021).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `fireteam-inventory-1.jpg` (fichier de travail, non publié).
- SHA-256 référence : `33989ca1121adb3fea66cbf97015a9bc9f9643ee3c394c2fbb344b79ee42e98d`.

Sources :

- https://www.aliensfireteamelite.com/en/releasenotes/
- https://steamcommunity.com/sharedfiles/filedetails/?id=2591027227

Limites :

- Adaptation illustrée en projection de dessus d'un modèle montré de profil dans une capture du jeu ; une validation du dessus réel reste nécessaire.
- Une seule pose ; aucune animation de tir/rechargement ; fidélité 1:1 non certifiée.

Prompts antérieurs, remplacés par la correction :

**Étape 1**

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Kramer Assault Rifle from Aliens: Fireteam Elite: use ONLY the TOP ROW SECOND tile labelled KRAMER ASSAULT RIFLE in the reference image. Distinct olive drab heavy rounded receiver, black thick perforated heat-shield fore-end, skeleton dark stock, black angled grip and prominent broad magazine. Preserve its compact bulky silhouette. The reference is for object identity only, NOT for copying the UI. Reconstruct that one complete object in a DIRECTLY OVERHEAD orthographic view, looking down on the object carried horizontally. Its working/front end points exactly RIGHT (+x), stock/grip at left. No perspective convergence. Preserve game proportions and distinctive materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Whole object centered with 8% margin and genuinely transparent alpha background. One sprite only. No person, no hand, no scenery, no floor or shadow plane, no UI, no logo, no text, no blueprint, no annotations, no montage.
```


Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Kramer Assault Rifle from Aliens: Fireteam Elite: use ONLY the TOP ROW SECOND tile labelled KRAMER ASSAULT RIFLE in the reference image. Distinct olive drab heavy rounded receiver, black thick perforated heat-shield fore-end, skeleton dark stock, black angled grip and prominent broad magazine. Preserve its compact bulky silhouette. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve game proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_m41a2 — M41A2 Pulse Rifle

- Fichier : `assets/weapons/individual_v145/weapon_m41a2.png`.
- Œuvre : Aliens: Fireteam Elite (2021).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `fireteam-inventory-1.jpg` (fichier de travail, non publié).
- SHA-256 référence : `33989ca1121adb3fea66cbf97015a9bc9f9643ee3c394c2fbb344b79ee42e98d`.

Sources :

- https://www.aliensfireteamelite.com/en/releasenotes/
- https://steamcommunity.com/sharedfiles/filedetails/?id=2591027227

Limites :

- Adaptation illustrée en projection de dessus d'un modèle montré de profil dans une capture du jeu ; une validation du dessus réel reste nécessaire.
- Une seule pose ; aucune animation de tir/rechargement ; fidélité 1:1 non certifiée.

Prompts antérieurs, remplacés par la correction :

**Étape 1**

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: M41A2 Pulse Rifle from Aliens: Fireteam Elite: use ONLY the MIDDLE ROW FIRST tile labelled M41A2 PULSE RIFLE in the reference image. Olive drab angular carry-handle shell, black forward lower shroud, compact short exposed muzzle, dark grip, large olive magazine, thin rear sliding stock. Preserve its distinctive futuristic form. The reference is for object identity only, NOT for copying the UI. Reconstruct that one complete object in a DIRECTLY OVERHEAD orthographic view, looking down on the object carried horizontally. Its working/front end points exactly RIGHT (+x), stock/grip at left. No perspective convergence. Preserve game proportions and distinctive materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Whole object centered with 8% margin and genuinely transparent alpha background. One sprite only. No person, no hand, no scenery, no floor or shadow plane, no UI, no logo, no text, no blueprint, no annotations, no montage.
```


Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: M41A2 Pulse Rifle from Aliens: Fireteam Elite: use ONLY the MIDDLE ROW FIRST tile labelled M41A2 PULSE RIFLE in the reference image. Olive drab angular carry-handle shell, black forward lower shroud, compact short exposed muzzle, dark grip, large olive magazine, thin rear sliding stock. Preserve its distinctive futuristic form. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve game proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_type88_har — Type 88 Heavy Assault Rifle

- Fichier : `assets/weapons/individual_v145/weapon_type88_har.png`.
- Œuvre : Aliens: Fireteam Elite (2021).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `fireteam-inventory-1.jpg` (fichier de travail, non publié).
- SHA-256 référence : `33989ca1121adb3fea66cbf97015a9bc9f9643ee3c394c2fbb344b79ee42e98d`.

Sources :

- https://www.aliensfireteamelite.com/en/releasenotes/
- https://steamcommunity.com/sharedfiles/filedetails/?id=2591027227

Limites :

- Adaptation illustrée en projection de dessus d'un modèle montré de profil dans une capture du jeu ; une validation du dessus réel reste nécessaire.
- Une seule pose ; aucune animation de tir/rechargement ; fidélité 1:1 non certifiée.

Prompts antérieurs, remplacés par la correction :

**Étape 1**

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Type 88 Heavy Assault Rifle from Aliens: Fireteam Elite: use ONLY the BOTTOM ROW SECOND tile labelled TYPE88 HEAVY ASSAULT RIFLE. Distinct futuristic ivory-white body with black split forward barrels/shroud, cyan-blue inset cells, large hollow angular grip guard, short dark stock, compact white top sight. Preserve white/blue design distinctly. The reference is for object identity only, NOT for copying the UI. Reconstruct that one complete object in a DIRECTLY OVERHEAD orthographic view, looking down on the object carried horizontally. Its working/front end points exactly RIGHT (+x), stock/grip at left. No perspective convergence. Preserve game proportions and distinctive materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Whole object centered with 8% margin and genuinely transparent alpha background. One sprite only. No person, no hand, no scenery, no floor or shadow plane, no UI, no logo, no text, no blueprint, no annotations, no montage.
```


Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Type 88 Heavy Assault Rifle from Aliens: Fireteam Elite: use ONLY the BOTTOM ROW SECOND tile labelled TYPE88 HEAVY ASSAULT RIFLE. Distinct futuristic ivory-white body with black split forward barrels/shroud, cyan-blue inset cells, large hollow angular grip guard, short dark stock, compact white top sight. Preserve white/blue design distinctly. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve game proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_dt57_medved — DT-57 Medved

- Fichier : `assets/weapons/individual_v145/weapon_dt57_medved.png`.
- Œuvre : Aliens: Fireteam Elite (2021).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `fireteam-inventory-2.jpg` (fichier de travail, non publié).
- SHA-256 référence : `159a72091763257c554477c906908ca090a29838799e4fe3df0670a3eb37dcf3`.

Sources :

- https://www.aliensfireteamelite.com/en/releasenotes/
- https://steamcommunity.com/sharedfiles/filedetails/?id=2591027227

Limites :

- Adaptation illustrée d'un modèle montré de profil dans une capture du jeu ; une validation du dessus réel reste nécessaire.
- Une seule pose ; aucune animation de tir/rechargement ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: DT-57 MEDVED from Aliens: Fireteam Elite: use ONLY the TOP ROW FIRST tile labelled DT-57 MEDVED in the reference image. Futuristic dark steel double-barrel long sporting shotgun, angular skeleton shoulder stock, two parallel slim barrels, small red detail and black/gray restrained palette. Distinct from a pump shotgun. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve game proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_kramer_magnum — Kramer .50 Magnum

- Fichier : `assets/weapons/individual_v145/weapon_kramer_magnum.png`.
- Œuvre : Aliens: Fireteam Elite (2021).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `fireteam-inventory-3.jpg` (fichier de travail, non publié).
- SHA-256 référence : `d40a81f39f9bb3cb4785530fe2013c129823001b7bfef8d55ff2e72d14d2d1cc`.

Sources :

- https://www.aliensfireteamelite.com/en/releasenotes/
- https://steamcommunity.com/sharedfiles/filedetails/?id=2591027227

Limites :

- Adaptation illustrée d'un modèle montré de profil dans une capture du jeu ; une validation du dessus réel reste nécessaire.
- Une seule pose ; aucune animation de tir/rechargement ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: KRAMER .50 MAGNUM from Aliens: Fireteam Elite: use ONLY the TOP ROW FIRST tile labelled KRAMER .50 MAGNUM in the reference image. A very bulky olive drab fictional heavy pistol, oversized cylindrical front assembly, black vented forward shroud, upper paired rounded features, dark textured grip. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve game proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_ocap91_volcan — OCAP-91 Volcan

- Fichier : `assets/weapons/individual_v145/weapon_ocap91_volcan.png`.
- Œuvre : Aliens: Fireteam Elite (2021).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `fireteam-inventory-4.jpg` (fichier de travail, non publié).
- SHA-256 référence : `f8cbfa910fd3b152ebd73b62c99aca1aff943e957c4e52db3393fd6502df612c`.

Sources :

- https://www.aliensfireteamelite.com/en/releasenotes/
- https://steamcommunity.com/sharedfiles/filedetails/?id=2591027227

Limites :

- Adaptation illustrée d'un modèle montré de profil dans une capture du jeu ; une validation du dessus réel reste nécessaire.
- Une seule pose ; aucune animation de tir/rechargement ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: OCAP-91 VOLCAN from Aliens: Fireteam Elite: use ONLY the BOTTOM ROW THIRD tile labelled OCAP-91 VOLCAN in the reference image. A massive dark gray fictional industrial flame projector, squared open rear handle, red orange circular energy/fuel element at rear, very long black twin barrel/heat shroud, lower large angular reservoir, carry handle. Preserve recognisable industrial form. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve game proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_m41a_mk2 — M41A MK2 Pulse Rifle

- Fichier : `assets/weapons/individual_v145/weapon_m41a_mk2.png`.
- Œuvre : Aliens: Colonial Marines (2013).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `colonial-8.jpg` (fichier de travail, non publié).
- SHA-256 référence : `ad75f918f4c96b353d56bb58314e633ad90a47598cf3eed5fe1e9714283e5a07`.

Sources :

- https://steamcommunity.com/sharedfiles/filedetails/?id=481933502

Limites :

- Interprétation du dessus à partir d'une capture du modèle du jeu ; face supérieure réelle non intégralement documentée.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: ARMAT M41A Pulse Rifle MK2 from Aliens: Colonial Marines. Match the single model at upper right in this screenshot: olive drab long carry-handle shell, black vented forward upper barrel, ribbed underslung launcher, sliding metal stock. Do not copy its menu. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_nsg23 — NSG 23 Assault Rifle

- Fichier : `assets/weapons/individual_v145/weapon_nsg23.png`.
- Œuvre : Aliens: Colonial Marines (2013).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `colonial-9.jpg` (fichier de travail, non publié).
- SHA-256 référence : `43879fb5d462dfa602af3f25ab374719de5349a10bb201dabca4e8dfbad47e2f`.

Sources :

- https://steamcommunity.com/sharedfiles/filedetails/?id=481933502

Limites :

- Interprétation du dessus à partir d'une capture du modèle du jeu ; face supérieure réelle non intégralement documentée.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Weyland-Yutani NSG23 Assault Rifle from Aliens: Colonial Marines. Match the single model at upper right: gray/brown long bullpup receiver, broad closed rear butt, thin angular raised top carrying rail, upper long barrel, deep dark forward underbarrel assembly, segmented top details. Preserve distinct geometry. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_m39_smg — M39 Submachine Gun

- Fichier : `assets/weapons/individual_v145/weapon_m39_smg.png`.
- Œuvre : Aliens: Colonial Marines (2013).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `colonial-11.jpg` (fichier de travail, non publié).
- SHA-256 référence : `4785bd1ed66c4aaf7d3bf810215dafc6c5ff2e469b50cb7736b6afadd55f347d`.

Sources :

- https://steamcommunity.com/sharedfiles/filedetails/?id=481933502

Limites :

- Interprétation du dessus à partir d'une capture du modèle du jeu ; face supérieure réelle non intégralement documentée.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: ARMAT M39 Submachine Gun from Aliens: Colonial Marines. Match the single model at upper right: compact rectangular gunmetal olive receiver, stub muzzle, black triangular folding stock, smooth top spine and small sights, ribbed front lower shroud. Do not substitute the different 2021 Fireteam design. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_m41a — M41A Pulse Rifle

- Fichier : `assets/weapons/individual_v145/weapon_m41a.png`.
- Œuvre : Aliens (1986).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `neca-arsenal.jpg` (fichier de travail, non publié).
- SHA-256 référence : `88d7be518b06f132c5078d6d0ba6c442890ee4d4296d47263f30055c9ba1a519`.

Sources :

- https://store.necaonline.com/blogs/news/shipping-this-week-30-groot-foam-figure-and-aliens-uscm-arsenal-weapons-pack-1
- https://necaonline.com/wp-content/uploads/2017/05/51630-Arsenal-Pack.jpg

Limites :

- Adaptation d'un accessoire officiel NECA ; dessus interprété et non relevé métrique du prop film.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The classic M41A Pulse Rifle from Aliens (1986), exactly the upper-left weapon in the official NECA reference. Preserve olive drab upper shell with large carry handle, dark vented short upper barrel, ribbed underslung launcher shroud, sliding black rear stock. Remove muzzle flash, sling and every other accessory. Film M41A, not modern sequel design. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_ithaca37 — Ithaca Model 37 de Hicks

- Fichier : `assets/weapons/individual_v145/weapon_ithaca37.png`.
- Œuvre : Aliens (1986).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `neca-arsenal.jpg` (fichier de travail, non publié).
- SHA-256 référence : `88d7be518b06f132c5078d6d0ba6c442890ee4d4296d47263f30055c9ba1a519`.

Sources :

- https://store.necaonline.com/blogs/news/shipping-this-week-30-groot-foam-figure-and-aliens-uscm-arsenal-weapons-pack-1
- https://necaonline.com/wp-content/uploads/2017/05/51630-Arsenal-Pack.jpg

Limites :

- Adaptation d'un accessoire officiel NECA ; dessus interprété et non relevé métrique du prop film.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Hicks' short Ithaca Model 37 shotgun from Aliens (1986): exactly the compact shotgun near the middle-left of the NECA reference. Black worn metal rectangular receiver and short upper barrel, brown wooden ribbed pump fore-end, short dark pistol grip without shoulder stock. No sling. Use only the shotgun. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_m56 — M56 Smartgun

- Fichier : `assets/weapons/individual_v145/weapon_m56.png`.
- Œuvre : Aliens (1986).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `m56.jpg` (fichier de travail, non publié).
- SHA-256 référence : `623cc782b7f85f8a7e9e0b4d527771a7c92caf1b0d6c4725b6bfd110f44a1f62`.

Sources :

- https://propstore.com/product/aliens-1986/lot-9-m56-smartgun/

Limites :

- Dessus interprété depuis une référence oblique ; vérification contre vues supplémentaires nécessaire.
- Une seule pose ; fidélité 1:1 non certifiée.
- Le prop documenté comporte des pièces reconstituées après tournage, signalées par Propstore.
- Galerie seulement dans V145 : les porteurs actuels emploient déjà leurs couches M56 animées existantes.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: M56 Smartgun from Aliens (1986), exactly this Propstore film prop. Preserve long black mechanical body, narrow vented barrel, triangular foreframe struts, the visible broad lateral hand grip, rear squeeze handle, round ammo drum, worn dark metal. Complete detached prop only; omit operator, harness and writing. Heavy elongated silhouette. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_m4a3 — M4A3 Service Pistol

- Fichier : `assets/weapons/individual_v145/weapon_m4a3.png`.
- Œuvre : Aliens: Colonial Marines (2013).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `colonial-14.jpg` (fichier de travail, non publié).
- SHA-256 référence : `9774a569be6c96660bacc70f470389a25738b59c28498adfc28b54f0f2ca2c28`.

Sources :

- https://steamcommunity.com/sharedfiles/filedetails/?id=481933502

Limites :

- Dessus interprété depuis une référence oblique ; vérification contre vues supplémentaires nécessaire.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: ARMAT M4A3 service pistol from Aliens: Colonial Marines, exactly the single upper-right model in the screenshot: gray worn steel slide with rear ridges, dark frame, brown wooden grip panels and small dark underslung light attachment. Preserve conventional slim M1911-like silhouette. Only the single game prop. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_power_loader — Power Loader P-5000

- Fichier : `assets/weapons/individual_v145/weapon_power_loader.png`.
- Œuvre : Aliens (1986).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `power_loader.jpg` (fichier de travail, non publié).
- SHA-256 référence : `2e6d7f57a41dd7703c3da974a3ff4e0ee387b6bfc3f39928072fcf44a3c970bb`.

Sources :

- https://store.necaonline.com/products/aliens-40th-anniversary-power-loader-p-5000-deluxe-vehicle

Limites :

- Adaptation illustrée à partir d'une référence photographique ; proportions du dessus à valider.
- Une seule pose ; fidélité 1:1 non certifiée.
- Engin complet et vide ; il nécessite une échelle d'exosquelette et ne doit pas être dessiné à la taille d'un pistolet.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The P-5000 Powered Work Loader from Aliens (1986), exactly the official yellow NECA replica. One whole yellow industrial powered exoskeleton with two articulated pincer arms, black hydraulic hoses, dark open operator cage, twin heavy legs and flat feet, hazard stripes. No human inside. Its front and both open pincer arms face RIGHT (+x). The reference is object identity only. STRICT ORTHOGRAPHIC OVERHEAD TOP VIEW, camera looking vertically down on the standing upright exoskeleton. See its roof cage and shoulder tops, hydraulic arm top surfaces, and two feet lower down partially occluded by body. Arms extend forward toward RIGHT. The operator's back is at LEFT. NO FRONT ELEVATION, NO SIDE ELEVATION, NO ISOMETRIC VIEW. Compact top-down silhouette, complete mechanical unit. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_fiorina_axe — Hache de Fiorina 161

- Fichier : `assets/weapons/individual_v145/weapon_fiorina_axe.png`.
- Œuvre : Alien³ (1992).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `fiorina_axe.jpg` (fichier de travail, non publié).
- SHA-256 référence : `54deaaefc0cf6cc057d7352d2d1d5bddee24b593256f8a28573bc69a83fa6086`.

Sources :

- https://propstore.com/product/alien-1992/dillons-charles-s-dutton-stunt-fire-axe-3/

Limites :

- Adaptation illustrée à partir d'une référence photographique ; proportions du dessus à valider.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Dillon's fire axe from Alien3, as in the actual prop photo: long slightly curved worn natural wooden handle, red painted pick axe head with steel exposed blade edge, opposite pointed pick. Only the axe, no lettering or watermark. The reference is object identity only. STRICT ORTHOGRAPHIC TOP-DOWN view of the single axe, full handle at LEFT, axe head at RIGHT (+x); flat 2D game equipment silhouette, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_m5_rpg — M5 RPG Launcher

- Fichier : `assets/weapons/individual_v145/weapon_m5_rpg.png`.
- Œuvre : Aliens: Colonial Marines (2013).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `colonial-25.jpg` (fichier de travail, non publié).
- SHA-256 référence : `9ab834523ca5a88c0744813bf09dd421285fa833202b69f6741384ce5b7bdc5a`.

Sources :

- https://steamcommunity.com/sharedfiles/filedetails/?id=481933502

Limites :

- Adaptation illustrée à partir d'une référence photographique ; proportions du dessus à valider.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The M5 RPG Launcher from Aliens: Colonial Marines shown in this game image. Preserve olive drab long tubular fictional launcher, thick dark gray ringed front cylinder, olive skeletal rear stock, large center body and dark grip. Complete object, not cut off as the source crop. No background grid or text. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_sevastopol_flamethrower — Lance-flammes de Sevastopol

- Fichier : `assets/weapons/individual_v145/weapon_sevastopol_flamethrower.png`.
- Œuvre : Alien: Isolation (2014).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `isolation_flamethrower.jpg` (fichier de travail, non publié).
- SHA-256 référence : `a549b01872c91a983c3d69763d41158291d02a079d4a1cbdc6159f70eeb0ea4b`.

Sources :

- https://www.feralinteractive.com/en/manuals/alienisolation/latest/steam/
- https://www.imfdb.org/wiki/Alien%3A_Isolation

Limites :

- Interprétation du dessus depuis capture du jeu ; une validation du modèle sous tous les angles reste nécessaire.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The Alien: Isolation Sevastopol flamethrower shown in this gameplay screenshot: a long silver industrial plumbing-like body with a slender parallel pipe along top, squared gauge housing near middle, dark rubber rear shoulder cap, red lower fuel bottle and brass valve fittings, narrow silver nozzle. Preserve this distinct model. Reconstruct whole equipment without hands or UI, no flame. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_seegson_revolver — Revolver de Sevastopol

- Fichier : `assets/weapons/individual_v145/weapon_seegson_revolver.png`.
- Œuvre : Alien: Isolation (2014).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `isolation_chart.jpg` (fichier de travail, non publié).
- SHA-256 référence : `f0904f6ed95d34233512336ef4b6f5bd6ee45f9d471b185971d02c56952c6d65`.

Sources :

- https://www.feralinteractive.com/en/manuals/alienisolation/latest/steam/
- https://steamcommunity.com/sharedfiles/filedetails/?id=373183140

Limites :

- Interprétation du dessus depuis capture du jeu ; une validation du modèle sous tous les angles reste nécessaire.
- Une seule pose ; fidélité 1:1 non certifiée.
- Référence d'inventaire de basse résolution ; détails fins interprétés.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The single Sevastopol revolver shown in the BOTTOM-RIGHT tile of the Alien Isolation inventory reference chart. Large square silver metallic long upper barrel with dark top ridge, silver six chamber cylinder, dark red-brown grip. Only this game revolver, not other tiles. Preserve exaggerated industrial proportions. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_bolt_gun — Pistolet à clous de Seegson

- Fichier : `assets/weapons/individual_v145/weapon_bolt_gun.png`.
- Œuvre : Alien: Isolation (2014).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `isolation_chart.jpg` (fichier de travail, non publié).
- SHA-256 référence : `f0904f6ed95d34233512336ef4b6f5bd6ee45f9d471b185971d02c56952c6d65`.

Sources :

- https://www.feralinteractive.com/en/manuals/alienisolation/latest/steam/
- https://steamcommunity.com/sharedfiles/filedetails/?id=373183140

Limites :

- Interprétation du dessus depuis capture du jeu ; une validation du modèle sous tous les angles reste nécessaire.
- Une seule pose ; fidélité 1:1 non certifiée.
- Référence d'inventaire de basse résolution ; détails fins interprétés.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The industrial pneumatic BOLT GUN in the TOP ROW FAR RIGHT tile of the Alien Isolation inventory reference chart. Chunky blue-gray industrial assembly, silver short thick forward tube, exposed cable loops, dark metal receiver and off-white small housing, compact worker-tool form. Only that one complete pneumatic game tool. No hands, no text. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_f44aa — F44AA

- Fichier : `assets/weapons/individual_v145/weapon_f44aa.png`.
- Œuvre : Alien: Romulus (2024).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `f44aa-neca.jpg` (fichier de travail, non publié).
- SHA-256 référence : `8ac5dd368e602b03eaba52e3a200976e93a58363f2b9ba3be3228e0ea3bc9056`.

Sources :

- https://www.wetaworkshop.com/projects/alien-romulus
- https://store.necaonline.com/products/alien-romulus-accessory-set

Limites :

- Adaptation illustrée d'une réplique sous licence ; dessus interprété et non relevé métrique du prop film.
- Une seule pose ; fidélité 1:1 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: F44AA pulse rifle from Alien: Romulus, exactly the single white rifle in the lower-right of the NECA accessory product image. Isolate that object only. White/ivory broad angular shell, red band near the squared front, black lower ribbed handguard, short dark muzzle, angular upper carrying opening, foldable slim rear butt. Remove sling. Preserve the F44AA film prop identity, no other equipment or creature. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_motion_tracker — Détecteur de mouvement M314

- Fichier : `assets/weapons/individual_v145/weapon_motion_tracker.png`.
- Œuvre : Aliens (1986).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `m314-alt.jpg` (fichier de travail, non publié).
- SHA-256 référence : `c15a32593681ba80690c447e842af94bd6f549845419fa49765dd65d59c63e93`.

Sources :

- https://propstore.com/product/aliens-1986/lot-489-master-replicas-motion-tracker-replica/
- https://propstore.com/product/aliens-1986/lot-13-uscm-m314-motion-tracker-screen/

Limites :

- Adaptation illustrée d'une réplique sous licence ; dessus interprété et non relevé métrique du prop film.
- Une seule pose ; fidélité 1:1 non certifiée.
- Vue de dessus reconstruite depuis réplique ; poignée volontairement occultée, écran latéral simplifié pour lecture à l'échelle du jeu.

Prompts antérieurs, remplacés par la correction :

**Étape 1**

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: One complete USCM M314 motion tracker, the Aliens 1986 handheld prop as in this Master Replicas reference. Olive-brown industrial rectangular body, dark grip handle, small boxy CRT viewer with green screen, looped black wire, few red small buttons. Preserve analog 1980s industrial shape. Remove sling, base, display case, stand and placard. The reference is object identity only. STRICT ORTHOGRAPHIC OVERHEAD TOP VIEW of the upright handheld scanner as held by a marine. Its sensor end points RIGHT (+x), rear handle at LEFT. See upper body, top housing and viewer angled to operator at left; main handle points downward away camera under the body. Entire object visible, no character, no hand. Not a front screen-only crop. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```


Prompt final exact :

```text
Edit this exact Alien M314 motion tracker into a different camera projection for a 2D overhead game. Preserve its identity, olive-tan color, proportions and black hardware. CAMERA IS DIRECTLY ABOVE THE DEVICE IN ITS NORMAL UPRIGHT HANDHELD OPERATING POSITION. Show ONLY ITS TOP SURFACES. The vertical pistol grip must point DOWN INTO THE SCREEN beneath the body, entirely OCCLUDED by the upper shell, NEVER a T shape dangling downward in the image. No side elevation. The overhead silhouette should be a compact elongated rectangle, sensor tube to RIGHT (+x), rear at LEFT. Retain the little CRT on its side angled upward to the left operator as a small side projection, not a huge front-facing screen. See the upper shell, top buttons, upper ridge, horizontal loop and cable. Truly orthographic overhead camera. Single complete isolated object, painted detailed 2D game sprite, transparent background alpha, no scenery, no hands, no person, no text, no display stand.
```

### weapon_harpoon_gun — Lance-harpon de la navette

- Fichier : `assets/weapons/individual_v145/weapon_harpoon_gun.png`.
- Œuvre : Alien (1979) / accessoire reconstitué pour Aliens (1986).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `harpoon.jpg` (fichier de travail, non publié).
- SHA-256 référence : `05cb9ad2e3f8dde4bdfe84697806bc1cacdf5ef7474999263ba2e55fb7a943dd`.

Sources :

- https://www.icollector.com/Lot-8-ALIENS-1986-Ellen-Ripley-s-Sigourney-Weaver-Harpoon-Gun_i41461781

Limites :

- Vue de dessus reconstruite depuis photographie d'accessoire ; détails non visibles interprétés.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- La référence photographiée est l'accessoire de reprise fabriqué pour Aliens (1986), et non une mesure directe du modèle original de 1979.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Ripley's Narcissus harpoon gun, matching the dark charcoal long tubular body and top slim tube of the photographed movie prop. Rear mechanical box with cylindrical component, long main barrel ending in a squared flattened tip. Thin visible retention cord follows the barrel. Reference object only; preserve the whole slender silhouette. No projectile launched. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_prometheus_carbine — Arme d'épaule de la sécurité du Prometheus

- Fichier : `assets/weapons/individual_v145/weapon_prometheus_carbine.png`.
- Œuvre : Prometheus (2012).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `prometheus-shotgun.jpg` (fichier de travail, non publié).
- SHA-256 référence : `344511e843327cfe12b8a85de8c86dd53d5db2942eb4390226e0891d8f7d0b6b`.

Sources :

- https://propstore.com/product/prometheus-2012/security-team-stunt-shotgun/

Limites :

- Vue de dessus reconstruite depuis photographie d'accessoire ; détails non visibles interprétés.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- L'ID historique « carbine » et le motif burst du prototype sont des adaptations ; source primaire identifie un fusil à pompe de sécurité, pas une carabine canonique.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The Prometheus security-team prop in the photograph, a black Benelli M3T-style shotgun with striking orange folding skeletal buttstock. Match this precise movie accessory identity: black long slender barrel, ribbed front pump, dark slim body, bright orange triangular open stock. Muzzle RIGHT, orange stock LEFT. Do not invent a futuristic storm rifle. Unfired. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_auriga_pistol — Pistolet de Call, équipage du Betty

- Fichier : `assets/weapons/individual_v145/weapon_auriga_pistol.png`.
- Œuvre : Alien: Resurrection (1997).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `call-zip.jpg` (fichier de travail, non publié).
- SHA-256 référence : `8544103e4cfc58a0cbf90a7d58b46fcd240f1743bd8ab8f5a2f276a9419d1642`.

Sources :

- https://content.propstore.com/auction/emlauk2021/pdf/EMLA-UK2021_Catalogue_OnlineView.pdf#page=162
- https://www.imfdb.org/images/7/7e/Zipgun.jpg

Limites :

- Vue de dessus reconstruite ; zones cachées dans les références interprétées.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- Photographies d'accessoires ou photogrammes hébergés par IMFDB ; hébergeur communautaire, non studio officiel.
- Choix explicite du zipgun de Call pour l'ID générique du Betty ; ce n'est pas le pistolet réglementaire USM bleu.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Call's fictional Zipgun movie prop from Alien Resurrection, exactly the reference object's silver-grey metallic exterior. Narrow short upper tube, smaller parallel lower tube, geometric rectangular upper body with inset polygonal panels and a small circular loop at the rear. Preserve its compact retrofuturistic industrial identity. Grip beneath receiver invisible from overhead. Remove all background. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_christie_sleeve_guns — Pistolets de manche de Christie

- Fichier : `assets/weapons/individual_v145/weapon_christie_sleeve_guns.png`.
- Œuvre : Alien: Resurrection (1997).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `christie-06.jpg` (fichier de travail, non publié).
- SHA-256 référence : `a94f2df04f54a4d5bdfaffa8f75a255a404e17351bea07d6c4317964b1e098c3`.

Sources :

- https://www.imfdb.org/images/3/35/AlienR_05.jpg
- https://www.imfdb.org/images/d/d2/AlienR_06.jpg

Limites :

- Vue de dessus reconstruite ; zones cachées dans les références interprétées.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- Photographies d'accessoires ou photogrammes hébergés par IMFDB ; hébergeur communautaire, non studio officiel.
- Deux pièces de même équipement dans un seul sprite ; rails et faces invisibles interprétés depuis les plans du film.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Christie's matching pair of fictional sleeve pistols from Alien Resurrection. Use the visible movie pistol ONLY as identity reference: short chunky worn silver-grey angular top housing, dark little rectangular muzzle, trapezoid front cutouts. Draw the paired equipment as one sprite with TWO identical complete compact pistols aligned parallel one above the other, both pointing right. Narrow dark sliding forearm attachment rails remain behind each pistol toward left. No arms, sleeves, skin, hands, actors or scene. No exploded assembly or blueprint. A compact paired overhead equipment silhouette. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_xm99a — Fusil plasma XM99A1

- Fichier : `assets/weapons/individual_v145/weapon_xm99a.png`.
- Œuvre : Aliens: Dark Descent (2023).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `xm99a1.jpg` (fichier de travail, non publié).
- SHA-256 référence : `f1cf71f3a4d00dfa6892d51db7f0e8f64913ec552ebdafb6756fc7a5e0bffcf6`.

Sources :

- https://www.psthc.fr/unjeu/aliens-dark-descent-ps5/guide-trophees.htm
- https://www.img1.psthc.fr/uploads/1703883346.jpeg

Limites :

- Vue de dessus reconstruite depuis référence ; faces cachées interprétées.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- ID du registre conserve xm99a ; le codex photographié de Dark Descent nomme bien XM99A1. Capture primaire du jeu hébergée par un guide communautaire.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The single XM99A1 plasma rifle from the Aliens Dark Descent inventory screenshot. Preserve this distinct long industrial sci-fi identity: olive rear shell and buttplate, dark metal receiver, skeletal long upper frame with triangular openings along the entire front section, side cylindrical component, broad vented black forward housing, subtle yellow warning-color patch without readable symbols. Complete gun only, remove UI and workbench. Muzzle RIGHT, butt LEFT. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_m41ae2 — Fusil lourd M41AE2

- Fichier : `assets/weapons/individual_v145/weapon_m41ae2.png`.
- Œuvre : ALIEN RPG / Colonial Marines Technical Manual.
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `rpg-89.png` (fichier de travail, non publié).
- SHA-256 référence : `9bbaaa2a0b5304cb2ccddc0ef234d9b2f654454806ffff1132aae2707e0b92e6`.

Sources :

- https://freeleaguepublishing.com/games/alien/
- https://tesera.ru/images/items/2196923/ALIEN_Starter_Set_Rulebook.pdf#page=89

Limites :

- Vue de dessus reconstruite depuis référence ; faces cachées interprétées.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- Le registre ancien l'attribue G13 ; la référence visuelle vérifiée ici vient du jeu de rôle et la désignation du Technical Manual. Attribution G13 non certifiée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: ONLY the Armat M41AE2 Heavy Pulse Rifle illustrated in the lower panel. Dark olive grey elongated pulse-rifle upper carry handle housing, extended narrow front barrel, ribbed forward lower handguard, compact top optic, slender rear stock. Match this precise licensed RPG illustration rather than a generic M41A. Remove all text, logos, tables, page design and background. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_cattle_prod — Aiguillon électrique du Nostromo

- Fichier : `assets/weapons/individual_v145/weapon_cattle_prod.png`.
- Œuvre : Alien (1979).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `cattle-prod.jpg` (fichier de travail, non publié).
- SHA-256 référence : `7f9c1258c21b4a4f9cd85e3d9656f5ee20aa8ba00e01edffa7e8e7e4ac11392d`.

Sources :

- https://www.gigerdb.com/articles/files/Mediascene_35_1979.pdf#page=7
- https://www.imfdb.org/images/d/de/Alien_20.jpg

Limites :

- Vue de dessus reconstruite depuis référence ; faces cachées interprétées.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- Aiguillon et batterie combinés pour le jeu ; position relative du boîtier adaptée, aucun personnage ni câble externe animé.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: One complete Nostromo electrical prod prop from the upper half of the 1979 Alien exhibit photo, NOT the handgun lower right. Long slender grey metal insulated rod with small polygonal dark tip, muted yellow safety bands, compact olive rectangular power pack with two dark round controls, narrow recessed slots and single red circular cap, short black coiled cable attached to pack. Keep ONE prod with its attached battery pack as one cohesive equipment sprite, not a row of multiple prods. Rod tip points RIGHT, power pack LEFT. Remove display table, other objects, can, strap and room. The reference is object identity only. Strict orthographic top-down overhead view, one complete rod and its battery pack aligned horizontally, tip to RIGHT (+x). The long rod is seen along its outside length from above, no perspective convergence, no front-on view. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_backup_pistol — Pistolet d'appoint de Vasquez

- Fichier : `assets/weapons/individual_v145/weapon_backup_pistol.png`.
- Œuvre : Aliens (1986).
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Pas de chemin d’image jointe conservé dans le manifeste ; voir provenance et prompt.

Sources :

- https://propstore.com/product/aliens-1986/lot-477-pfc-jenette-vasquezs-jenette-goldstein-pair-of-smith-wesson-39-pistol-grips-including-screen-matched-left-grip/

Limites :

- Vue de dessus reconstruite depuis référence ; faces cachées interprétées.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- Identité et plaquettes confirmées par accessoire screen-matched ; aucune photographie zénithale complète retrouvée, silhouette supérieure interprétée.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Vasquez's black Smith and Wesson Model39 movie sidearm with characteristic worn ivory grip panels from Aliens1986, compact classic slender pistol silhouette. Long slim black blued-metal slide, small rear hammer, simple low iron sights, slender rounded top, tiny exposed pale ivory grip-edge glimpses only because the whole pistol is upright viewed from above. No modern scope, no tactical light, no extended magazine, no logos or readable markings. This is a painted fictional film equipment sprite, no functioning instructions or internal mechanisms. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_u1_launcher — Lance-grenades U1

- Fichier : `assets/weapons/individual_v145/weapon_u1_launcher.png`.
- Œuvre : Aliens (1986) / ALIEN RPG.
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `reference_adaptation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Image de référence jointe : `neca-arsenal.jpg` (fichier de travail, non publié).
- SHA-256 référence : `88d7be518b06f132c5078d6d0ba6c442890ee4d4296d47263f30055c9ba1a519`.

Sources :

- https://store.necaonline.com/blogs/news/shipping-this-week-30-groot-foam-figure-and-aliens-uscm-arsenal-weapons-pack-1
- https://tesera.ru/images/items/2196923/ALIEN_Starter_Set_Rulebook.pdf#page=89

Limites :

- Vue de dessus reconstruite ou interprétée pour le jeu.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- Composant détaché reconstruit depuis le M41A assemblé ; silhouette supérieure non visible sur la référence.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The U1 underslung launcher housing from the M41A pulse rifle in the TOP LEFT of this licensed NECA prop pack photo. Produce just the small separate U1 equipment asset with its closed black and dark olive compact ribbed fore-end housing and short cylindrical front muzzle, detached visually from the much larger rifle. Include the slim closed top mounting rail as part of the one finished prop. No full rifle, no other weapons, no display stand, no parts diagram. This is a complete static game inventory component. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_m83_sadar — Lance-roquettes M83 SADAR

- Fichier : `assets/weapons/individual_v145/weapon_m83_sadar.png`.
- Œuvre : Aliens Colonial Marines Technical Manual / univers étendu.
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `original_lore_interpretation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Pas de chemin d’image jointe conservé dans le manifeste ; voir provenance et prompt.

Sources :

- https://titanbooks.com/6330-aliens-colonial-marines-technical-manual/

Limites :

- Vue de dessus reconstruite ou interprétée pour le jeu.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- Aucune photographie ou plan zénithal vérifié du M83 retrouvé ; création originale de silhouette dans le lore, sans certification d'identité 1:1.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: An ORIGINAL VISUAL INTERPRETATION for the fictional Colonial Marine M83 SADAR from the Alien expanded universe. A simple rugged olive-drab compact shoulder-launched cylindrical sci-fi equipment prop with telescoping-looking exterior segments, black rounded end rims, small folded closed sight module on the top and subtle worn metal bands, period retro-industrial 1980s Alien military aesthetic. One sealed exterior object, no opened sections, ammunition, internals, construction diagrams, deployment instructions or detachable parts. No missiles being fired. Keep the practical plain silhouette, not a futuristic laser cannon. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_ak4047 — Fusil à impulsion AK-4047

- Fichier : `assets/weapons/individual_v145/weapon_ak4047.png`.
- Œuvre : ALIEN RPG / univers étendu UPP.
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `original_lore_interpretation`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Pas de chemin d’image jointe conservé dans le manifeste ; voir provenance et prompt.

Sources :

- https://freeleaguepublishing.com/games/alien/
- https://tesera.ru/images/items/2196923/ALIEN_Starter_Set_Rulebook.pdf#page=86

Limites :

- Vue de dessus reconstruite ou interprétée pour le jeu.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- Désignation et rôle confirmés par jeu de rôle sous licence ; aucune illustration vérifiée utilisée pour cette silhouette originale.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: An ORIGINAL VISUAL INTERPRETATION of the fictional UPP AK-4047 pulse rifle from the Alien roleplaying game, whose specific overhead design is not documented. A rugged retro-industrial olive brown and charcoal futuristic Kalashnikov-influenced rifle: plain flat upper receiver, modest long forward gas-tube-like top silhouette, squared sturdy buttstock, ribbed brownish front handguard and short black muzzle. Restrained utilitarian 1980s industrial science fiction art direction. No decorations, modern tactical scope, glowing LEDs, exposed ammunition, cutaways or text. Whole closed exterior as a game sprite. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### weapon_fiorina_lead — Plomb en fusion de la fonderie

- Fichier : `assets/weapons/individual_v145/weapon_fiorina_lead.png`.
- Œuvre : Alien³ (1992) / adaptation de jeu.
- Statut : `GENERATED_REVIEW_PENDING` ; classification : `original_gameplay_effect`.
- Projection demandée : dessus ; orientation : est.
- Source du dépôt : `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c`.
- Pas de chemin d’image jointe conservé dans le manifeste ; voir provenance et prompt.

Sources :

- https://www.20thcenturystudios.com/movies/alien-3

Limites :

- Vue de dessus reconstruite ou interprétée pour le jeu.
- Pose unique orientée est, pas de cycle animé ni certification 1:1.
- Effet environnemental original inspiré de la fonderie ; aucun objet portatif équivalent. Galerie/effet seulement, ne pas équiper dans les mains.

Prompt final exact :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: An isolated top-down videogame effect sprite of a small oval pool of hot molten lead inspired by the Fiorina foundry in Alien3. Dense silvery dark metallic liquid with white-hot amber reflections and reddish orange heat near ripples, an irregular thick raised cooling crust around the edge, a few tiny attached droplets. A believable industrial molten-metal effect, no gun and no handheld device. No floor, room, machinery, victims, characters, smoke filling the canvas, labels or scene. Keep all heat glow inside and immediately at the shape edge; fully transparent beyond the isolated pool. The reference is object identity only. STRICT ORTHOGRAPHIC OVERHEAD TOP VIEW of the entire molten-metal pool, no oblique viewpoint or perspective. Horizontal long axis left-to-right. Entire isolated effect within ample transparent margin. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

## Demandes refusées par le service

17 appels ont été rejetés par imagegen (`moderation_blocked`, étape `output`, catégorie `illicit`). Aucun de ces refus n’a été retenté avec un autre libellé. Les identifiants de requête servent au diagnostic du fournisseur ; ils ne changent pas le résultat : aucun PNG individuel nouveau pour ces demandes.

| ID | Request ID | Résultat |
|---|---|---|
| `weapon_combat_knife` | `0bed0e74-dc53-4632-95fe-afa2ae56932b` | Aucun fichier produit |
| `weapon_auriga_rifle` | `7e05b69d-2400-4220-ab8e-bbc11c3ebdf3` | Aucun fichier produit |
| `weapon_auriga_flamethrower` | `e4845673-c664-4130-81e3-c45c6c634b9b` | Aucun fichier produit |
| `weapon_m42a3` | `7ca3ba1c-5890-47eb-86ef-ee9ffb8df55f` | Aucun fichier produit |
| `weapon_m4ra` | `73fae3e9-563b-42be-8975-1ef151e1d2f7` | Aucun fichier produit |
| `weapon_mk221` | `560b3636-5fe4-4843-b576-cd7aa16f4869` | Aucun fichier produit |
| `weapon_m240` | `2bfb30cc-206d-4c44-91a8-3801e6065de3` | Aucun fichier produit |
| `weapon_pistol` | `cb876954-f098-43a0-9662-01b8a5241118` | Aucun fichier produit |
| `weapon_m37a2` | `1eba33d5-3368-4f60-83e9-7e6213766d09` | Aucun fichier produit |
| `weapon_prometheus_flamethrower` | `86bd849b-c53c-488a-8f7d-82fc6ba66610` | Aucun fichier produit |
| `weapon_sevastopol_shotgun` | `26bf8bb9-2920-4f3b-8d4d-4dca3f0d40db` | Aucun fichier produit |
| `weapon_nostromo_incinerator` | `c41d17cf-3240-4bdf-8fbd-3849d2d2adc7` | Aucun fichier produit |
| `weapon_johner_gun` | `7dbfd7fa-6245-4cd1-9284-180f15e46a49` | Aucun fichier produit |
| `weapon_covenant_rifle` | `5d04f943-abfe-43f6-9fbf-07e07a0176b0` | Aucun fichier produit |
| `weapon_m42a` | `6147b470-482a-49ce-b7dc-7dc2660ccade` | Aucun fichier produit |
| `weapon_molotov` | `3eb37cad-163a-4810-90e1-09b582e7a2b9` | Aucun fichier produit |
| `weapon_pipe_bomb` | `db8165c5-9b79-4108-bee9-3da657588160` | Aucun fichier produit |

### Refus — weapon_combat_knife

Œuvre : Aliens (1986).

Sources consultées :

- https://propstore.com/product/aliens-1986/private-hudsons-bill-paxton-knife-and-sheath/

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game weapon sprite for Aliens: Survivor. Reference image: production-used Hudson Explorer MM-IV combat knife photographed by Propstore, its shape is the identity reference; sheath is not part of the output. Recreate only this knife, fully unsheathed, clean horizontal orthographic top view, blade tip pointing exactly right (+x), handle on left. Faithful narrow double edged brushed stainless steel blade with subtle serrated section, short curved guard and slender black cast aluminium handle, 30.5cm relative scale. Peinted realistic HD 2D cinematic game asset, neutral diffuse light and subtle material wear, crisp readable silhouette. Centered entire object with 8% margin in a square canvas, actual transparent alpha background. No sheath, no hand, no lettering, no floor, no shadow plane, no UI, no montage, no extra objects. Do not copy any backdrop. Maintain blade/handle proportions from the reference.
```

### Refus — weapon_auriga_rifle

Œuvre : Alien: Resurrection (1997).

Sources consultées :

- https://propstore.com/product/alien-resurrection-1997/light-up-ar-2-rifle/

Le prompt exact de cet appel initial n’a pas été conservé dans le manifeste partiel. Le refus et son Request ID sont conservés ; aucune formulation reconstruite n’est présentée comme exacte.

### Refus — weapon_auriga_flamethrower

Œuvre : Alien: Resurrection (1997).

Sources consultées :

- https://propstore.com/product/alien-resurrection-1997/ripley-s-sigourney-weaver-ar-2-flamethrower/

Le prompt exact de cet appel initial n’a pas été conservé dans le manifeste partiel. Le refus et son Request ID sont conservés ; aucune formulation reconstruite n’est présentée comme exacte.

### Refus — weapon_m42a3

Œuvre : Aliens: Fireteam Elite (2021).

Sources consultées :

- https://steamcommunity.com/sharedfiles/filedetails/?id=2591027227

Le prompt exact de cet appel initial n’a pas été conservé dans le manifeste partiel. Le refus et son Request ID sont conservés ; aucune formulation reconstruite n’est présentée comme exacte.

### Refus — weapon_m4ra

Œuvre : Aliens: Colonial Marines (2013).

Sources consultées :

- https://steamcommunity.com/sharedfiles/filedetails/?id=481933502

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: ARMAT M4RA Battle Rifle from Aliens: Colonial Marines. Match the single model at upper right, but use standard olive drab/plain dark metal finish without skull decal. Bullpup elongated solid receiver and butt, long exposed narrow front barrel, vented barrel shroud, compact top telescopic sight and integrated underbarrel launcher. Do not copy UI. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_mk221

Œuvre : Aliens: Colonial Marines (2013).

Sources consultées :

- https://steamcommunity.com/sharedfiles/filedetails/?id=481933502

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Weyland-Yutani MK221 Tactical Shotgun from Aliens: Colonial Marines. Match the single model at upper right: dark gray and bronze industrial shotgun, extended upper tube barrel and lower magazine tube, short rear pistol grip with no shoulder stock, small top sight, thick vented underbarrel assembly. Do not copy UI. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_m240

Œuvre : Aliens (1986).

Sources consultées :

- https://store.necaonline.com/blogs/news/shipping-this-week-30-groot-foam-figure-and-aliens-uscm-arsenal-weapons-pack-1
- https://necaonline.com/wp-content/uploads/2017/05/51630-Arsenal-Pack.jpg

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The classic M240 Incinerator Unit from Aliens (1986), exactly the long olive drab device beneath the pulse rifle on the left in the NECA reference. Long narrow olive metal body, rectangular handle on top, round ventilation holes along front shroud, short dark muzzle cap and a cylindrical lower fuel reservoir. No flame plume, no other equipment. Preserve film prop silhouette. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_pistol

Œuvre : Aliens (1986).

Sources consultées :

- https://store.necaonline.com/blogs/news/shipping-this-week-30-groot-foam-figure-and-aliens-uscm-arsenal-weapons-pack-1
- https://necaonline.com/wp-content/uploads/2017/05/51630-Arsenal-Pack.jpg

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The black compact service pistol in the lower-left of the NECA accessory reference: the Aliens (1986) Colonial Marines VP70-style sidearm. Simple broad black slide, rounded nose, slight rear sight, solid dark polymer body. Use only that pistol, no other equipment. Small sidearm proportions. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_m37a2

Œuvre : Aliens: Colonial Marines (2013).

Sources consultées :

- https://steamcommunity.com/sharedfiles/filedetails/?id=481933502

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: ARMAT M37A2 Pump Shotgun from Aliens: Colonial Marines. Match single upper-right model in screenshot, dark steel barrel and lower magazine tube, ribbed dark brown pump fore-end, gray rectangular receiver with tiny sight, short pistol grip and NO shoulder stock. Preserve its compact industrial gun silhouette. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_prometheus_flamethrower

Œuvre : Prometheus (2012).

Sources consultées :

- https://propstore.com/product/prometheus-2012/hero-flamethrower/

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The silver and black Prometheus (2012) movie flamethrower shown in this Propstore actual film prop reference: open black protective metal frame, two silver cylindrical tanks, curved rear black handle with small orange trigger detail, vertical carry handle, bare silver nozzle and pipes. No flame, no text, no watermark. Preserve this unique prop form. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_sevastopol_shotgun

Œuvre : Alien: Isolation (2014).

Sources consultées :

- https://www.feralinteractive.com/en/manuals/alienisolation/latest/steam/
- https://www.imfdb.org/wiki/Alien%3A_Isolation

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The Model 37-12 Sevastopol shotgun from Alien: Isolation as shown in this gameplay screenshot. Match the white/ivory bulky industrial futuristic shell, black rear frame/handle and ridged cylindrical dark rear mechanism, white upper fore-end with black diagonal ventilation slots, short barrel and red/brown small front grip detail. Reconstruct the complete object without the hands or screen UI, including its compact shoulder butt. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_nostromo_incinerator

Œuvre : Alien (1979).

Sources consultées :

- https://propstore.com/product/alien-1979/ripley-s-sigourney-weaver-flamethrower/

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Ripley's Nostromo incinerator unit from Alien 1979, exactly this photographed movie prop silhouette and patina: pale grey weathered industrial main body, broad pale cylinder at rear, raised triangular upper plate, narrow metal barrel at front ending in black ringed nozzle. Small pale and red bottle components hang beneath and should be largely hidden by overhead projection. Remove the display pedestal, label, sling and whole scene. Unlit. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_johner_gun

Œuvre : Alien: Resurrection (1997).

Sources consultées :

- https://www.imfdb.org/images/c/c4/ThermosGunSeparate.jpg
- https://www.imfdb.org/images/6/6f/AlienR_09.jpg

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: Johner's fictional Thermos Gun prop from Alien Resurrection, in its exposed ready form shown in the reference, separate from the thermos container. Short wide weathered pale silver cylindrical upper housing with rusty ochre recessed panels, angular lower body, small exposed circular pivot. Preserve its very compact blocky movie-prop silhouette. No thermos sleeve, no strap, no hands. Top-down means the grip is hidden beneath the cylindrical body. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_covenant_rifle

Œuvre : Alien: Covenant (2017).

Sources consultées :

- https://www.imfdb.org/images/6/6c/Alien-Covenant-F90.jpg
- https://www.imfdb.org/images/4/44/AlienCovenant-InjuredDanielsAimsF90Promo.jpg

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: The Alien Covenant F90-pattern rifle from this movie reference, complete despite the source's rear crop: pale grey-blue bullpup shell and buttstock, black short vented rectangular forward shroud, dark top rail with small black optic, compact dark muzzle, weathered realistic film-prop materials. Large rounded trigger opening and magazine are underneath and mostly hidden from overhead. Complete stock left, barrel right. Remove strap, ground and scene. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_m42a

Œuvre : ALIEN RPG / univers étendu sous licence.

Sources consultées :

- https://freeleaguepublishing.com/games/alien/
- https://tesera.ru/images/items/2196923/ALIEN_Starter_Set_Rulebook.pdf#page=87

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: ONLY the M42A Scope Rifle in the MIDDLE panel of this licensed Alien RPG page. Olive drab bullpup body with long rear stock, large long grey scope on top, perforated dark barrel shroud, slender front barrel ending in short cylinder. Preserve this specific illustration silhouette and proportions. Do not copy the other two weapons. Strip all page design, letters, labels, table, UI and numbers. The reference is object identity only. Crucial new camera view: STRICT TOP VIEW OF THE WEAPON HELD UPRIGHT, camera straight above its TOP RAIL, not a side elevation of a gun laid on its side. See ONLY upper surfaces: top rail, upper stock, barrel seen along its outside length. Pistol grip and magazine point DOWN INTO THE SCREEN beneath the receiver and are mostly OCCLUDED. No broad side panel or dangling magazine visible. Narrow symmetric overhead silhouette with a small amount of protruding side hardware. Muzzle RIGHT (+x), stock LEFT. Truly orthographic, no perspective convergence. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_molotov

Œuvre : Alien: Isolation (2014).

Sources consultées :

- https://www.feralinteractive.com/en/manuals/alienisolation/latest/steam/
- https://steamcommunity.com/sharedfiles/filedetails/?id=373183140

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: ONLY the single fictional Alien Isolation inventory Molotov prop shown in the SECOND ROW, SECOND COLUMN. Match its visible outer appearance: compact angular grey exterior attachment around a brown-orange glass bottle, dark taped-looking bands and an uneven pale neck. No flames. Finished closed game inventory object only, no exposed contents, ingredients, instructions, assembly, cutaway, exploded view or wiring diagram. Strip all the other objects, lettering, grid and background. The reference is object identity only. Strict orthographic overhead view of the single prop lying along horizontal axis, bottle neck to RIGHT (+x), base to LEFT. No perspective foreshortening. Single complete isolated exterior prop. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

### Refus — weapon_pipe_bomb

Œuvre : Alien: Isolation (2014).

Sources consultées :

- https://www.feralinteractive.com/en/manuals/alienisolation/latest/steam/
- https://steamcommunity.com/sharedfiles/filedetails/?id=373183140

Prompt exact de l’appel refusé :

```text
Use case: style-transfer. Asset type: one individual 2D game equipment sprite for Aliens: Survivor. Subject: ONLY the single fictional Alien Isolation inventory prop labeled Pipe Bomb in the SECOND ROW, FOURTH COLUMN of the reference. Match its visible closed outer silhouette: stubby compact dark cylindrical body, pale cream rectangular exterior blocks around it and dark binding bands, a small dark rectangular cap. Finished static game inventory prop, unlit. No exposed contents, components list, ingredients, instructions, assembly, cutaway, exploded view or wiring diagram. No other objects, UI, text or backdrop. The reference is object identity only. Strict orthographic overhead view of the single compact prop, long axis LEFT to RIGHT, front to RIGHT (+x). No perspective foreshortening. One isolated complete closed exterior object. Preserve original object proportions and materials. Painted HD 2D game art, visibly illustrative texture, neutral lighting, subtle wear. Complete object, 8% margin, genuine transparent alpha background. ONE object. No character, hands, scene, UI, text, logo, label, blueprint, annotations, montage.
```

## Demande non soumise à nouveau

- ID : `weapon_88mod4`.
- `generationAttempted: false` ; `blockedBy: weapon_pistol`.
- Le modèle VP70 demandé pour le pistolet générique a déjà été refusé par imagegen ; cette désignation du même modèle n'a pas été soumise à nouveau. Ce n'est pas un refus d'appel supplémentaire.

## Réemploi

Aucun fichier existant n’a été copié puis déclaré comme nouvel asset généré. Les alias et couches animées réutilisées sont documentés dans le manifeste central V145. Les anciens icônes de profil ne sont pas assimilés automatiquement à une couche équipée de dessus.
