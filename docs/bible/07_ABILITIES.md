# 07 — Armes, passifs, évolutions et héros (gameplay)

**Version :** v1.32 (protocoles et passifs liés ; base v1.21). Il s'agit des **compétences en jeu**, distinctes des skills d'agents IA de `.agents/skills/`.
Le mot « évolution » désigne un système roguelite créé pour *Aliens: Survivor*, **jamais une arme vue à l'écran**. Les valeurs **[proto]** viennent de `WEAPON_DEFS` dans `prototype/core.mjs` (v1.20) ; elles ne sont pas équilibrées.

## 1. Règles d'arsenal

1. **Une arme de départ doit tuer.** Les équipements à 0 dégât (détecteur, IEM, neutralisant) ne peuvent pas être l'arme principale d'un héros en Survie, Opération ou Archives (COH-18).
2. Chaque arme a **un patron de tir distinct** (rafale, cône, orbite, zone au sol, déployable, frappe différée). Deux armes au même patron doivent différer par la portée ou la cible.
3. Chaque arme a **un passif lié** et **une évolution** qui change le patron.
4. Une arme garde la silhouette de son référent (film ou original) ; les effets d'évolution sont des effets de jeu.
5. Pas d'arme de zone illimitée : tout effet persistant a un plafond d'instances.

## 2. Emplacements et économie

- 6 armes, 6 passifs, 1 capacité de héros, 1 objet tactique.
- Caisses : **commune** (soin, XP, crédits), **élite** (rangs ou évolution), **boss** (type et récompense distincts, prototype v1.31 testé). Les effets de profil respectent les restrictions du mode.
- Évolution : arme rang 8 + passif lié rang ≥ 3 + caisse d'élite. **Prototype v1.31 testé** : choix explicite dans tous les contrats concernés, Extraction et Archives comprises ; pages donnant accès aux six armes, annulation et reprise sans double consommation.
- Tout build majeur doit pouvoir finir une partie : balistique, incendiaire, fortification, explosif, soutien.

Le coffre de boss `boss` donne une évolution admissible en priorité, sinon jusqu'à trois rangs disponibles. Sa consommation réserve un bonus de 50 crédits au règlement dans les modes économiques autorisés. La distinction ORI Réquisition prioritaire est aussi possible en Archives et quotidien sans crédits ; Infini n’attribue ni ce bonus ni la distinction.

Quand le build ne reçoit plus de rang ni d'évolution utile, le lot v1.31 propose un soin de base de 25 PV (Secourisme appliqué), crédits 25 si permis ou score 250, et +1 % dégâts de partie jusqu'à dix achats. Au plafond de dégâts, le repli est score dans les modes économiques, sinon munitions. **Aucun crédit en Infini.** Annuler rend le coffre réservé sans gain ; la reprise conserve le choix et la consommation reste unique. Les anciens panneaux réservés deviennent des coffres d'élite ordinaires. [Règles et contrôles](164_V131_GAMEPLAY_COMPLET.md).

## 3. Arsenal

### 3.1 Implémenté dans le prototype

