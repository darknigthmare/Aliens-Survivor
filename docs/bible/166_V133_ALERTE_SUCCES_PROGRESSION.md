# 166 — v1.33 : alerte, succès et progression

**10 décembre 2026 — BL-COH-72 à 80 implémentés et testés dans le prototype.** Le lot relie règles de risque, succès et accès définis dans [22 §§1/4/6/11](22_MODES_META_ECONOMY.md), avec la boucle de [01](01_GAMEPLAY.md). Les preuves de simulation intégrée sont acquises ; les contrôles navigateur, hors ligne et de charge sont documentés ci-dessous. Ce statut ne clôture pas les autres critères du [backlog](14_BACKLOG_EXECUTION.md).

Ces conditions, distances et facteurs sont des **adaptations ORI de gameplay**. L'ordre des chapitres est un ordre de progression du jeu, pas la chronologie des films. Aucun asset, sprite ou statut artistique n'est produit ou promu ; la cible de fidélité 1:1 conserve ses critères de référence et d'approbation humaine.

## Alerte provoquée par les objectifs — BL-COH-72

Le niveau choisi au départ reste dans `rules.alert`. Il est immuable pour la signature et le score de partie. Le niveau **courant** est suivi séparément, plafonné à 5, et gagne un point une seule fois pour chacun de ces objectifs réellement accomplis : relais, cache de l'infirmerie, cache de l'atelier et cache technique. Le journal garde au plus ces quatre identifiants uniques, avec tick et base de crédits au moment de l'événement.

La règle concerne **Extraction, Survie de Hadley's Hope, convoi APC et Infini**. Elle n'est pas étendue aux Archives, Survies de film, Opérations ou Chasse. Les coffres d'élite/boss et les caisses de soin/aimant ne sont pas assimilés à ces objectifs fixes.

| Facteur au niveau courant L | Application |
| --- | --- |
| Apparitions `1 + 0,12 × L` | Rythme des apparitions suivantes |
| Résistance ennemie `1 + 0,08 × L` | Valeur figée à la naissance du contact ; une hausse ne redurcit pas un ennemi déjà blessé |
| XP `1 + 0,10 × L` | Pondération des nouveaux gains par rapport au réglage initial ; bonus Silence radio conservé additif |
| Crédits `1 + 0,15 × L` | Sources acquises après l'événement, selon le journal ; les récompenses antérieures ne sont pas recalculées |

L'objectif qui déclenche la hausse reçoit son propre gain au **risque précédent**. Les bonus fixes de coffre gardent leur règle. Les orbes déjà présents, les PV déjà définis et les seuils initiaux d'XP ne sont pas réécrits. Le niveau initial reste celui utilisé par le multiplicateur de score.

La migration n'invente aucun événement d'alerte : objectifs anciens déjà activés non rejouables, contacts anciens conservant leur facteur initial, anciennes sources d'XP et crédits inchangées. Le quotidien reste déterministe, part de zéro et ne rapporte aucun crédit ; l'Infini garde zéro crédit, Dossier ou déblocage malgré l'alerte courante. L'API de lecture `alertSummary` distingue initial, courant, plafond et nombre d'objectifs.

## Deux succès réellement observés — BL-COH-73 / 74

### Débloquer le M240 en brûlant 30 œufs

Le compteur général d'œufs détruits reste distinct du compteur **d'œufs brûlés**. Un œuf compte comme brûlé seulement si son coup létal porte une source incendiaire connue : M240, incinérateur du Nostromo, lance-flammes de Prometheus ou Molotov, suivant le registre des armes incendiaires. Équiper un M240 ou infliger un premier dégât de feu ne transforme pas une élimination ultérieure par balle en œuf brûlé.

Fusées et orbites, plomb de Fiorina, explosifs, balles et acide ne valident pas ce succès. Une zone ancienne sans source d'arme garde une provenance inconnue ; elle ne crée pas de preuve rétroactive. Trente morts incendiaires observées dans la même partie permettent le déblocage `weapon:weapon_m240` au règlement, avec les restrictions de récompenses du mode. Les profils qui l'ont déjà acquis le conservent.

