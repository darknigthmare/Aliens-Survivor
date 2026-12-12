# 178 — Contenu inséré en v1.42 : castes, armes, archétypes, factions, cartes

**Statut :** code fusionné le 12 décembre 2026. Premier lot d'insertion du plan [176](176_PLAN_INSERTION_CONTENU_V142.md) (tickets BL-LORE-16, 22 et 23). Preuves : 1 218 tests Node réussis sur 1 218 et 63 validateurs. **Aucun de ces contenus n'a été vu dans un navigateur par un joueur. Aucun équilibrage n'a été mesuré.** Tous les noms, sources, époques et plans sont rappelés de mémoire des œuvres et portent la mention « à vérifier sur l'œuvre » dans leur registre : l'inventaire vérifié (BL-LORE-21) reste à faire.

## 1. Règle commune

Chaque entrée porte deux statuts séparés ([176 §1](176_PLAN_INSERTION_CONTENU_V142.md)). Le statut de règles est `tested` quand un test Node le couvre. Le statut visuel est `BLOCKOUT` : formes simples originales, ou dessin déjà présent dans le projet. Aucune entrée n'est déclarée fidèle à l'image. Les registres historiques ne sont pas modifiés : chaque lot a son registre `data/content-*.v142.json` et son validateur `scripts/validate_content_*_v142.py`, lancés en CI.

Un nouveau code d'œuvre est employé par trois lots : **G23**, *Aliens: Dark Descent* (2023), jeu sous licence. Il reste à inscrire dans [06](06_CANON.md).

## 2. Castes (16)

Registre `data/content-castes.v142.json`, module `prototype/castes-v142.mjs`.

| Source | Entrées |
| --- | --- |
| F97 (film) | Reine clonée, clone raté |
| P12 (film) | Ingénieur |
| F24 (film) | Facehugger en essaim |
| G21 (jeu) | Drone, cracheur, guerrier |
| G23 (jeu) | Drone, guerrier, prétorien, chargeur, adepte |
| G13 (jeu) | Mercenaire lourd de la Compagnie |
| G14 (jeu) | Working Joe en combinaison de protection |
| EXT (comics) | Roi, guerrier rouge |

