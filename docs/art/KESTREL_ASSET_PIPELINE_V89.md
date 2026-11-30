# Cahier d'exécution graphique KESTREL-9 v0.89

Ce cahier complète la [bible 119](../bible/119_KESTREL_ART_PRODUCTION.md). Son [JSON de production](../../data/kestrel-sprite-production-v89.json) est une copie intacte du dépôt central `alien_base`.

## Éléments à vérifier pour chaque cible

La **fiche d'identité** lie le `gameEntityId` au concept anatomique v80 ou v83. Le gabarit est adapté au jeu original top-down 3/4. Ne pas prendre les modèles de *Aliens: Infestation*, *AVP* Capcom ou des figurines Kenner comme substituts visuels de ces 20 rôles de création.

La **fiche d'animation** doit expliciter la direction, la locomotion et le télégraphe, l'attaque et sa récupération, le dommage et la mort. Les états de la liste de production constituent une **base de couverture** ; chaque état a besoin d'une décision sur la durée, le nombre de frames, l'interpolation, les calques applicables et les hitboxes.

La **fiche de séparation** traite notamment le corps, la queue, les bras, les glandes, l'acide, la résine, les poussières, les éclaboussures, le projectile et les ombres. Un élément listé par défaut n'est pas forcément nécessaire à chaque frame. Les frames finales devront être exportées individuellement sur transparence, pas intégrées dans un contact sheet.

## Rôles prioritaires reliés aux prototypes codés

| Rôle | Besoin visuel de priorité haute |
| --- | --- |
| `ori_pressure_hunter` | Anticipation de charge 30 ticks, silhouette basse, trajectoire de collision, impact de mur |
| `ori_hive_sentinel` | Posture défensive face aux œufs, signal aux alliés, tête et avant-bras déplaçables |
| `ori_resin_worker` | Glandes dorsales, pose de résine, texture de ralentissement indépendante |
| `ori_acid_ambusher` | Sac thoracique gonflé, projectile acide et flaque distincte, rupture par blessure |
| `ori_brine_runner` | Course sur sol humide, splash de mouvement, transition vers sol sec |
| `ori_slag_bulwark` | Blindage frontal, articulations arrière, projectile de débris non acide |
| `ori_coolant_stalker` | Dissimulation dans vapeur, ligne de vue, bond réel et effet de condensation |
| `ori_chamber_guardian` | Interception devant l'œuf, balayage de queue, collier protecteur |

Les douze autres rôles ont aussi une fiche complète dans le manifeste. La priorité sera à la **cohérence de silhouette et au fonctionnement dans le prototype**, non à l'ajout de nouvelles castes sans référence.

## Neuf familles de décor à produire séparément

- Eau et canal de bassin ; vapeur et refroidisseurs ; zones de chaleur et poussières ; conteneurs et caches d'ombre.
- Grilles de ventilation ; trous de tunnel et terre projetée ; échafaudages ; rails de plafond ; trappe de maintenance et pression.

Les **20 emplacements de gameplay existent**, mais leurs textures et sprites finaux n'ont pas été livrés. Les éléments avec collision utilisent les dimensions du moteur, pas le contour approximatif d'une image décorative.

## Règles d'acceptation d'un fichier

Un fichier ne passe de `MISSING` à `APPROVED` qu'après : chemin effectivement présent, image transparente inspectée, rôle/orientation/état/partie/numéro de frame identifiés, comparaison au concept validé, absence d'éléments d'un autre média non autorisés, revue des droits et vérification de lisibilité dans le jeu.

**Zéro acceptation automatique à partir de la seule présence d'un prompt ou d'une ligne de CSV.**
