# 09 — Bestiaire, adversaires et boss : conception avancée

**Statut v1.42 (12 décembre 2026).** Les sections de conception ci-dessous restent des cibles. L'état réel du prototype v1.41 est en fin de chapitre (« Registre réel »). Le directeur de Survie (meutes, embuscades par conduits télégraphiées, élites groupées et frénésie, grappes d'œufs) est décrit dans [155 §3](155_SECTEUR_HORDE_V122.md). Écologie par œuvre : [28](28_HIVE_ECOLOGY.md). Écarts de lore : [175](175_AUDIT_LORE_CONCEPT_V141.md). Sources film / licences étendues et variantes originales doivent rester séparées.

## Taxonomie et cycles

Le système suit `egg → facehugger → host event → chestburster → adult` uniquement dans les missions compatibles avec le média. Ce n'est pas une évolution immédiate automatique de chaque ennemi mort. La gestation est un **événement scénarisé**, les hôtes ne sont pas transformés gratuitement par le directeur de vagues.

| Identité locale | Média | Fonction | Signature et contre-mesure |
| --- | --- | --- | --- |
| xeno_ovomorph | F86 | obstacle/nid | s'ouvre après proximité/événement ; détruire ou contourner |
| xeno_facehugger | F86 | saisie rapide | impulsion avant bond, fenêtre de dégagement accessible |
| xeno_chestburster | F86 | séquence/juvénile | ne remplace pas un Warrior ; fuite/esquive |
| xeno_drone_generic | EXT documentaire | éclaireur | murs, plafonds, ambuscade ; percer sa ligne |
| xeno_warrior_1986 | F86 | masse principale | griffes/queue/conduits, projection d'acide à la blessure |
| xeno_big_chap_1979 | F79 | prédateur isolé | embuscade lente ; **silhouette séparée** du Warrior F86 |
| xeno_runner_1992 | F92 | poursuite quadrupède | accélération sur longue ligne, virage lisible |
| xeno_praetorian_extended | EXT | garde massif | charge protégée, expose flanc après impact |
| xeno_spitter_extended | EXT | zone à distance | crachat séparé, trajectoire/impact clairs |
| xeno_crusher_extended | EXT | siège | brise porte de gameplay, telegraphe recul |
| xeno_queen_1986 | F86 | boss uniquement | pattes, crête, appendices et ovipositeur propres |
| xeno_neomorph_2017 | C17 | chapitre pathogène | morphologie et sons distincts |

Les conceptions détaillées de chaque ennemi sont dans [data/enemies.json](../../data/enemies.json) ; l'extension originale distincte dans [data/original-expansion.json](../../data/original-expansion.json).

## Machines d'état minimales

`dormant → suspicion → active → pursue / flank / ambush → telegraph → strike → recovery → stagger / die`.
Les transitions possèdent des durées bornées, des interruptions légales, une vision, un son et un point d'origine du sprite. Un Xéno hors écran peut gagner du terrain mais ne doit pas se téléporter sans conduit réellement relié. L'IA hors écran ne traverse pas les murs, même en performance dégradée.

**Facehugger** : `idle_egg → flee / approach → windup (son + courbe) → leap → attached → struggle → repelled / event`. La prise ne peut déclencher une mort instantanée sans avertissement et possibilité de réaction. Animations saut/queue/face distinctes.

**Warrior** : choix d'angle d'attaque, déviation aux portes, pathfinding de salle, short lunge, coup de griffe, morsure et frappe de queue ; les dégâts acides naissent à un impact cohérent, jamais comme projectile invisible.

**Spitter (EXT)** : `aim → visible_projectile → arc → impact → acid_pool → evaporate` ; sprite de projectile individuel, emplacement de bouche, masque d'acide, rayon et TTL. L'acide pénalise matériel et espaces mais ne traverse pas couverture pleine.

**Synthétique hostile** : chapitre spécifique et faction validée ; les tirs et leur justification narrative restent isolés, sans renommer un Working Joe en Marine.

## Composition des vagues

- Garder des sous-familles visibles à la fois : densité de drone + accent d'élites + dangers rares ; pas 200 boss.
- Spawns autorisés : conduit préparé, porte ouverte, bord de zone atteignable, œuf présent, arrivée annoncée. Jamais dans le corps du joueur ou au milieu d'un sas verrouillé.
- Pool et cooldown par ennemis pour limiter CPU. Une réduction de simulation garde les **contacts et télégraphies fidèles**.
- Quota de saisies, d'acide et d'élites par écran ; les ennemis rapides et petits sont limités ensemble pour préserver l'esquive.
- Récompenses XP et objectives de soins dépendent d'événements terminés, jamais de spawns gratuits involontaires.

## Boss : phases et environnements

### Reine LV-426 — boss_queen_lv426
1. **Approche du nid** : alarme, silhouette reconnaissable, œufs réels, zones d'émergence annoncées.
2. **Défense** : griffes, queue **détachée en animation**, membres et appuis, protection d'axes de déplacement.
3. **Rupture** : déplacement grand gabarit, défonçage de section scénarisée, trajet de contournement.
4. **Évacuation** : compte à rebours, sas interactif, victoire possible par extraction sans obliger à vider 100 % des PV.
Le boss ne doit pas traverser les couloirs trop étroits. Les dimensions sont un contrat de level design ; si l'architecture ne le permet pas, changer l'arène, pas réduire la Reine à un Warrior géant.

### Big Chap 1979 — boss_big_chap_1979
Encounter de traque/évitement, faible fréquence de spawn, moments de silence, transit par gaines **connectées**. Une fusillade de boss DPS classique ne suffit pas ; l'objectif est d'éjecter, verrouiller ou fuir selon le niveau.

