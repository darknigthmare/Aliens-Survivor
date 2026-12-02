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

## Reine et monte-charge · v1.17

La banque du monte-charge contient dix sons ponctuels et une ambiance de cinq secondes. Un souffle de gorge annonce la charge. Trois raclements métalliques ascendants annoncent le coup de queue. La course comporte trois appuis lourds. Le coup de queue siffle puis claque. Le choc contre un obstacle fait résonner la carapace et interrompt la voix. L’arrachement d’une grille produit un grincement puis des impacts métalliques. La chute s’achève sur une série d’impacts de plus en plus espacés. Le ronflement du monte-charge mêle moteur, circulation d’air et gouttes de condensation. [Banque PCM](../../assets/audio/hive-control.wav) · [Recette de synthèse](../../masters/hive-audio/export.py)

| Événement | Repère visuel local |
| --- | --- |
| Réveil | La poussière se soulève près des appuis. |
| Préparation de la charge | Deux traînées de condensation convergent vers la tête. |
| Préparation du balayage | De fines marques suivent la queue qui prend appui. |
| Charge | Un sillage de poussière se détache derrière les appuis. |
| Balayage de la queue | La traîne incurvée suit la direction du coup. |
| Étourdissement et rupture de grille | Des fragments rebondissent sur le sol. |
| Chute | La poussière s’écarte de la zone de contact pendant une seconde. |

Le cliquetis de verrou et le bref échange de porteuse complètent les sons d’interface et de prologue. Trois des seize voix restent disponibles pour les alertes sous un tir soutenu. Une alerte proche abaisse progressivement le niveau des armes et de l’ambiance. Un compresseur placé avant le volume général protège les crêtes lorsque plusieurs sons arrivent ensemble. À 100 % de volume dans Chromium, un essai simultané de seize demandes de lecture est resté sous 0,91 en valeur de crête sur le canal mesuré. La réduction des effets conserve le sens du balayage et diminue le nombre de particules. Le tracé de la zone dangereuse et les collisions dépendent du contrat.

Tous les enregistrements de cette banque sont des synthèses originales. La gorge combine deux membranes virtuelles, des résonances de bouche et du souffle filtré. Le métal emploie des résonances amorties. Le cadrage sonore et les mouvements de poussière interprètent librement la séquence de la ruche dans *Aliens* (1986). Les fréquences et les durées résultent de la jouabilité.

Les tests PCM vérifient les plages, les niveaux et le raccord des trois ambiances. Un test sature la file d’impacts puis vérifie que la préparation de la Reine conserve sa direction et son horodatage. Sous Chromium hors réseau, le HTML autonome du jeu a décodé les onze plages, joué la boucle aux bornes attendues et respecté le volume zéro. Avec un chargement retardé de 1,2 seconde, un plan encore ouvert reste audible. Passer ou fermer le plan annule les départs tardifs et le retour sur l’onglet reprend l’ambiance active. La synthèse relancée a produit la même empreinte SHA-256, `5d4677e0aac62e11c8888b69597dfb647f49d1816b968262040858f2c800ef04`.