Deux comportements nouveaux, codés et testés : **pondeuse** (dépose des œufs à intervalle, trois au plus près d'elle) et **frappe et repli** (bond, coup, recul). Les quatorze autres entrées réutilisent les comportements existants.

Présence en jeu : dans la Survie de leur film pour F97 (Reine clonée seule), P12 et F24 ; toutes dans les Archives (cadre « Simulation ») à partir de cinq minutes.

Points à trancher :

- Tranché le 12 décembre : le clone raté, hostile par invention de jeu, ne sort plus que dans les Archives (§6).
- La Reine clonée peut naître en groupe : aucun plafond n'est codé.
- Aucune fiche de Dossier : le nombre de fiches est verrouillé par un registre antérieur.

## 3. Armes (20)

Registre `data/content-armes.v142.json`, module `prototype/armes-v142.mjs`. Aucun motif de tir nouveau.

| Source | Armes | Motif |
| --- | --- | --- |
| F86 | Couteau de combat, pistolet d'appoint, chalumeau portatif | Contact, perforant, cône |
| F79 | Lance-harpon | Perforant |
| F92 | Torche, hache d'incendie | Contact |
| F97 | Pistolets de manche, fusil et lance-flammes du bord | Rafale, cône |
| P12 | Carabine de la sécurité | Rafale |
| G14 | Fusil à pompe, lance-flammes, clé de maintenance | Dispersion, cône, contact |
| G13 | M39, MK221, NSG 23 | Rafale, dispersion |
| G21 | OCAP-91, DT-57 | Cône, dispersion |
| G23 | XM99A | Perforant |
| EXT | AK-4047 de l'UPP | Rafale |

Règle d'époque appliquée à ce lot : à Hadley en 2179, seules les six armes F86 et G13 sortent ; chaque Survie de film reçoit les armes de son film ; les vingt armes sortent dans les Archives, sous le cadre « Simulation ».

Points à trancher :

- Tranché le 12 décembre : le chalumeau et les autres outils restent des armes, sous la mention « outil détourné » ([25 §1](25_ARSENAL_EQUIPMENT.md)).
- Aucune charge de démolition : aucune n'a pu être nommée avec certitude.
- Les fiches de Dossier existent mais sont hors du décompte verrouillé.

## 4. Archétypes jouables (11) et factions (11)

Registre `data/content-archetypes.v142.json`, module `prototype/archetypes-v142.mjs`.

Archétypes, tous aux noms génériques, dessin de Marine existant :

| Groupe | Archétypes |
| --- | --- |
| Marines, rôles de bord (ORI, 2179) | Conducteur de blindé, armurier de bord |
| Synthétiques par époque | Synthétique de bord (F79), d'expédition (P12), de station (F24) |
| Survivants par époque | Détenu (F92), équipier de remorqueur (F79), scientifique d'expédition (P12), récupérateur (F24), colon (C17) |
| Compagnie | Scientifique de la Compagnie (G13) |

Chacun a une classe, un passif, une capacité et une condition de déblocage, toutes créées pour le jeu. Les trois archétypes de 2179 sont proposés à Hadley ; les autres dans la Survie de leur film ; tous dans les Archives.

Factions adverses par rôle : officier et mitrailleur de l'UPP (EXT) ; officier de la force privée de la Compagnie (G13) ; chef et technicien d'équipe de récupération (F92) ; agent de sécurité de Seegson (G14) ; deux mercenaires indépendants (F97) ; deux adeptes de la secte de Lethe (G23) ; agent de l'administration coloniale (ORI). Elles forment sept escouades, avec le comportement d'escouade humaine existant, et ne sortent que dans les Archives.

Points à trancher :

- Aucune faction alliée. Le Working Joe jouable ou allié reste ouvert.
- Un test existant des Archives a été élargi pour admettre les factions.

## 5. Cartes

### Fermées (3)

Registre `data/content-cartes-fermees.v142.json`, module `prototype/cartes-fermees-v142.mjs`.

| Carte | Lieu | Arme de départ | Horde |
| --- | --- | --- | --- |
| Pont du hangar | Sulaco (F86) | M41A | Guerriers, puis facehuggers |
| Fonderie | Fiorina 161 (F92) | Plomb en fusion | Coureurs |
| Ponts du navire | Betty (F97) | Fusil d'un mercenaire | Guerriers clonés, puis facehuggers |

Trois balises à tenir tour à tour, deux élites, un chef, puis l'extraction. Plans originaux, déclarés `ADAPTED` et non fidèles. Cadre « Simulation » pour les trois. Pilote scripté sur douze graines : Sulaco 12 victoires, fonderie 9, Betty 8. Partie d'environ trois minutes. La navette de 1979 n'est pas faite.

### Sans fin (6)

Registre `data/content-cartes-sans-fin.v142.json`, module `prototype/cartes-sans-fin-v142.mjs`. Une variante par Survie de film (F79, F92, F97, P12, C17, F24) : même lieu, aucune victoire, score par temps tenu et par élimination, meilleur score gardé par lieu sur l'appareil. Un palier toutes les deux minutes : densité et cadence jusqu'au palier 20, puis robustesse et élites en alternance, sans limite. Fin à la mort ou à l'abandon. Cadre « Simulation ». Pas de sauvegarde en cours de partie, pas de récompense hors score.

### Semi-ouverte de campagne : « Après » (BL-LORE-16)

Registre `data/content-campagne-apres.v142.json`, modules `prototype/world-apres.mjs` et `prototype/campagne-apres-v142.mjs`. Trois secteurs reliés — Hadley en ruine, soute du Derelict, pont du hangar du Sulaco — et trois sorties enchaînées, deux objectifs chacune, extraction à l'aire de pose. Escouade originale de trois équipiers. Niveau, XP et équipe suivent d'une sortie à l'autre ; difficulté et mode de mort repris de la campagne de Hadley. Cadre affiché : « Après le film ». Lancement par adresse seulement (`expedition.html?campagne=apres`) : aucun lien à l'accueil.

Limites : sorties d'une à deux minutes pour le pilote scripté ; ni base, ni alerte, ni terminal ; aucune caste propre à la période ; Cheyenne et créatures aux dessins existants.

**Étoffée le 12 décembre** (testé en Node, non vu en navigateur) :

- **Accès** : lien à l'accueil sous le cadre « Après le film », puis écran de lancement (mode de mort, difficulté) avant la première sortie.
- **Bilan de sortie** : une ligne par équipier (rentré, blessé, perdu, en réserve), niveau, éliminations ; il se rouvre depuis la pause.
- **Sorties** : secteurs agrandis, quatre objectifs par sortie dont une position à tenir (95, 100 et 110 s), première élite à heure fixe puis toutes les 180 s. Valeurs provisoires.
- **Durée** : un pilote automatique qui court sans arrêt termine les sorties en 5,1, 5,7 et 5,5 minutes ; c'est un plancher, pas une durée de joueur.
- **Pertes** : à 60 pas par seconde, le pilote perd un équipier en Colonial Marine et les trois en Vétéran à la première sortie ; aucune perte à 30 pas par seconde. Écart non expliqué, à régler en jeu.
- **Anciennes sauvegardes** : une sauvegarde de la première forme est convertie ; la sortie en cours repart de l'aire de pose, équipe et progression gardées.
- **Quatrième sortie et bilan final** : faits en v1.43 ([chapitre 180 §5](180_V143_MECANIQUES_GENRE.md)), qui explique aussi l'écart de pertes entre cadences.

## 6. Défauts relevés pendant ce lot

| Défaut | Constat |
| --- | --- |
| Sauvegarde des Archives | **Corrigé le 12 décembre** : le plafond de types éliminés suit la taille des registres (castes et factions). Testé en Node, non vu en jeu |
| Rafale de deux ennemis humains | **Corrigé le 12 décembre** : la rafale se lit dans le registre. Testé en Node, non vu en jeu |
| Fiches de Dossier | Non corrigé : castes, factions, armes et cartes de ce lot n'entrent pas dans le décompte verrouillé |

### Décisions du 12 décembre sur les points ouverts

- **Clone raté** : son hostilité est une invention de jeu. Il reste dans les Archives (cadre « Simulation ») et sort de la Survie d'*Alien Resurrection*, qui ne garde de ce lot que la Reine clonée.
- **Outils** : le chalumeau portatif, la torche, la hache d'incendie et le vérin de maintenance restent jouables, sous la mention « outil détourné » ([chapitre 25 §1](25_ARSENAL_EQUIPMENT.md)).

## 7. Reste à faire

1. Vérifier chaque nom, source et époque sur l'œuvre (BL-LORE-21) et inscrire G23 dans le canon.
2. Voir chaque contenu dans un navigateur et régler les valeurs en jeu.
3. Trancher les points ouverts des §2 à §4.
4. Compléter ce que le second lot (§9) a laissé de côté : équipage infecté de P12, reste de G13, G21 et G23, lieux de jeux et de comics.
5. Voir la campagne « Après » étoffée dans un navigateur, régler ses valeurs, lui donner une quatrième sortie et un bilan final.
6. Faire entrer le contenu de ce lot dans les fiches de Dossier (seul défaut du §6 encore ouvert).

## 8. Constat en navigateur (12 décembre 2026)

Constat automatisé, partiel : Chromium piloté par script, fichiers servis par interception, fenêtre 1280×800, profil neuf puis profil de test où tout est débloqué. Aucune erreur de console ni requête en échec sur les pages ouvertes. Ce n'est ni un test de jeu par un joueur ni un équilibrage. Les captures restent hors du dépôt.

| Point | Résultat |
| --- | --- |
| Accueil | Vu : listes « Cartes fermées » (3) et « Cartes sans fin » (6) présentes |
| Cartes fermées | Vu au lancement : tuiles BLOCKOUT, première balise d'objectif, arme de départ, horde. Objectifs 2 et 3, élites, chef et extraction non vus |
| Cartes sans fin (F79, P12) | Vu avec le profil débloqué : mention « Simulation », abandon, bilan et meilleur score enregistré. Paliers non vus |
| Armes | Répartition par contrat conforme au §3. Tracés du lance-harpon et du couteau vus ; les dix-huit autres armes non vues en jeu |
| Castes et escouades de faction | **Non vu** : le pilote automatique meurt avant les cinq minutes où elles apparaissent |
| Archétypes | Huit sur onze trouvés dans les listes relevées ; voir le défaut 3 |
| Campagne « Après » | Vu : première sortie, objectif, escouade à recruter, sauvegarde. Sorties 2 et 3 non vues |
| Campagne de Hadley | Vu : écran de lancement (mort, difficulté), horde, générateur principal affiché. Dégâts au générateur non vus |

Défauts relevés. Les défauts 2 à 6, et le 7 hors texture du sol, ont reçu un correctif le 12 décembre (chapitre 180 §8) ; ces correctifs sont testés hors navigateur et **pas encore revus à l'écran**. Le défaut 1 attend une décision ; la texture du sol reste en l'état :

1. **Accès** : sur un profil neuf, les cartes sans fin et les Archives sont verrouillées par la progression. Quatorze armes sur vingt, les seize castes, les escouades de faction et la plupart des archétypes sont donc hors d'atteinte d'un nouveau joueur. À trancher : voulu ou non.
2. **Adresse d'un contrat verrouillé** : la page ouvre un autre contrat (Extraction) ; seul le message de verrou l'explique.
3. **Archétypes peu trouvables** : la liste d'opérateurs dépend de l'arme choisie (`crewAllowed`) ; un archétype n'apparaît que si son arme est sélectionnée. Trois archétypes (conducteur de blindé, synthétique de bord, scientifique de la Compagnie) n'ont été vus dans aucune liste relevée ; cause probable, non confirmée en navigateur.
4. **Cartes fermées** : pas de flèche vers la balise, pas de mention « Simulation » sur l'écran de jeu, bandeau « Avant-poste » identique pour les trois lieux.
5. **Couteau** : tracé de quelques pixels, peu lisible.
6. **Carte sans fin** : le titre garde « Survie : … ».
7. **Campagne « Après »** : sol en texture miroir répétée ; une phrase sur l'expédition de survie, hors sujet, dans le menu Pause ; mort définitive et Cauchemar signalés seulement dans le menu Pause.

## 9. Second lot (12 décembre 2026)

Registre `data/content-lot2.v142.json`, module `prototype/contenu-lot2-v142.mjs`, validateur `scripts/validate_content_lot2_v142.py`. Même règle qu'au §1 : testé en Node, visuel BLOCKOUT, noms et sources rappelés de mémoire, à vérifier sur l'œuvre. Rien n'a été vu dans un navigateur.

| Famille | Contenu | Classement |
| --- | --- | --- |
| Castes (12) | Stade jeune de F79 ; jeune coureur de F92 ; un mercenaire de la Compagnie (G13) ; un pillard de Sévastopol (G14) ; six ennemis de G21 (deux synthétiques, un Working Joe, trois formes du pathogène) ; deux de G23 | Film ou jeu sous licence ; aucun comportement nouveau |
| Armes (7) | Trois de G13 (époque 2179), quatre de G21 (époque 2202) ; motifs perforant, rafale, roquette déjà codés | Jeu sous licence |
| Carte fermée (1) | « Nostromo, coursives et navette » : trois balises, deux sas, deux élites, un chef, extraction à la navette | Lieu de film, plan original non fidèle, scénario ORI, cadre « Simulation » |

Présence : le jeune coureur de F92 dans la Survie de son film à partir de sept minutes ; le stade jeune de F79 dans les Archives seulement (décision 41) ; les douze castes dans les Archives après cinq minutes ; trois armes à Hadley, les sept dans les Archives.

Mesure : un pilote automatique gagne la carte sur douze graines sur douze ; ce n'est pas un test de jeu.

Points à trancher :

- Tranché le 12 décembre (décision 41) : le stade jeune de F79, hostile par invention de jeu, ne sort que dans les Archives. La horde de base de la carte du Nostromo devient le parasite du socle, avec l'adulte à partir d'une minute ; le pilote gagne encore sur les douze graines.
- L'éclatement d'une forme du pathogène et la longue portée du tireur d'élite ne sont pas codés.
- La quatrième carte est ajoutée hors de la liste du premier lot, par contournement, parce que le test de ce lot est lié à son registre.

Écartés par doute sur les noms ou les rôles : équipage infecté de P12, autres rôles de G13 et de G21, toute arme de G23.

## 10. Troisième lot : castes, armes et PNJ (12 décembre 2026)

Registre `data/content-lot3.v142.json`, module `prototype/contenu-lot3-v142.mjs`, validateur `scripts/validate_content_lot3_v142.py`. Même règle qu'au §1 : testé en Node, visuel BLOCKOUT, noms et sources rappelés de mémoire, à vérifier sur l'œuvre. Rien n'a été vu dans un navigateur.

| Famille | Contenu | Présence |
| --- | --- | --- |
| Castes (7) | Stades naissants de F97, C17 et F24 ; un guerrier de G13 ; un parasite de G14 ; un Crusher de G21 ; un parasite de G23. Comportements déjà codés | Archives seulement, après cinq minutes (décision 41 appliquée aux stades naissants) |
| Armes (4) | Trois de G13 (fusil à pompe, pistolet de service, variante du fusil à impulsion), une de G21. Motifs déjà codés | Règle d'époque du second lot |
| PNJ (12) | Quatre familles (décision 43), voir ci-dessous | Un PNJ par partie, placé par la graine |

### PNJ non hostiles

Les PNJ sont des archétypes génériques, jamais les personnages nommés des films.

| Famille | Entrées | État |
| --- | --- | --- |
| Survivants à secourir | Colon survivant (F86), équipier civil de remorqueur (F79), survivant de Sévastopol (G14) | Codés et testés |
| Alliés combattants | Marine isolé (F86), garde armé de la colonie (ORI) | Spécifiés, non codés |
| Personnel de service | Médecin de colonie et synthétique de service (ORI) : codés ; technicien et armurier de poste (ORI) : spécifiés | Partiel |
| Humains neutres ou ambigus | Employé de la Compagnie (ORI) et détenu de la fonderie (F92) : codés comme suiveurs ; pillard sur ses gardes (G14) : spécifié | Partiel |

Mécanisme codé, création ORI : le joueur touche le PNJ, qui le suit alors jusqu'à l'extraction et rapporte une prime de score. Quatre comportements : suit, se cache tant qu'un ennemi est proche, panique et fuit l'ennemi, soigne le joueur à courte distance. **Depuis la v1.43, le PNJ est vulnérable** ([chapitre 180 §4](180_V143_MECANIQUES_GENRE.md)). Combat, réparation, ravitaillement et trahison ne sont pas codés.

Points à trancher :

- Un PNJ invulnérable ne crée aucune tension d'escorte.
- Les « neutres » se comportent pour l'instant comme des survivants ; rien ne les rend ambigus.

## 11. Quatrième lot et fiches de Dossier (12 décembre 2026)

Registres `data/content-lot4.v143.json` et `data/dossier-fiches.v143.json`. Noms et sources rappelés de mémoire, **à vérifier sur l'œuvre** ; visuel BLOCKOUT ; rien vu en navigateur, aucun équilibrage mesuré.

**Castes (6)**, Archives seulement, après cinq minutes, sur des comportements déjà codés :

| Nom | Source | Classement | Comportement |
| --- | --- | --- | --- |
| Facehugger de l'Auriga | F97 | film | nuée |
| Soldat de l'Auriga | F97 | film, hostile par adaptation de jeu | tir |
| Facehugger du Covenant | C17 | film | nuée |
| Facehugger (jeu de 2013) | G13 | jeu sous licence | nuée |
| Synthétique de combat Guardian | G21 | jeu sous licence | tir |
| Synthétique de combat Incinerator | G21 | jeu sous licence | masse au contact |

Non codés : la prise au visage des trois facehuggers, le jet de flammes de l'Incinerator.

**Armes (3)**, sur des motifs existants :

| Nom | Source | Classement | Motif | Présence |
| --- | --- | --- | --- | --- |
| Exosquelette de manutention P-5000 | F86 | film, outil détourné | mêlée | Hadley et Archives |
| Chalumeau ionique de Sévastopol | G14 | jeu sous licence, outil détourné | cône | Archives |
| Fusil L33 Pike | G21 | jeu sous licence | rafale | Archives |

**PNJ (3)** : les trois rôles laissés « spécifiés » au §10 sont codés et testés sous des identifiants neufs (le registre du troisième lot est gelé et les garde « spécifiés ») :

- **Technicien de poste** (ORI) : remet à plein les munitions des sentinelles proches du poste, trois fois par partie.
- **Armurier de comptoir** (ORI) : recharge les armes, trois fois, dix secondes entre deux services.
- **Pillard guetteur** (G14) : neutre si le joueur l'approche sans avoir tiré ni frappé depuis deux secondes, hostile sinon. « Arme sortie » est ainsi interprété parce que le tir est automatique : **à confirmer**.

Un poste par partie des Archives, placé par la graine sans tirage, absent du défi quotidien. Le PNJ de poste ne bouge pas et n'est ni visé ni blessé. Non codé : la réparation d'une porte.

**Fiches de Dossier** : 131 fiches (41 castes, 34 armes, 13 archétypes, 18 entrées de faction, 10 cartes, 15 PNJ), chacune avec nom, source, classement, statut et deux ou trois phrases originales sur le rôle de jeu. Le décompte verrouillé des Dossiers existants n'est pas modifié. Un Dossier découvert affiche la nouvelle fiche ; un bloc repliable « Répertoire v1.42 et v1.43 » liste les 51 fiches sans Dossier à découvrir.

Écartés : matraque électrique de Sévastopol (identifiant déjà pris par le contrat Seegson) ; plusieurs ennemis et armes de G21 aux noms incertains ; tout G23 ; le facehugger royal de F92 (édition longue seulement) ; les jeux sans code d'œuvre au projet ; l'autre continuité.