| ID | Arme | Patron | Chargeur / intervalle / recharge (ticks) **[proto]** | Portée **[proto]** | Dégâts **[proto]** | Passif lié | Évolution (non canonique) | Source de forme |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| weapon_m41a | M41A Pulse Rifle | Rafale vers la cible prioritaire | 30 / 14 / 90 | 380 | 8 (+3/rang) | Cadence | **Salve de suppression** : rafales en éventail de 3, pénétration 1 | F86 |
| weapon_m56 | M56 Smartgun | Flux continu à verrouillage multiple | 60 / 10 / 135 | 410 | 6 (+2) | Stabilisateur | **Tissage balistique** : verrouille 3 cibles en alternance | F86 |
| weapon_m240 | M240 Incinérateur | Cône de flammes + sol brûlant | 24 / 18 / 120 | 150 | 10 (+3) | Réservoir | **Rideau incendiaire** : mur de feu persistant derrière le héros | F86 |
| weapon_pistol | Pistolet de service | Tir rapide précis | 12 / 24 / 60 | 310 | 14 (+4) | Optique de précision | **Tir de couverture** : riposte automatique vers chaque attaquant au contact | F86, modèle à confirmer |
| weapon_grenades | Grenades | Projectile + explosion de zone | 3 / 105 / 150 | 270 | 22 (+5) | Chargeur tactique | **Salve de fragmentation** : 3 grenades, sous-munitions | F86, adaptation |
| weapon_flare | Fusée éclairante | Zone au sol qui brûle et révèle | 4 / 150 / 120 | 240 | 5 (+2) | Phosphore | **Halo défensif** : fusées en orbite autour du héros | Adaptation |
| weapon_sentry | Sentinelle UA 571-C | Déployable automatique | 1 / 600 / 900 | 300 | 7 (+2) | Circuits | **Réseau de sentinelles** : 2 tourelles, tirs croisés | F86 |
| weapon_motion_tracker | Détecteur M314 | Impulsion révélatrice, 0 dégât | 1 / 300 / 180 | 500 | 0 | Analyseur | **Cartographie active** : contacts marqués subissent +15 % de dégâts | F86, mécanique adaptée |
| weapon_mines | Mines de proximité | Pièges sur la trajectoire | 2 / 180 / 240 | 200 | 26 (+4) | Chargeur tactique | **Maillage de mines** : mines semées automatiquement en marchant | EXT/ORI |
| weapon_apc_support | Soutien M577 (simulé) | Frappe différée sur balise | 1 / 420 / 480 | 340 | 35 (+6) | Logistique | **Tir de barrage** : 3 impacts en ligne | F86 (véhicule), gameplay adapté |
| weapon_em_pulse | Impulsion IEM | Étourdit synthétiques et machines | 2 / 180 / 240 | 250 | 0 | Analyseur | **Réseau perturbateur** : chaîne d'étourdissement | ORI |
| weapon_acid_neutralizer | Neutralisant acide | Efface les flaques | 2 / 180 / 240 | 100 | 0 | Filtre anticorrosion | **Voile anti-corrosion** : immunité courte à l'acide | ORI |
| weapon_f44aa | F44AA (*Romulus*) | Rafale à cible conservée | 40 / 12 / 105 | 360 | 7 (+3) | Optique de poursuite | **Poursuite continue** | F24 |

60 ticks = 1 s. Les noms d'évolutions sont ceux du prototype ; leurs descriptions sont des **cibles de design**, le comportement codé peut encore différer. La matraque électrique (Transit de maintenance) est une arme de contrat, hors de cet arsenal.
**Écart registre :** `weapon_f44aa` n'est pas dans `data/weapons.json` ni dans `data/skills.json` (BL-COH-11).

### Protocoles v1.31 — simulation principale testée

Les cinq évolutions cibles suivantes passent dans la simulation : M41A en éventail de trois projectiles à une pénétration supplémentaire ; M56 alternant trois contacts visibles avec une seule balle par cadence ; M240 ajoutant trois nappes de feu persistantes ; trois grenades avec trois fragments chacune ; trois fusées en orbite. Ce sont des protocoles **ORI**, sans nouveau modèle d'arme ni PNG. Les caps, durées, états sauvegardés et preuves sont détaillés dans [164](164_V131_GAMEPLAY_COMPLET.md). Cette intégration concerne les contrats de `core.mjs` ; l'expédition à modèle de combat séparé ne reçoit pas automatiquement ces règles.

### Protocoles complémentaires v1.32 — moteur principal testé

- **Tir de couverture** : le pistolet évolué réserve une riposte aux sources de contact dans une file bornée à 16 IDs/600 ticks. Il consomme une balle et sa cadence normales ; parasite agrippé prioritaire, perception/parois/portée et rechargement conservés. Précision ajoute sa pénétration indépendamment de l'évolution.
- **Réseau de sentinelles** : deux sites réservés ensemble à ±36 px sur la perpendiculaire de visée, une charge si les deux sont valides. Circuits permet jusqu'à trois tourelles au rang 5 ; corrosion cumulée 180 ticks, protection future au rang 3.
- **Maillage de mines** : pose automatique quand l'arme est prête et le déplacement réel, sans cible ; plafond 12 et espacement 24 px, aucune pose contre un mur ou à l'arrêt.
- **Tir de barrage** : trois points −56/0/+56 px, impacts après 90/105/120 ticks, réservation atomique sous le cap de six frappes.
- **Réseau perturbateur** : IEM évolué en chaîne de cinq synthétiques maximum, liens de 160 px avec visibilité, zéro dégât. La version ordinaire garde l'onde ; la version évoluée utilise la chaîne.
- **Voile anti-corrosion** : après une flaque active réellement purgée, protection de 120 ticks contre flaques/tirs acides ; sans purge, aucune charge ou immunité ; cinétique, spores et débris restent dommageables.