### Tenir le même sas sous menace pendant 60 s

Le succès de sentinelle exige **3 600 ticks consécutifs** sur le même sas normal d'une scène concernée. Le Marine reste dans un rayon de 72 px du centre du sas ; une menace vivante, mobile, capable de dégâts, non étourdie et visible depuis le Marine reste à 224 px du sas au maximum. Le sas peut être ouvert : son ouverture forcée après 4 s ne rend pas une défense de 60 s impossible. C'est une convention ORI de défense d'un passage, pas une mesure de porte cinématographique.

Sortir, perdre la menace ou sa visibilité, changer de sas, mourir ou être relevé recommence la tentative active. Pause et choix de niveau figent les ticks. Le meilleur maintien acquis est sauvegardé jusqu'au règlement, même si la tentative suivante échoue ; un ancien historique inconnu commence à zéro. L'API `sasDefenseStatus` expose progression, secondes restantes et meilleur maintien.

Le déblocage `weapon:weapon_sentry` concerne **la sentinelle comme arme de départ**. Il ne retire pas les cartes ordinaires permettant de l'obtenir pendant une partie. Les cadres de sas existants sont réutilisés, sans nouveau sprite. Un essai structurel avec un ennemi réel et une invulnérabilité injectée doit être identifié comme tel ; il ne valide pas une défense humaine sous la horde.

## Accès aux modes et chapitres — BL-COH-75 à 79

La progression distingue permission d'accès et preuve de jeu. Les nouvelles parties d'un profil neuf suivent ces règles :

| Accès | Condition de progression |
| --- | --- |
| Hadley's Hope et son premier contrat de Survie | Point de départ |
| Opérations Chambre de la Reine et Route de la Betty | Atteindre 15 min dans une Survie admissible, quel que soit son chapitre ; pas un cumul de tentatives courtes. La Betty requiert aussi l’accès au chapitre F97 |
| Archives | Gagner les longues Survies de deux chapitres distincts, dans toute difficulté ; Hadley et convoi APC représentent le même chapitre F86 |
| Chapitre suivant | Gagner la Survie du chapitre précédent en Colonial Marine, Vétéran ou Cauchemar |
| Rain Carradine | Débloquer le chapitre F24 ; les anciennes Rain déjà recrutées sont conservées |
| Expédition de survie de Hadley | Gagner une Survie du chapitre F86 de Hadley's Hope ; Exploration libre et carte de campagne restent accessibles |

L'ordre ORI est **F86 Hadley's Hope → F79 Nostromo → F92 Fiorina 161 → F97 Auriga → P12 LV-223 → C17 Planète 4 → F24 Renaissance/Romulus**. Les conditions n'affirment pas un ordre historique entre les récits. Une victoire Recrue peut compter pour les deux chapitres des Archives, tandis que l'ouverture du chapitre suivant demande Colonial Marine ou plus.

Les deux Opérations concernées sont les vrais contrats à horde et progression. La Chambre de la Reine est rattachée à F86, la Betty à F97 ; leur victoire ne devient pas une preuve de Survie de ce chapitre. Les courts contrats de Reine et de Sévastopol ne deviennent pas des Opérations de 15 min. Le quotidien est une vraie Survie Colonial et peut prouver ces jalons ; Infini, Archives, exercices et Dossiers de lieux n'inventent aucune victoire de chapitre. Les anciens prérequis de Chasse et d'Infini gardent leur logique propre.

Les menus affichent la condition d'un accès verrouillé et le contrôle couvre aussi l'URL directe, le lancement, la sélection et la reprise. Les chemins d'Exploration libre restent distincts de `hadley-horde`. Un résultat d'Exploration transporté par la navigation hors ligne ne constitue jamais une victoire de Survie et ne débloque pas la horde.

## Profil et reprise — BL-COH-80

