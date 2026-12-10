# Comparaison de rendu v1.31 / v1.32

10 décembre 2026. Chromium 156 headless, Cloud, 1 280 × 900 DPR 1, quota CPU 4 cœurs. Aucun autre test ni navigateur lancé pendant la mesure. Deux passages par version et scénario, ordre avant/après puis après/avant ; échauffement 2 s, échantillon 4 s. Vingt mesures avec simulation active et zéro erreur JavaScript/HTTP. Les écarts sur deux passages ne prouvent pas un gain par système.

Avant : `f9034ce1474bf300d9d4e30ecaadf8d3bfcb4c14` (v1.31). Après : moteur SHA-256 `b9841584e9e2e9d85c2b5b66fd919181e9f3fd30675af6f3d94fb26d3ca27a81`. Même instrumentation et scène de densité ; les nouvelles mécaniques peuvent modifier les interactions. Moyennes arithmétiques des deux FPS par scénario ; temps JS après moyens par image.

| Contacts demandés | Entrée | FPS avant | FPS après | Simulation JS après (ms) | Soumission rendu JS après (ms) |
| --- | --- | --- | --- | --- | --- |
| 100 | fixe | 58.77 | 59.51 | 0.297 | 1.718 |
| 260 | fixe | 54.77 | 57.26 | 0.701 | 3.290 |
| 500 | fixe | 34.27 | 34.39 | 1.885 | 5.317 |
| 1500 | fixe | 10.38 | 10.26 | 17.643 | 13.901 |
| 500 | entrées diagonales alternées | 30.49 | 32.11 | 1.997 | 5.593 |

Le plafond de Survie reste à 260. Les cas 500 et 1 500 sont des surcharges. Aucun 60 FPS matériel cible n'est validé. Les entrées diagonales ne garantissent pas un déplacement ininterrompu de caméra. Le banc ne mesure pas tous les chemins des nouveaux protocoles actifs ni la horde du modèle d'expédition ; leurs fixtures de gameplay et de vrai rendu sont documentées séparément.

Le [rapport brut](../../data/render-comparison.v132.json) conserve ticks, contacts réellement présents, FPS/p95/max, temps de simulation/soumission, compteurs de terrain, CDP TaskDuration/ScriptDuration et heap JS. La soumission JS peut différer du coût raster/GPU différé ; le heap JS n'est pas la RAM totale du navigateur. CPU global, RAM totale et GPU : non mesurés. Aucun playtest ni équilibrage humain déduit.

Reproduction : construire les checkouts avec `scripts/build_web.py`, servir leurs dossiers `dist` sur 8767 (avant) et 8765 (après), puis :

```sh
BEFORE_URL=http://127.0.0.1:8767 AFTER_URL=http://127.0.0.1:8765 CHROMIUM_PATH=/usr/bin/chromium node scripts/compare_render.cjs
```
