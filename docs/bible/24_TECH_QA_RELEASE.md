# 24 — Architecture, performance, QA et release

**Statut :** complété en v1.42 (12 décembre 2026) à partir du code v1.41. Les colonnes « État réel » décrivent ce qui existe dans `prototype/` ; les colonnes « Cible » restent des intentions, non réalisées. Aucun élément n'est certifié par playtest ni par revue visuelle.

Chapitre de rattachement : [04 — Technique](04_TECH.md), qui porte le tableau d'ensemble.

## 1. Architecture

| Sujet | État réel v1.41 | Cible |
| --- | --- | --- |
| Langage et outillage | Modules ES en JavaScript, sans bundler ni types. `scripts/build_web.py` copie le site dans `dist/` | TypeScript et Vite seulement si un spike le justifie |
| Rendu | Canvas 2D | WebGL à évaluer si la densité l'exige |
| Simulation | Deux moteurs : `core.mjs` (contrats de combat, grille de 32 px, 60 pas par seconde) et `world-engine.mjs` (expéditions, en mètres) | Un seul contrat d'entité partagé entre les deux |
| Séparation simulation / rendu | Respectée : les modules de règles n'ont pas d'accès au canvas ; les modules `*-art.mjs` et `*view*.mjs` dessinent | À conserver |
| Données | Registres `data/*.json` contrôlés par les validateurs Python, pas au chargement du jeu | Validation au chargement |
| Sauvegarde | `localStorage`, clé versionnée, restauration contrôlée champ par champ (`save.mjs`) | Export et import d'une sauvegarde |
| Aléa | Simulation à graine (`create(seed, …)`) ; deux parties de même graine doivent donner le même résultat | À conserver |

## 2. Performance

| Sujet | État réel v1.41 | Cible |
| --- | --- | --- |
| Plafonds de population | 260 ennemis en Survie, 110 et 140 selon le contrat ([04](04_TECH.md)) | 500 puis 1 500 agents mesurés |
| Bancs | `scripts/bench_density.mjs`, `bench_render*.cjs`, bancs d'escorte, de secours et de frontière | p50, p95 et p99 de trame publiés par appareil |
| Économies de rendu | Élimination hors champ (`render-bounds.mjs`), cache de terrain plafonné à 3 millions de pixels (`terrain-cache.mjs`), mode « canevas léger » en expédition | Hachage spatial et pooling généralisés |
| Mesure en jeu | Historique de trames en expédition (`expedition-performance.mjs`) | Même mesure en combat |
| Appareils | Aucune mesure sur mobile réel | 60 images par seconde sur PC, 30 sur mobile |

Règle maintenue : une limite de rendu ne modifie jamais une collision.

## 3. QA

- **Tests automatisés** : 131 fichiers `*.test.mjs` (règles, sauvegarde, migrations, parité de rendu).
- **Validateurs** : 57 scripts `validate_*.py` ; la CI GitHub les enchaîne (`.github/workflows/validate-bible.yml`).
- **Ce que la CI ne prouve pas** : le plaisir de jeu, la lisibilité, la fidélité des sprites, les droits, la tenue sur appareil réel.
- **Manquant** : matrice PC / mobile, campagne de playtest consignée, tests d'accessibilité, captures de référence par version.

Toute preuve citée dans la bible porte un commit et, quand elle est visuelle, une capture.

## 4. Release

| Étape | État réel | Cible |
| --- | --- | --- |
| Construction | `python3 scripts/build_web.py` vers `dist/` | Inchangé |
| Aperçus | Déploiement d'aperçu Vercel par PR (`vercel.json`) | Inchangé |
| Publication | Aucune version publique déclarée | Liste de contrôle, journal des changements, retour arrière |
| Statuts | spec, prototype, coded, integrated, tested, visual-approved, released : sept statuts distincts, jamais confondus | Inchangé |

## 5. Tickets

BL-LORE-14 (ce chapitre) ; mesures sur appareil et matrice de test : à ouvrir au [backlog](14_BACKLOG_EXECUTION.md).
