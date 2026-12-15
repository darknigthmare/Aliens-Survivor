# 02 — Bible de contenu : personnages, ennemis, lieux et modes

**Légende** : [G14] jeu *Alien: Isolation* (2014) ; [F86] film *Aliens* (1986) ; [F79] film *Alien* (1979) ; [F92] *Alien 3* ; [F97] *Resurrection* ; [F24] *Romulus* ; [EXT] univers étendu ou jeux à documenter ; [ORI] création originale lore-friendly. Sauf mention « Jouable » (prototype v1.41, sans validation artistique ni équilibrage humain), les éléments ci-dessous sont **planifiés, non livrés**. Mise à jour v1.42 du 12 décembre 2026 ; écarts de lore : [chapitre 175](175_AUDIT_LORE_CONCEPT_V141.md).

## Personnages jouables

État au prototype v1.41 (`heroes.mjs:7-113`, `franchise-arsenal.mjs:56-60`, `meta.mjs:53-74`). « Jouable » signifie sélectionnable, avec passif et capacité codés et testés en Node. Aucune silhouette n'est validée. Fiches de capacités : [07 §5](07_ABILITIES.md).

**Règle de lecture.** Le personnage vient du film ; sa **classe, son passif et sa capacité sont des adaptations de gameplay**. Le film ne donne à aucun Marine un rôle de démolition, de soins ou de commandement chiffré.

| Personnage | Source | Arme de départ | Classe (ADAPTED) | Déblocage | Limite de lore |
| --- | --- | --- | --- | --- | --- |
| Marine colonial | ORI | Au choix | Fusilier | Départ | Libellé d'époque hors F86 ([175 §4](175_AUDIT_LORE_CONCEPT_V141.md)) |
| Cpl. Dwayne Hicks | F86 | M41A | Fusilier | Une victoire | Pas d'armure inventée |
| Pvt. Jenette Vasquez | F86 | M56 | Smartgunner | 15 élites en une partie | Harnais et canon à respecter |
| Pvt. Mark Drake | F86 | M56 | Smartgunner | M56 au rang 8 | Se distinguer de Vasquez |
| Pvt. William Hudson | F86 | Détecteur + M41A de secours | Technicien des communications | 10 min avec le détecteur | Le détecteur ne tue pas |
| Ellen Ripley | F79, F86 | M240 | Aucune : consultante civile | Reine vaincue | Équipement selon la séquence |
| Sgt. Al Apone | F86 | M41A | Sergent | Victoire avec 6 armes | Arme vue à vérifier par plan (LORE-09) |
| Pvt. Ricco Frost | F86 | Grenades | Démolition | 200 victimes d'explosifs | Rôle inventé ; identifiant `robert_frost` conservé |
| Cpl. Dietrich | F86 | M41A | Infirmière de combat | 300 PV soignés | Arme vue à vérifier par plan (LORE-09) |
| Lt. Gorman | F86 | Pistolet | Officier | 3 caisses ouvertes | Ne commande pas au contact dans le film |
| Cpl. Ferro | F86 | Pistolet | Pilote de dropship | Route de la Betty (à déplacer, LORE-06) | Ne combat pas à pied dans le film |
| Bishop | F86 | Détecteur + M41A de secours (**décidé : sentinelle**, BL-LORE-17) | Synthétique | Opération sans PV perdus à l'acide | Jamais armé dans le film (LORE-10) |
| Annalee Call | F97 | Pistolet de l'équipage de la Betty | Synthétique | Survie F97 gagnée | Survie F97 et Archives seulement |
| Walter | C17 | Fusil d'assaut du Covenant | Synthétique | Survie C17 gagnée | Survie C17 et Archives seulement |
| Rain Carradine | F24 | F44AA | Aucune | Chapitre F24 ouvert | Survie F24 et Archives seulement |
| Éclaireur | ORI | M42A | Classe ORI | 1 500 victimes en une partie | Arme EXT à vérifier |
| Technicien | ORI | Mines | Classe ORI | Arme de soutien au rang 8 | — |

**Prévus, sans fiche de capacité** : Wierzbowski, Crowe et Spunkmeyer (F86, grades à vérifier au générique). **Jamais des unités de combat** : Newt (mode Récit seulement), Carter Burke (antagoniste humain possible en Archives, non conçu).
**Contrats à personnage imposé** : technicienne de Sévastopol (ORI, cadre G14) et technicien de l'Auriga (ORI, cadre F97), non armés ou armés d'un outil.
**PNJ de film** : Andy (F24) parle à la radio sur Renaissance et n'est pas jouable.

