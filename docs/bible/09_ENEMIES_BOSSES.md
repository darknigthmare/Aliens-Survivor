# 09 — Bestiaire, adversaires et boss : conception avancée

**Statut : planifié, non implémenté**, sauf le directeur de Survie v1.22 (meutes, embuscades par conduits télégraphiées, élites groupées et frénésie, grappes d'œufs) décrit dans [155 §3](155_SECTEUR_HORDE_V122.md). Sources film / licences étendues et variantes originales doivent rester séparées.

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

## Prototype v1.25 : ennemis de la franchise
- 36 ennemis `fr_` en 9 archétypes (poursuite, nuée, bond, traqueur, charge, brute, tir, éclatement, invocation, spores) et boss de film en élite finale des Survies par film ([158 §3](158_V125_FRANCHISE.md)). Comportements testés en Node ; ni équilibrage, ni fidélité visuelle mesurés.
