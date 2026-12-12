# 32 — Éditeur et outils de contenu

**Statut :** complété en v1.42 (12 décembre 2026) à partir du code v1.41. Les colonnes « État réel » décrivent ce qui existe dans `prototype/` ; les colonnes « Cible » restent des intentions, non réalisées. Aucun élément n'est certifié par playtest ni par revue visuelle.

Chapitre de rattachement : [04 — Technique](04_TECH.md).

## 1. Ce qui existe

Il n'y a **pas d'éditeur**. Le contenu s'écrit à la main dans les modules et les registres. Les outils présents sont des visionneuses et des scripts.

| Outil | Rôle | Fichier |
| --- | --- | --- |
| Galeries | Voir le Marine, le guerrier et les créatures hors partie | `galerie-*.html` |
| Visionneuse de véhicule | Inspecter le M577 | `m577-viewer.mjs` |
| Bancs | Mesurer densité et rendu | `scripts/bench_*.mjs`, `*.cjs` |
| Contrôles de rendu | Comparer deux rendus ou deux géométries | `scripts/check_*`, `compare_*` |
| Validateurs | Contrôler registres, liens et identifiants | `scripts/validate_*.py` |
| Construction | Assembler le site | `scripts/build_web.py` |

## 2. Éditeur interne visé

Priorité basse : après la boucle de rang 1 ([00](00_VISION.md)).

- Catalogue d'entités et de modules.
- Canevas de salle à calques : sol, murs, props, navigation, lumière.
- Attaches entre modules, volumes, ancres verrouillées.
- Aperçu par graine, graphe de mission, simulateur de vagues.
- Import et export JSON versionnés, validation avant export, annulation, différences lisibles.

Règle de lieu : un bloc issu d'un film verrouille sa géométrie et ses issues. Le déverrouiller crée une **variante originale** nommée, qui n'écrase jamais la référence ([06](06_CANON.md)).

## 3. Inspecteurs visés

- Sprites : pivots, images, attaches, alpha, échelle.
- Audio : bus, boucles, priorités.
- QA : rejeu par graine, carte de chaleur, surcouche de navigation, journal d'événements, capture d'état, export de rapport.

## 4. Contenus de joueurs

Hors périmètre avant une version publique. Si le sujet s'ouvre :

- Paquets de données déclaratifs seulement, sans code exécutable.
- Limites de taille et de chemins, contrôle des identifiants et des dépendances.
- Aucune ressource protégée redistribuée ; le jeu ne fournit pas d'outil d'extraction.

## 5. Tests attendus

Import invalide refusé avec un message clair, collision d'identifiants, retour arrière, migration d'une ancienne version.
