# V156 — Sons contextuels APC et transitions du Cheyenne

## Livré et nature du contenu

Trois WAV originaux remplacent l'ambiance APC intermittente et les deux sons courts de transition du Cheyenne : une boucle de roulement, une montée de propulsion et une retombée avec contact amorti. Les événements `jetLift` et `jetSettle` sont ceux déjà émis après une réussite de `flight()`. Aucun événement de simulation, modèle de poussée, altitude, collision ou état de sauvegarde n'est ajouté.

Le moteur APC suit la vitesse actuelle en conduite manuelle et en convoi. **Dans le code actuel, le convoi ne roule que si le joueur reste embarqué.** La proximité et l'occlusion sont contrôlées avec un auditeur de fixture pour le mix ; elles ne constituent pas une nouvelle conduite autonome à pied. Le manque réel corrigé est le son continu et spécifique de l'APC, auparavant représenté par un `groundMotor` bref et répété. Ce dernier est retiré du seul cas APC pour éviter deux moteurs simultanés ; générateurs et autres engins le conservent.

Les formes sonores, leur fréquence, leurs durées, leur mix et les souffles dessinés sont **ORI_SYNTHESIZED_RUNTIME / ORI_LORE_FRIENDLY**. Ils ne reproduisent pas une bande-son, un régime moteur mesuré ou une séquence cinématographique certifiée 1:1.

## Références de production consultées

