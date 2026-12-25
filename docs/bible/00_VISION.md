# 00 — Vision et périmètre

**Version :** v1.42 (12 décembre 2026 ; refonte v1.21 de la v0.1, rangs complétés après l'audit [175](175_AUDIT_LORE_CONCEPT_V141.md)). **Projet :** ALIENS: SURVIVOR, fan-project non officiel.
**Genre :** survivor-like (« bullet heaven ») horrifique, vue 2D 3/4 de dessus, construction de build roguelite.
**Référence de rythme :** *Vampire Survivors*. **Référence de fiction et de rendu :** *Aliens* (1986) en priorité, puis les autres films.
**État :** prototype jouable v1.41. La Survie de 30 min, six Survies de film, deux Opérations, la Chasse, l'Infini, neuf mondes d'expédition et une campagne de dix sorties existent, sans validation artistique ni playtest humain. Audits : [153](153_AUDIT_COHERENCE_CONCEPT_V121.md) (concept, v1.21) et [175](175_AUDIT_LORE_CONCEPT_V141.md) (lore et concept, v1.41).

## 1. High concept

> **Vampire Survivors, mais la horde vient des conduits et votre seul avertissement est le bip du détecteur.**

Le joueur ne fait que se déplacer. Ses armes tirent seules. Chaque minute, la colonie envoie davantage de Xénomorphes ; chaque montée de niveau ajoute une arme, un équipement ou un rang. Au bout de 30 minutes, il faut atteindre l'extraction, ou mourir en essayant.

## 2. Promesse au joueur

« Encerclé dans une colonie perdue, tenir avec l'équipement des Colonial Marines et un détecteur de mouvements jusqu'à l'extraction, en faisant évoluer un arsenal dévastateur sans jamais cesser de craindre les conduits, la pénombre, l'acide et le nombre. »

Le fantasme visé est double et doit être vécu dans **chaque** partie :
1. **Survivant traqué** (minutes 0–10) : peu d'armes, sons hors champ, contacts qui se rapprochent sur le détecteur.
2. **Marine qui renverse la situation** (minutes 10–25) : arsenal évolué, couloirs nettoyés au lance-flammes, sentinelles en batterie, jusqu'à ce que la ruche réponde plus fort.

## 3. Piliers non négociables

| # | Pilier | Ce que le joueur ressent | Test de conformité |
| --- | --- | --- | --- |
| P1 | **Horde + progression immédiate** | « Encore une montée de niveau. » | Déplacement seul, tir automatique, XP au sol, choix parmi 3 offres, 6 armes + 6 passifs, évolutions, partie de 20–30 min. |
| P2 | **Alien, pas un reskin** | « Je sais qu'ils sont là, mais où ? » | Chaque menace Alien modifie une décision : le détecteur anticipe, l'acide interdit l'immobilité, les œufs contrôlent l'espace, les conduits cassent la lecture des bords d'écran. |
| P3 | **Fidélité visuelle vérifiée** | « C'est bien le M41A, c'est bien la Reine. » | Silhouettes, équipements et décors confrontés à des références identifiées avant le mot « conforme ». |
| P4 | **Pression tactique légère** | « Je pose la sentinelle ici, pas là. » | Décisions de placement et de timing (sentinelle, sas, mallette, bruiteur), jamais de micro-gestion d'inventaire. |
| P5 | **Rejouabilité** | « Une dernière partie avec Vasquez. » | Héros, armes, évolutions, cartes et modificateurs déblocables ; seed partageable. |

## 4. Traduction du genre dans l'univers Alien

| Convention de *Vampire Survivors* | Traduction dans *Aliens: Survivor* | Pourquoi c'est mieux qu'un reskin |
| --- | --- | --- |
| La horde arrive du bord de l'écran | Elle arrive aussi des conduits, des plafonds et des sas | Le détecteur devient indispensable pour lire l'espace |
| Gemmes d'XP | Échantillons biologiques et données de terrain (orbes ambrés) | Ramasser oblige à traverser l'acide frais |
| Coffres des élites | Caisses de réquisition USCM larguées sur balise | L'évolution reste liée à un événement militaire plausible |
| Armes magiques | Armes USCM réelles + équipements de terrain | Le spectacle vient du volume de feu, pas de la magie |
| Évolutions | « Protocoles de terrain » au nom explicitement non canonique | Jamais présentées comme des armes du film |
| Boss de fin / Faucheuse | Reine, puis fermeture de la fenêtre d'extraction | La fin de partie est une fuite, pas un mur arbitraire |
| Malédiction | Niveau d'alerte de la colonie | Plus de risque, plus de récompense, dans la fiction |
| Arcanes | Directives de mission | Règles de run choisies avant le départ |
| Lumière et brasero | Projecteurs, fusées, pannes de courant | La pénombre réduit la portée de détection, pas le contrôle |

## 5. Courbe de tension : la règle de la respiration

Une horde constante détruit l'angoisse. Le directeur alterne donc **montée → pic → accalmie** par cycles de 2 à 4 minutes :
- **Montée** : signaux du détecteur, bruits de conduits, premières silhouettes.
- **Pic** : vague dense ou élite, lumière qui vacille, alarme.
- **Accalmie** de 15 à 30 s : moins d'apparitions, temps pour ramasser l'XP et ouvrir une caisse. Le détecteur continue de capter du mouvement : le silence n'est jamais sûr.

Cette règle est un pilier de design, pas un réglage : elle doit être vérifiable sur le graphe d'apparitions de chaque partie.

## 6. Hiérarchie des modes

| Rang | Mode | Rôle | Doit contenir la boucle P1 |
| --- | --- | --- | --- |
| 1 | **Survie** | Le jeu. 30 min, un secteur, extraction. | Oui, intégralement |
| 2 | **Opération** | Partie de 12–18 min avec objectifs scénarisés (Chambre de la Reine, Route de la Betty…). | Oui : horde continue + montée de niveau ; les objectifs s'ajoutent, ne remplacent pas |
| 3 | **Archives** | Simulation mixte, toutes continuités, déblocages croisés. | Oui |
| 1 | **Expédition de survie** | Le monde ouvert d'expédition (Hadley 17 secteurs, Fiorina, Planète 4, Nostromo, Sévastopol) joué avec horde continue, XP et montée de niveau. Les véhicules sont des soutiens ou des points d'extraction. | Oui, intégralement, tir automatique |
| 4 | **Carte de campagne** | Le même monde sert de menu jouable : on y choisit le secteur, puis la partie se lance en Survie ou en Opération. | Non : navigation, pas de combat |
| 4 | **Exploration libre** | Mode bonus : parcourir les mondes à pied, en M577 ou en UD-4L, visée manuelle permise. Aucune progression de build ; récompenses limitées aux Dossiers de lieux. | Non : explicitement hors du cœur du jeu |
| 1 | **Campagne · Hadley** | Carte de campagne : un mode propre qui dure plusieurs sessions tant que le joueur survit (au lancement : sortie à refaire ou mort définitive). Dix sorties, escouade, base, convois, chantier et secours. Se place avant le film et peut se clore par un événement qui y raccorde ([30](30_NARRATIVE_CAMPAIGN.md)). Décision du propriétaire, 12 décembre 2026. | **Doit** : horde, XP et montée de niveau du joueur restent à ajouter (BL-LORE-18) |
| 4 | **Solo · Escouade** | Forme de l'Exploration libre avec recrues, renforts et défenses, pour essayer sans risque de perte durable. | Non |
| 5 | **Exercices** | Tutoriels d'une mécanique (éclosion, Guerrier, sentinelle, Chestburster). | Non : moins de 3 min, mécanique isolée |

**Décision du propriétaire (5 décembre 2026)** : les expéditions existent sous ces trois formes en parallèle. Elles partagent la même carte, les mêmes décors et la même sauvegarde de position, mais chaque forme déclare son rang.

Tout nouveau contenu déclare son rang. Un contenu de rang 1–3 sans horde continue ni montée de niveau est refusé.

**Conséquence de la décision (v1.42).** La campagne étant de rang 1, la règle ci-dessus s'applique à elle : tant qu'elle n'a ni horde continue ni montée de niveau du joueur, elle est en écart déclaré (CON-02, [175 §5](175_AUDIT_LORE_CONCEPT_V141.md)).

## 7. Filtre de concept

Avant d'ajouter une mécanique, répondre par écrit dans sa fiche :
1. Se joue-t-elle **sans touche supplémentaire**, ou avec une seule touche contextuelle ?
2. Reste-t-elle lisible avec **300 ennemis** à l'écran ?
3. Modifie-t-elle une **décision de déplacement** ou de build ?
4. Vient-elle de la fiction Alien, ou la sert-elle visiblement ?
5. Survit-elle à une partie de **30 minutes** sans devenir une corvée ?

Deux « non » : la mécanique devient un exercice, un mode Récit ou est abandonnée.

## 8. Public et support

- PC navigateur puis exécutable de bureau ; manette, clavier/souris, tactile adapté.
- Solo en P0. Coop locale en P2, seulement si la lisibilité et les performances sont validées.
- Horreur SF violente (sang, acide) ; réglages d'intensité des effets, flashs, secousses, sous-titres, daltonisme.
- Avis juridique obligatoire avant toute distribution commerciale ou diffusion d'éléments protégés.

## 9. Formats de partie

| Format | Objectif | Durée cible | Issue |
| --- | --- | --- | --- |
| Survie standard | Tenir, déclencher puis atteindre l'extraction | 30 min (extraction ouverte à 25 min) | Extraction ou mort |
| Opération | Objectifs de chapitre sous la horde | 12–18 min | Objectif + extraction |
| Défense de position | Tenir sas et sentinelles | 10–15 min | Position tenue |
| Infini | Score et endurance, alerte croissante | Illimité | Mort ou retrait |
| Chasse | Reine, élite ou anomalie | 8–15 min | Cible abattue + évacuation |
| Défi cinéma | Équipement imposé, situation inspirée d'une scène | Variable | Défi |
| Archives | Cross-over de personnages et de continuités | Variable | Explicitement une simulation |

Le banc d'essai actuel (élite final à 5 min) est une **tranche verticale**, pas le format cible.

## 10. Continuités et priorités

- **Saison de base (P0)** : *Aliens* (1986). Hadley's Hope, processeur atmosphérique, nid, USS Sulaco en zone simulée.
- **Chapitre rétro (P1)** : *Alien* (1979). Nostromo, peu d'armes, plus d'évitement ; pas de super-soldats.
- **Chapitres P2** : *Alien 3*, *Resurrection*, *Prometheus*, *Covenant*, *Romulus*, chacun avec son biome et ses créatures.
- **Continuités externes** : jeux, comics, AVP, créations originales. Jamais présentées comme le film par défaut.
- **Règle de mélange** : un chapitre = une continuité. Les mélanges vivent dans Archives.
- **Règle d'époque (v1.42)** : le matériel des Colonial Marines appartient à 2179. Ailleurs, sa présence est une simulation annoncée ([06](06_CANON.md)).
- **Règle de cadre (v1.42)** : un scénario original dans un lieu de film déclare s'il est une marge, une variante ou une simulation. À Hadley, trois cadres cohabitent selon la mission : le film, avant, après ([06](06_CANON.md)).

## 11. Définition de « fidélité visuelle 1:1 »

**But de production, pas certification instantanée.** Pour chaque objet : œuvre + plan ou séquence + vue + dimensions relatives + palette + matériaux + variantes + niveau de visibilité. 1:1 désigne une **cible approuvée** après revue humaine. En vue de dessus, la caméra impose une traduction géométrique qui n'est jamais « un pixel identique au film ». Une adaptation garde identité, accessoires et silhouette sans inventer d'armure.

## 12. Ce que ce jeu n'est pas

- Ni un clone visuel ni un fork technique de *Vampire Survivors*.
- Ni un jeu d'infiltration : l'évitement est un outil ponctuel, jamais la solution principale d'une partie.
- Ni un twin-stick shooter : la visée manuelle est une option, pas une exigence (seule l'Exploration libre l'utilise par défaut).
- Ni un jeu de conduite ou de vol : hors Exploration libre, les véhicules sont des soutiens, des décors ou des points d'extraction.
- Ni un RPG à inventaire lourd, ni un metroidvania.
- Ni un jeu de gestion d'escouade ou de base : ces systèmes appartiennent à la Campagne et ne conditionnent jamais une Survie ou une Opération.
- Ni une copie de *Tantalus Frontier* : conventions partagées, moteur et rendu dédiés.
- Ni une distribution de captures de films transformées en sprites.
