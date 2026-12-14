# V160 — Revue du rendu et des accès

Revue du 14 décembre 2026, sur la base `b93dbd9f7e49abf146c93a63105d04ebdcce7fdd`. Cette revue accompagne la [preuve native des nouveaux exports](creature-runtime.json), la [planche correspondante](creature-runtime.png), l’[audit courant](runtime-audit-current.json) et le [contrôle de navigation assemblée](navigation-bundled.json).

## Résultat contrôlé

Quatre PNG originaux sont conservés sans retouche raster : trois exports sélectionnables par le rendu du jeu et un export d’inspection. Le Rhino NECA 2020 ambre possède une vue de dessus et une vue trois quarts est. L’agent d’administration coloniale existant possède désormais une vue trois quarts est. Le Panther NECA 2022 possède seulement une vue de dessus d’inspection ; il n’appartient pas au roster de combat et n’expose aucun accès à une mission. Son autre projection a été refusée après deux demandes lancées concurremment ; cette exportation partielle n’a pas été activée en jeu.

Le [manifeste](../../../data/individual-sprites-v160.json) fournit les dimensions, empreintes SHA256, tentatives sélectionnées, ancres et références de chaque export. Les pixels décodés de la preuve native correspondent à ces mêmes empreintes. L’activation `art_ready` du Rhino signifie que les deux projections statiques requises sont disponibles. Son statut visuel reste `GENERATED_REVIEW_PENDING`, son gameplay `ADAPTED_GAMEPLAY` et sa qualification de production `false`.

## Géométrie aux rayons du jeu

La planche native appelle réellement `drawFranchiseEnemy`, avec le rayon du roster, la projection du contexte et un état de sauvegarde valide préparé. Le zoom de comparaison vaut ×4. Le trait vert représente le rayon de collision, le repère jaune le pivot ; la silhouette opaque n’est pas assimilée à la hitbox.

| Export | Rayon de combat | Largeur du canvas en unités locales | Hauteur opaque alpha ≥32 | Ancre normalisée |
| --- | ---: | ---: | ---: | --- |
| Agent colonial, trois quarts est | 10 | 60,9951 | 62,9282 | `[0.5, 0.9345864018950407]` |
| Rhino, dessus | 15 | 102 | 41,9154 | `[0.52, 0.5]` |
| Rhino, trois quarts est | 15 | 112,0831 | 88,0995 | `[0.47, 0.91]` |
| Panther, dessus d’inspection | Aucun | 64, à l’échelle de galerie | 22,1079 | `[0.5, 0.5]` |

La hauteur opaque de l’agent est normalisée sur celle du soldat Auriga est existant. Le calcul conserve également le rapport entre le sommet de la silhouette et le pivot des pieds. Le Rhino trois quarts utilise 1,4 fois cette hauteur affichée, à son vrai rayon 15. Il s’agit d’un choix local de lisibilité ; aucune taille biologique n’est déduite des dimensions d’une figurine.

La planche a été relue visuellement : les PNG complets restent dans les panneaux, les rapports largeur/hauteur sont conservés, le pivot de l’agent se trouve entre les deux bottes décalées, et celui du Rhino se trouve sous la zone d’appui avant. Les matrices mesurées gardent les sprites obliques droits malgré la compression du sol. L’erreur maximale de pivot des nouveaux sujets jouables est inférieure à 0,001 pixel dans cette preuve. La forme complète, les bras ou la queue peuvent dépasser le disque de collision ; la géométrie physique n’a pas été élargie pour épouser les pixels.

Le [contrôle de galerie](gallery-dom-checks.json) utilise le vrai module de galerie, un DOM préparé et les PNG décodés dans un Canvas natif. Huit cas ont été exécutés, soit quatre exports aux largeurs 620 et 350 pixels. La [planche étroite](gallery-oblique-narrow.png) a été relue : aucun sujet n’est coupé. La galerie calcule une largeur d’inspection à partir de `widthFactor × 10`, sans connaître le rayon réel de chaque ennemi. Le Rhino y paraît donc plus petit relativement à l’agent que dans la planche runtime. Ce cadrage d’inspection ne constitue pas une comparaison des tailles en combat.

## Sélection, chargement et direction

