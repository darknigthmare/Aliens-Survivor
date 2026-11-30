# 116 — KESTREL-9 : quatre rôles écologiques et défensifs en prototype (v0.86)

**30 novembre 2026 — expérimentation gameplay réelle, pas livraison de sprites.** Suite de [v0.84](114_KESTREL_GAMEPLAY_PROTOTYPE.md) et [v0.85](115_KESTREL_RESIN_ACID_GROUP_AI.md). Cette passe fait passer le nombre de **rôles originaux avec logique de prototype de 5 à 9 sur les 20 définis** dans `original-expansion.json`.

## Nouveaux rôles implémentés

| Rôle original | Physique / IA effectives | Animation de debug et contre-jeu |
| --- | --- | --- |
| `ori_brine_runner` — Coureur de saumure | **138 unités/s simulées** sur les deux sols inondés ; **54 unités/s** sur sol sec. En zone humide, angle de flanc calculé si la trajectoire est réellement traversable. | Flaques d'écoulement visibles, silhouette bleu-vert. Amener le Coureur hors de l'eau pour réduire sa vitesse. Ne pas inventer de branchies ou une nouvelle étape de reproduction. |
| `ori_slag_bulwark` — Rempart des scories | Carapace **directionnelle** : dégâts de face ramenés à **40 %** tant qu'elle n'est pas exposée ; coups dans le dos révèlent les articulations **90 ticks**. Produit un projectile de débris **`scrap`**, physiquement séparé, après un télégraphe de **42 ticks**. | Arc frontal et avertissement de projection. Le projectile de métal **ne laisse pas d'acide** : règle appliquée au moteur et validée par test. L'orientation initiale suit le joueur, puis la cible n'est réévaluée que toutes les 15 ticks. |
| `ori_coolant_stalker` — Rôdeur des refroidisseurs | Profite de **deux banques de vapeur fixes** et devient difficile à cibler automatiquement au-delà de 90 unités. Le motion tracker en état de scan le révèle. Depuis la vapeur : **24 ticks** d'anticipation, **18 ticks** de déplacement rapide, avec collisions géométriques. | Transparence partielle et contour de ruée en mode debug. Il n'est **ni invisible surnaturellement ni capable de traverser les murs**. S'approcher ou activer le scanner le rend ciblable. |
| `ori_chamber_guardian` — Gardien de chambre | Calcule un véritable point d'interception entre le Marine et l'ovomorphe. Près d'un œuf vivant, une attaque de queue de secteur avec **26 ticks** d'anticipation et une portée de **75 unités** remplace l'approche ordinaire. | Secteur de balayage visible et tests de distance/angle/ligne de vue. Ne pas confondre ce Gardien avec la Sentinelle du nid de v0.84 ni avec un Prétorien officiel. |

Ces noms et mécanismes sont des **interprétations originales** du projet et non un bestiaire certifié officiel.

## Environnement : deux secteurs humides + deux banques de vapeur

Ajout de définitions statiques vérifiées contre le plan à six salles. Les carrés inondés et les banques de vapeur sont dans le même `original_outpost` d'essai : aucune géométrie tirée d'un plateau de film n'a été importée. Les marquages doivent être remplacés par des tuiles, flaques, brouillard et sons originaux lors de la production finale.

Le moteur interdit le verrouillage automatique sur les Rôdeurs cachés à longue distance, **sans désactiver les collisions ni la visibilité rapprochée** ; le radar en scan permet de les cibler à nouveau. Les trois modalités de dégâts (balle, explosion, zone) transmettent désormais une source positionnelle au calcul de blindage du Rempart. Le débris est un projectile distinct du jet acide et son impact ne crée pas de flaque corrosive.

## Sauvegarde et QA

Le schéma de sauvegarde reste **v5**, avec validation des nouvelles phases d'IA, angles, minuteurs et projectiles `scrap`. Les sauvegardes des versions précédentes restent lisibles. Dix nouveaux scénarios sont ajoutés à `prototype/core.test.mjs` : géométrie humide/vapeur, accélération en eau, dissimulation et révélation radar, charge en brouillard, blindage face/dos, projectile non acide, interception et coup de queue, refus des entrées corrompues, cohérence du registre de couverture.

[Registre de couverture KESTREL v0.86](../../data/prototype-kestrel-coverage.v86.json) : **20 rôles**, **9 partiellement implémentés en prototype**, **11 au stade spécification**, **0 sprite 1:1 homologué**. Les lignes `gameplay_status=spec_only` du roster décrivent la **production finale**, pas l'absence de prototype ; leur statut n'est pas artificiellement changé en « terminé ».

## Test

```bash
node --check prototype/core.mjs
node --check prototype/save.mjs
node --check prototype/view.mjs
node --test prototype/core.test.mjs
```

**Non livré dans cette passe :** animations PNG réelles en huit directions, audio et éclairage définitifs, continuité biologique officielle, droits de redistribution de médias tiers, remplacement du décor debug par un stage cinématographique certifié 1:1.
