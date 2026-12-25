# V163 — Revue indépendante du runtime

**Aucun défaut bloquant trouvé dans les chemins relus.** Revue en lecture seule de `architecture-art-v163.mjs`, des nouveaux appels de `quartiers-art-v144.mjs`, `quartiers-v144.mjs` et `view.mjs`, ainsi que des contrats de chargement, de sélection de vue et de projection existants. Cette revue n’est pas une exécution de tests ; les empreintes des fichiers relus figurent dans le JSON.

## Sélection, portes et secours

`facadesDuPlan` sélectionne les cases de mur du plan dont le voisin sud est au sol (bit4), uniquement pour les grammaires coque et Engineer. Les autres normales et les coins ayant seulement un voisin diagonal restent historiques. À chaque frame, `dessinerFacadesArt` recontrôle la grille actuelle : une case devenue sol n’a plus de façade et un voisin sud fermé ne déclenche pas la face. Le bloc du siège pilote déjà illustré est exclu.

Les entrées architecturales exigent `projectionDefault:false` et leur usage dédié. L’index générique de projections les ignore, ce qui empêche leur réutilisation comme variante générique tournée ou miroir. Le mur procédural reste peint en dessous. Le chargement incomplet ou l’erreur d’image fait simplement disparaître la face élevée ; les contrôles sont rejoués à chaque frame, y compris si le cache du terrain et la caméra ne bougent pas.

## Hauteur, profondeur et lisibilité

Le clip est limité à la largeur de baie de 32 px et à la zone au-dessus de l’appui. Il ne rabote pas l’élévation à une hauteur de 32 px. La compensation verticale du sprite utilise le même facteur de projection que le calcul de visibilité. Les façades rejoignent la file des acteurs à `(y+1)*32`, puis le tri en trois quarts les ordonne avec les acteurs. À profondeur égale, l’ordre conservé met les acteurs ultérieurs au-dessus de la face.

Le fondu de lisibilité passe à 0.32 quand le joueur est derrière la paroi et chevauche ses bounds projetés. Le repère bas de collision reste visible. Ce mécanisme est destiné au joueur ; cette revue ne l’interprète pas comme un fondu global de tous les acteurs. La lecture native des scènes et des raccords est déjà en cours chez le propriétaire runtime et reste la preuve visuelle complémentaire.

Le cache des faces est hors de la simulation. Les chemins relus ne modifient ni RNG, ni grille, ni collisions, ni sauvegardes. Aucun test supplémentaire redondant n’est demandé : les vérifications ciblées et les rendus natifs déjà prévus couvrent les risques concrets restants.
