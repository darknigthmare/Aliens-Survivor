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


## Rapports v1.29

- [film-creature-motion.v129.json](film-creature-motion.v129.json) : neuf PNG v1.28 inchangés, cycles incomplets, poses exclues, pivots estimés, empreintes et limites artistiques.
- [creature-gallery.v129.json](creature-gallery.v129.json) : contrôles de l'atelier aux trois formats et régression de chargement d'image ; aucune approbation artistique.
- [simulation-performance.v129.json](simulation-performance.v129.json) : simulation seule avant/après, 17 sauvegardes identiques à v1.28 et comparaisons indépendantes de collision/escouade.
- [terrain-pixel-qa.v129.json](terrain-pixel-qa.v129.json) : 110 comparaisons entre peinture directe et cache ; faibles écarts de rasterisation consignés.
- [render-comparison.v129.json](render-comparison.v129.json) : vingt passages navigateur avec ticks actifs, cadence RAF, soumission JavaScript et métriques CDP ; machine Cloud, plafond de jeu inchangé.
- [offline-bundle.v129.json](offline-bundle.v129.json) : cinq exports HTML, quinze parcours avec réseau coupé après chargement local ; ouverture directe `file://` non testée.
- [render-culling-qa.v129.json](render-culling-qa.v129.json) : comparaison des corps hors écran avant et après chargement des textures, aucun canal modifié.
- [density-franchise-render.v128.json](density-franchise-render.v128.json) : valeurs historiques préservées, portée corrigée en v1.29 parce que le banc restait en pause. Elles décrivent un rendu figé.

Le [chapitre 162](../docs/bible/162_V129_MOTION_GALERIE_PERFORMANCE.md) relie ces mesures aux tâches encore ouvertes. Les tests de données et de performance ne certifient pas la fidélité 1:1.


## Règles et preuves v1.30

Les quatre difficultés (`recruit`, `colonial`, `veteran`, `nightmare`) et l'Infini (`mission_survival_endless`) sont décrits dans le [chapitre 163](../docs/bible/163_V130_DIFFICULTES_INFINI.md). Leurs paramètres sont des réglages ORI de prototype. Le profil version 3 ajoute `choices.difficulty` ; les profils et parties antérieurs prennent Colonial Marine. L'Infini exige `mode:endless`, obtenu après victoire de `mission_survival`, et rapporte uniquement le score local.

- [Registre v1.30](prototype-v130.json), [directeur Infini](endless.v130.json), [compatibilité Colonial](colonial-compatibility.v130.json), [simulation et sondes](gameplay-simulation.v130.json), [navigateur](gameplay-browser.v130.json) [exports autonomes](offline-bundle.v130.json) et [charge navigateur](render-density.v130.json). Les méthodes distinguent les sondes vulnérables, les états synthétiques et la simulation à PV restaurés ; aucun de ces rapports ne valide un équilibrage humain ou un nouvel asset.
