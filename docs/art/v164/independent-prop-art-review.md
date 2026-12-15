# V164 — Revue indépendante des relais et caisses ORI

Les quatre PNG sont acceptés avec les limites documentées après vérification en scène. Les sources V113 restent la référence de ces créations originales ; aucune équivalence à un accessoire de film n’est revendiquée. Les fichiers générés sont conservés sans retouche.

## Fidélité et états

Le relais conserve son capot boulonné, le CRT à trois traces, le voyant rond et les douze touches en trois colonnes. Son état actif passe au vert. La caisse fermée conserve les deux bandes bleues, deux nervures, quatre renforts et deux loquets. La vue ouverte comporte deux charnières et les deux alvéoles en mousse de la référence. Les petites différences de métal et de silhouette entre états sont visibles ; ce ne sont pas des images identiques hors des parties mobiles ou lumineuses.

## Placement

L’ancre est le centre estimé de l’emprise au sol, à partir de la coque avant et du recul visible du flanc. Ce repère est une estimation 2D. Le relais utilise [630, 1010] sur le canevas de 1254×1254 et une largeur de dessin 45.2189973615 px, soit 41 px utiles dans l’état en veille. La caisse utilise la même échelle dans les deux états : largeur 52.3618843683 px, soit 39 px utiles lorsqu’elle est fermée.

Les contacts de coque avant de la caisse se situent à [250,1189] et [925,1189] fermée, puis [250,1173] et [925,1174] ouverte. L’ancre fermée [625,1040] devient [625,1024.5] pour l’état ouvert. Ce décalage compense le déplacement de 15.5 px source et réaligne les contacts à environ 0.021 px de jeu. La tolérance de preuve est 0.1 px ; la sélection visuelle des contacts reste approximative à quelques pixels source. Les loquets ouverts, qui pendent plus bas, ne servent jamais d’appui.

## Transparence et limites

Les silhouettes sont complètes. L’alpha maximal du bord du canevas vaut 1/255 ; au-delà des enveloppes utiles élargies de 3 px, il ne dépasse pas 1–2/255. Ces traces ne forment pas un halo opaque. Le dessus, la face et un flanc droit restent lisibles. L’angle cible de 35° et le centre d’emprise ne sont pas une calibration 3D. Il s’agit de poses statiques, sans animation du couvercle ni test humain navigateur/mobile.

## Vérification en scène

La vraie passe de rendu de `view.mjs` a produit dix vues sur Extraction, Archives et Patrouille du hangar. Les cinq changements d’état ont été obtenus par `step({interact:true})` ou `interactCache`, puis des positions d’acteurs ont été préparées pour le contrôle de profondeur. Le dessin ne fait avancer aucun tick et ne modifie pas la sauvegarde.

Les volumes restent droits et gardent le ratio de leur PNG. L’ordre acteur arrière → prop → acteur avant est vérifié sur les dix vues. La coque de la caisse garde ses contacts à ±0.0209 px entre les deux états. Le libellé BALISE reste droit, avec un fond se terminant 8 px au-dessus du prop. Il peut néanmoins croiser le torse d’un acteur placé juste derrière le relais dans la scène de stress ; aucun système dynamique d’évitement de texte n’est ajouté.

Vingt comparaisons de pixels sont exactement identiques à V163 : vue du dessus et secours lorsque la nouvelle vue est en attente, en erreur ou invalide. Les trois planches natives ont été inspectées ; les détails de mesure et les empreintes sont dans `interactive-props-runtime-review.json`. Les sept nouveaux tests ciblés et les trois tests historiques de hangar passent.