Ces six protocoles ORI réutilisent les équipements et sprites existants. Le [chapitre 165](165_V132_CIBLAGE_PROTOCOLES.md) précise caps, migrations, ciblage, pauses et limites des contrôles. L'expédition garde son système de combat distinct ; le partage de ses contacts ne lui transfère pas ces évolutions.

### 3.2 Prévu (non implémenté)

| ID | Arme | Patron proposé | Évolution | Priorité |
| --- | --- | --- | --- | --- |
| weapon_ithaca | Fusil à pompe | Cône court à fort recul | Salve d'arrêt | P1, référence à confirmer |
| weapon_knife | Couteau de survie | Balayage 360° au contact | Lame d'urgence | P1 (chapitre *Alien* 1979) |
| weapon_cqc | Coup de crosse | Repousse au contact | Riposte d'urgence | P1 |
| weapon_shock_baton | Matraque électrique | Mêlée qui étourdit | Champ de rupture | P2 |
| weapon_rifle_burst | Carabine longue portée | Perforante, lente | Rail de pénétration | P2 |
| weapon_holo_decoy | Leurres | Attire les ennemis | Champ d'appâts | P2 |
| weapon_queen_bait | Leurre thermique | Détourne l'agressivité | Balise de diversion | P2 |
| weapon_turret_laser | Tourelle énergétique | Rayon fixe | Mur lumineux | P3, original |

### 3.3 Arsenal par chapitre

| Chapitre | Armes autorisées en partie |
| --- | --- |
| *Aliens* (1986) — P0 | M41A, M56, M240, pistolet, grenades, fusée, sentinelle, M314, soutien M577, mines (adaptation) |
| *Alien* (1979) — P1 | Incinérateur artisanal, aiguillon électrique, fusée, couteau, détecteur artisanal. Pas d'armes militaires. |
| *Romulus* — P2 | F44AA, fusée, outils de station, leurres |
| Archives | Tout |

## 4. Passifs

| ID | Passif | Effet par rang (cible) | Plafond | État |
| --- | --- | --- | --- | --- |
| passive_cadence | Cadence | −6 % d'intervalle de tir | −30 % | **[proto]** |
| passive_stabilizer | Stabilisateur | −10 % de dispersion, +1 contact dans l’alternance M56 au rang 3 | −50 %, deux contacts ordinaires ou quatre évolués au seuil | prototype v1.32 testé |
| passive_fuel | Réservoir | +12 % durée et portée des flammes | +60 % | **[proto]** |
| passive_circuits | Circuits | Durée × (1 + 0,1 × rang) à la pose, intervalle de tir divisé par le facteur ; protège de la corrosion dès le rang 3 | +50 %, trois emplacements de tourelle au rang 5 | prototype v1.32 testé |
| passive_magazine | Chargeur tactique | +1 charge tous les 2 rangs | +2 | **[proto]** |
| passive_precision | Optique de précision | +8 % portée des armes liées, +1 pénétration compatible au rang 3 | +40 %, une pénétration supplémentaire | prototype v1.32 testé |
| passive_processor | Analyseur | +8 % portée et durée des capteurs | +40 % | **[proto]** |
| passive_phosphor | Phosphore | +15 % durée des zones lumineuses | +75 % | **[proto]** |
| passive_logistics | Logistique | −8 % recharge des soutiens, +5 % caisses communes | −40 % | **[proto]** |
| passive_filter | Filtre anticorrosion | −1 dégât d'acide tous les 2 rangs | −2 | **[proto]** |
| passive_acquisition | Optique de poursuite | Arme liée du F44AA | — | **[proto]** |
| passive_armor | Blindage | −1 dégât de contact par rang | −5, jamais contre l'acide | **[proto]** |
| passive_damage | Puissance | +6 % dégâts | +30 % | prototype v1.31 testé |
| passive_mobility | Mobilité | +5 % vitesse | +25 % | prototype v1.31 testé |
| passive_pickup | Ramassage | +20 % rayon de ramassage | +100 % | prototype v1.31 testé |
| passive_mentorship | Mentorat | +5 % XP | +25 % | prototype v1.31 testé |
| passive_endurance | Endurance | +10 PV max | +50 | prototype v1.31 testé |
| passive_recovery | Récupération | +0,2 PV/s après 3 s sans blessure | +1 PV/s | prototype v1.31 testé |
| passive_awareness | Vigilance | Annonce des conduits 0,3 s plus tôt | +1,5 s | prototype v1.31 testé |
| passive_composure | Sang-froid | −10 % durée des immobilisations | −50 % | prototype v1.31 testé |
| passive_adrenaline | Adrénaline | +4 % vitesse et cadence sous 30 % PV | +20 % | prototype v1.31 testé |
| passive_terrain | Terrain défensif | Ralentit de 5 % dans 120 px des sentinelles actives/mines armées | −25 %, hors élites et Reine, sans cumul de zones | prototype v1.31 testé |
| passive_ricochet | Déviation | 5 % de chances d'un rebond balistique sur paroi | 25 %, un seul rebond, hors grenade/fragment | prototype v1.31 testé |
| passive_firstaid | Secourisme | +10 % soins reçus | +50 % | prototype v1.31 testé |
| passive_second_wind | Second souffle de terrain | 1 relevé par partie à 30 % PV (rang 5 seulement) | 1 | prototype v1.31 testé, partie |

