# V166 — preuves natives du clapet et du fret

La passe native finale réussie du script établit **8 scènes, 5 checkpoints d’interaction, 29 comparaisons de pixels identiques à V165 et 7 transitions de disponibilité à caméra immobile**. Les 17 tests ciblés du helper, du confinement et des éléments d’avant-poste passent également.

**Résultat final :** le script actualisé termine avec le code 0 et produit six planches ainsi que le rapport alpha. Leurs empreintes et celle du script figurent dans le JSON. Les images ont été inspectées après cette exécution. Le code du jeu et les tests sont restés gelés.

Une exécution intermédiaire des preuves a été terminée avec le code 137 pendant une suite Node et un build parallèles. Aucune assertion ni erreur de gameplay n’a été rapportée par ce processus. Une pression mémoire est la cause probable, sans diagnostic système définitif ; la passe finale a été effectuée seule, après les builds, et a réussi.

## Contrats vérifiés

| Sujet | Sélection réelle | Ordre de dessin | Ressource indisponible |
| --- | --- | --- | --- |
| Clapet | `run.containment.shutterClosed` choisit `open` ou `closed` | Corps dans la passe du sol ; portée projetée au sol ; libellés lisibles après les acteurs | Ancien export ou secours procédural conservé |
| Fret | Deux emprises existantes de `FREIGHT_STACKS`, uniquement dans les scènes d’avant-poste admissibles | Corps triés avec les acteurs au bord sud, en `[176,576]` et `[432,544]` | Dessin historique maintenu dans le terrain |

Les images ne sont admissibles qu’en caméra trois quarts, avec les identités, états, dimensions et métadonnées attendus. Le helper conserve leur ratio natif et compense une seule fois la compression du terrain. Les objets reçus ne deviennent pas une variante générique de leur sujet.

La même disponibilité du fret gouverne le retrait de l’ancien dessin et l’ajout des deux corps dans la file de profondeur. Le terrain n’en conserve pas une copie sous le volume. Une image en attente, en échec ou une géométrie invalide garde le secours historique. En vue zénithale, les chemins précédents sont conservés.

## Parcours et scènes

La mission Confinement est créée avec sa vraie simulation. Le parcours ouvre le plateau par l’interaction existante, rejoint le clapet par des déplacements normaux, ferme le clapet, attend le piège et récupère le spécimen. Les checkpoints enregistrés sont `ready` au tick 0, `fleeing` avec clapet fermé au tick 82, `trapped` au tick 219 et `secured` au tick 220. Un second parcours laisse le clapet ouvert et confirme `escaped` avec la mort du run au tick 219. Aucun chemin de réouverture n’est inventé.

Les quatre états de capture sont rendus dans la [planche Confinement](environment-props-containment.png). Le corps du clapet est tracé avant chaque acteur ; les libellés de l’équipement sont tracés ensuite avec une matrice verticale non comprimée. La portée d’interaction garde la projection du sol. Le spécimen et les règles de capture sont inchangés.

Les trois scènes de [fret](environment-props-freight.png) utilisent les plans réels d’Extraction, d’Archives et de Patrouille. Deux acteurs Bishop servent de témoins placés sur des cellules réellement praticables : un derrière l’obstacle ouest et un devant. Les traces imposent l’ordre `acteur arrière < fret < acteur avant`, contrôlent les deux ancres et vérifient l’absence des deux anciens dessins de fret. Un déplacement de caméra conserve les deux volumes sans ancien dessin dessous.

La huitième scène utilise la Survie actuelle en quartiers. Aucun nouveau corps de fret ni clapet n’y apparaît et ses pixels sont identiques à la passe historique dans le cas comparé. Voir la [capture quartiers](environment-props-quartiers.png).

## Repli, profondeur et cache

Les sept scènes actives passent chacune par `pending → ready → failed` avec le même objet de cache et sans déplacement de caméra. Le passage à `ready` remplace le secours ; le passage à `failed` retrouve exactement les pixels du premier état `pending`.

Le moteur conserve sa garde existante : la transformation oblique du terrain est dessinée directement, sans bitmap de terrain en cache. Ces sept parcours ne sont donc pas présentés comme des reconstructions de cache. La disponibilité image/null figure tout de même dans la clé de ressources. Les tests ciblés exercent séparément une matrice identité pour vérifier l’invalidation réelle et la réutilisation lors d’un déplacement entier ; les comparaisons zénithales passent par les vraies constructions et lectures du cache.

Les 29 parités comprennent quatre modes pour chacune des sept scènes actives — ressource en attente, en échec, métadonnées invalides et vue zénithale — puis la scène des quartiers exclue. La référence est le commit V165 `4a279841348671de91d5dac0db514aa0b61aa743`. Le script charge la passe `view.mjs` et les modules historiques de confinement et d’avant-poste depuis ce commit. Les autres helpers inchangés restent ceux du dépôt courant ; il ne s’agit pas d’une comparaison du client V165 complet.

Chaque rendu compare la sauvegarde sérialisée avant et après. Les collisions, états de capture et règles de partie restent hors de l’intégration visuelle. Les tests d’interaction contrôlent aussi les aller-retours de sauvegarde.

## Reproduction et portée

```sh
node --test prototype/environment-prop-art-v166.test.mjs prototype/containment.test.mjs prototype/outpost-fixtures.test.mjs
node scripts/render_environment_props_v166.mjs
```

Le second script utilise `@napi-rs/canvas` et écrit les preuves sous `docs/art/v166`. Il extrait la vraie passe de mission de `view.mjs`, en neutralisant explicitement les effets périphériques qui ne concernent pas les props examinés. Les plans et fonctions d’interaction sont réels ; les positions de caméra et les deux acteurs témoins sont préparés pour l’inspection. Ce périmètre ne couvre ni l’équilibrage du combat ni une session de navigateur, tactile ou téléphone.

Les [mesures](prop-placements.json), la [revue visuelle](independent-prop-art-review.md) et les limites de caméra complètent le [rapport exécutable](environment-props-runtime-review.json). La revue indépendante du code et des captures est attribuée à un autre agent dans [runtime-independent-review.json](runtime-independent-review.json).
