# Comparaison de rendu v1.30 / v1.31

10 décembre 2026. Mesure réelle Chromium 156 headless, Cloud, 1 280 × 900 DPR 1, quota CPU 4 cœurs. Aucun autre test ni navigateur lancé pendant la mesure. Deux passages par version et scénario, ordre avant/après puis après/avant ; échauffement 2 s et échantillon 4 s. Les vingt mesures avancent réellement la simulation, sans erreur JavaScript/HTTP. Les petits écarts entre deux passages ne prouvent pas un gain par système.

Avant : `a4b5604fd68da1695769275c690c54d2d06efa6e` (v1.30). Après : moteur SHA-256 `24b63d612aeeca2b12dd8f2ee94c85ef7c82380a8758ea7932c5a571e7f3af79`. Même instrumentation et scène de densité ; les nouvelles mécaniques peuvent modifier les interactions. Les FPS ci-dessous sont la moyenne arithmétique des deux passages par version. Les durées JS après sont les moyennes des appels par image.

| Contacts demandés | Entrée | FPS avant | FPS après | Simulation JS après (ms) | Soumission rendu JS après (ms) |
| --- | --- | --- | --- | --- | --- |
| 100 | fixe | 59.75 | 59.26 | 0.372 | 1.993 |
| 260 | fixe | 55.54 | 53.92 | 0.732 | 3.457 |
| 500 | fixe | 30.74 | 33.16 | 1.875 | 5.617 |
| 1500 | fixe | 9.44 | 9.68 | 18.647 | 15.320 |
| 500 | entrées diagonales alternées | 29.58 | 29.75 | 2.230 | 5.918 |

À 260 contacts, la moyenne de 53,92 FPS ne valide pas 60 FPS sur du matériel cible. Le plafond de Survie reste à 260 ; 500 et 1 500 sont des scénarios de surcharge. Les entrées diagonales ne garantissent pas un déplacement ininterrompu de caméra. Le banc de densité ne constitue pas un profil complet d'un build avec cinq évolutions actives.

Le [rapport brut](../../data/render-comparison.v131.json) conserve FPS, p95/max, ticks, contacts effectivement présents, temps de simulation/soumission, compteurs de terrain, CDP TaskDuration/ScriptDuration et heap JS. Les durées JS peuvent différer du coût raster/GPU, différé ; le heap JS n'est pas la RAM totale du navigateur. La consommation CPU globale, la RAM totale et le coût GPU ne sont pas mesurés. Pas de garantie matérielle ni d'équilibrage humain déduits.

Reproduction : construire les deux checkouts avec `scripts/build_web.py`, servir seulement leurs dossiers `dist` sur les ports 8767 (avant) et 8765 (après), puis :

```sh
BEFORE_URL=http://127.0.0.1:8767 AFTER_URL=http://127.0.0.1:8765 CHROMIUM_PATH=/usr/bin/chromium node scripts/compare_render.cjs
```
