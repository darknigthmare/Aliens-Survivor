# Registres de contenu

Les JSON de ce dossier sont des **brouillons de données éditoriales**, non une base d'assets réalisés.

- `characters.json` : personnages, provenance et phase de production.
- `weapons.json` : armes et évolutions spéculatives.
- `stages.json` : lieux, continuités et objectifs.

Règles : IDs uniques snake_case, source/continuity, production_status=planned par défaut, gameplay_status=spec_only, aucun chemin vers sprite inexistant. Lorsqu'un asset existe, conserver son ID et renseigner ses versions et sa validation. Les champs de calcul seront normalisés après le premier vertical slice.