Les trois nouveaux exports jouables ont été tracés depuis la texture réellement dessinée, y compris lorsque le cache de rendu intermédiaire est utilisé. Ils n’introduisent aucun champ dans les ennemis, le RNG ou les sauvegardes. Une image sélectionnée mais non décodée laisse le corps tactique visible. Les tests ciblés couvrent aussi le callback d’erreur du chargeur. L’export d’inspection ne construit pas d’état de jeu : sa ressource est affichée directement par le mécanisme de galerie.

Les deux vues trois quarts sont des poses est statiques, marquées sans miroir autorisé. Une direction ouest sans dessin dédié demande le fallback tactique, même lorsque l’image est est déjà prête. La vue de dessus du Rhino peut tourner dans le plan du sol. Ces contrôles ne prouvent ni huit directions, ni cycle d’animation complet, ni caméra précisément calibrée à un angle donné.

## Apparitions et sauvegardes

Le Rhino est ajouté uniquement à la simulation Archives, à partir de 300 secondes, dans l’intervalle précédemment libre `[0.40, 0.42)`. La chaîne de sélection consomme les deux tirages Archives déjà existants ; les anciens intervalles sont conservés. Le profil de combat réutilise les valeurs locales du Newborn pour l’archétype `brute` : 160 PV, rayon 15, vitesse 50, dégâts 16 et XP 12. Cette équivalence de réglages n’affirme aucune équivalence canonique entre les organismes.

Le comportement testé comprend la poursuite, les dégâts et le recul au contact, la flaque acide générique, puis une reprise déterministe de la sauvegarde. Lors de l’approche, le premier impact peut se produire dans la branche de contact générique située après la décision d’archétype ; le contact suivant, après son délai, exerce bien le recul de la branche `brute`. Aucune attaque spécifique de charge ou propriété officielle de la figurine n’a été ajoutée.

Les autres missions refusent le Rhino comme ennemi direct, comme apparence d’élite et comme identité présente dans les statistiques d’élimination d’une sauvegarde. Les skins historiques des élites de film restent rechargeables. Hadley conserve son moteur de contacts propre ; une identité Rhino ou Panther injectée dans une sauvegarde de sa horde est refusée. Le vrai directeur Archives a atteint le Rhino dans les deux caméras avec des états d’ennemis et un RNG identiques.

L’agent colonial conserve ses réglages et son accès aux escouades de faction des Archives après **45 secondes**. La nouvelle image n’a pas déplacé cet accès à cinq minutes. Les objets des preuves natives sont préparés directement pour observer le rendu ; ils ne prétendent pas démontrer une apparition naturelle immédiate à leur tick de préparation.

## Trois rendus hérités, comptés séparément

La [preuve des rendus hérités](legacy-film-renderers.json) et sa [planche](legacy-film-renderers.png) concernent trois identités qui possédaient déjà un renderer film indépendant. Leur entrée dans le catalogue individuel reste `displayOnly:true`, `projection:high-oblique`, `runtimeUse:authored_film_renderer`. Le sélecteur individuel ne les dessine pas ; le chemin `drawFranchiseEnemy → drawUpright → drawFilmCreature` utilise leurs PNG préexistants.

| Identité | PNG historiques | Accès survival vérifié dans les données actuelles | Rayon / largeur du renderer | Plafond partagé de la mission |
| --- | --- | --- | --- | --- |
| Runner | `xeno_runner/alien3_1992/{alert,stalk_a,passing,stalk_b}.png` | Fiorina dès 0 s ; Archives après 45 s | 10 / 70 | Fiorina 260 ; Archives 180 |
| Protomorphe | `xeno_protomorph/covenant_2017/{alert,stalk_a,passing,stalk_b}.png` | Planète 4 après 600 s ; Archives après 45 s | 12 / 84 | Planète 4 260 ; Archives 180 |
| Isolation | `xeno_stompy/isolation_2014/{alert,stalk_a,passing,stalk_b}.png` | Archives après 45 s | 12 / 84 | Archives 180 |

Ces plafonds portent sur tous les ennemis de la mission, et non sur une espèce ou sur le nombre de textures visibles. Le rendu survival applique le culling de l’écran, sauf désactivation explicite par le paramètre de page. Le renderer film n’ajoute pas de quota par espèce.

