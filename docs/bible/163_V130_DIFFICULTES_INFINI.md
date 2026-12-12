# 163 — v1.30 : quatre difficultés et Survie infinie

**10 décembre 2026 — prototype, équilibrage humain ouvert.** L'audit du code v1.29 a retrouvé deux règles encore limitées à la bible : le choix Recrue / Colonial Marine / Vétéran / Cauchemar et le mode Infini. Ce lot les relie à la horde, au déploiement, aux sauvegardes et au profil local. Il ne contient aucun nouvel asset et ne change aucun statut de fidélité artistique.

## Difficultés — BL-COH-48

Avant le déploiement, choisissez la difficulté dans le panneau d'équipement. Le choix du profil s'applique à la prochaine partie ; il ne reconfigure pas une partie déjà commencée. Le contrat et le HUD indiquent le niveau actif.

Les difficultés concernent les Survies de Hadley's Hope, du convoi APC et des films, l'Infini, Extraction, Archives et les Opérations de la Reine et de la Betty. Les autres scénarios gardent Colonial Marine. Le défi quotidien force **Colonial Marine**, sans réquisition ni directive, pour conserver des règles communes à sa seed.

| ID stable / niveau | Apparitions | Pondération des contacts spéciaux | Jalons d'élite intermédiaires | Embuscades de conduit | Score |
| --- | --- | --- | --- | --- | --- |
| `recruit` — Recrue | ×0,80 | ×0,60 | Un jalon sur deux | ×0,50 | ×0,75 |
| `colonial` — Colonial Marine | ×1 | ×1 | Référence | ×1 | ×1 |
| `veteran` — Vétéran | ×1,15 | ×1,20 | Un jalon intercalaire tous les deux intervalles | ×1,25 | ×1,25 |
| `nightmare` — Cauchemar | ×1,30 | ×1,45 | Un jalon intercalaire dans chaque intervalle | ×1,50 | ×1,50 |

La composition réutilise le même tirage RNG, pondéré avant le choix du type. Un facteur de contacts spéciaux n'est donc pas une probabilité absolue ni une promesse de ce pourcentage exact de contacts sur une partie. Les limites de population, les avertissements d'attaque et le boss de fin sont conservés. Les niveaux ne se réduisent pas à une multiplication des PV ; ils modifient rythme, composition, élites et conduits. Ces valeurs sont des réglages **ORI / prototype**, sans équilibrage humain validé.

En Cauchemar, les **bonus** des réquisitions permanentes sont divisés par deux. Les PV de base et les effets obtenus dans la partie ne sont pas divisés par deux. Les extras entiers, comme les renouvellements et les mises à l'écart, sont arrondis à l'entier inférieur après réduction. Second souffle reste utilisable une seule fois si acheté et relève à **7,5 % des PV**, au lieu de 15 %. Le profil conserve les rangs achetés et leur remboursement intégral ; la réduction s'applique à la partie.

Les anciennes sauvegardes sans difficulté reprennent en **Colonial Marine**, référence historique. Le profil passe en version 3 et conserve le choix dans `choices.difficulty` ; les profils précédents reçoivent Colonial Marine sans perdre crédits, rangs ni déblocages. Les identifiants de difficulté inconnus sont rejetés à l’import. La migration du verrou Infini ne retient une victoire historique que si la dernière signature identifie explicitement une Survie de Hadley gagnée après 25 min ; Hicks seul ne prouve pas cette extraction. Un ancien succès plus ancien que la dernière partie n’est pas inféré.

## Infini de Hadley's Hope — BL-COH-49

Le contrat stable `mission_survival_endless` est une variante de la Survie de Hadley's Hope. Le déblocage de profil `mode:endless` exige une victoire dans la Survie de référence `mission_survival`. Une victoire en Extraction, une autre Survie de film ou une URL directe ne doit pas contourner ce verrou.

La horde conserve le secteur, les familles d'ennemis et la sphère d'équipement autorisée à Hadley's Hope. Aucun mélange de films n'est ajouté. Tir automatique, XP, choix de niveau, coffres et évolutions restent actifs. Les réquisitions et la difficulté choisie s'appliquent selon les règles de la partie.

