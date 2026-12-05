# 06 — Sources, continuités, provenance et fidélité

## Règle de vérité
Une **source primaire** sert à établir une apparence ou un événement visible. Un jeu, comics, guide licencié ou encyclopédie secondaire peut détailler l'univers étendu; il n'écrase pas la source film. Tout ajout conçu ici doit être étiqueté « adaptation » ou « original », pas attribué à un studio par défaut.

| Code | Œuvre / famille | Application envisagée | Priorité |
| --- | --- | --- | --- |
| F79 | Alien (1979) | Nostromo, équipage, adulte, stratégie d'évitement | P1 |
| F86 | Aliens (1986) | LV-426, Hadley's Hope, Colonial Marines, weapons, Reine | **P0** |
| F92 | Alien 3 (1992) | Fiorina 161, Runner, survie pénitentiaire | P2 |
| F97 | Alien Resurrection (1997) | Auriga/Betty, Newborn, laboratoire | P2 |
| P12 | Prometheus (2012) | vaisseau, archéologie, créatures spécifiques | P2 |
| C17 | Alien: Covenant (2017) | Covenant, créatures et équipage spécifiques | P2 |
| F24 | Alien: Romulus (2024) | station de recherche, survie, créatures spécifiques | P2 |
| G13 | Aliens: Colonial Marines (2013, jeu) | Castes (Lurker, Crusher, Boiler, Raven), M41A-E2, PMC Weyland-Yutani ; ennemis et arme du prototype v1.25 (Archives, sphère d'*Aliens*) | P2, Archives |
| G14 | Alien: Isolation (2014, jeu) | Sévastopol, Working Joes, détecteur Seegson ; contrat Transit de maintenance | P2, Archives |
| G21 | Aliens: Fireteam Elite (2021, jeu) | Précédents de gameplay (poste de soins, rôles) ; castes Prowler, Burster, Runner et Praetorian en ennemis du prototype v1.25 (silhouettes Canvas procédurales, aucun visuel repris) | Référence de design, Archives |
| EXT | Jeux, comics, romans et références secondaires licenciées | armures, créatures et variantes uniquement après vérification des droits et des sources | P2+ |
| ORI | créations originales lore-friendly | colonies inédites, personnel, boss et anomalies cohérentes | P2+ |

## Règle de mélange des continuités (v1.21)

- **Un chapitre = une continuité.** Le contrat Extraction d'un chapitre n'affiche que les héros, armes, ennemis et décors de sa source, plus les créations originales explicitement rattachées à ce chapitre.
- **Archives = simulation mixte.** Tout croisement (Rain à Hadley's Hope, Working Joe face à des Guerriers, rôles KESTREL dans le nid) y est autorisé, avec un bandeau « Simulation » à l'écran.
- **Écart constaté v1.20** : Extraction mélange Rain/F44AA (F24), Spitter (EXT), rôles KESTREL (ORI) et un synthétique de sécurité. À corriger (COH-09, [chapitre 153](153_AUDIT_COHERENCE_CONCEPT_V121.md)).
- **v1.25 (5 décembre 2026)** : l'univers d'*Aliens* (1986) admet aussi le manuel technique (EXT) et les jeux qui le prolongent (G13, G21) : c'est la **sphère F86**, permise en Extraction et dans les deux Survies d'*Aliens*. Chaque **Survie par film** n'admet que son film et les créations originales (ORI). Les Archives restent la seule simulation mixte. Détail : [chapitre 158](158_V125_FRANCHISE.md).
- Une **évolution d'arme**, une **capacité de héros** ou un **passif** est toujours ADAPTED_GAMEPLAY ou ORI_LORE_FRIENDLY, jamais VERIFIED_FILM.

## Sources publiques de départ
- 20th Century Studios — Aliens : https://www.20thcenturystudios.com/movies/aliens
- 20th Century Studios — Alien: Romulus : https://www.20thcenturystudios.com/movies/alien-romulus
- Référence de genre indépendante — Vampire Survivors : https://store.steampowered.com/app/1794680/Vampire_Survivors/
- Dépôt adjacent du propriétaire — Aliens: Tantalus Frontier : https://github.com/darknigthmare/aliens-tantalus-frontier
- Dépôt adjacent du propriétaire — Yautja — La Longue Chasse : https://github.com/darknigthmare/yautja-la-longue-chasse

Les fiches officielles film établissent le cadre, **pas toutes les dimensions de costumes, armes, cartes ou animation**. Une fiche d'asset nécessite sa propre source image/plan, licite à consulter. Ne jamais déduire une dimension 1:1 à partir d'un synopsis.

## Échelle de vérification
- **VERIFIED_FILM** : image/plan/objet précis dans le média, concordance inspectée.
- **VERIFIED_LICENSED_EXT** : asset secondaire retrouvé, œuvre explicitement identifiée.
- **ADAPTED_GAMEPLAY** : résultat jouable compatible, mais fonctionnalité ajoutée au film.
- **ORI_LORE_FRIENDLY** : création du jeu, explicitement originale.
- **UNVERIFIED** : en attente d'une source primaire ou de la revue des droits.

## Matrice d'assignation référence — premiers exemples
| Objet | Cible | Ce qui doit être vérifié |
| --- | --- | --- |
| M41A | F86 | forme, gabarit, compartiments, tir et son recréé (non extrait) |
| M56 | F86 | harnais, canon et profil, usage à deux mains |
| Colonial Marine armor | F86 | variation réelle par individu, peinture, casque, éclairage |
| Alien Warrior | F86 | tête, dents, crête, membres, queue, démarche |
| Alien Queen | F86 | taille comparée, crête, membres secondaires, posture |
| Hadley's Hope | F86 | corridors/sas/nid, zones montrées vs reconstitutions |
| USS Sulaco | F86 | hangar, machineries, sas; ne pas inventer « plan officiel » |
| Motion tracker | F86 | forme de l'accessoire et logique d'alerte, adaptation HUD |

## Droits
Tout usage de médias protégés demande vérification des droits et de l'autorisation de diffusion. L'objectif de conformité visuelle ne constitue ni une permission de copier des textures/captures/sons, ni la preuve d'un accord des studios. Les assets utilisés en production doivent disposer de métadonnées de provenance et de licence; préférer des créations graphiques distinctes lorsqu'une distribution sans licence officielle est envisagée.
