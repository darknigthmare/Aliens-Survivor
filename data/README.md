# Registres de contenu

Les JSON de ce dossier sont des **brouillons de données éditoriales**, non une base d'assets réalisés.

- `characters.json` : personnages, provenance et phase de production.
- `weapons.json` : armes et évolutions spéculatives.
- `stages.json` : lieux, continuités et objectifs.
- `enemies.json` : 12 fiches d'ennemis par œuvre, comportement et source.
- `bosses.json` : 8 rencontres de boss film/extension (toutes théoriques).
- `skills.json` : 24 passifs, 11 capacités de personnages et 12 évolutions de gameplay.
- `wave-director.v1.json` : 6 phases de vagues et slice 6 min comme hypothèses de test.
- `original-expansion.json` : extension KESTREL-9 originale, 10 héros / 20 stages / 20 ennemis / 20 boss.
- `alien-base-links.v1.json` : snapshot public minimal des 19 liens d'identité vers Alien_base, sans token/asset privé.
- `art-backlog.v1.json` : 125 exigences d'art, **toutes manquantes et non certifiées**.

Règles : IDs uniques snake_case, source/continuity, production_status=planned par défaut, gameplay_status=spec_only, aucun chemin vers sprite inexistant. Lorsqu'un asset existe, conserver son ID et renseigner ses versions et sa validation. Les champs de calcul seront normalisés après le premier vertical slice.

Contrôler le tout avec `python3 scripts/validate_bible.py && python3 scripts/validate_expansion.py`. La validation confirme uniquement les métadonnées et relations, jamais un jeu jouable, un sprite livré ni une ressemblance « 1:1 ».

Le [registre des sprites d’éclosion](hatchery-prototype-art.v106.json) suit les poses déjà utilisables en jeu pour les tâches historiques `art_xeno_ovomorph` et `art_xeno_facehugger`. Il consigne les chemins des PNG, leur empreinte et leur pivot.

Les [quatre poses de mouvement du Facehugger](facehugger-motion.v107.json) et le [module de vision du détecteur](motion-tracker-viewer.v107.json) complètent les quatre exports de l’éclosion. Chaque registre identifie les références et les fichiers en jeu.

La [fiche du Chestburster](chestburster-motion.v109.json) couvre le repos et deux phases de course dans les deux sens. Deux états du [clapet de l’avant-poste](containment-vent-art.v109.json) complètent le contrat de confinement. Les références et minutages sont dans le [registre documentaire](franchise/references/aliens-1986-chestburster-konami-armament-v109.json).
