# 118 — KESTREL-9 : conduits, galeries, rails, échafaudages et sas (v0.88)

**30 novembre 2026.** Ce chapitre complète les travaux [v0.84 à v0.87](117_KESTREL_INDUSTRIAL_ECOSYSTEM.md) avec **six rôles originaux de gameplay supplémentaires**. Les 20 profils `ori_*` définis dans `original-expansion.json` peuvent maintenant être instanciés et utilisent au moins un comportement particulier en **prototype**. Aucun n'est pour autant terminé en production, certifié biologique ou illustré en PNG 1:1.

## Six comportements codés

| Original KESTREL-9 | IA / action testée | Règles d'ancrage et contre-jeu |
| --- | --- | --- |
| `ori_duct_stalker` — Rôdeur de conduit | S'approche d'une bouche de ventilation réellement accessible et effectue une charge après **28 ticks** d'anticipation. | 3 entrées de conduit balisées. Débris de ventilation séparés. Pas de téléportation depuis une bouche hors carte. Le Marine surveille le sas et s'écarte du vecteur annoncé. |
| `ori_conduit_lurker` — Guetteur de gaines | Préfère tenir un débouché, attend une menace proche, puis se déplie pendant **31 ticks** avant un court bond. | Même réseau physique, mais fonction défensive différente du Rôdeur : garde de position, pas patrouille d'interception. Dégager l'entrée et éviter la trajectoire verrouillée. |
| `ori_tunnel_burster` — Juvénile de tunnel | Cherche une des **3 sorties préexistantes**, signale sa sortie pendant **35 ticks**, puis effectue une ruée physique sur 20 ticks. | Les tremblements et particules sont distincts du corps. Pas de création gratuite d'un nouveau tunnel ni de téléportation souterraine. |
| `ori_scaffold_crawler` — Grimpeur d'échafaudage | Se dirige vers l'un des **3 supports**, prépare sa chute **29 ticks**, puis bondit vers le Marine tout en respectant les cases traversables. | Support représenté par un marqueur structurel. Pas encore de véritable animation verticale ni de moteur 3D/Z. |
| `ori_rail_climber` — Grimpeur du rail | Patrouille entre extrémités de **2 rails** selon des segments réels. À proximité du joueur : attaque annoncée pendant **23 ticks** suivie d'un bond limité. | Les phases suspendues sont schématiques. L'ennemi ne passe ni les murs ni les conteneurs et ne traverse pas instantanément deux rails. |
| `ori_vacuum_stowaway` — Intrus de soute | Se place près d'une **trappe de maintenance** en salle d'extraction. Il ne déclenche la brèche annoncée pendant **40 ticks** que pendant une **alarme active**, si le joueur se trouve à portée. | Il s'agit d'une embuscade de sas intérieur ; **aucune survie prolongée au vide spatial n'est revendiquée**. Sans alarme, pas de brèche spéciale. |

## Cinq familles de supports de décor original

Les 3 points de ventilation, 3 sorties de galeries, 3 échafaudages, 2 rails et 1 trappe de maintenance sont des **repères de gameplay dans le plan original du prototype**. Ils sont visibles en formes de debug et validés contre les tuiles praticables. Les corps utilisent une vitesse réelle et la fonction de collision commune ; aucune action ne copie une animation provenant d'un jeu ou film de la franchise.

Les 12 nouveaux scénarios vérifient les six séquences **télégraphe → ruée**, le suivi des rails, le blocage de brèche hors alarme, l'arrêt contre un conteneur, les sauvegardes v5 et le registre global. La migration `layoutRevision: 2` de v0.87 reste inchangée.

## Couverture exacte des 20 rôles

[Registre de couverture KESTREL v0.88](../../data/prototype-kestrel-coverage.v88.json) :

| Mesure | État |
| --- | ---: |
| Rôles originaux décrits | **20/20** |
| Rôles possédant au moins un comportement en prototype | **20/20** |
| Rôles dont l'ensemble du gameplay de production est certifié | **0/20** |
| Sprites 1:1 et directions approuvés pour cette passe | **0** |
| Assets tiers importés et licenciés | **0** |

Le chiffre **20/20 ne représente pas un jeu terminé** : les animations 8 directions, tous les movesets, les phases d'ennemis, la caméra, l'audio, le balancing, les effets finaux, les tests navigateur longue durée et la production des sprites demeurent à réaliser. Les vingt entrées du fichier original restent donc `gameplay_status: spec_only` au sens **production**, et la matrice v0.88 distingue la réalité du *prototype partiel*.

## Reproduire les contrôles

```bash
node --check prototype/core.mjs
node --check prototype/save.mjs
node --check prototype/view.mjs
node --test prototype/core.test.mjs
```

Le build ci-dessus reste **une adaptation fan-game originale à caméra top-down**, et non un portage officiel d'un modèle filmique ou arcade. La nouvelle géométrie sert à contrôler les comportements avant toute homologation visuelle.
