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


## Lots de gameplay v1.31

Le [chapitre 164](../docs/bible/164_V131_GAMEPLAY_COMPLET.md) suit les onze écarts BL-COH-50 à 60 implémentés et testés dans le moteur principal. Le [registre intégré](prototype-v131.json) lie paramètres, effets, migrations et récompenses à leurs fixtures. Les manifestes [capteurs](sensing.v131.json), [prise du facehugger](facehugger-grab.v131.json), [navigation](navigation.v131.json), [passifs](passives.v131.json) et [évolutions](weapon-evolutions.v131.json) conservent les règles et limites des lots ; aucun registre artistique historique n'est promu.

Le [rapport QA](qa.v131.json) rassemble 525 tests Node et 49 validateurs Python réussis. Les [13 contrôles de simulation](gameplay-simulation.v131.json) et leur [rapport de méthode](../docs/qa/GAMEPLAY_SIMULATION_V131.md) distinguent replays sans intervention, sondes vulnérables et parcours structurels avec soins, positions et étapes terminales injectés. Ces contrôles ne sont pas des parties humaines ni une mesure de FPS. Les contrôles navigateur, hors ligne et de charge sont suivis séparément dans le chapitre 164. L'expédition à modèle de combat propre reste hors périmètre ; aucun nouveau PNG ni certificat 1:1 n'est attribué.

Mesure v1.31 : [A/B rendu complet](render-comparison.v131.json) et [méthode/limites](../docs/qa/RENDER_COMPARISON_V131.md), vingt mesures actives face à v1.30, sans assertion de 60 FPS.

Les [23 contrôles navigateur](gameplay-browser.v131.json) couvrent trois formats, les menus de coffre, la prise, les capteurs, le maintien, les sas, la manette simulée et le vrai Canvas des évolutions. Les [24 contrôles hors ligne](offline-bundle.v131.json) vérifient cinq exports, Infini, Chasse et les transactions de coffre après chargement HTTP puis déconnexion ; `file://` non testé.


## Lots ciblés v1.32

Le [registre intégré](prototype-v132.json) couvre les onze tickets BL-COH-61 à 71 avec 64 sous-tests nommés et empreintes des huit registres historiques conservés. Le [rapport QA](qa.v132.json) consigne 579 tests Node, 49 validateurs Python et six références de film conservées après retrait des seuls nouveaux champs neutres.

Les [8 contrôles de simulation](gameplay-simulation.v132.json) et leur [méthode](../docs/qa/GAMEPLAY_SIMULATION_V132.md) comprennent deux fixtures puis six cas de rejeu, trois variantes chacun, soit 18 runs de 15 s. Les kits, évolutions, ennemis durables et PV sont accordés explicitement ; les cadences de dessin 30/60 sur Canvas simulé ne sont pas des FPS navigateur. Les manifestes [utilitaires](utility-evolutions.v132.json) et [riposte du pistolet](pistol-counterfire.v132.json) précisent règles et limites isolées ; le registre principal vérifie leur fusion.

Le [chapitre 165](../docs/bible/165_V132_CIBLAGE_PROTOCOLES.md) consolide le ciblage, les passifs liés, les déployables et contacts d'expédition, avec contrôles navigateur/hors ligne et performance suivis séparément. Les barèmes économiques restent inchangés et aucun statut artistique historique n'est promu ; l'équilibrage humain et la fidélité 1:1 restent ouverts.

Les [27 parcours navigateur](gameplay-browser.v132.json), les [trois contrôles de radar d’expédition](world-browser.v132.json), les [27 contrôles hors ligne](offline-bundle.v132.json) et les [vingt mesures A/B](render-comparison.v132.json) distinguent vrai Canvas, états de fixture, modules embarqués et mesure de charge. [Méthode du banc](../docs/qa/RENDER_COMPARISON_V132.md) ; 60 FPS sur matériel cible non validés.
