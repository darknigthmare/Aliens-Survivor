# 182 — V1.45 : sprites individuels et raccordement

Date : 13 décembre 2026. Lot de travail sur la PR #120 ; la présence de ces fichiers dans une branche ne constitue pas un déploiement du site public.

## 1. Version de départ et périmètre

L'inventaire initial porte sur le commit `b4f61e8591a95e4e03723cabbd74c99ac7e20c7c` de la PR #120, plus récente que `main` et la PR #119. La branche de livraison intègre ensuite le nouveau head `181c5f8ded0d8acb6cb16754fd8f89518cef06df`, avec les décisions 69 à 72 : Derelict libre, chapitre, défi quotidien, guidage et ajustements du HUD. Ces changements n'ajoutent aucun nouvel ID de personnage ou d'arme à l'inventaire initial.

L'[audit initial](../art/V145_REPOSITORY_AUDIT.json) contient **178 IDs** issus des registres réellement présents : 36 anciens ennemis, 41 nouvelles castes, 11 factions, 16 anciennes armes, 34 nouvelles armes, 25 apparences jouables et 15 enregistrements PNJ, dont trois remplacés. Les huit branches inspectées ne contenaient pas d'autre PNG/WebP de gameplay à rapatrier. Les archives historiques ZIP v106/v107 ne sont pas déclarées réextraites dans cette passe ; les exports séparés v114 sont déjà présents.

S'ajoutent les armes de base qui demandaient un export séparé, les cinq lacunes de décor identifiées dans le chapitre 181, les sept poses historiques encore absentes, puis quatre civils propres au moteur d'Expédition. Ce lot ne clôt pas la bibliothèque de toutes les actions et directions de toute la franchise.

## 2. Fichiers réellement produits

**137 nouveaux PNG individuels**, représentant **107 574 223 octets**, sont ajoutés aux assets. Les références photographiques téléchargées pour la comparaison restent hors du dépôt ; les sources sont liées dans les manifestes et journaux.

| Ensemble de fichiers nouveaux | PNG |
| --- | ---: |
| Héros et archétypes jouables | 25 |
| Humains hostiles, synthétiques et unités de faction | 31 |
| PNJ de Survie | 7 |
| Civils de l'Expédition : Mina, Ivo, Elio, Sora | 4 |
| Créatures | 21 |
| Armes et équipements | 38 |
| Décors et objets | 8 |
| Poses supplémentaires Runner et Isolation | 3 |
| **Total** | **137** |

Le [manifeste individuel](../../data/individual-sprites-v145.json) contient **151 IDs pour 141 chemins PNG distincts** : les 134 nouveaux exports statiques et sept fichiers déjà présents, avec leurs réemplois de rôle. Les trois poses supplémentaires sont suivies dans un [registre de poses séparé](../../data/film-creature-additions.v145.json). Un alias n'est jamais compté comme une nouvelle image.

Chaque entrée comporte chemin, dimensions, empreinte SHA-256, audit alpha, origine, orientation, pivot, statut artistique et limites. Les armes disposent aussi d'une largeur et d'un décalage d'affichage calibrés visuellement. Les textures de sol peuvent être opaques ; tous les autres nouveaux exports possèdent un canal alpha. Les fichiers sources sont conservés sans redimensionnement destructif.

## 3. Réconciliation des 178 IDs initiaux

| État constaté | IDs |
| --- | ---: |
| Sprite enregistré et raccordé | 126 |
| Animations existantes raccordées ou réemployées | 5 |
| Nouveau modèle disponible en galerie, rendu de jeu existant conservé | 2 |
| Génération refusée par l'outil | 40 |
| Modèle dépendant d'un refus déjà enregistré | 2 |
| Ancien ID remplacé, sans génération en double | 3 |
| **Total** | **178** |

Il ne reste aucun ID sans état explicite dans cet inventaire. **131 IDs disposent d'un rendu raccordé** dans les deux premières lignes ; cela ne signifie ni 131 images nouvelles ni 131 animations terminées. Les 18 IDs supplémentaires du manifeste, dont les quatre civils de l'Expédition, sont réconciliés dans `additionalEntries` du [rapport de couverture](../../data/individual-sprite-coverage-v145.json).

Les trois PNJ devenus inactifs réutilisent leurs remplaçants : `pnj_technicien_colonie` → `pnj_technicien_poste`, `pnj_armurier_poste` → `pnj_armurier_comptoir`, `pnj_pillard_neutre` → `pnj_pillard_guetteur`.

## 4. Raccordement au jeu