Le profil passe en **version 4** avec une progression bornée : permissions historiques, chapitres ayant atteint 15 min, victoires et victoires Colonial ou plus. Les profils valides versions 1–3 conservent crédits, rangs, préférences et déblocages acquis, dont Rain. Leurs accès de chapitres/modes jusqu'ici ouverts et la sentinelle de départ auparavant libre sont conservés par des permissions historiques bornées ; ces permissions ne deviennent ni victoires ni accomplissements inventés. Un nouveau profil n'hérite pas de ces permissions.

Les nouvelles parties du moteur principal et les nouvelles sauvegardes de monde portent `accessVersion: 133`. Une ancienne sauvegarde validée sans ce champ reçoit la provenance 132 pour reprendre les **nouveaux** accès concernés sans rendre la nouvelle sélection libre. Le kit historique peut reprendre dans son contexte ; une nouvelle partie doit satisfaire les conditions actuelles. Les prérequis antérieurs de Chasse et d'Infini ne sont pas effacés par cette compatibilité. Les sauvegardes bloquées doivent rester conservées avec leur motif d'accès.

**Horde Hadley historique** : après validation complète du monde et correspondance de son identifiant, une sauvegarde sans marqueur devient 132 et peut reprendre même avec un nouveau profil 4 sans preuve F86. Elle reste 132 après resauvegarde. Cette exemption ne crée ni grant ni victoire ; un reset ou une nouvelle Horde demande l'accès du profil. Un nouveau save 133 ne bénéficie jamais de cette reprise héritée. Le libellé hors ligne d'Exploration « complete » ne fournit aucune permission.

Les API `missionAccess`, `profileAccessReason`, `worldAccess` et `recordProgress` centralisent ces décisions ; la simulation et le décodeur de partie restent indépendants du profil. La provenance d'une sauvegarde sert à la compatibilité et ne certifie pas une victoire. Le panneau de profil distingue l'accès conservé de la sentinelle du succès de défense gagné : aucune preuve de sas tenu 60 s, d'œufs brûlés ou de victoire n'est déduite de cet ancien accès.

## Preuves et limites

- **629/629 tests Node et 49/49 validateurs Python réussis**, zéro échec ; 58 sous-tests ciblés v1.33, neuf registres historiques inchangés et six références de cartes de film conservées. Le [registre intégré](../../data/prototype-v133.json) couvre paramètres, migrations, refus d'états falsifiés et limites ; le [rapport QA](../../data/qa.v133.json), commité en `67c7e22`, rattache suites et empreintes aux sources exécutées. La régression de sauvegarde des projectiles F44AA trouvée pendant l'intégration est corrigée et incluse dans ces tests.
- **16 contrôles intégrés réussis** : dix fixtures structurelles puis six groupes (trois builds × deux seeds), chacun comparant une référence 60 à deux variantes 30/60 avec pause et reprise, soit **18 runs de 30 s**. Équipements/rangs/évolutions sont accordés, ennemis durables et PV rétablis ; les objectifs sont activés après téléportation, les œufs ajoutés explicitement. Le maintien du sas simule réellement 3 600 ticks avec un Spitter mobile et une invulnérabilité du héros injectée. Les profils historiques sont des fixtures reconstruites, les permissions restent distinctes des victoires. Les sources mesurées sont identiques avant/après ces contrôles. [Données](../../data/gameplay-simulation.v133.json) · [Méthode](../qa/GAMEPLAY_SIMULATION_V133.md).
- Les cadences de dessin 30/60 utilisent un Canvas simulé ; elles ne sont pas des FPS navigateur. Les fixtures contrôlent attribution des brûlures, ledger sans rétroactivité, défense/reprise/décès, progression, droits historiques, riposte et immunité ; elles ne démontrent ni progression naturellement obtenue ni défense humaine sous la horde. Les manifestes [succès](../../data/success-rules.v133.json) et [progression](../../data/progression.v133.json) conservent les règles et limites des lots.
- **27/27 groupes d'acceptation navigateur réussis** aux formats 1440 × 900, 390 × 844 et 844 × 390. Menus et motifs d'accès, profils neufs/hérités, alerte, brûlures, défense de sas, reprise et sauvegarde F44AA sont contrôlés. Le débordement du tableau de profil en portrait 390 px a été corrigé par un conteneur accessible, puis les contrôles clavier/accessibilité et les parcours finaux ont été rejoués. Une sauvegarde 133 verrouillée reste intacte avec son motif ; la reprise 132 ne crée ni permission ni victoire. Les accès Opérations et la défense de sas franchissent des jalons sauvegardés proches du seuil ; les victoires de chapitre sont des faits terminaux fournis à l’API de règlement, pas des Survies jouées intégralement. [Parcours intégrés](../../data/gameplay-browser.v133.json).
- Les **18 contrôles monde/menu** passent sur les trois formats avec les vraies API fusionnées, sans overlay : entrée Horde et sa condition, profils neufs/anciens, URL, sauvegarde 133 préservée, ancienne 132 reprenable, reset/garde du profil et absence de fausse victoire d'Exploration. Les profils et parties gagnées sont des fixtures, aucune victoire naturelle n'est simulée. Ce parcours monde précède l'ajout du F44AA à la liste de sources balistiques du décodeur ; cette correction est couverte ensuite par la suite et le parcours intégré. [Rapport monde/menu](../../data/world-gate-browser.v133.json).
### Charge navigateur

