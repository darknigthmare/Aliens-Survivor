# 02 — Bible de contenu : personnages, ennemis, lieux et modes

**Légende** : [G14] jeu *Alien: Isolation* (2014) ; [F86] film *Aliens* (1986) ; [F79] film *Alien* (1979) ; [F92] *Alien 3* ; [F97] *Resurrection* ; [F24] *Romulus* ; [EXT] univers étendu ou jeux à documenter ; [ORI] création originale lore-friendly. Sauf mention « Jouable » (prototype v1.20, sans validation artistique ni équilibrage), tous les éléments ci-dessous sont **planifiés, non livrés**.

## Personnages jouables

État au prototype v1.20. « Jouable » signifie sélectionnable en Extraction ou Archives avec sa silhouette ; aucune capacité propre n'est encore codée (COH-10). Fiches de capacités : [07_ABILITIES §5](07_ABILITIES.md).

| Personnage | Source | Arme de départ (cible) | Rôle de build | Prototype v1.20 | Limite narrative |
| --- | --- | --- | --- | --- | --- |
| Marine colonial | ORI | Au choix | Polyvalent | Jouable | Design original compatible CMC |
| Cpl. Dwayne Hicks | F86 | M41A | Balistique, commandement | Jouable | Pas d'armure inventée |
| Pvt. Jenette Vasquez | F86 | M56 | Anti-élite, saturation | Jouable | Harnais et canon à respecter |
| Pvt. Mark Drake | F86 | M56 | Suppression, contrôle | Jouable | Se distinguer de Vasquez |
| Pvt. William Hudson | F86 | M314 + **M41A de secours** | Détection, embuscades | Jouable ; M41A de secours depuis v1.21 (COH-18 résolu, 154 §2) | Le détecteur ne tue pas |
| Ellen Ripley | F79/F86 | M240 fixé au M41A | Incendiaire, survie | Jouable (tenue de la descente au nid) | Équipement selon la séquence |
| Rain Carradine | F24 | F44AA | Mobilité, contrôle | Jouable en Archives seulement (v1.21) | Masqué en Extraction et Survie (COH-09) |
| Sgt. Apone | F86 | M41A | Escouade | Prévu | Silhouette et casque propres |
| Pvt. Robert Frost | F86 | Grenades | Explosifs | Prévu | Vérifier l'équipement vu |
| Cpl. Dietrich | F86 | Pistolet | Soins | Prévu | Vérifier les armes vues |
| Pfc. Wierzbowski | F86 | M41A (à confirmer) | Endurance | Prévu | Référence visuelle nécessaire |
| Pfc. Crowe | F86 | M41A (à confirmer) | Mobilité | Prévu | Détails visuels à auditer |
| Lt. Gorman | F86 | Pistolet | Logistique | Prévu | Ne pas inventer de rôle militaire |
| Bishop | F86 | Sentinelle | Déployables | Prévu | Synthétique : pas un guerrier armé |
| Newt | F86 | Aucune | Mode Récit seulement | Hors Survie | Jamais une unité de combat |
| Technicienne de Sévastopol | ORI (cadre G14) | Matraque | Contrat Transit | Jouable dans son contrat | Personnage original |
| Technicien de l'Auriga | ORI (cadre F97) | Aucune | Contrat Betty | Jouable dans son contrat | Personnage original |
| Civil ingénieur / médecin | ORI | Défense minimale | Réparation, soins | Prévu | Pas de héros surnaturel |

**PNJ** : Andy (F24), au pupitre de Renaissance, n'est pas jouable.
Les simulations Archives permettent de jouer des personnages qui ne coexistent pas. Les morts de l'histoire originale ne sont jamais réécrites comme des faits.

**Registres (v1.21)** : `data/characters.json` et `data/weapons.json` portent un champ `prototype_status` ; Hudson y part au M314 avec `backup_weapon: weapon_m41a`. Rain, le F44AA, la mallette et le bruiteur restent dans leurs registres dédiés (`rain-carradine.v120.json`, `field-case.v120.json`, `noisemaker.v119.json`) : les audits v75 gelés comptent exactement 12 armes dans `weapons.json`. Les capacités et la Survie sont dans `data/prototype-v121.json`, vérifié contre le code par `scripts/validate_prototype_v121.py`.

## Bestiaire par écosystème
| Catégorie | Référence | Comportement | Asset minimum |
| --- | --- | --- | --- |
| Œuf / Ovomorph | F79/F86 | statique, déclencheur et explosion d'ouverture | fermé/ouvert + intérieur + VFX |
| Facehugger | F79/F86 | saut, fixation, esquive, détachement | profil 8 dirs, course, saut, grab, mort |
| Chestburster | F79/F86 | émergence, fuite brève, danger scénarisé | éclat, course, mort; ne pas spawner comme drone |
| Drone / adulte type Alien | F79 | embuscade / couloir | posture, murs, sol, attaques, démembrements |
| Warrior | F86 | rush, escalade, contournement | course/griffes/queue/conduits/acide |
| Reine | F86 | boss multi-phase, garde de nid | poses gigantesques, locomotion, attaques, œufs |
| Praetorian | EXT | élite blindée | vérifier source exacte/design |
| Runner | F92 | quadrupède rapide | morphologie distincte |
| Newborn | F97 | boss spécial narratif | proportions spécifiques |
| Neomorph | Covenant | comportement chapitre dédié | ne pas confondre avec Xénomorphe |
| Protomorph / variant Covenant | Covenant | animations propres | validité des noms et silhouettes à vérifier |
| Offspring | F24 | boss chapitre Romulus | ne pas afficher comme Reine |
| Android hostile | chapitre spécifique | tirs/équipements | références et traitement séparés |
| Hôte infecté | scène/chapitre | objectif de secours plutôt qu'ennemi générique | règles narratives et sensibles |
| Créature ORI « éclaireur de conduit » | ORI | repli, attaque surprise | document original + distinction du canon |

