# V165 — raccordement réel des coffres et mallettes

Le rendu des deux props utilise les quatre PNG reçus dans la file de profondeur des acteurs. Leur ratio reste intact en caméra trois quarts. La vue du dessus et les secours conservent les pixels V164 dans les cas contrôlés. Les règles de récompense et de soin ne changent pas.

## Sélection liée aux états existants

| Situation réelle | Corps et aperçu |
| --- | --- |
| Coffre présent dans `s.chests` | État fermé. Le cartouche BOSS suit le type existant. |
| `s.state === "upgrade"` et `s.pendingChest` | État ouvert aux coordonnées du choix en cours, si son PNG valide est prêt. L'aperçu non interactif de ce même PNG est visible dans l'en-tête du choix. |
| Annulation du choix | Le coffre fermé revient par le chemin existant ; l'aperçu disparaît. |
| Récompense immédiate ou choix terminé | Aucune carcasse ouverte persistante n'est créée. |
| Mallette sans `site` | Aucun corps au sol. |
| Mallette posée depuis moins de 18 ticks | État fermé. |
| Mallette posée depuis au moins 18 ticks et réserve positive | État ouvert. |
| Réserve épuisée | État fermé, conformément au choix historique de l'image. |
| Reprise de la mallette | Le site disparaît et aucun sprite au sol n'est conservé. |

Le seuil de 18 ticks sélectionne l'image ; il n'ajoute pas une règle de soin. Le traitement historique reste de 4 points de vie au maximum par cycle de 60 ticks, limité par la réserve et la vie manquante. Les conditions de portée, de visibilité, de pose et de reprise sont inchangées.

## Profondeur, géométrie et ressources

`interactive-prop-art-v165.mjs` accepte uniquement les quatre identités exactes et leur état explicite. Il contrôle sujet, catégorie, projection, direction, usage, absence de miroir, dimensions décodées, ancre et bornes alpha avant de dessiner. Une ressource en attente, en erreur ou incohérente conserve le secours historique. Le coffre ouvert n'a pas de faux secours fermé : si le PNG ouvert manque, le monde garde le comportement antérieur et l'aperçu reste caché.

Les corps passent dans la file existante, à leur ordonnée au sol. Le cercle de portée médicale reste projeté sur le terrain. Les éléments de lecture sont dessinés ensuite : BOSS est placé 8 px au-dessus des bornes opaques ; la jauge de 26 × 3 px commence 7 px sous leur bas. Les matrices natives montrent une échelle verticale de 1 pour les corps et ces éléments de lecture, tandis que le sol utilise `sin(35°)`.

Les ancres de chaque état et les largeurs uniformes viennent des contacts de coque mesurés dans `prop-placements.json`. Le contrôle natif retrouve des écarts de contact de ±0,137054832 px pour le coffre et ±0,981285387 px pour la mallette, dans les seuils acceptés. Aucun étirement séparé des axes n'est appliqué.

L'aperçu est un canvas de 192 × 160 pixels affiché à 96 × 80, ou 72 × 60 sous le seuil CSS. Il n'ajoute ni bouton ni état de jeu. Sa mise à jour reste hors de la garde de signature des offres : le PNG peut apparaître à la fin de son chargement, sans modification de `pendingChest` ou des choix. La vue du monde peut être masquée par le panneau opaque du choix ; l'aperçu rend alors l'état ouvert utile et lisible. Ce contrôle Canvas ne prétend pas valider la disposition DOM dans un navigateur.

## Vérification ciblée et preuves reproductibles

La commande `node --test prototype/interactive-prop-art-v165.test.mjs prototype/hangar-art.test.mjs prototype/field-case.test.mjs` a terminé avec **17 tests réussis, aucun échec** : neuf nouveaux contrôles V165 et huit contrôles historiques. Les tests vérifient notamment l'identité des états, les métadonnées invalides, les rectangles de secours, les matrices et l'ordre de profondeur, les transitions réelles, la sérialisation inchangée et l'aperçu retardé ou indisponible. La suite complète est vérifiée séparément par root ; son résultat n'est pas anticipé dans cette note.

La commande `node scripts/render_interactive_props_v165.mjs` reproduit les preuves natives avec `@napi-rs/canvas` et la passe de mission extraite du vrai `view.mjs`. Le rapport JSON enregistre les empreintes des sources, des PNG, les matrices, l'ordre de dessin, les interactions et les limites de fixture.

| Contrôle natif | Résultat |
| --- | ---: |
| Scènes : quatre états dans Extraction, Archives et Survie, graine 7 | 12 |
| Traces d'interaction : mort/drop, choix, annulation/récompense, soin/reprise | 12 |
| Comparaisons exactes avec V164 : attente, erreur, métadonnées invalides, vue du dessus | 48 / 48 |
| Conditions de l'aperçu : chargement, disponibilité, erreur, annulation, autre choix | 5 / 5 |
| Compositions alpha : trois fonds à taille de jeu et ×8 | 6 |
| Paires d'appuis comparées sur les trois missions | 6 / 6 |

Le chargement tardif est aussi vérifié à caméra stationnaire : le corps apparaît une fois prêt, sans déplacement de caméra nécessaire. Le rendu conserve la sérialisation du jeu avant et après chaque scène.

Le point de comparaison est le commit V164 `607a8c64649855f79eeccdd66ef9d6f4439d8c60`. Les modules historiques coffre/mallette et la passe historique sont chargés depuis ce commit. Les autres helpers de scène restent courants et les acteurs témoins sont inchangés : cette preuve compare précisément ce raccordement et ses secours, sans revendiquer une comparaison exhaustive de tout le client historique.

## Inspection visuelle et portée

Les six PNG produits ont été ouverts et inspectés : les trois missions, l'aperçu, les paires d'appuis et la composition alpha. Les objets restent entiers, sans plan de sol importé ni halo visible. Les acteurs arrière et avant croisent correctement leur volume. Les états ouverts restent distincts et les cartouches ne recouvrent pas la silhouette du prop dans les scènes retenues.

La fixture de drop utilise un élite immobile à 1 PV et le vrai chemin de tir, mort et récompense. Les ennemis sont ensuite remplacés par deux copies stables de Bishop pour contrôler la profondeur. Les positions du joueur sont préparées. Le dernier soin utilise aussi une fixture de réserve/progression pour vérifier l'épuisement, après un traitement complet normal. Il ne s'agit pas d'une partie complète à difficulté normale.

Légère différence de caméra entre les deux mallettes, illustrations statiques, contacts estimés en 2D, absence de test navigateur/tactile/téléphone : ces limites restent explicites. Le reviewer qui a produit ces preuves a également implémenté le renderer. Les fonctions de simulation restent inchangées, et les prototypes sont gelés pour la validation complète de root.

## Fichiers

- [Rapport natif structuré](interactive-props-runtime-review.json)
- [Extraction](interactive-props-extract.png), [Archives](interactive-props-salvage.png), [Survie](interactive-props-survival.png)
- [Aperçu du choix](interactive-props-choice-preview.png)
- [Paires d'états et appuis](placement-pairs.png), [mesures des appuis](prop-placements.json)
- [Composition alpha](medical-alpha-native-probe.png), [mesures alpha](medical-alpha-native-probe.json)
- [Revue des images](independent-prop-art-review.md), [revue structurée](independent-prop-art-review.json)