### Personnages et armes

Le module `individual-sprites-v145.mjs` charge les images à la demande. Il conserve le rapport d'aspect, le pivot et le cap du sujet, sans modifier la simulation. Les nouvelles apparences jouables sont choisies par le véritable ID de personnage. Les armes sont assemblées à l'endroit prévu par leur métadonnée : les pistolets, outils, fusils et armes lourdes n'ont plus tous la même largeur.

Pour les armes historiquement dessinées dans les couches du Marine, le changement de corps et d'arme est atomique : l'ancien rendu armé reste actif tant que les deux nouvelles images ne sont pas prêtes. Une image manquante ou en erreur ne provoque ni mains vides ni deuxième arme superposée. Le M240, dont l'export a été refusé, garde le rendu armé existant ; le nouveau costume ne remplace donc pas ce rendu pour ce cas.

Le M56 individuel est consultable en galerie. Ses porteurs actuellement autorisés emploient déjà leurs couches M56 animées, conservées en jeu. Le P5000 complet et le plomb de Fiorina restent également des modèles d'inspection : l'engin monté et l'effet environnemental utilisent leurs rendus existants. Un exosquelette complet n'est pas réduit à un objet porté dans la main.

### Ennemis et PNJ

Les chemins des anciens ennemis, des lots v142/v143, des factions et des élites consultent le nouveau registre. Un PNJ allié combattant oriente désormais son sprite vers la cible visible pendant le flash de tir, puis vers le joueur hors tir ; ce comportement est couvert par un test de régression. Les télégraphies, rayons de collision et règles de combat restent indépendants de la silhouette. Les créatures qui possèdent déjà des poses dédiées gardent ce chemin de rendu prioritaire.

Le Spitter Fireteam réemploie ses sept poses selon déplacement, préparation et tir ; la nuée de facehuggers Romulus utilise ses poses compatibles. Les corps de Bishop, Call et Walter sont réemployés pour leurs copies du même modèle ; cette réutilisation ne crée pas une nouvelle identité canonique.

Les douze PNJ actifs du registre de Survie sont couverts par sept nouveaux dessins et cinq réemplois. Mina, Ivo, Elio et Sora sont ajoutés séparément dans l'[addendum Expédition](../art/V145_EXPEDITION_CIVILIANS_ADDENDUM.md). Leur apparence debout et l'embarquement sont raccordés ; les états à terre conservent leurs poses procédurales. Les marqueurs de secours, jauges, civières et passagers gardent leurs traitements dédiés. Les fiches du jeu ne fixaient pas d'âge ou de métier précis : ces quatre costumes adultes sont des propositions originales.

Le fallback de Stompy dans le moteur du monde utilise désormais `fr_isolation_drone`, ce qui évite de lui attribuer Big Chap pendant un chargement.

### Poses de créatures

Deux poses sont ajoutées au Runner : `passing` et `stalk_b`. Une pose `passing` est ajoutée au xénomorphe d'Isolation. Le loader passe de neuf à douze fichiers disponibles. Les cycles restent provisoires ; les vieux contacts douteux du Protomorphe et de Stompy ne sont pas réintroduits dans la boucle automatique.

Les données historiques v128 restent inchangées ; le validateur reconnaît les trois ajouts via le registre v145 et exige encore l'absence des quatre fichiers Big Chap non produits. Le facehugger d'Isolation individuel a été corrigé pour présenter huit pattes distinctes.

### Décors

Les huit nouveaux PNG représentent la silhouette extérieure du Derelict, son sol, sa paroi, le Space Jockey sur son siège, un pilier et une niche des Ingénieurs, ainsi que le générateur intact et détruit. Le sol de chambre LV-223 existant est réemployé pour les structures des Ingénieurs.

Le Derelict extérieur illustre le briefing. Le sol et les parois habillent la carte en quartiers ; une texture de sol couvre plusieurs cellules pour conserver la lisibilité des nervures. Le siège est placé sur le bloc solide de 3 × 3 cases déjà prévu dans la salle du pilote. Le générateur change réellement de sprite lorsque l'état intact/détruit change. Les lumières et indications dynamiques restent actives.

Ces habillages ne changent aucune collision ni géométrie de carte. L'architecture demeure une création du jeu ; elle n'est pas présentée comme une reconstitution métrique 1:1 du décor de cinéma.

## 5. Atelier et versions de distribution