| Source primaire d'objet de production | Fait utile | Limite pour ce lot |
| --- | --- | --- |
| [Propstore, lot 6 / 118643, APC miniature et documents de production](https://propstoreauction.com/lot-details/index/catalog/359/lot/118643/Lot-6-ALIENS-1986-Light-up-Remote-controlled-Photo-matched-1-12th-scale-APC-Model-Miniature-and-Collection-of-Production-Materia) | Modèle d'APC utilisé pour le dépôt par le dropship et l'approche du processeur ; châssis radiocommandé, pneumatiques de production et pièces remplacées documentés. | Justifie l'identité d'un transport à roues, pas le bruit du véhicule fictif ni ses dimensions/vitesses de gameplay. La boucle n'emploie pas un claquement de chenilles. |
| [Propstore, lot 17 / 94870, Bug Stomper / Smart Ass](https://propstoreauction.com/lot-details/index/catalog/318/lot/94870/Lot-17-ALIENS-1986-Bug-Stomper-Smart-Ass-Dropship-Model-Miniature) | Miniature de production du dropship, fonctions de transport/atterrissage et éléments restaurés déclarés. | Aucun son ni coefficient de propulsion n'est déduit de la miniature. |
| [Propstore, lot 850, éléments du train de Smart Ass](https://propstore.com/product/aliens-1986/lot-850-set-of-smart-ass-dropship-model-miniature-landing-gear-components/) | Pièces fabriquées pour les inserts du train d'atterrissage. | Le contact amorti reste une création sonore ; ce lot n'anime pas le train et ne prétend pas reproduire ces inserts. |

Aucun photogramme, enregistrement du film, extrait musical ou média de référence n'est redistribué. Les références servent à situer les objets, pas à attribuer un son original aux équipes du film.

## Fichiers audio et reproduction

Les fichiers sont exportés par `node scripts/export_vehicle_audio_v156.mjs` depuis la recette pure `prototype/vehicle-audio-v156.mjs`. Le générateur utilise des oscillateurs et un bruit filtré de seed locale ; il ne touche jamais au générateur aléatoire du jeu. Tous les WAV sont mono PCM16, 24 kHz.

| ID stable / fichier | Durée | Échantillons | Taille | Usage |
| --- | ---: | ---: | ---: | --- |
| `apcDrive` — `assets/audio/v156/apc-drive.wav` | 4 s | 96 000 | 192 044 octets | Boucle de roulement, modulations douces et corps grave. |
| `jetLift` — `assets/audio/v156/cheyenne-lift.wav` | 1,9 s | 45 600 | 91 244 octets | Montée originale de souffle/oscillateurs après le décollage accepté. |
| `jetSettle` — `assets/audio/v156/cheyenne-settle.wav` | 1,55 s | 37 200 | 74 444 octets | Retombée et contact amorti après la pose acceptée. |

Total : **357 732 octets**. Les SHA-256, niveaux crête/RMS, continu et raccords exacts sont consignés dans [vehicle-audio-review.json](vehicle-audio-review.json). La boucle APC utilise un recouvrement égal-puissance de 180 ms puis un raccord de faible pente. Les deux sons courts ont des enveloppes d'entrée/sortie et des extrémités nulles ; leur continu est retiré sans déplacer les extrémités hors du silence. La planche [vehicle-audio-signals.png](vehicle-audio-signals.png) provient des WAV réellement exportés, pas de courbes de recette théoriques.

## Mix et garde-fous

`vehicleMix()` lit seulement le monde courant. La boucle est inactive en intérieur, dans un autre secteur, après la fin de partie et lorsque la vitesse absolue est inférieure ou égale à 0,35 dans les unités du moteur. Pour l'APC audible le plus fort, le gain de proximité suit `(0.10 + 0.23 × sqrt(min(1, abs(speed)/24))) / (1 + distance²/121)`, avec coupure à 46 unités et facteur 0,32 lorsque `clearSight()` rencontre une paroi existante. Le pan est borné à ±0,84 ; la vitesse de lecture varie de 0,72 à 1,40. Ce sont des réglages de mix locaux, pas des valeurs canoniques.

Une seule boucle APC est active. Un filtre passe-bas optionnel suit l'occlusion : 4 800 Hz à découvert et 950 Hz derrière une paroi. Le gain, la hauteur, le pan et le filtre évoluent avec les paramètres Web Audio, sans recréer la source à chaque mise à jour. La boucle traverse le bus de fond, le ducking des alertes, le limiteur et le volume maître déjà présents. Une alerte conserve sa priorité. Les WAV sont mis en cache et préchargés après déverrouillage audio lorsque l'ambiance Hadley est demandée.

Les deux transitions partagent le budget existant des effets courts. Une transition nouvelle fond la précédente en 25 ms ; elles ne s'empilent pas durablement. Si leur WAV n'est pas encore décodé ou a échoué, le court son synthétisé historique reste immédiatement disponible. Le chargement ultérieur ne rejoue jamais l'événement. La pause et le changement de salle annulent les transitions ; silence, perte de focus et onglet masqué arrêtent la boucle et les sons contextuels. Aucune reprise asynchrone n'est autorisée hors du fond Hadley actif.

Le gain de boucle utilise une constante de temps de 120 ms ; son arrêt normal est programmé à 180 ms. La sortie vers une salle utilise 105 ms. Pause et silence arrêtent immédiatement la boucle. `Réduire les effets` conserve les repères sonores et supprime le nouveau souffle animé ; aucun son ne remplace un message indispensable déjà présent dans l'interface.

## VFX et raccord au rendu

`world-vehicle-fx-v156.mjs` mémorise uniquement les cues déjà consommés par `drawFieldFx()`. La capture est dans une WeakMap du rendu, avec au plus une transition par véhicule et huit entrées au total. Elle conserve une position et une orientation, puis expire sur `s.time` : 1,55 s au décollage, 1,35 s à la pose. `stepWorld()` fait avancer cette horloge ; aucun timer ni temps mural n'est introduit. Un repaint de pause fige l'effet. Un nouveau run, une sauvegarde rechargée, un changement de zone ou un recul d'horloge ne rejouent pas l'historique.

Le raccord de `world-render.mjs`, réalisé par root, place `drawVehicleTransitions()` après la lumière de Hadley et avant `drawVehicleGround()`, à l'extérieur seulement. Les quatre arcs et vingt-quatre brèves traces de souffle sont donc sous les coques. Leurs deux points de départ conservent les ancrages historiques V155 `x=-1.8`, `y=±3.35` ; ces valeurs ne deviennent pas des mesures du film. Le contexte monde applique une seule fois la compression du sol en trois quarts. Les VFX ne déplacent ni le sprite, ni la hitbox, ni le véhicule.

La capture passant par le consommateur de cues en fin de rendu, le souffle apparaît au rendu suivant ; cette latence est d'une image dans la boucle normale. L'état de vol reste binaire : ni mouvement vertical de la coque ni cycle de train d'atterrissage n'est ajouté.

## Contrôles effectués et limites

Les 10 nouveaux tests couvrent les PCM/WAV exacts, leurs enveloppes/raccords, le mix, l'occlusion, la voix unique, la préemption des transitions, les charges différées, la pause, le silence, le focus, les onglets, les effets réduits, le convoi réel, la consommation unique, l'expiration des VFX, les deux projections et l'identité des sauvegardes. Le groupe de régression audio/ambiance/effets a passé **37 tests**. Les validateurs de bible et d'expansion passent ; ils ne valident pas la fidélité ni le gameplay humain.

La preuve `scripts/render_vehicle_fx_v156.mjs` utilise le vrai `drawScene`, les vraies commandes `flight()` et de convoi, et les sprites chargés du dépôt. Elle compare chaque état à une copie identique sans historique transitoire, vérifie l'ordre de peinture sous la coque et les sauvegardes. Les détails agrandis sont des recadrages des pixels réellement dessinés. Le rapport associé distingue la simulation fixe nécessaire aux fixtures d'un playtest complet.

**Écoute physique non réalisée.** Aucune mesure perceptuelle sur casque/haut-parleurs, aucune validation navigateur/mobile et aucune calibration à la bande-son d'Aliens n'est revendiquée. Le niveau relatif en combat prolongé reste à confirmer par écoute. La preuve native ne certifie pas les poses, projections et animations encore absentes des autres assets.
