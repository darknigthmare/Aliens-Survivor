# 115 — Gameplay KESTREL : pièges de résine, glandes acides et embuscades de groupe (v0.85)

**30 novembre 2026.** Ce passage suit les [trois rôles jouables v0.84](114_KESTREL_GAMEPLAY_PROTOTYPE.md) et les [20 morphologies originales spécifiées v0.83](113_KESTREL_AND_COMBAT_ATOMIC.md). Le prototype dispose désormais de **cinq** types ennemis originaux KESTREL-9 distincts en plus des menaces préexistantes. Aucune image officielle n'est reproduite.

## Nouveaux comportements réellement codés

| Ennemi | Mécanique implémentée | Contre-jeu et restrictions |
| --- | --- | --- |
| `ori_resin_worker` — Ouvrier de résine | Prépare sa pose **35 ticks**, installe une nappe de résine temporaire de rayon **43 unités simulées** et durée **360 ticks**, puis attend **240 ticks** avant de recommencer. | La résine ne blesse pas directement : elle ralentit le joueur lorsqu'il la traverse. Contourner le dépôt ou interrompre l'ouvrier avant la fin de l'animation. La fermeture définitive des portes n'est **pas** encore implémentée. |
| `ori_acid_ambusher` — Embusqué corrosif | Vise avec un télégraphe de **42 ticks**, puis envoie un **projectile biologique détaché**. Le tir peut engendrer une flaque acide sur l'impact. | Toucher l'ennemi durant la préparation **interrompt la charge et provoque une rupture locale de glande**, sous forme d'une flaque de rayon **30** pendant **150 ticks**. Une blessure hors préparation ne déclenche pas cet effet particulier. |
| `ori_hatchling_cluster` — Groupe de juvéniles | Les trois juvéniles conservent des PV/hitboxes séparés, mais prennent maintenant des **approches latérales opposées** tant qu'ils sont au moins deux. | Les couloirs étroits empêchent leur encerclement ; tuer un juvénile le retire du groupe sans fabriquer de nouveaux corps. |

Le directeur de vagues peut faire apparaître l'ouvrier lorsque des œufs sont présents et l'embusqué acide dans les vagues avancées. Ces rôles conservent leur **identité `ORI_KESTREL_9` non canonique** ; ils ne dérivent pas par magie d'un organisme filmique précis.

## Qualité des composants

`prototype/core.mjs` utilise désormais une unique fonction interne de dégâts aux ennemis, afin que la réaction des glandes soit compatible avec projectiles, grenades, flammes et zones. La résine utilise un état de zone existant (`kind: "resin"`) et le projectile acide un type explicite (`kind: "gland_acid"`), plutôt que de créer de nouvelles armes dans l'inventaire du Marine.

`prototype/view.mjs` rend un indicateur d'attaque acide, une zone de résine et deux silhouettes provisoires, **pas des PNG homologués**.

`prototype/save.mjs` garde le format de sauvegarde **version 5**, mais contrôle la présence des nouveaux champs d'IA et des types de projectile/zone. Les anciennes sauvegardes et leurs propriétés existantes demeurent compatibles.

## Tests ajoutés

Quatre scénarios supplémentaires dans `prototype/core.test.mjs` : zone lente et sauvegarde ; rupture de glande sur blessure pendant le télégraphe ; apparition du projectile séparé ; formation de flanc avec collisions indépendantes. Ces scénarios complètent les quatre tests v0.84.

```sh
node --check prototype/core.mjs
node --check prototype/view.mjs
node --test prototype/core.test.mjs
```

### État réel

- **5 rôles KESTREL jouables sous formes de debug** sur 20 rôles originaux spécifiés, avec des mécaniques partielles mais vérifiables.
- **15 autres rôles originaux non jouables** malgré leurs briefs artistiques détaillés.
- **0 sprites PNG 1:1 homologués** pour ces nouveautés ; aucun visuel tiers intégré.
- Aucune promesse de reproduction exacte des mécaniques des films : les cinq rôles sont **originaux à Survivor**, et les chiffres ci-dessus sont uniquement des paramètres de prototype à équilibrer.
