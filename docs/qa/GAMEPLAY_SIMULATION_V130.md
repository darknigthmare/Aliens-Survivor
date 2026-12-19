# QA des difficultés et d’Infini — v1.30

Le [rapport JSON](../../data/gameplay-simulation.v130.json) est produit par [le script de QA](../../scripts/qa_difficulty_endless_v130.mjs). Les résultats ci-dessous séparent les parties vulnérables, la tenue structurelle continue, les états synthétiques et les cadences de dessin. Aucun playtest humain ni équilibrage validé n’est revendiqué.

## Résultat des sondes vulnérables

Deux graines identiques (`13030`, `20949`), trois stratégies de choix (balistique M41A, incendiaire M240, fortification M56), quatre difficultés. Le personnage reçoit uniquement les choix et soins du jeu : **aucun PV, blindage, niveau, arme supplémentaire, objectif ni succès injecté par le script**. Les builds se construisent selon les offres effectivement tirées ; les armes finales sont consignées.

| Difficulté | Parties | Durée minimale / médiane / maximale | Retraits réussis |
| --- | ---: | --- | ---: |
| Recrue | 6 | 149 / 159 / 300 s | 0 |
| Colonial Marine | 6 | 128 / 145 / 247 s | 0 |
| Vétéran | 6 | 87 / 100 / 169 s | 0 |
| Cauchemar | 6 | 79 / 98 / 163 s | 0 |

Le bot suit une direction vers le relais, repousse les contacts proches, fait un pas de côté sur les télégraphies, déclenche sa capacité toutes les 50 secondes et cherche les caisses lorsque la pression baisse. Il ne planifie pas un parcours à travers les salles, n’utilise pas les sas ou les équipements tactiques et ne sait pas jouer comme une personne. Ces résultats montrent une différence entre les difficultés dans **cette sonde** ; ils ne prouvent ni qu’une partie humaine est impossible, ni que Recrue est suffisamment accessible. Le critère de bible « nouveau profil capable de terminer Hadley en Recrue » reste **non évalué par un joueur**.

## Partie structurelle continue de 60 minutes

Une partie Infini Colonial Marine, graine `13030`, stratégie balistique, a exécuté chaque tick pendant **3 600 secondes simulées**, sans saut de temps. Pour garder la simulation active, le script rétablit les PV au maximum avant chaque tick et comptabilise ces soins : **33 704 PV restaurés par la fixture**. Les ennemis gardent leurs véritables PV. Aucune victoire de boss ou activation du relais n’est forcée. Le retrait automatique du bot est désactivé pour cette mesure.

Résultats : état `run`, niveau 35, 36 331 éliminations, pic de 260 contacts, au plus 12 000 orbes d’XP et 42 coffres non ouverts. Le premier chef est apparu à 24:00. Les sauvegardes à 15, 30, 45 et 60 minutes ont été validées et relues à l’identique.

**Le bot n’a pas atteint le relais.** Cette tenue continue démontre que le directeur et les données de partie continuent à fonctionner sur ce scénario, y compris au-delà de 30 minutes. Elle ne démontre ni un parcours complet de retrait, ni la survie d’un personnage vulnérable pendant une heure, ni un combat de boss validé humainement.

## États synthétiques et reprise

Les quatre contrôles à 30, 60, 90 et 200 minutes utilisent des **sauts de temps explicites**. Un premier chef affaibli est réellement tué par un projectile et le relais est préactivé pour établir les préconditions de retrait. Ce ne sont pas quatre parties jouées jusque-là.

Chaque état passe la sauvegarde, la reprise et 120 ticks supplémentaires identiques. Les historiques d’élites se réinitialisent aux frontières des cycles, les compteurs restent bornés et le droit de retrait déjà acquis subsiste.

Une fixture prépare 12 000 orbes d’XP au même emplacement et 100 coffres, puis tue réellement un Guerrier et un élite intermédiaire par projectile. La compression conserve exactement l’XP précédente plus celle de la nouvelle élimination et conserve l’emplacement historique. La limite des coffres reste à 100 et l’état demeure sauvegardable.

Des états terminaux de mort et de retrait placent toutes les conditions de succès au-dessus de leurs seuils. Infini ne verse aucun crédit, dossier ou déblocage, y compris au règlement du profil ; seul le score local et le suivi de partie changent. Un second règlement identique est refusé.

## Déterminisme et dessin à 30/60

Les mêmes deux graines et trois stratégies ont été rejouées dans les quatre difficultés, avec dessins toutes les deux étapes ou à chaque étape d’une simulation de 60 ticks/s. Les 24 paires aboutissent au même état sauvegardé. Une pause est contrôlée à 10 secondes et une sauvegarde/reprise à 30 secondes.

Le rendu de personnages utilise les fonctions réelles du jeu avec un **Canvas simulé par des méthodes vides**. Ces contrôles vérifient que le rythme des appels de dessin ne modifie pas la simulation ; les libellés 30/60 ne sont **pas des mesures de FPS navigateur**.

## Reproduction

```sh
node scripts/qa_difficulty_endless_v130.mjs --seeds=2 --seconds=2100 --structural-seconds=3600
```

Pour réexécuter seulement les trois fixtures synthétiques :

```sh
node scripts/qa_difficulty_endless_v130.mjs --seeds=0 --seconds=0
```

Le banc de densité est isolé dans une commande séparée pour éviter la concurrence CPU avec les validations de construction et de navigateur :

```sh
node scripts/qa_difficulty_endless_v130.mjs --density-only
```

La méthode, les limites et les mesures de ce dernier passage sont consignées dans le JSON après son exécution. Le plafond de contacts du jeu ne dépend pas automatiquement de ce banc.

## Banc isolé de simulation

Le passage `--density-only` a été exécuté après les contrôles de navigateur, sans autre test ou mesure CPU active. Chaque population a exécuté 60 ticks de chauffe puis 600 ticks mesurés. Les ennemis et le personnage sont immortels dans cette fixture de densité ; les dessins utilisent le même Canvas vide que le contrôle de déterminisme.

| Contacts demandés et présents | Simulation p95, dessin toutes les 2 étapes | Simulation p95, dessin à chaque étape |
| ---: | ---: | ---: |
| 1 | 0,210 ms | 0,209 ms |
| 100 | 0,349 ms | 0,194 ms |
| 500 | 1,017 ms | 0,709 ms |

Les états sauvegardés sont identiques entre les deux cadences pour les trois populations. Les six mesures sont séquentielles, sur une machine Cloud, avec les variations du compilateur JIT et du ramasse-miettes : leur écart ne prouve aucun avantage de performance d’une cadence de rendu. Le Canvas réel, les FPS navigateur, le GPU et l’appareil cible ne sont pas mesurés ici. Le plafond de jeu n’est pas relevé par ce résultat.

Le rapport conserve les empreintes relevées après les sondes, ainsi que celles du passage de densité. Le responsable de l’intégration a confirmé que le cœur et la sauvegarde sont restés identiques pendant ces sondes. Il a signalé un renforcement ultérieur de la validation des anciens profils : l’empreinte exacte de ce module au moment de son import par les premières sondes n’a pas été enregistrée et n’est pas reconstruite artificiellement. Les sondes créent de nouvelles parties ; elles ne sont pas présentées comme un contrôle de cette migration. La suite finale du projet contrôle cette migration.
