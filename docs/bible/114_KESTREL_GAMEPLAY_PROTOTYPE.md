# 114 — Première intégration jouable KESTREL : trois rôles originaux (prototype v0.84)

**30 novembre 2026.** Ce chapitre suit le [registre d'anatomie v83](113_KESTREL_AND_COMBAT_ATOMIC.md). **C'est du gameplay véritable dans `prototype/core.mjs` et de la visualisation géométrique de debug**, pas des sprites 1:1 terminés.

## Trois rôles réellement expérimentés

| Rôle du roster original | Comportement codé | Télégraphe, collision, sauvegarde | Ce qui manque |
| --- | --- | --- | --- |
| `ori_pressure_hunter` — Chasseur de pression | Pendant l'alarme du contrat **Récupération des archives**, prévient, mémorise le vecteur de charge et effectue une ruée rectiligne. Le mur provoque un étourdissement avant de reprendre la chasse. | Anticipation **30 ticks** ; course **28 ticks**, vitesse **255 unités/s simulées** ; empêche les traversées de sas ; champs `chargeWindup`, `chargeTicks`, `chargeAngle`, `chargeReady`, `staggerUntil` sauvegardés et vérifiés. | Sprite 8 directions, vraie animation d'appui, bruit d'alarme, collision de charge à affiner. |
| `ori_hive_sentinel` — Sentinelle du nid | Lorsque le Marine est éloigné d'un œuf vivant, privilégie le déplacement pour protéger l'œuf plutôt que de poursuivre immédiatement le joueur. Lorsque le Marine approche, reprend la poursuite. | Suit le plus proche œuf tant que la trajectoire est dégagée ; utilise les collisions et navigation du moteur ; type autorisé en sauvegarde v5. | Véritable IA de défense collective, télégraphe de rassemblement et boss phase du nid ; sprite 1:1. |
| `ori_hatchling_cluster` — Groupe de petites proies | Crée **trois petits juvéniles distincts**, avec un identifiant, une hitbox et une santé propres, plutôt qu'une masse unique. | `addHatchlingCluster` réalise le spawn groupé seulement si trois corps peuvent tenir sur des tuiles valides et dans le plafond d'entités. Les trois conservent un `groupId` commun pour le futur VFX. | Animations de dispersion et regroupement, liaison sonore, sprites de groupe 8 directions. |

## Activation effective

- Le directeur de vagues peut maintenant sélectionner un **Chasseur de pression** durant une alarme, un **groupe de juvéniles** au milieu de la survie, et une **Sentinelle** quand des œufs sont présents.
- Le prototype trace les anticipations des charges et colore distinctement les trois rôles. Il affiche aussi un compteur **KESTREL** dans le HUD, marqué debug.
- Les données d'enregistrement restent **schéma v5**. Les anciennes sauvegardes continuent d'être acceptées ; les nouveaux types et leurs champs possèdent des validations de sécurité supplémentaires. Il n'y a pas de champ d'état global nouveau.

## Tests de non-régression

Les tests du moteur vérifient désormais les groupes de trois hitboxes, l'absence de charge sans alarme, le déroulé anticipation/charge, la protection d'un œuf, la sauvegarde/reprise et la déterminisme après restauration.

```sh
node --check prototype/core.mjs
node --check prototype/view.mjs
node --test prototype/core.test.mjs
```

**Limites :** les capacités sont des prototypes de trois **rôles originaux non canoniques**. Il n'y a pas de nouvelles variantes biologiques officiellement certifiées, de réutilisation de sprites d'une licence tierce, ni de traitement « 1:1 » validé. Les 17 autres rôles KESTREL conservent leurs spécifications de production et ne sont pas annoncés jouables par ce chapitre.