L'[atelier individuel](../../prototype/galerie-individuels.html), accessible depuis la galerie des créatures, propose famille, sélection, zoom, rotation, pivot, taille et ouverture du PNG. Il distingue le rendu raccordé, l'illustration de briefing et les modèles réservés à l'inspection. Une rotation de la même image n'est pas comptée comme huit directions dessinées.

Le registre JavaScript est compilé depuis le JSON par `scripts/build_individual_sprite_registry.py`. Les URLs d'assets sont littérales et donc prises en charge par le packer hors ligne. L'atelier est ajouté comme sixième page du lanceur et du paquet hors ligne. La construction web copie aussi les nouveaux fichiers et la galerie.

## 6. Sources et limites de fidélité

Les journaux contiennent les prompts conservés et les sources : [héros et décors](../art/V145_HERO_PROP_PROMPTS.md), [factions et PNJ](../art/V145_FACTION_NPC_PROMPTS.md), [créatures](../art/V145_ENEMY_PROMPTS.md), [armes](../art/V145_WEAPON_PROMPTS.md), [poses de film](../art/V145_FILM_CREATURE_PROMPTS.md). Les références privilégient les objets de tournage, fabricants sous licence, portfolios des artistes et images des jeux. Les noms et les sources de chaque modèle restent distincts des adaptations originales.

Les exports restent `GENERATED_REVIEW_PENDING` ou `REUSED_SOURCE_REVIEW_PENDING`. Les références établissent des identités et des repères ; elles ne certifient pas une reproduction orthographique parfaite. Certaines vues dorsales sont interprétées depuis des angles différents. Les gabarits, prises d'armes, contacts des mains, queues, crêtes et accessoires demandent encore une revue artistique.

Cas à conserver explicitement : le pistolet générique reprend le M4A3 de Colonial Marines 2013, pas un VP70 déclaré de cinéma ; le modèle de sécurité de Prometheus reprend le fusil à pompe à crosse orange documenté par Propstore malgré le libellé historique « carabine » ; le pistolet de l'Auriga représente le zipgun de Call ; le M41A-E2 utilise une illustration RPG, sans certifier l'attribution G13 du vieux registre ; l'AK-4047 et le M83 sont des interprétations originales cohérentes avec leur rôle.

Aucun cycle complet de locomotion, attaque, rechargement, blessure ou mort n'est déclaré terminé par la seule présence d'un PNG. Les couches animées déjà produites restent prioritaires lorsqu'elles sont compatibles.

## 7. Manquants explicites après cette passe

Les 42 IDs ci-dessous restent sans nouvel export. Ils disposent d'un état connu et gardent leurs rendus de secours. Les refus sont des résultats de l'outil, sans diagnostic inventé sur leur motif.

| ID | Sujet | État |
| --- | --- | --- |
| `fr_big_chap` | Big Chap (Drone adulte) | Refus de génération |
| `fr_newborn` | Newborn | Refus de génération |
| `fr_deacon` | Deacon | Refus de génération |
| `fr_romulus_warrior` | Xénomorphe de Renaissance | Refus de génération |
| `fr_crusher` | Crusher | Refus de génération |
| `fr_boiler` | Boiler | Refus de génération |
| `fr_lurker` | Lurker | Refus de génération |
| `fr_prowler` | Prowler | Refus de génération |
| `fr_burster` | Burster | Refus de génération |
| `fr_fte_runner` | Runner (Fireteam Elite) | Refus de génération |
| `fr_cloned_queen` | Reine clonée de l'Auriga | Refus de génération |
| `fr_engineer` | Ingénieur | Refus de génération |
| `fr_fte_drone` | Drone (Fireteam Elite) | Refus de génération |
| `fr_fte_warrior` | Guerrier (Fireteam Elite) | Refus de génération |
| `fr_dd_warrior` | Guerrier (Dark Descent) | Refus de génération |
| `fr_dd_praetorian` | Prétorien (Dark Descent) | Refus de génération |
| `fr_dd_charger` | Chargeur (Dark Descent) | Dépend du modèle refusé, sans nouvelle tentative |
| `fr_f79_chestburster` | Chestburster du Nostromo | Refus de génération |
| `fr_f92_young_runner` | Jeune coureur de Fiorina (stade naissant) | Refus de génération |
| `fr_dd_crusher` | Crusher (Dark Descent) | Refus de génération |
| `fr_c17_chestburster` | Stade naissant du Covenant | Refus de génération |
| `fr_f24_chestburster` | Chestburster de Renaissance | Refus de génération |
| `fr_acm_soldier` | Soldat (Colonial Marines) | Refus de génération |
| `fr_dd_facehugger` | Facehugger (Dark Descent) | Refus de génération |
| `fr_c17_facehugger` | Facehugger du Covenant | Refus de génération |
| `fr_acm_facehugger` | Facehugger (Colonial Marines) | Refus de génération |
| `weapon_m42a` | Fusil à lunette M42A | Refus de génération |
| `weapon_nostromo_incinerator` | Incinérateur du Nostromo | Refus de génération |
| `weapon_johner_gun` | Fusil de Johner | Refus de génération |
| `weapon_prometheus_flamethrower` | Lance-flammes de l'expédition Prometheus | Refus de génération |
| `weapon_covenant_rifle` | Fusil d'assaut du Covenant | Refus de génération |
| `weapon_molotov` | Cocktail Molotov | Refus de génération |
| `weapon_pipe_bomb` | Bombe artisanale | Refus de génération |
| `weapon_combat_knife` | Couteau de combat des Marines | Refus de génération |
| `weapon_auriga_rifle` | Fusil des soldats de l'Auriga | Refus de génération |
| `weapon_auriga_flamethrower` | Lance-flammes de l'Auriga | Refus de génération |
| `weapon_sevastopol_shotgun` | Fusil à pompe de Sévastopol | Refus de génération |
| `weapon_mk221` | Fusil tactique MK221 | Refus de génération |
| `weapon_m4ra` | Fusil de combat M4RA | Refus de génération |
| `weapon_88mod4` | Pistolet de combat 88 Mod 4 | Dépend du modèle refusé, sans nouvelle tentative |
| `weapon_m42a3` | Fusil de précision M42A3 | Refus de génération |
| `weapon_m37a2` | Fusil à pompe M37A2 | Refus de génération |

