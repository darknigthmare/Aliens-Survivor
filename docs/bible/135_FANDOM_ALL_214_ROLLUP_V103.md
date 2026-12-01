# 135 — Matrice globale v1.03 : 214 pistes Fandom sans doublons

**30 novembre 2026.** La [matrice source consolidée](../../data/franchise/references/fandom-214-evidence-rollup-v103.json) rassemble les identités de la v0.92 et les investigations v0.96–v1.02 en **une ligne par candidat historique**, sans ajouter de nouveaux ennemis, images ou castes. Le fichier est recopié depuis `alien_base` (SHA Git `f9428a22d6ff6cdb19ffc5e06802a40a9c028603`), utilisable hors ligne par le jeu public.

## Répartition finale des 214 pistes choisies

| Couche | Fiches | Niveau de preuve |
| --- | ---: | --- |
| v0.96 — 11 P0 | 11 | Sujet, édition, parties mobiles, source encore à certifier en vue 1:1 |
| v0.97 — 26 P1 | 26 | Boss arcade, manuel *Extinction*, jouets, armes et sources propres |
| v0.98 — P2 source ciblée | 21 | Pages propres au sujet, non certification de frame |
| v0.98 — P2 noms du RPG | 11 | Table des matières, sans preuve de sculpture |
| v0.99 — P2 nouveaux médias | 25 | Œuvres et sujets identifiés, parfois source communautaire |
| v1.00 — P2 source de sujet | 11 | Comics, romans, jeux et substances |
| v1.01 — P2 source de sujet | 34 | Articles, références et nomenclature par support |
| v1.02 — P2 derniers noms rattachés | 26 | Œuvres et gammes attribuées, 26 vues exactes toujours manquantes |
| P3 — déjà présent, alias ou non-duplicable | 49 | Ne **pas** ajouter de nouvelle caste par simple nom |
| **Total sélectionné** | **214** | **0** sprite / vue 1:1 certifiée |

Ces **214 noms viennent d'une sélection de la Xenopedia** : le chiffre ne signifie **ni 214 espèces uniques ni l'inventaire exhaustif de tous les médias Alien**. La base historique conserve par ailleurs ses **652 noms** et l'ensemble des recherches déjà accumulées ; les nouvelles fiches servent d'index documentaire et de file d'attente artistique.

### Ce que cela change dans la production

- **128 P2** disposent d'une attribution d'œuvre ou de piste documentaire (pas nécessairement des images suffisantes).
- Les **49 P3** sont protégés contre le double comptage et la création artificielle de nouvelles castes.
- Les **1 284 étapes QA historiques** (214 × 6) sont conservées et exportées comme **références**, pas ajoutées une seconde fois.
- Les notions **individu, race hôte, mécanique biologique, forme mutée, skin multijoueur, figurine, script coupé, personnage de crossover, accessoire, véhicule** sont séparées avant leur intégration à la bible du jeu.
- Chaque asset doit encore obtenir des images ou descriptions légitimes du support précis, un découpage des éléments animables, les droits et un vrai test de gameplay avant statut `implemented`.

Le validateur `python3 scripts/validate_fandom_rollup_v103.py` contrôle les IDs, les 9 niveaux de preuves et le SHA du référentiel ; l'exporteur `python3 scripts/export_fandom_rollup_v103.py --csv` fournit **214 lignes pour revue**, sans les confondre avec 214 PNG.

**Toujours 0 sprite final certifié, 0 boss réellement ajouté au prototype par cet audit, 0 caste nouvelle officiellement établie, 0 droits de redistribution accordés.**
