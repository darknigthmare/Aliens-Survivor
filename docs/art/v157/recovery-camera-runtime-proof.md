# V157 — Technicien caméra Alien³ : correction runtime

## Changement livré

`fr_wy_recovery_tech` conserve son identité, sa famille `human`, son archétype `ranged`, ses statistiques historiques et tous les champs de sauvegarde. Dans `prototype/franchise-roster.mjs`, le prédicat `rosterUsesCamera` identifie uniquement cet acteur : la fin du cadrage n’appelle plus `ctx.shoot`. La fonction `stepSquad` reste inchangée, avec ses déplacements, contournements, phases de cadrage, temporisations et coordination. Son rôle hostile appartient toujours à la simulation **ORI**.

Dans `prototype/franchise-art.mjs`, ce même acteur n’affiche plus la ligne jaune de préparation de tir. Aucun flash, rayon, gadget, effet de remplacement ou nouveau champ persistant n’est ajouté. Un module d’override dédié aurait ajouté une indirection inutile pour cette exception unique ; la garde se trouve au point d’émission réel.

Les fichiers historiques `data/content-archetypes.v142.json` et `prototype/archetypes-v142.mjs` sont identiques au HEAD. Leurs anciennes valeurs `shot: kinetic`, `shotDamage: 5` restent des données de catalogue ; la garde runtime empêche leur exécution pour cet ID.

## Vérification réellement exécutée

Commande :

```sh
node --test prototype/recovery-camera-v157.test.mjs prototype/human-squad.test.mjs prototype/franchise.test.mjs prototype/franchise-art-v149.test.mjs
```

**35 tests, 35 PASS, zéro échec, zéro omission, code de sortie 0**, durée 10 108,537 ms. Le nouveau fichier compte sept tests comportementaux. Les données détaillées et SHA se trouvent dans `recovery-camera-runtime-proof.json`.

| Contrôle | Observation |
| --- | --- |
| Technicien seul, cœur de simulation réel | 600 ticks, 3 cadrages complets, 0 projectile, 0 effet, santé du joueur 100, RNG 157 inchangé |
| Commando armé, contrôle positif | Projectile cinétique à 7 dégâts ; joueur à 93 PV au tick 91, toujours à 200 px du tireur |
| Reprise un tick avant la fin du cadrage | `rWindup=1` restauré ; aucun nouveau projectile du technicien ; le commando tire bien à la première étape |
| Deux projections | 240 étapes après la reprise pour chaque acteur et projection ; snapshots de combat identiques |
| Escouade de récupération réelle | Technicien flanqueur gauche ; déplacement de 173,8 px en 305 ticks ; alliés armés toujours actifs ; RNG 158 inchangé |
| Reprise pendant le contournement | Trajectoires et snapshots identiques à la partie continue |
| Rendu réel instrumenté | En dorsal et 3/4, le cadrage du technicien produit les mêmes appels Canvas que son repos ; aucun trait/flash ajouté ; télégraphie du commando conservée |
| État de simulation après dessin | Aucun changement de sauvegarde ou de RNG |
| Projectile ancien sans propriétaire | Conservé et collision/dégâts inchangés ; aucun nouveau tir du technicien |

`git diff --check` sur les fichiers concernés : PASS. Aucun commit ni push effectué par cet agent.

## Limites explicites

- Les projectiles déjà sérialisés n’ont pas d’ID de tireur. Leur attribution est impossible : un ancien projectile éventuellement issu du technicien termine sa course normalement, ce qui évite d’effacer les tirs légitimes d’autres unités. Toute nouvelle émission par le technicien est empêchée, y compris à la reprise d’une préparation en cours.
- Les dégâts de contact historiques (5) et la classification hostile ORI restent conservés. Le technicien n’est pas transformé en PNJ neutre.
- Le ciblage tactique générique continue de lire `rWindup` comme une urgence ; l’esquive générique d’une escorte peut également réagir. Le parent a explicitement conservé ces règles hors de la passe étroite.
- Si le technicien devient le plus petit ID survivant d’une escouade, la coordination générique du chef reste applicable aux autres membres. Aucun changement de rôle d’escouade n’a été ajouté.
- Le test de rendu exécute `drawFranchiseEnemy` avec un contexte Canvas instrumenté et des images simulées prêtes. Aucun parcours manuel de navigateur ni benchmark matériel n’a été réalisé par cet agent pour cette correction ; l’intégration générale relève du parent.
- Le sprite V157 garde le statut **GENERATED_REVIEW_PENDING**. Cette correction runtime n’est pas une validation visuelle 1:1.
