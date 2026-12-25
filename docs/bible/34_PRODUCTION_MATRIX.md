# 34 — Matrice de production et jalons

**Statut :** complété en v1.42 (12 décembre 2026) à partir du code v1.41. Les colonnes « État réel » décrivent ce qui existe dans `prototype/` ; les colonnes « Cible » restent des intentions, non réalisées. Aucun élément n'est certifié par playtest ni par revue visuelle.

Chapitres de rattachement : [05 — Feuille de route](05_ROADMAP.md) et [14 — Backlog](14_BACKLOG_EXECUTION.md).

## 1. Jalons d'origine et état réel

Les jalons P0 à P3 datent de la bible v0.4. Le prototype ne les a pas suivis dans l'ordre : il a livré du contenu de P1 et de P2 avant de valider P0 par playtest.

| Jalon | Contenu prévu | État réel v1.41 |
| --- | --- | --- |
| P0 | Tranche jouable de six minutes : un Marine, M41A, mini-boss, salles reliées, XP, radar, extraction, sauvegarde, HUD, QA | **Codé et testé automatiquement.** Non validé par playtest ni par revue visuelle |
| P1 | Partie de 25 minutes, builds, plusieurs héros, événements, modules, premier chapitre | **Codé** : Survie de 30 minutes, 17 héros et classes, évolutions, directives, Survies de film |
| P2 | Compagnons, véhicules scénarisés, éditeur, chapitres supplémentaires | **Codé en partie** : escouade, véhicules, neuf mondes d'expédition, campagne de Hadley. Pas d'éditeur |
| P3 | Coopération, contenus de joueurs, modes avancés, extension originale | Non commencé |

## 2. Ordre de travail retenu en v1.42

Il découle des décisions du propriétaire ([175 §7](175_AUDIT_LORE_CONCEPT_V141.md)).

| Ordre | Travail | Tickets |
| --- | --- | --- |
| 1 | Cadres affichés et corrections de lore sans risque : libellés, sources, noms | BL-LORE-01 à 10 |
| 2 | Campagne de rang 1 : horde, XP, montée de niveau, réglage de mort | BL-LORE-18 |
| 3 | Fin de campagne : terminal sous condition, sort du matériel, bilans | BL-LORE-15 |
| 4 | Bishop à la sentinelle ; héros par défaut selon le contexte | BL-LORE-17, BL-LORE-05 |
| 5 | Cadre « après » : Survie, seconde campagne, expéditions | BL-LORE-16 |
| 6 | Playtest humain et revue visuelle de la tranche P0 | À ouvrir |

Cet ordre est une proposition de la bible. Le propriétaire peut le changer.

## 3. Règles de suivi

- Chaque ticket porte un propriétaire, ses dépendances, un critère d'acceptation, une preuve et un état.
- Cinq colonnes séparées, jamais fondues en un pourcentage global : spécification, code, assets, intégration, validation.
- Un registre est un contrat, pas un asset. Un identifiant candidat n'est pas une identité certifiée.
- Avant toute publication : droits, source, intégration, tests et revue visuelle contrôlés pour chaque élément.

## 4. État par colonne (v1.41)

| Colonne | État |
| --- | --- |
| Spécification | Large ; bible de 180 chapitres, dont les ébauches complétées en v1.42 |
| Code | Large ; environ 300 fichiers dans `prototype/` |
| Assets | Partiels ; une part importante est dessinée par code |
| Intégration | Faite pour ce qui est codé |
| Validation | Automatique seulement. Aucun playtest consigné, aucune revue visuelle, droits non contrôlés |