### Runner Fiorina 161 — boss_runner_fiorina
Courses dans la fonderie, jauge de poursuite et interaction des portes. Le film n'est pas transformé en pack de quadrupèdes génériques.

### Newborn / Offspring et autres épisodes
Boss par œuvre, silhouettes et capacités **indépendantes** ; aucun classement de Newborn ou Offspring comme caste standard de la Reine. Toute reconstitution non sourcée reste `unverified`.

## Animation et VFX par attaque

Chaque attaque possède : `attackId, sourceMedia, startPose, windupMs, activeMs, recoveryMs, collisionShape, anchor, attachedOrDetachedPart, hitVfx, soundCue, telegraph, counterplay, canInterrupt, qaEvidence`. Tous les organes et projectiles mobiles (queue, langue, membres, acide, douilles, chaîne le cas échéant) se fournissent **séparément** du sprite principal lorsque la rotation exige un pivot.

## Contrôles de recette

- 8 directions cohérentes, aucun miroir qui inverse l'anatomie, hitbox/hurtbox/sol/ombre séparés.
- Test couloir étroit + grande salle + rampe + porte + occlusion + nombreuses unités.
- Test de contact multiple, saisie et sortie, mort acide + projectile/nuage, télégraphie son sans flash.
- Test boss 5 minutes sans softlock, vitesse et phases reproductibles par seed.
- Conformité visuelle conditionnée à un contrôle des références autorisées **sur chaque variante**.

## Registre réel du prototype v1.41

Sources : `core.mjs:472-483`, `dossier-sheets.mjs:29-38`, `franchise-roster.mjs:38-112`. « Comportement » désigne un archétype de jeu, toujours ADAPTED_GAMEPLAY. Aucun sprite n'est validé ; plusieurs silhouettes sont procédurales.

### Types de base

| Type | Source | Contrats |
| --- | --- | --- |
| Guerrier | F86 | Tous les contrats de la sphère d'*Aliens*, Opérations, Chasse, Archives |
| Facehugger, Ovomorphe | F79 (première apparition) | Sphère d'*Aliens*, Survies de film qui les montrent, Archives |
| Drone | F86 dans le Dossier ; la silhouette à crâne lisse évoque F79 : source à trancher | Archives |
| Chestburster | F79 | Exercice de confinement seulement |
| Reine | F86 | Chambre de la Reine, Opération, Chasse |
| Élite | ORI | Élites intermédiaires et finale de tous les contrats à horde |
| Cracheur | G13 | Archives |
| Working Joe | G14 | Transit de maintenance |
| Synthétique de sécurité | ORI | Archives |
| 20 rôles KESTREL (`ori_*`) | ORI | Archives ; sans nom affiché |

### Créatures et adversaires par œuvre (`fr_`)

| Source | Entrées | Où | Remarque de lore |
| --- | --- | --- | --- |
| F79 | Adulte du Nostromo (« Big Chap »), Ash | Survie F79 | L'adulte est unique dans le film : horde = simulation |
| F92 | Runner, commando Weyland-Yutani | Survie F92 | Runner unique dans le film ; les commandos n'arrivent qu'à la fin |
| F97 | Guerrier cloné, Newborn | Survie F97 | Newborn unique |
| P12 | Hammerpede, Fifield muté, Deacon, Trilobite | Survie P12 | Deacon et Trilobite uniques ; aucun Xénomorphe classique |
| C17 | Néomorphe, Bloodburster, sac de spores, Xénomorphe de *Covenant*, David | Survie C17 | « Protomorphe » est un nom EXT ; « Protomorphe alpha » est ORI |
| F24 | Xénomorphe de Renaissance, Offspring, Rook, Andy reprogrammé | Survie F24 | Rook et Andy : personnages du film, comportement de tireur ADAPTED (LORE-12) |
| G13 | Crusher, Boiler, Lurker, Raven, mercenaire Weyland-Yutani | Archives | Castes de jeu, jamais attribuées au film |
| G21 | Prétorien, Prowler, Burster, Runner de *Fireteam Elite* | Archives | Idem |
| G14 | Xénomorphe de Sévastopol, marshal, survivant hostile | Archives | — |
| EXT | Soldat de l'UPP | Archives | Source à ficher |
| ORI | Synthétique de combat Weyland-Yutani, copies de Bishop, Call et Walter | Archives | Statut `film_seen` erroné dans le code (LORE-07) |

### Boss

Chaque Survie de film se termine par une **élite à 900 PV qui porte la silhouette** du boss (`core.mjs:829`). Ce n'est pas encore un boss à phases. Seule la Reine de LV-426 a une séquence propre (défense, fuite, monte-charge). Les fiches de phases ci-dessus restent des cibles.

| Survie | Silhouette de l'élite finale | Nom affiché | Statut du nom |
| --- | --- | --- | --- |
| F79 | Adulte du Nostromo | Big Chap | Surnom de production (EXT) |
| F92 | Runner | Dragon | Nom employé dans le film |
| F97 | Newborn | Newborn | Production |
| P12 | Trilobite | Trilobite | Production |
| C17 | Xénomorphe de *Covenant* | Protomorphe alpha | ORI |
| F24 | Offspring | Offspring | Production |

### Corrections attendues

Statuts des quatre ORI, source du Drone, champ de comportement séparé du statut de source : BL-LORE-06. Seuil de frénésie affiché (50 %) différent du code (40 %) : BL-LORE-10.
