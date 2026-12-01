# Prototype technique P0 — original outpost
Lancer depuis la racine du dépôt avec `python3 -m http.server 8000`, puis ouvrir http://localhost:8000/prototype/. Sans dépendance ni réseau externe. Tests : `node --test prototype/core.test.mjs`.

## Essayer l’éclosion (1er décembre 2026)

1. Ouvrir `/prototype/`, choisir **Exercice d’éclosion**, puis **Nouvelle partie**. Le Marine reçoit un détecteur de mouvements.
2. Marcher vers l’œuf à l’est du hangar. Son compteur progresse à moins de 100 unités avec une ligne de vue libre. Au 25e tick de proximité, les lobes commencent à s’écarter. Au 45e tick, l’œuf est ouvert et un contour ambré devient visible. Au 75e tick, le Facehugger sort. S’éloigner suspend le compteur.
3. Esquiver le Facehugger et revenir au cercle à l’ouest. **Interagir** termine l’exercice. La sentinelle permet aussi de neutraliser l’œuf et d’ouvrir l’issue. Le contrat utilise le hangar de l’avant-poste original et peut être sauvegardé ou repris.

Les trois poses de l’œuf partagent le même point d’ancrage au sol. Le Facehugger utilise une seule vue dorsale nord, tournée à l’écran selon son déplacement. Ce sont quatre dessins candidats en situation. La marche animée, les autres orientations et la validation comparative 1:1 restent à faire.

Une manette au profil standard du navigateur permet de jouer, choisir une amélioration, changer de contrat, sauvegarder et reprendre depuis le menu de pause. Le stick gauche et la croix contrôlent le Marine. Boutons de façade par position physique : bas pour interagir/confirmer, droite pour le sas, gauche pour recharger, haut pour la sentinelle. Menu/Start ouvre la pause. Haut/bas sélectionnent la commande, gauche/droite changent la valeur d’une liste. Débrancher la manette active suspend la partie. Le clavier et les commandes tactiles restent disponibles.

## État au 30 novembre 2026 (v0.88)

Le prototype reste un banc d'essai **top-down debug sans sprites 1:1**, mais inclut désormais 12 équipements de test, deux contrats, sas, six salles connectées, élites intermédiaires, sauvegardes locales et **20 rôles ennemis KESTREL originaux dotés chacun d’au moins un comportement de prototype sur 20 rôles définis**. Les deux zones inondées, deux banques de vapeur, deux secteurs chauds et deux empilements de fret collidables alimentent des comportements réellement distincts. La migration `layoutRevision: 2` préserve les anciennes sauvegardes v5 pour les acteurs couverts par de nouveaux conteneurs. Voir [chapitre 118](../docs/bible/118_KESTREL_ALL_ORIGINAL_ROLES_PROTOTYPED.md) et [registre de couverture v0.88](../data/prototype-kestrel-coverage.v88.json). Les 3 entrées de conduit, 3 sorties de tunnel, 3 échafaudages, 2 rails et la trappe de maintenance restent des décors de debug — le gameplay de production et les sprites ne sont pas certifiés. Aucun PNG de nouvelle caste n'est certifié.

## Banc d'essai initial (historique : avant les améliorations ci-dessous)

Ce spike est distinct de la production finale : carte originale à six salles reliées, géométrie temporaire, simulation 60 ticks/s, déplacement clavier/tactile, M41A de test, trois archétypes de menace, XP et choix, acide, radar schématique, élite de test et extraction à six minutes. Aucun asset Alien commercial n'est embarqué. Les valeurs ne sont pas équilibrées. La carte ne représente pas le plan canonique de Hadley's Hope; l'élite n'est pas une Reine. Pas de sauvegarde, gamepad, son, IA avancée, door interactions, évolution de recette, benchmark 500/1500, sprites 1:1 ou intégration des autres modes. Tests de logique automatisés; le navigateur, la lisibilité et le parcours complet restent à tester manuellement.

## v0.60
Relais obligatoire avant extraction (E), sentinelle tactique F (45 tirs, durée 30 s et recharge 40 s, valeurs de test), coffre d'élite et évolution M41A au rang 8 avec Cadence 3. Les projectiles de l'évolution sont distincts. Tests supplémentaires ciblés. Aucun nouveau sprite ni son. Aucun playtest de l'interface ou équilibrage réel certifié.


## v0.61
Deux sas interactifs avec G (ou bouton tactile), réouverture locale, refus de fermer sur un acteur; la navigation recalcule les zones accessibles et utilise un champ spécifique pour l'élite de rayon supérieur à 16. Sauvegarde/reprise manuelle locale version 1, inclut objectifs, RNG, ennemis, projectiles, portes et choix d'amélioration. Reprise d'une partie active en pause. Pas de synchronisation cloud, ni migration d'une sauvegarde antérieure (aucune version précédente). Les valeurs, performances et l'interface restent à tester en jeu; aucun sprite final.


## v0.62
Choix d'une arme de départ parmi M41A, M56, M240 et pistolet de service. Quatre profils et recettes liés aux IDs de la bible. M240 utilise un cône de dégâts et un effet temporaire; le Spitter de l'univers étendu avertit avant un projectile autonome. Ce mélange appartient exclusivement au banc d'essai original (pas une campagne cinéma). Sauvegarde v2 avec migration v1 testée. Un seul emplacement d'arme principale; pas encore de build 6+6, de modèles finaux, de sons, de validation navigateur ni d'équilibrage.


## v0.63
Six profils : M41A, M56, M240, pistolet, grenades, fusée. Acquisition pendant la montée de niveau, six armes uniques simultanées et six passifs parmi sept disponibles; munitions/recharge indépendantes. Grenade projectile/zone d'explosion et fusée zone persistante. Une évolution par coffre, première arme admissible en priorité. Un seul coffre d'élite obtenu naturellement actuellement; plusieurs évolutions dans une partie ne sont donc pas encore garanties. Sauvegardes v3 avec migration v1/v2. Rendu debug, aucun sprite final, équilibrage et playtest navigateur non évalués.


## v0.64
Les douze IDs d'armes de data/weapons.json possèdent un comportement prototype. Six slots simultanés, passifs partagés dédoublonnés. Sentinelle automatique, radar à impulsion, mine armée, barrage APC simulé, EMP contre synthétique original de test et neutralisation d'acide. Cinq élites intermédiaires planifiées à 75/120/165/210/255 s plus élite final à 300 s; apparition dépend de la place et de la navigation. Chaque élimination donne un coffre, seule l'élimination finale autorise l'extraction. Save v4 migrée des v1/v2/v3 (anciens jalons écoulés non rejoués). Pas de véhicule APC jouable ni de modèle canonique du synthétique; valeurs, parcours complet et interface à tester. Aucun sprite ou son final.


## v0.65 — Contrats Extraction / Archives
Deux contrats de la même carte de test. Le mode Archives ajoute trois caisses originales (infirmerie, atelier, local technique); au moins deux caisses doivent être récupérées avec E, à courte distance et avec ligne de vue, avant l'extraction. Chaque récupération donne 6 XP de test et déclenche 10 s d'alarme : apparitions plus fréquentes et davantage de Facehuggers. Le contrat Extraction conserve ses conditions v0.64. La sauvegarde v5 stocke le contrat, les trois états de caisses et l'alarme; migration des v1–v4. Tests Node supplémentaires. Ces caisses ne sont pas des objets canoniques, et ni sprite 1:1, ni campagne finale, ni playtest navigateur ne sont revendiqués.