L'A/B de **20 mesures** compare v1.32 (`dee6514`) à la logique v1.33 (`6a01c17`) avec présentation `3ab3f80`. Chromium 156 sans écran, viewport 1280 × 900 DPR1, machine Cloud partagée à quota de quatre CPU ; deux secondes de chauffe puis quatre secondes mesurées, deux passages par version/scénario, ordre AB puis BA. Aucun autre navigateur ou test ne tourne pendant ce banc. Tous les échantillons font avancer les ticks et ne signalent aucune erreur JavaScript/HTTP.

| Contacts demandés / scénario | Avant, FPS moyens des deux passages | Après, FPS moyens des deux passages |
| --- | ---: | ---: |
| 100, stationnaire | 59,13 | 60,00 |
| 260, stationnaire | 57,65 | 57,14 |
| 500, stationnaire | 32,16 | 33,09 |
| 1 500, stationnaire | 10,00 | 9,36 |
| 500, entrées diagonales alternées | 30,67 | 29,39 |

Ces deux passages ne permettent pas d'attribuer un gain ou une régression à un système isolé. À 500/1 500 contacts, la charge dépasse la cible ; les 60 FPS sur matériel cible ne sont pas acquis et le plafond de Survie reste **260**. Les entrées diagonales ne garantissent pas un mouvement continu de caméra. Les temps autour du dessin mesurent la soumission JavaScript, avec rasterisation potentiellement différée ; les métriques CDP et populations réelles sont conservées dans le [rapport brut](../../data/render-comparison.v133.json) et sa [méthode](../qa/RENDER_COMPARISON_V133.md).

### Exports hors ligne

Les cinq HTML autonomes passent **33/33 contextes** sur les trois formats : 15 démarrages pages/formats, 3 reprises Infini, 3 Chasse, 3 coffres réservés, 3 protocoles et 6 contextes d'accès monde/moteur. Les six sauvegardes 133 refusées restent intactes ; les six reprises 132 ne créent ni victoire ni permission. Trois migrations de profil 3 vers 4 conservent l'accès historique à la Horde sans inventer de victoire.

Aucune erreur JavaScript ni requête externe ou vers une page compagnon après déconnexion. Les cinq empreintes de bundles et les sources finales/dist sont vérifiées après le dernier correctif de présentation. Le chargement initial utilise **HTTP local puis coupure réseau** ; l'ouverture directe `file://` n'est pas déclarée testée. Profils, parties et activations de protocoles sont des fixtures contrôlées ; les interactions de sauvegarde, reprise, annulation et choix passent par l'interface réelle. [Rapport des exports](../../data/offline-bundle.v133.json).

Les neuf tickets sont implémentés et testés dans ce périmètre de prototype. Les autres écarts d'expédition (coffres, évolutions, maintien d'extraction, directeur), les playtests humains, l'équilibrage et la fidélité artistique 1:1 gardent leur suivi propre. Ce lot n'annonce aucune complétion globale du jeu.