Les douze PNG ont été décodés et leurs empreintes vérifiées. Douze cas natifs couvrent les trois sujets, deux projections et deux directions. Le renderer hérité utilise la même pose latérale dressée en vue de dessus et en vue trois quarts ; l’ouest est le miroir horizontal de l’est. Il ne s’agit pas de deux directions dessinées. Douze échantillons de déplacement préparés exercent également les séquences réelles :

- Runner : `stalk_a, passing, stalk_b, passing`, cycle encore provisoire en revue de contacts.
- Protomorphe et Isolation : `alert, passing, stalk_a, passing` ; `stalk_b` reste exclu du cycle automatique.

Une phase non décodée retombe sur `alert`, et une image `alert` non décodée retombe sur le corps tactique. Les sauvegardes sont inchangées après chaque dessin. Le mode effets réduits force `alert` ; un retour du temps, une interruption de plus de douze ticks, un changement d’unité ou une téléportation réinitialisent la phase cosmétique. Ces derniers contrats sont lus dans le module existant, sans ajouter un nouveau test de simulation dans cette passe.

À largeur de canvas 84 et rayon 12 égaux, l’empreinte alpha du Protomorphe mesure environ 64,531 unités de haut, celle d’Isolation 41,125. La différence d’occupation du PNG explique leur différence de taille visible dans la planche. Elle est documentée comme propriété héritée, sans appliquer une correction présentée comme une stature canonique.

Le même module film est aussi appelé pour les contacts `warrior` de `fury161`, `planet4` et `sevastopol`, avec des largeurs locales de monde de 4,1, 3,7 et 5. Ce chemin a été lu dans le code ; il ne fait pas partie des douze cas natifs survival. Les unités monde ne doivent pas être confondues avec `rayon × 7` ni avec une mesure biologique de référence.

## Comptage et navigation

L’audit courant conserve strictement les 211 anciennes fiches, leurs conditions, leurs notes et leurs routes. Le total passe à **215 entrées**, **202 chemins PNG uniques**, **170 sujets de catalogue** et **780 PNG sous assets**. Parmi les quatre nouveaux fichiers, trois servent au rendu conditionnel du jeu et un à l’inspection.

Le dénominateur de couverture individuelle est le roster survival de **94 identités**. **35** possèdent une vue trois quarts individuelle non `displayOnly`, et **59** n’en possèdent pas. Ces 59 incluent les trois renderers film déjà présents. Leur union avec les 35 identités du catalogue donne **38 identités sur 94 couvertes conditionnellement par ces deux mécanismes audités**. Les 56 autres ne sont pas déclarées « sans visuel » : elles peuvent utiliser des formes tactiques, procédurales ou d’autres rendus. Les rapports historiques et leur comptage 33/93 ne sont pas réécrits.

Le véritable fichier autonome `Aliens-Survivor-Individuels.html` produit pour V160 a été exécuté dans le banc de modules VM, avec ses modules embarqués. Les six destinations autonomes existent. Le contrôle a parcouru **252 destinations**, dont les **249 destinations historiques inchangées** et trois nouvelles. Le Panther garde ses liens supprimés et ses contrôles de mission désactivés. Quatre profils vérifient les accès bloqués, débloqués après deux victoires distinctes et hérités. Aucune progression n’est écrite par la galerie.

## Contrôles réellement exécutés

- `node --test prototype/contenu-v160.test.mjs prototype/individual-sprites-v160.test.mjs` : **11 tests réussis, aucun échec** dans l’exécution finale.
- `node scripts/render_art_v160.mjs` : preuve des quatre nouveaux exports, dont un d’inspection, et des douze cas hérités réussie.
- `node scripts/check_projection_gallery_v160.mjs` : huit cas à deux largeurs et deux allers-retours de projection réussis.
- `node scripts/audit_individual_runtime_v160.mjs` : inventaire, hashes, dénominateurs et conservation historique réussis.
- `node --experimental-vm-modules scripts/check_bundled_navigation_v160.mjs --build-dir /workspace/scratch/ca3dacbe40a1/v160/builds` : 252 destinations et quatre profils réussis.

La preuve concerne le code exécuté, les textures sélectionnées, les transformations et les états de jeu décrits. Elle ne constitue pas un playtest navigateur ou téléphone, une mesure de performance, un équilibrage avec des joueurs, une validation définitive d’anatomie ou une certification visuelle 1:1. L’échec de chargement natif est représenté par une image non décodée ; aucun échec réseau réel n’est revendiqué.
