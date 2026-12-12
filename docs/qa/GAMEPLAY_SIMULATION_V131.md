# QA intégrée du gameplay — v1.31

Le [rapport JSON](../../data/gameplay-simulation.v131.json) conserve les 13 contrôles réussis, les graines, les états finaux et les empreintes des modules exécutés. Le [script reproductible](../../scripts/qa_gameplay_v131.mjs) propose trois phases. Les mêmes sources ont été exécutées dans les trois phases finales, sans changement pendant les mesures. Aucun benchmark CPU, FPS navigateur ou playtest humain n’est déclaré dans ce lot.

## Deux graines, trois stratégies et dessins à 30/60

Graines `13131` et `21050`, stratégies balistique M41A, incendiaire M240 et fortification M56. Chaque paire utilise une simulation de 60 ticks/s et des appels de dessin à chaque étape ou toutes les deux étapes. Les six paires produisent le même état sauvegardé. Une pause est contrôlée à 10 secondes et une sauvegarde/reprise à 30 secondes.

Le Canvas est remplacé par des méthodes vides ; les fonctions de dessin des acteurs, des effets d’évolution et le relevé du détecteur sont réellement appelés. Les libellés 30/60 décrivent la cadence de ces appels, **pas des FPS navigateur mesurés**. Le contrôle vérifie que le rendu ne modifie pas les données sauvegardées.

## Sondes vulnérables sans intervention

Ces six sondes utilisent uniquement la progression, les tirs et les soins du jeu. Aucun PV, arme supplémentaire, rang, XP ou objectif n’est injecté. Le bot contourne grossièrement les contacts, choisit ses réquisitions et déclenche sa capacité toutes les 50 secondes ; il ne planifie pas le trajet du relais et n’utilise pas les équipements manuels.

| Graine | Stratégie | Durée observée | Résultat |
| ---: | --- | ---: | --- |
| 13131 | Balistique | 178,67 s | Mort, niveau 6 |
| 13131 | Feu | 284,32 s | Mort, niveau 7 |
| 13131 | Fortification | 170,33 s | Mort, niveau 4 |
| 21050 | Balistique | 166,18 s | Mort, niveau 4 |
| 21050 | Feu | 300 s | Toujours en partie, 10 PV, niveau 8 ; arrêt de la sonde |
| 21050 | Fortification | 162,07 s | Mort, niveau 4 |

Aucun retrait n’est démontré par ces sondes. Elles ne constituent ni un équilibrage validé, ni la preuve qu’un humain peut ou ne peut pas finir la partie.

## Parcours structurels avec interventions déclarées

Chaque tick est simulé jusqu’à la fin de la phase de horde. Les PV du héros sont rétablis avant chaque tick et la quantité injectée est comptée. Les choix de niveau viennent des offres réellement proposées. Il n’y a aucun saut de temps.

| Parcours | Phase continue avant le scénario terminal | Éliminations | Niveau | Pic de contacts | PV injectés |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chasse Reine | 8 min de défense puis 100 ticks de rupture | 561 | 9 | 38 | 41 |
| Survie | 30 min | 12 191 | 46 | 259 | 1 979 |

**Chasse :** le joueur est placé à la console puis l’interaction réelle lance la défense de huit minutes. La Reine apparaît lors de la rupture. Un projectile de fixture de 100 000 dégâts la neutralise : **ce n’est pas une validation du combat de boss**. Le joueur est ensuite placé au disjoncteur pour l’interaction réelle de sécurité.

**Survie :** le boss a déjà été vaincu par les armes normales du bot avant la fin des 30 minutes ; aucun projectile létal de fixture n’a été nécessaire. Le joueur est placé au relais pour son interaction réelle.

Pour les deux parcours, le scénario terminal retire explicitement les contacts, tirs et flaques restants, suspend les nouvelles apparitions et place le joueur au pad. Cette isolation vérifie la machine d’état d’extraction ; **elle ne prouve pas une défense naturelle du pad sous la horde**. Le maintien de 1 800 ticks est exécuté, avec sauvegarde/reprise à mi-maintien. Chasse termine en état `won` à 8:31,73 ; Survie à 30:30,03. Les sauvegardes de progression, de maintien et de victoire sont acceptées.

Ces résultats distinguent donc une tenue structurelle continue, un scénario terminal contrôlé et les sondes vulnérables. Aucun parcours humain complet ni simulation continue de 200 minutes n’est revendiqué.

## Six évolutions, perception et passifs

Une fixture configure six armes au rang 8 évoluées et leurs six affinités au rang 3 : M41A, M56, M240, grenades, fusées et sentinelle. Une seconde remplace la sentinelle par un détecteur réellement équipé, sous Panne. Trois ennemis durables et les PV du héros rétablis isolent la simulation des effets. Ces configurations ne sont pas présentées comme des builds obtenus en partie.

Les tirs, nappes de feu et orbites sont simulés pendant dix secondes, avec sauvegarde/reprise puis poursuite identique. Les budgets vérifiés restent 1 500 projectiles, 12 nappes de feu, trois fusées orbitales et deux sentinelles. Les zones de feu et d’orbite coexistent avec la perception et se sauvegardent correctement.

Les 13 passifs généraux sont acquis par l’API de fixture, montent au rang 5 et sont relus en sauvegarde. Les groupes de six occupent bien six emplacements et refusent un septième passif. Ce contrôle porte sur l’acquisition, les rangs, les emplacements et la reprise ; les effets individuels sont couverts séparément par `passives.test.mjs`.

Deux régressions d’intégration ont été signalées puis corrigées par le lot principal : le M56 évolué respecte désormais la portée réduite d’une cible sombre et la retrouve lorsqu’elle est éclairée ; le timeout de Chasse purge les sources de feu expirées avant la sauvegarde terminale, sans supprimer les sources encore actives ni assouplir le validateur.

Les contenus et transactions des coffres BL-COH-59/60 sont contrôlés par leur suite dédiée du lot principal ; ce rapport ne les homologue pas.

## Reproduction

```sh
node scripts/qa_gameplay_v131.mjs --phase=fixtures
node scripts/qa_gameplay_v131.mjs --phase=replays
node scripts/qa_gameplay_v131.mjs --phase=structural
```

Sans argument, le script exécute les trois phases. Les diagnostics sont écrits sur stderr et le rapport JSON sur stdout. Les interventions structurelles figurent individuellement dans le rapport.
