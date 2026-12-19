# Comparaison de rendu v1.32 / v1.33

10 décembre 2026. Chromium 156 headless, Cloud, 1 280 × 900 DPR 1, quota CPU 4 cœurs. Aucun autre test ni navigateur lancé pendant la mesure. Deux passages par version et scénario, ordre avant/après puis après/avant ; échauffement 2 s, échantillon 4 s. Vingt mesures avec simulation active et zéro erreur JavaScript/HTTP.

Avant : `dee651456d638f76f4450bcdd52f33e1a2cc3f4c` (v1.32). Après : runtime intégré v1.33, correctif de présentation `3ab3f80`, moteur SHA-256 `1c5322afcf868d68e3546c76e4df2d4151ed963dd20374435b3dd011c3fa972b`. Empreintes source/dist identiques enregistrées pour les deux versions. Même instrumentation et scène de densité ; les nouvelles mécaniques peuvent modifier les interactions. Moyennes arithmétiques des deux FPS par scénario ; temps JS après moyens par image.

| Contacts demandés | Entrée | FPS avant | FPS après | Simulation JS après (ms) | Soumission rendu JS après (ms) |
| --- | --- | --- | --- | --- | --- |
| 100 | fixe | 59.13 | 60.00 | 0.312 | 1.752 |
| 260 | fixe | 57.65 | 57.14 | 0.676 | 3.364 |
| 500 | fixe | 32.16 | 33.09 | 2.094 | 5.622 |
| 1500 | fixe | 10.00 | 9.36 | 19.950 | 15.656 |
| 500 | entrées diagonales alternées | 30.67 | 29.39 | 2.599 | 6.173 |

Le plafond de Survie reste à 260. Les cas 500 et 1 500 sont des surcharges. Les résultats à deux passages montrent des variations, dont une baisse dans les cas 1 500 fixe et 500 en diagonale ; ils ne prouvent ni gain par système ni 60 FPS sur matériel cible. Les entrées diagonales ne garantissent pas un déplacement ininterrompu de caméra. Le banc ne parcourt pas l'ensemble des nouvelles conditions d'alerte, succès ou accès, ni le modèle de horde d'expédition ; leurs contrôles fonctionnels sont suivis séparément.

Le [rapport brut](../../data/render-comparison.v133.json) conserve ticks, contacts réellement présents, FPS/p95/max, temps de simulation/soumission, compteurs de terrain, CDP TaskDuration/ScriptDuration et heap JS. La soumission JS peut différer du coût raster/GPU différé ; le heap JS n'est pas la RAM totale du navigateur. CPU global, RAM totale et GPU : non mesurés. Aucun playtest ni équilibrage humain déduit.

Reproduction : construire les checkouts avec `scripts/build_web.py`, servir leurs dossiers `dist` sur 8767 (avant) et 8765 (après), puis :

```sh
BEFORE_URL=http://127.0.0.1:8767 AFTER_URL=http://127.0.0.1:8765 CHROMIUM_PATH=/usr/bin/chromium node scripts/compare_render.cjs
```
