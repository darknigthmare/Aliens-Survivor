# V155 — Météo, SFX et souffle de l’aéronef

## Livré dans le moteur

Trois textures sonores originales sont raccordées à l’Expédition de Hadley : vent bas, pluie diffuse avec petits impacts, souffle grave du dropship. Les WAV sont lus par le mixeur de terrain existant, sous son volume général, son limiteur et l’atténuation des ambiances pendant les alertes. Le front météorologique de `hadleyWeather` commande le mix : aucune seconde horloge de météo ni modification de la simulation n’a été introduite.

La pluie conserve maintenant sa longueur, son angle et sa densité à l’écran quand la mission passe en trois quarts. Les impacts restent aplatis avec le sol. Le souffle déjà présent sous l’aéronef reçoit des arcs discontinus et 24 filets de pluie chassée au sol, aux deux ancrages historiques. Les effets réduits conservent une ombre diffuse et retirent ces particules.

Le choix d’ambiance est effectué au point `fieldBed` de `world-view.mjs`. Les autres mondes gardent leur ambiance existante. Les secteurs intérieurs de Hadley utilisent le fond de conduits ; ils ne dessinent ni pluie, ni flaques de pluie, ni souffle extérieur.

## Provenance et fidélité

| Élément | Source ou méthode | Statut exact |
| --- | --- | --- |
| Environnements de LV-426 balayés par le vent, dropship et Sulaco | [Stan Winston School, entretien avec les équipes d’effets, « Making Miniature Spaceships »](https://www.stanwinstonschool.com/blog/alien-romulus-behind-the-scenes-practical-effects-with-fx-legends-creating-xenomorphs-facehuggers-chestbursters-rook-offspring-spaceships), section consacrée aux équipes de Brian Johnson, Nick Allder et des frères Skotak | Référence de production pour le caractère venteux du cadre ; aucune vitesse ou mesure sonore fournie |
| Identification du dropship utilisé sur LV-426 | [Propstore, maquette « Bug Stomper / Smart Ass », lot 17, catalogue 318](https://propstoreauction.com/lot-details/index/catalog/318/lot/94870/Lot-17-ALIENS-1986-Bug-Stomper-Smart-Ass-Dropship-Model-Miniature) | Référence de l’objet ; aucune bande sonore ni poussée physique déduite |
| Front de pluie, brume, vent et leur durée | Fonction `hadleyWeather` déjà livrée dans le jeu | Interprétation mécanique ORI, conservée |
| Trois nouvelles textures audio | Bruit pseudo-aléatoire déterministe filtré, impulsions amorties et oscillateurs originaux dans `prototype/weather-audio-v155.mjs` | Création originale intégrée ; aucun enregistrement, extrait de film ou musique repris |
| Arcs et filets sous les moteurs | Rendu procédural sur les ancrages existants `x=-1.8`, `y=±3.35` mètres | VFX ORI ; aucune nouvelle affirmation canonique sur la géométrie des tuyères ou leur poussée |

La fidélité sonore 1:1 au film n’est pas certifiée. Aucune écoute humaine sur casque, haut-parleurs ou appareil mobile n’a été réalisée dans ce lot. Les contrôles acoustiques portent sur les données PCM et le raccord logiciel. Le rendu natif a été inspecté visuellement ; il ne remplace pas un parcours navigateur ni un playtest.

Les consignes `AGENTS.md`, la bible art/audio et canon ainsi que le skill local `aliens-survivor-visual-fidelity` ont été lus. Les wrappers `audio-design` et `game-feel` renvoient à un checkout amont absent ; leurs guides complets n’ont pas été chargés et ne sont pas déclarés appliqués.

## Inventaire sonore

Chaque fichier contient 144 000 échantillons, soit exactement **6 secondes**, en **PCM 16 bits, mono, 24 kHz**. Taille individuelle : **288 044 octets** ; total des trois WAV : **864 132 octets**. Export reproductible : `node scripts/export_weather_audio_v155.mjs`.

| ID stable | Fichier | Pic PCM | RMS | Saut entre dernier et premier échantillon PCM16 |
| --- | --- | ---: | ---: | ---: |
| `hadleyWind` | `assets/audio/v155/hadley-wind.wav` | 0,419983 | 0,094117 | 0 |
| `hadleyRain` | `assets/audio/v155/hadley-rain.wav` | 0,419983 | 0,111313 | 0 |
| `dropshipWash` | `assets/audio/v155/dropship-wash.wav` | 0,439972 | 0,106132 | 0 |

Les SHA-256 et les mesures non arrondies sont dans [weather-audio-review.json](weather-audio-review.json). La recette élimine la composante continue, effectue un recouvrement égal-puissance de 240 ms puis choisit un raccord de faible pente. Elle ne pose pas de silence périodique au début et à la fin de chaque boucle. Ces contrôles ne sont pas une mesure de sonie perceptuelle ou un mastering studio.

## Mix et transitions

Le vent utilise un gain `0.09 + 0.16 × clamp(velocity / 112)`. La pluie utilise `0.035 + 0.255 × rain^1.3`. Ces paramètres sont des choix de mix du jeu, pas des unités météorologiques du film. Le souffle du dropship en vol est atténué selon la distance, avec une portée maximale de 46 mètres et un gain maximal de 0,36. Un obstacle détecté par le test de visibilité existant multiplie ce niveau par 0,32 ; le panoramique reste entre −0,84 et +0,84. Le sifflement de vol déjà existant reste sur sa couche de détail distincte.

Il y a au maximum trois couches météorologiques actives : vent, pluie et souffle. Elles restent en amont du ducking partagé ; les tirs et alertes conservent leur budget historique. Les mises à jour changent les gains des voix en place, sans relancer les WAV à chaque frame. Les fichiers décodés sont réutilisés.

| Transition | Comportement |
| --- | --- |
| Variation du front | Gain du vent lissé sur une constante de 400 ms ; pluie et souffle sur 180 ms |
| Déplacement de l’aéronef | Panoramique lissé sur 140 ms, atténuation selon la même position physique que le jeu |
| Fin du vol ou éloignement | Souffle réduit à zéro puis source arrêtée à 550 ms ; une reprise proche ne cumule pas les voix |
| Entrée dans un intérieur | Pluie et souffle fondus sur une constante de 35 ms puis arrêtés à 105 ms ; fond précédent arrêté à 120 ms |
| Pause, écran de choix ou fin de partie | `fieldBed` reçoit `null` et arrête les sources météorologiques ; un rendu de pause ne les réactive pas |
| Son coupé, onglet masqué, perte de focus | Arrêt des textures, volume et suspension du contexte existants conservés |
| Fin tardive d’un téléchargement | Les gardes relisent l’ambiance demandée ; aucune reprise de pluie après pause ou dans un autre monde |
| Effets réduits | Pluie animée supprimée, brume statique existante conservée, souffle au sol limité à une ombre ; repères audio conservés |

Les transitions audio entre pièces comportent volontairement un fondu bref. Cela ne correspond pas à une pluie visuelle en intérieur. La simulation ne possède qu’un booléen de vol : aucun modèle d’altitude continue ou de jet physique n’a été ajouté.

## Vérifications réellement effectuées

- Deux régressions reproduites avant correction : **127 gouttes en trois quarts contre 73 en zénithale** pour un écran de 660 × 380, et absence de prise en compte d’une demande explicite `sky.reduced` par le dessinateur de pluie. Elles passent après correction.
- **52 tests Node réussis dans 10 fichiers**, dont 7 nouveaux tests météo/audio. Ils couvrent PCM exact, cache, boucle, bus partagé, ducking, transitions rapprochées, mute, pause, chargement tardif, focus, intérieur, distance, projection et non-mutation de la sauvegarde. Commande et sortie : [weather-targeted-validation.json](weather-targeted-validation.json).
- **8 scènes du vrai `drawScene`** rendues avec les PNG et modules existants sur `@napi-rs/canvas` : accalmie et front dans les deux vues, dropship en vol dans les deux vues, Opérations et effets réduits. Aucune sauvegarde modifiée ; aucune passe de pluie à l’intérieur ou en effets réduits. [Planche](weather-runtime.png) et [rapport](weather-runtime-review.json).
- Comparaison pixel de la couche des gouttes aériennes entre les deux projections : **0 canal RGBA différent** à paramètres écran identiques, hors impacts au sol. Les tests contrôlent séparément la projection de ces impacts.
- `validate_bible.py` et `validate_expansion.py` réussis ; ils vérifient l’intégrité documentaire, pas la fidélité artistique.
- [Revue indépendante de l’agent castes](weather-independent-review.json) : aucun défaut bloquant signalé sur les gardes asynchrones, la gestion des voix, le bus et la compensation de projection.

La compilation complète, le conditionnement hors ligne et la publication de la branche appartiennent à la validation globale V155. Aucune livraison commerciale, validation sur appareils physiques ou certification AAA/1:1 n’est déduite de ce lot.