Après **30:00**, la partie continue. Le rythme de base utilise le temps global puis reste à son plancher ; la respiration se répète. La pression des apparitions augmente de 12 % par cycle, jusqu’à ×1,6 ; les PV des élites augmentent de 10 % par cycle, jusqu’à ×1,5. Les PV des contacts ordinaires ne suivent pas cette hausse. Le directeur répète des cycles de horde dans un calendrier local borné, avec élites et conduits ; son tableau de jalons ne grandit pas avec le nombre d'heures jouées. Le plafond de **260 ennemis** est maintenu. La répétition du calendrier n'est ni une mesure de stabilité illimitée ni une hausse de densité autorisée sans banc.

À partir de **25:00**, après activation du relais et neutralisation du premier boss, le Marine peut rejoindre la plateforme pour se retirer volontairement. Il peut aussi rester combattre. La mort ou le retrait termine la partie et comptabilise son **score local uniquement** : **zéro crédit, zéro Dossier, zéro nouveau déblocage**. Cette restriction s'applique même si le Marine remplit pendant l'Infini la condition d'un héros, d'une arme ou d'une directive. L'XP et les armes de la partie ne deviennent pas des récompenses de profil.

Les échantillons sont regroupés par case uniquement au seuil de 12 000 orbes, sans perte d’XP et en conservant une position existante. Au plafond de 100 coffres, une nouvelle caisse remplace la plus ancienne. Ces bornes préservent les limites de sauvegarde pendant une partie prolongée.

## Vérifications de livraison

- **436 tests Node et 49 validateurs Python réussis**, zéro échec. [Rapport final](../../data/qa.v130.json). Les 10 nouveaux tests de difficulté, 6 de directeur Infini et 7 d’intégration couvrent les effets réels, la persistance, les cycles, le retrait et les récompenses. Deux seeds × trois builds conservent 180 comparaisons exactes avec v1.29 en Colonial après retrait de la seule nouvelle clé de sauvegarde ; six anciens hashes des cartes de film révision 2 restent identiques avec cette normalisation. [Oracle Colonial](../../data/colonial-compatibility.v130.json).
- **30 contrôles de simulation** : 24 paires à cadence de dessin 30/60, deux seeds et trois builds dans les quatre difficultés, avec pause/reprise et Canvas simulé ; fixtures explicites aux jalons 30/60/90/200 min, récompenses et plafonds de loot. **Une simulation continue de 60 min**, plafonnée à 260 ennemis, garde ses sauvegardes à 15/30/45/60 min. Le script restaure les PV avant chaque tick (33 704 PV au total) : ce contrôle structurel ne prouve pas une victoire ; le bot n’a pas atteint le relais. Les **24 sondes vulnérables meurent entre 79 et 300 s**, sans PV injectés : aucun retrait réussi et aucun équilibrage humain validé. [Données et méthodes](../../data/gameplay-simulation.v130.json) · [Rapport QA](../qa/GAMEPLAY_SIMULATION_V130.md).
- Chromium 156 aux formats **1440 × 900, 390 × 844 et 844 × 390** : choix persisté, Cauchemar→Recrue sur la même mission, reprise Cauchemar, exercices/quotidien Colonial, refus de sauvegarde et URL Infini verrouillées, déblocage, Infini Vétéran, récompenses de mort/retrait et démarrage quotidien actif. Navigation à la manette simulée au troisième format ; aucune erreur JavaScript/HTTP. Les états de fin sont des fixtures, pas une partie humaine. [Parcours navigateur](../../data/gameplay-browser.v130.json).
- Build web et **cinq HTML autonomes construits** ; 15 parcours généraux et 3 sauvegardes/reprises d’Infini Vétéran après chargement HTTP local puis coupure réseau passent aux trois formats. L’ouverture directe `file://` n’est pas déclarée testée. Entrée, plein écran et pause contrôlés séparément. Les contrôles CI sont rattachés au commit de la PR ; une CI antérieure ne vaut pas preuve pour ce lot. [Rapport des exports](../../data/offline-bundle.v130.json).

Les contrôles automatiques vérifient l’intégration ; les playtests humains par difficulté, la lisibilité au plafond et l’équilibrage restent à organiser.

