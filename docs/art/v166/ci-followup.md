# V166 — Correctif après la première CI

Le [premier run GitHub #391](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49301306789), sur le commit `45655125b8a5187c97156116009bc8179676c731`, s’est terminé avec 130 étapes réussies, une échouée et 24 ignorées. La simulation, le build web et l’export hors ligne avaient réussi ; le validateur historique des quartiers a ensuite signalé huit lignes de crochets dans `view.mjs`, pour un budget de sept.

## Correction

La sélection du fret relisait `!s.quartiers` alors que le renderer venait de calculer `ancienPlan = !s.quartiers`. Elle réutilise maintenant ce booléen local. Les autres exclusions, l’ordre du rendu, les interactions et les secours restent identiques. Une seule ligne du jeu change ; le validateur et son budget ne changent pas.

La [relecture indépendante](ci-fix-independent-review.json) confirme la portée du diff et l’absence de modification intermédiaire du champ. Les 69 autres fichiers de la publication initiale restent identiques octet pour octet.

## Vérification des sources corrigées

| Contrôle | Résultat |
| --- | --- |
| Validateur historique des quartiers | 1 000 graines valides, zéro plan de repli |
| Tests ciblés du fret et du confinement | 17/17 |
| Validateur V166 | Réussi, trois PNG et historique inchangés |
| Preuve native | Huit scènes, cinq checkpoints, 29 parités historiques, sept transitions |
| Comparaison avant/après le correctif | Six planches PNG et le JSON alpha identiques octet pour octet |
| Packaging corrigé | Un build web et six pages autonomes complètes |
| Fichiers empaquetés | 12 comparaisons SHA de PNG, dix modules web et deux sources d’interface |
| Navigation | 302 destinations, dont 297 historiques et cinq liens V166 |

Les [contrôles ciblés](targeted-validation-after-ci-fix.json), la [preuve native](environment-props-runtime-review-after-ci-fix.json), la [comparaison avec la publication initiale](native-comparison-after-ci-fix.json), les [builds corrigés](build-validation-after-ci-fix.json) et la [navigation](navigation-bundled-after-ci-fix.json) sont conservés séparément des reçus initiaux.

Le sixième export autonome a été interrompu par `SIGKILL` après cinq exports complets. Son [reçu](build-interrupted-after-ci-fix.json) reste conservé. Pour reprendre uniquement Expéditions avec moins de mémoire temporaire, les cinq fichiers terminés ont été compressés et vérifiés, puis restaurés à l’identique. Les six pages complètes existaient lors des vérifications finales. Aucun sprite original ni fichier source n’a été supprimé.

Le [suivi consolidé](ci-followup.json) distingue les deux empreintes du prototype. Le rapport initial des 1 951 tests reste une preuve des sources initiales ; la reprise locale après correction porte sur les 17 tests ciblés et le validateur qui avait échoué. Le workflow hébergé du nouveau commit exécutera de nouveau sa suite complète. Ce document ne préjuge pas de son résultat.

La couverture native, les limites artistiques, les états statiques et l’absence de partie vérifiée sur navigateur ou téléphone restent ceux du lot V166. La publication corrective ne change aucun PNG et ne constitue pas un déploiement du site public.