À l'extérieur des 178 IDs, deux appels d'armes de base ont également été refusés : M240 et pistolet générique. Le second dispose d'un réemploi explicite du M4A3 déjà produit ; le M240 garde ses couches existantes. L'ensemble des appels de cette passe compte ainsi **42 refus effectifs** : 25 créatures et 17 armes. Les deux dépendances sans nouvel appel sont le Chargeur Dark Descent et le 88 Mod 4 ; elles ne gonflent pas ce compteur.

Les quatre poses historiques de Big Chap restent absentes. Aucune autre tentative sous un nom de pose différent n'a suivi son refus. Les animations directionnelles et d'action de tous les nouveaux sujets, les poses de civils à terre et les contraintes de prise d'arme restent à produire ou valider.

## 8. Vérifications et limites de preuve

Résultats de clôture : **1 703 tests Node sur 172 fichiers, zéro échec ; 70 validateurs Python réussis ; construction web et six pages hors ligne réussies.** L’inventaire vérifie **582 PNG historiques inchangés et 137 ajouts explicites, soit 719 PNG**. Les trois écarts de validation initiaux ont été corrigés par un registre d’ajouts et des copies exactes des sources historiques, ainsi que par le regroupement du chargement des textures dans son module dédié. Les anciennes mesures de performance v129 ne sont pas attribuées à v145.

Les résultats finaux sont enregistrés dans [validation-results.json](../art/evidence/v145/validation-results.json), [node-tests.json](../art/evidence/v145/node-tests.json) et [build-results.json](../art/evidence/v145/build-results.json). Le validateur v145 contrôle les IDs, fichiers, dimensions, empreintes, métadonnées alpha, échelles, ancrages, correspondance JSON/JavaScript et réconciliation exhaustive de l'audit initial.

Les [rendus de contrôle](../art/evidence/v145/renderer-checks.json) appellent les véritables modules du jeu sur Canvas natif : six combinaisons héros/arme autorisées, textures du Derelict, siège et objets sur fond de contrôle. Ils sont reproductibles avec `scripts/render_individual_sprite_checks.mjs` et la dépendance de développement facultative `@napi-rs/canvas`.

- [Assemblages héros/armes](../art/evidence/v145/renderer-operators.png)
- [Habillage du plan du Derelict](../art/evidence/v145/renderer-derelict.png)
- [Objets et transparence](../art/evidence/v145/renderer-props.png)

**Aucune partie complète n'a été validée visuellement dans un navigateur pour ce lot.** Le binaire Chromium manque dans l'environnement ; son téléchargement a échoué, et le navigateur distant ne pouvait pas atteindre le serveur local. Les captures natives prouvent le chargement et l'assemblage de leurs échantillons, sans remplacer ce contrôle de partie. Équilibrage, fluidité sur téléphone et conformité visuelle 1:1 complète restent ouverts.