Chaque passif doit avoir une info-bulle chiffrée, 5 rangs, une limite de cumul et un test contre les immunités.

**Lot v1.31** : Chargeur tactique augmente la capacité de toutes les armes de capacité positive de `floor(rang/2)`, sans donner de munitions avant rechargement. Logistique réduit les recharges des armes secondaires et des soutiens principaux de 8 % par rang et multiplie relativement la chance des caisses par `1 + 0,05 × rang`. Les autres bonus du tableau conservent leurs cibles lorsqu'aucun contrôle de ce lot ne les couvre.

Le relevé du **passif de terrain**, une fois au rang 5 à 30 % PV, est distinct de la **réquisition permanente** : celle-ci est consommée d'abord et relève à 15 % (7,5 % en Cauchemar). Le passif de partie n'est pas réduit en Cauchemar. Les deux consommations sont sauvegardées séparément. Mentorat agit sur le seuil d'XP au changement de niveau ; Secourisme s'applique aux soins réellement rendus et à la régénération.

## 5. Héros

Un héros = **arme de départ + passif signature permanent + capacité active**. Les capacités sont des adaptations de gameplay, jamais des faits des films.

| Héros | Source | Arme de départ | Passif signature (cible) | Capacité active (cible) | Recharge | Prototype v1.21 |
| --- | --- | --- | --- | --- | --- | --- |
| Marine colonial | ORI | Au choix | +10 % XP (polyvalent) | Sprint de 2 s | 20 s | Passif « polyvalent » + Sprint 3 s **implémentés** (154 §3) |
| Dwayne Hicks | F86 | M41A | Cadence +1 rang gratuit | **Ordre de couverture** : 6 s, toutes les armes visent les ennemis les plus proches du héros, +20 % dégâts | 45 s | Implémenté : M41A ×0,9 d'intervalle ; ordre = +25 % dégâts, armes 20 % plus rapides (pas de ciblage forcé) |
| Jenette Vasquez | F86 | M56 | +15 % dégâts contre les élites | **Feu nourri** : 5 s de cadence doublée, déplacement −30 % | 50 s | **Implémenté** tel quel (+15 % aussi contre la Reine) |
| Mark Drake | F86 | M56 | +1 cible verrouillée | **Verrouillage lourd** : immobile, cône de suppression qui ralentit | 50 s | Implémenté : passif « immobile, armes 8 % plus rapides » ; verrouillage = ralenti 50 % et +15 % dégâts à moins de 220 px |
| William Hudson | F86 | M314 + **M41A de secours** (COH-18, 154 §2) | Détection permanente à 350 px | **Balayage M314** : détection à 900 px pendant 8 s, +15 % dégâts reçus | 40 s | **Implémenté** ; le M314 reste principal pour garder ses dessins ; **v1.24** : M41A de secours au rang 3 et **Marquage** (ennemi balayé : dégâts de héros ×1,5, +0,1 par rang du détecteur, +0,2 évolué), adaptation de gameplay ([157 §3](157_V124_CONTRATS_META.md)) |
| Ellen Ripley | F86 | M240 (+ M41A fixé) | Flammes +15 % de portée | **Improvisation** : 3 grenades autour d'elle + 25 PV | 60 s | Implémenté : passif M240 ×0,85 d'intervalle (pas de portée) ; Improvisation = 3 explosions + 25 PV |
| Rain Carradine | F24 | F44AA | +15 % vitesse en dehors du combat | **Coordination avec Andy** : 6 s de ralentissement des ennemis dans un rayon | 50 s | Implémenté : vitesse +10 % permanente ; ralenti 50 % à moins de 260 px. **Archives uniquement** |
| Sgt. Apone | F86 | M41A | +5 % dégâts par arme équipée | **Formation** : 2 Marines PNJ pendant 10 s | 60 s | **Implémenté v1.25** : 2 sentinelles de soutien au lieu de PNJ ([158 §5](158_V125_FRANCHISE.md)) |
| Robert Frost | F86 | Grenades | Explosions +20 % de rayon | **Charges maîtrisées** : pose 3 charges | 45 s | **Implémenté v1.25** sous le nom de film **Pvt. Ricco Frost** (id `robert_frost` conservé) : 3 mines ([158 §5](158_V125_FRANCHISE.md)) |
| Cpl. Dietrich | F86 | Pistolet | Soins +25 % | **Assistance** : 30 PV et purge de l'acide | 60 s | **Implémenté v1.25**, écart : M41A, régénération 1 PV/3 s, Trousse +40 PV toutes les 50 s ([158 §5](158_V125_FRANCHISE.md)) |
| Lt. Gorman | F86 | Pistolet | +1 renouvellement des offres | **Réquisition** : largue une caisse commune | 90 s | **Implémenté v1.25**, écart : +10 % d'XP, Commandement (cadence +30 % 8 s, 50 s) ([158 §5](158_V125_FRANCHISE.md)) |
| Bishop | F86 | Sentinelle | Déployables +1 instance | **Analyse tactique** : 10 s, faiblesses révélées (+25 % dégâts) | 60 s | **Implémenté v1.25**, écart : détecteur + M41A de secours, insensible à l'acide, Diagnostic 6 s (+20 %, 45 s) ([158 §5](158_V125_FRANCHISE.md)) |
| Cpl. Ferro | F86 | Pistolet | Vitesse +8 % | **Passage de mitraillage** : 6 impacts en ligne | 55 s | **Implémenté v1.25** ([158 §5](158_V125_FRANCHISE.md)) |
| Annalee Call | F97 | Pistolet de l'équipage du Betty | Soutien +10 % de cadence | **Prise de contrôle** : synthétiques neutralisés 6 s, autres ralentis | 50 s | **Implémenté v1.25** ; Survie Auriga et Archives seulement |
| Walter | C17 | Fusil du Covenant | −15 % de dégâts reçus | **Garde rapprochée** : −60 % 6 s | 50 s | **Implémenté v1.25** ; Survie Origae-6 et Archives seulement |
| Éclaireur (classe) | ORI | M42A | Portée +20 % | **Tir de précision** : +40 % 6 s | 40 s | **Implémenté v1.25** |
| Technicien (classe) | ORI | Mines | Rechargement −20 % | **Déploiement rapide** : 1 sentinelle | 45 s | **Implémenté v1.25** |
| Newt | F86 | — | — | Mode Récit uniquement | — | Hors Survie |