Les Archives permettent de jouer des personnages qui ne coexistent pas. Les morts de l'histoire originale ne sont jamais réécrites comme des faits.

## Personnages originaux de la campagne et des expéditions

Tous sont **ORI**. Aucun n'est un colon ou un Marine nommé par une œuvre. Sources : `world-specialists.mjs:11-16`, `world-civilians.mjs:17-25`, `world-recovery.mjs:10`, `world-stretcher.mjs:14`.

| Nom | Rôle | Site | Apparition |
| --- | --- | --- | --- |
| Neri | Marine | Hadley, Fiorina 161, Planète 4 | Recrue de départ (v1.36) |
| Ilyas | Médecin | Idem | Recrue de départ |
| Voss | Éclaireur | Idem | Recrue de départ |
| Paz | Ingénieure | Hadley | Renfort (v1.38) |
| Orin | Synthétique | Hadley | Renfort ; relève les équipiers à terre |
| Vale | Pilote | Hadley | Renfort |
| Mina, Ivo | Civils | Hadley | Sortie 1 |
| Liv | Patiente | Hadley | Sorties 4 et 5 |
| Sacha | Blessé sur brancard | Hadley | Sorties 6 à 10 |
| Six habitants sans nom | Civils | Logements A, B et D | Interventions v1.41 |
| Elio | Civil | Fiorina 161 | Expédition (simulation) |
| Sora | Civile | Planète 4 | Expédition (simulation) |

La présence de civils vivants à Hadley relève du cadre **« Avant »** : aucun ne survit à l'événement final de la campagne ([30](30_NARRATIVE_CAMPAIGN.md)). Elio et Sora n'ont de sens que dans une simulation : Fiorina est une prison sans civils libres, Planète 4 n'a aucun habitant humain dans le film.

**Registres.** `data/characters.json` compte 12 entrées et ignore Ferro, Call, Walter, Rain et les deux classes ORI (BL-LORE-07). Les personnages de la campagne n'ont pas de registre de données.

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
| Xénomorphe de *Covenant* (« Protomorphe », nom EXT) | C17 | animations propres | nom de fans, pas du film ([06](06_CANON.md)) |
| Offspring | F24 | boss chapitre Romulus | ne pas afficher comme Reine |
| Android hostile | chapitre spécifique | tirs/équipements | références et traitement séparés |
| Hôte infecté | scène/chapitre | objectif de secours plutôt qu'ennemi générique | règles narratives et sensibles |
| Créature ORI « éclaireur de conduit » | ORI | repli, attaque surprise | document original + distinction du canon |

**Rang dans la horde** (01_GAMEPLAY §10) : Œuf = contrôle de zone ; Facehugger, Chestburster = rapide ; Drone, Guerrier = masse ; Praetorian = élite ; Reine, Newborn, Offspring = boss ; Spitter = contrôle de zone ; sortie de conduit = embuscade.

Pour chaque entrée : danger, PV, vitesse, hitbox, coût de budget de vague, immunités justifiées, priorité de visée, états et transitions, nombre d'animations, VFX acide, sons, statut référence.

## Boss et mini-boss
- **Reine de LV-426** [F86] — boss final de base, lieu et phase cadrés par références.
- **Xénomorphe adulte du Nostromo** [F79] — boss d'évitement/trappe, non une Reine.
- **Runner de Fiorina** [F92] — les détenus l'appellent le Dragon ; rencontre de poursuite. Une meute de Runners est une simulation.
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

## Prototype v1.41

- **Bestiaire réel** : 10 types de base, 20 rôles KESTREL et 36 ennemis `fr_` ; tableau par source et par contrat en [09](09_ENEMIES_BOSSES.md).
- **Arsenal réel** : 30 armes par source en [25](25_ARSENAL_EQUIPMENT.md).
- **Lieux réels** : neuf mondes d'expédition et dix-huit contrats en [10](10_STAGES_MISSIONS.md).
- **Campagne** : dix sorties et quatre dénouements en [30](30_NARRATIVE_CAMPAIGN.md).