## Charge et limites de performance

Un passage Chromium 156 de huit secondes, après deux secondes de chauffe, mesure la simulation active et le rendu franchise à 1280 × 900 DPR1 (machine Cloud, quota quatre CPU). À 100 / 500 / 1 500 contacts demandés : **59,1 / 29,3 / 9,3 FPS moyens**, p95 des intervalles **16,8 / 50 / 133,3 ms**. Les ticks avancent dans les trois cas. Les chronomètres de soumission JavaScript et les métriques CDP sont publiés ; le tas JavaScript n’est pas toute la RAM. Ce passage stationnaire n’est ni une comparaison A/B, ni une garantie de matériel cible. Le plafond de Survie reste à 260. [Données du banc](../../data/render-density.v130.json).

## Autres écarts confirmés par l'audit

| Ticket | Cible de la bible | État constaté dans le prototype |
| --- | --- | --- |
| BL-COH-50 | Détecteur équipé, demi-disque et contacts utiles | Radar trop permissif sans équipement ; demi-disque absent |
| BL-COH-51 | Pénombre réduisant détection et ciblage de 30 % | Habillage visuel ; réduction fonctionnelle non appliquée |
| BL-COH-52 | Prise du facehugger interruptible et contre-mesure | Dégâts et ralentissement ; pas de prise interruptible |
| BL-COH-53 | Sas fermable puis forcé par les Guerriers | Fermeture présente ; forçage absent |
| BL-COH-54 | Tenir l'extraction 30 s sous pression | Extraction instantanée quand les conditions sont remplies |
| BL-COH-55 | Mode Chasse, 8–15 min, boss et progression | Aucun contrat jouable correspondant |
| BL-COH-56 | Treize passifs généraux de 07 §4, offres et effets par rang | Absents des passifs de partie disponibles |
| BL-COH-57 | Chargeur tactique augmentant les charges ; Logistique réduisant la recharge des soutiens | `mag`/munitions inchangés par Chargeur ; aucun facteur Logistique dans la durée de rechargement |
| BL-COH-58 | Évolutions changeant effectivement les cinq patrons de tir cibles | M41A sans pénétration, M56 sans alternance de trois cibles, M240 sans zone persistante, grenade unique, fusée fixe au lieu d'une orbite |
| BL-COH-59 | Choix entre plusieurs évolutions admissibles en Extraction et Archives | Ancienne priorité à la première arme conservée ; panneau de choix réservé aux familles Survie/Opérations |
| BL-COH-60 | Coffre de boss distinct et récompenses de fin de build | Coffre final non distingué du coffre d'élite ; repli de soins existant, autres récompenses cibles absentes |

L'audit complémentaire des passifs vise **Puissance, Mobilité, Ramassage, Mentorat, Endurance, Récupération, Vigilance, Sang-froid, Adrénaline, Terrain défensif, Déviation, Secourisme et Second souffle**. Ce dernier est le passif de partie prévu au rang 5 dans [07 §4](07_ABILITIES.md), distinct de la réquisition permanente déjà disponible. Les évolutions et leurs noms sont des créations **ORI / adaptations de gameplay**, jamais des armes supplémentaires attribuées au film.

La référence de code de cet audit est le commit [`0008532`](https://github.com/darknigthmare/Aliens-Survivor/blob/00085329ffc935516b08aaecaf73fdc7e8e6ec16/prototype/core.mjs) : liste des passifs ligne 93, choix legacy `evolve` ligne 722, ouverture du coffre ligne 791, création du coffre final ligne 835, durée de recharge ligne 920 et branches de tir autour des lignes 968–980. Les critères viennent de [07 §2–4](07_ABILITIES.md) et [01 §6](01_GAMEPLAY.md). Le coffre Survie prévoit déjà **25 PV de soins** lorsqu'aucun rang ne peut être donné : l'écart de fin de build est partiel, il ne signifie pas absence de toute récompense.

Ces lignes sont des travaux ouverts, sans nouveau contenu annoncé comme livré. Les manquants artistiques, la revue primaire des Dossiers et le design sonore restent suivis dans les lots précédents. Le [backlog](14_BACKLOG_EXECUTION.md) porte les critères de chaque correction.