Les héros dont l'arme est un M56 se choisissent via l'opérateur **[proto]** ; la cible est un écran de sélection par héros.

## 6. Réactions et contraintes

- Le feu inflige des dégâts au sol mais n'immobilise pas tous les Xénomorphes.
- **[proto v1.32]** L'acide visible corrode une sentinelle après 180 ticks cumulés ; Circuits ≥ 3 bloque l'usure future sans réparation rétroactive. Il n'abîme jamais un mur indestructible.
- Le détecteur n'inflige pas de dégâts ; ses évolutions amplifient les autres armes.
- La prise du facehugger est courte, annoncée et interruptible par un tir.
- Les dégâts aux PNJ affectent l'objectif ; personne ne disparaît hors écran sans raison.

## 7. Tests de build

- Chaque arme aux rangs 1, 4, 8 et évoluée contre 1, 100 et 500 ennemis : DPS, coût CPU, lisibilité, taille des projectiles.
- Builds extrêmes : 6 tourelles ; feu seul ; défense seule ; aucun passif offensif ; tout détecteur.
- Un build « sentinelles » tient une défense mais avance lentement ; le feu domine en couloir et perd contre les cibles rapides hors cône ; la précision sert contre les élites.
- La Reine doit être battable avec au moins 6 builds différents, et l'extraction possible sans arme particulière.