**Rang dans la horde** (01_GAMEPLAY §10) : Œuf = contrôle de zone ; Facehugger, Chestburster = rapide ; Drone, Guerrier = masse ; Praetorian = élite ; Reine, Newborn, Offspring = boss ; Spitter = contrôle de zone ; sortie de conduit = embuscade.

Pour chaque entrée : danger, PV, vitesse, hitbox, coût de budget de vague, immunités justifiées, priorité de visée, états et transitions, nombre d'animations, VFX acide, sons, statut référence.

## Boss et mini-boss
- **Reine de LV-426** [F86] — boss final de base, lieu et phase cadrés par références.
- **Xénomorphe adulte du Nostromo** [F79] — boss d'évitement/trappe, non une Reine.
- **Runner alpha** [F92/ORI] — création de rencontre ; design inspiré ne doit pas être décrit comme personnage officiel.
- **Newborn** [F97] — boss chapitre espace/Betty, règles de décor propres.
- **Offspring** [F24] — chapitre distinct.
- **Praetorian d'escorte** [EXT] — mini-boss étendu soumis à source.
- **Reine originale de station fantôme** [ORI] — variation originale, clairement labellisée.

## Niveaux — modules structurés (pas d'arènes interchangeables)
| Zone | Référence | Architecture / obstacles | Événement et sortie |
| --- | --- | --- | --- |
| Hadley's Hope — rue | F86 | colonies, pylônes, véhicules, tempête | atteindre sas |
| Hadley's Hope — complexe principal | F86 | couloirs, barrages, infirmerie, portes | réparer alimentation |
| Processeur atmosphérique | F86 | grandes travées, piliers, passerelles | défense puis fuite |
| Sous-sol/nid | F86 | résine organique, œufs, voies étroites | Reine / extraction |
| USS Sulaco — hangar | F86 | machines, pont, cloisonnements | confrontation spécifique |
| APC / perimeter | F86 | véhicule, lignes de tir, débris | raid et protection |
| USCSS Nostromo — coursives | F79 | cloisons lourdes, portes, ventilation | chasse en petit espace |
| Nostromo — raffinerie/ingénierie | F79 | silhouettes industrielles, forte profondeur | mode fuite |
| Fiorina 161 — fonderie | F92 | mouillures, four, coursives | poursuite Runner |
| USM Auriga — laboratoires | F97 | laboratoires, cellules, containers | contamination |
| Prometheus — hangars | Prometheus | architecture de recherche | incident expérimental |
| Covenant — couloirs du vaisseau | Covenant | lumière et lignes de fuite | chapitre Neomorph |
| Renaissance/Remus/Romulus | F24 | station de recherche, sas, vide spatial | gravité/zone |
| Station d'extraction ORI | ORI | base CMC plausible, topographie nouvelle | alerte évacuation |

**Dimensions** : selon référentiel visuel et gameplay, chaque niveau doit posséder l'échelle d'un bâtiment/secteur réel, plusieurs salles de tailles différentes reliées par des couloirs. Pas une répétition de dix pièces carrées. Les grandes salles/hangars ont une grande surface jouable ; les chambres peuvent être multiples; grandes zones extérieures restent cohérentes avec la caméra et les collisions. Toute variante procédurale exige un graphe de circulation valide.

## Factions et neutralité
- Faction jouable : Marines, civils, survivants, spécialistes de support, synthétiques alliés selon chapitre.
- Adversaires : Xénomorphes par cycle de vie, humains/androïdes hostiles uniquement si justifiés par scénario et source, dangers environnementaux.
- Créations ORI : nouveaux équipages, colonies, élites et boss strictement compatibles avec l'esthétique existante mais clairement non canoniques.

## Systèmes de déblocage
- Archiver une trace de mission = nouveau personnage ou variante; objectif = arme ou évolution; boss = palier de difficulté; dossier = galerie visuelle et vérification de références.
- Galerie « Archives » distingue film, univers étendu, original; affiche statut de source et portrait certifié quand existant.
- Pas de carte de personnage ni silhouette censée prouver une fidélité tant qu'elle n'a pas passé le protocole de revue.

## Prototype v1.25
- 36 ennemis de la franchise (films, jeux licenciés, univers étendu, ORI), 16 armes manquantes, 10 héros et classes, une Survie par film : registre et classement au [chapitre 158](158_V125_FRANCHISE.md). Rendu Canvas procédural « prototype » ; aucun contenu n'est validé visuellement.
