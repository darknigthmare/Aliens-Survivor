# Sons et effets en jeu

La banque [field-console.wav](../../assets/audio/field-console.wav) contient 21 sons ponctuels et deux ambiances. Le mixeur lit leur position dans le fichier à partir de la table [FIELD_CUES](../../prototype/field-audio.mjs). Le fichier est en PCM mono 16 bits, à 24 kHz. Le panoramique et l’atténuation sont calculés par rapport au Marine ou au véhicule occupé.

| Situation | Son | Effet graphique ajouté |
| --- | --- | --- |
| Tir du Marine | Timbres distincts pour le M41A, le M56, le pistolet et le M240 | Éclair court et fumée à la bouche des armes balistiques, bouffées de flamme pour le M240 |
| Sentinelle et véhicules | Rafale mécanique de sentinelle, détonation grave pour l’armement du véhicule | Éclair orienté depuis l’affût ou la sortie du canon |
| Impacts | Tintement bref sur métal, grésillement sur cible xénomorphe, déflagration d’une explosion | Étincelles orientées, gouttelettes et vapeur acide, projections de l’explosion |
| Déplacements et contacts | Pas sur le pont ou le gravier, cycle du sas, réarmement, bond du Facehugger, cri du Guerrier au début de sa préparation | Pluie oblique en extérieur à Hadley’s Hope |
| Détecteur et opérations | Impulsion du détecteur, mise sous tension, alarme, radio, confirmation, extraction | Onde locale du détecteur, impulsion au tableau électrique, souffle des conduits |
| Ambiance | Vent en extérieur, ventilation en intérieur | La pause coupe la boucle dans les deux modes |

**Origine.** Il s’agit d’une création sonore originale pour le jeu. Les vibrations, cliquets, petits échos, bruits de pression et souffles sont synthétisés par superposition d’oscillateurs, balayages de fréquence, bruit filtré et enveloppes d’amplitude. Le rendu cherche à distinguer les objets présents dans *Aliens* (1986). Une correspondance acoustique exacte au mixage du film reste à établir. Les particules sont calculées à partir des évènements de simulation et restent indépendantes des collisions.

**Ancrage.** Les points d’émission du M41A, du M56, du pistolet et du M240 ont été mesurés sur les poses de tir du Marine. Le M56 conserve le décalage latéral de son canon. Le moteur d’expédition convertit les coordonnées de sprite en mètres. Le mode effets réduits désactive la pluie et les volutes de fumée, réduit la longueur des éclairs et la quantité de particules.

**Contrôles.** `node --test prototype/field-fx.test.mjs` vérifie les 23 plages PCM, l’absence de saturation, la livraison unique des évènements et le comportement du tir et du détecteur dans les deux simulations. Une lecture sous Chromium a vérifié le déclenchement des sources Web Audio de tir et de vent en expédition, de radio dans les contrats et la coupure du son au volume zéro. Cette mesure contrôle les sources audio créées par le navigateur.

La recette de synthèse reproduit le fichier PCM avec sa graine fixe. [Générateur audio](../../masters/field-audio/export.py)
