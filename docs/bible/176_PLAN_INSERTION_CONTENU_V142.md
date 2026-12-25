# 176 — Plan d'insertion du contenu manquant (v1.42)

**Statut :** plan, 12 décembre 2026. Demande du propriétaire : insérer les castes, armes, archétypes, factions et cartes manquants des films, des jeux et des comics, et mener en parallèle les trois chantiers de code de la campagne. Un premier lot est codé : voir [178](178_V142_CONTENU_INSERE.md). Le reste du chapitre demeure un plan. Les listes sont dressées de mémoire des œuvres : chaque nom est **à vérifier sur l'œuvre** avant d'entrer dans un registre.

## 1. Limite de la fidélité visuelle

La demande vise une fidélité 1:1. Elle se découpe en deux parts, qui n'ont pas le même sort.

| Part | Ce qui peut être fait ici | Ce qui ne peut pas l'être |
| --- | --- | --- |
| Règles et données | Nom, source, époque, comportement, statistiques, lieu, plan de salle : fidèles à l'œuvre, vérifiables | Rien |
| Image et son | Silhouettes originales par archétype, dessinées par code, marquées BLOCKOUT | Reproduire à l'identique une créature, un personnage ou un décor protégé. Cela demande des références autorisées, des droits et une revue humaine ([12](12_PIPELINE_VISUEL_1_1.md), [31](31_ANIMATION_CAMERA_ART.md)) |

Conséquence : toute entrée ajoutée porte deux statuts séparés. Le statut de règles peut atteindre `tested`. Le statut visuel reste `BLOCKOUT` tant que le propriétaire n'a pas fourni et fait valider un sprite. Aucun élément n'est déclaré fidèle par un validateur.

## 2. Castes et créatures

Présent en v1.41 : types de base de la sphère d'*Aliens* (guerrier, facehugger, chestburster, œuf, Reine, cracheur) et 36 entrées de franchise ([09](09_ENEMIES_BOSSES.md)).

| Source | Présent | Manquant, à vérifier sur l'œuvre |
| --- | --- | --- |
| F79 | Créature du film, Ash | Stades intermédiaires du film (facehugger et chestburster propres à l'époque) |
| F92 | Coureur, commando | Stade jeune du coureur ; édition F92-AC : hôte différent |
| F97 | Guerrier cloné, Nouveau-né, nageur | Reine clonée, clones ratés de la série 1 à 7 |
| P12, C17 | Onze entrées | Ingénieur, équipage infecté |
| F24 | Quatre entrées | Facehuggers en essaim (déjà en expédition, absents du registre de Survie) |
| G13 | Crusher, Boiler, Lurker, Raven, cracheur | Soldats et officiers de la Compagnie par rôle |
| G14 | Drone, marshal, survivant, Working Joe | Variantes de Working Joe, pillards |
| G21 | Praetorian, Prowler, Burster, coureur | Drone, cracheur, guerrier, synthétiques de combat par rôle, créatures du pathogène |
| *Aliens: Dark Descent* (2023) | Aucune ; code de continuité à créer | Toutes ses castes et la secte de la lune Lethe |
| Jeux antérieurs (bornes d'arcade, portables, *Aliens: Infestation*) | Aucune | À recenser jeu par jeu |
| Comics et romans (EXT) | Soldat de l'UPP | Castes propres aux comics ; à recenser série par série |
| Jouets et dérivés | Aucune | Hors périmètre sauf décision contraire |

Les œuvres croisées avec une autre licence de créature ne sont pas dans le périmètre : elles relèvent d'autres droits. À rouvrir seulement sur décision du propriétaire.

## 3. Armes

Présent en v1.41 : 30 armes ([25](25_ARSENAL_EQUIPMENT.md)).

| Famille | Manquant, à vérifier sur l'œuvre |
| --- | --- |
| Marines de 2179 | Armes de poing et armes blanches portées dans le film, charges de démolition, équipement de soudure et de découpe |
| F79, G14 | Outils détournés du film et du jeu : harpon, outils de maintenance, engins artisanaux de Sévastopol |
| F92 | Outils de la fonderie, torches |
| F97 | Armes personnelles des mercenaires, armes des soldats du bord |
| P12, C17 | Armes de la sécurité des deux expéditions |
| F24 | Reste de l'équipement de la station |
| G13, G21, Dark Descent | Arsenal étendu de chaque jeu, par catégorie |
| Factions | Armes de l'UPP et des forces privées de la Compagnie (EXT) |

Chaque arme entre par un motif de tir déjà existant quand il convient ; un nouveau motif se justifie par un comportement que l'œuvre montre.

## 4. Archétypes et factions

| Groupe | Présent | Manquant |
| --- | --- | --- |
| Colonial Marines | 17 héros et classes | Burke, Spunkmeyer, Wierzbowski, Crowe (**décidé : tous jouables**, BL-LORE-20) ; rôles d'équipage de bord |
| Synthétiques | Bishop, Call, Walter, Andy ; copies hostiles | Modèles par époque, Working Joe jouable ou allié à trancher |
| Survivants | Colons et habitants de la campagne | Détenus, équipage de remorqueur, équipe scientifique, récupérateurs : un archétype par époque |
| Weyland-Yutani | Commando, force privée, synthétique de combat | Scientifiques, cadres, équipes de récupération |
| Autres factions | Un soldat de l'UPP, marshal de Seegson | UPP par rôle, Seegson, mercenaires indépendants, secte de *Dark Descent*, administrations coloniales |

## 5. Cartes

Trois formes sont demandées. Chacune se rattache à un mode de la hiérarchie ([00](00_VISION.md)).

| Forme | Définition | Présent en v1.41 | Manquant |
| --- | --- | --- | --- |
| Fermée | Un lieu borné, une partie, une extraction | Contrats de combat, Opération de la Reine, Route de la Betty, six Survies de film | Lieux de film non couverts ; lieux de jeux et de comics |
| Sans fin | Même lieu, durée illimitée, score | Une Survie sans fin | Une variante sans fin par lieu fermé |
| Semi-ouverte à campagne | Monde parcouru sur plusieurs sessions | Campagne de Hadley ; huit autres mondes d'expédition sans structure de campagne | Campagne par œuvre ; cadre « après » (Hadley en ruine, Derelict, Sulaco) |

Lieux candidats par source, à confirmer un par un : remorqueur et navette (F79) ; Sulaco, processeur, ruche (F86) ; prison et fonderie (F92) ; vaisseau de recherche et navire des mercenaires (F97) ; vaisseaux et sites des deux expéditions (P12, C17) ; station en deux modules (F24) ; station commerciale (G14) ; sites de la lune Lethe (*Dark Descent*) ; raffinerie et ruines (G21) ; lieux des comics (EXT).

**Fidélité des plans.** Un plan n'est fidèle que s'il s'appuie sur une source vérifiable : plans de production publiés, manuel technique, ou relevé plan par plan. À défaut, le lieu est déclaré ADAPTED et non fidèle. Règle de véhicule décidée : matériel hors d'époque admis sous bandeau « Simulation » ; **matériel d'époque obligatoire** quand la mission reproduit fidèlement une situation de l'œuvre.

## 6. Ordre de travail

Les trois chantiers de code avancent en parallèle ; le contenu s'insère ensuite par lots, une source à la fois.

| Lot | Contenu | Tickets |
| --- | --- | --- |
| A | Corrections de lore dans le code, quatre héros ajoutés | BL-LORE-01 à 10, 17, 20 |
| B | Campagne de rang 1 | BL-LORE-18 |
| C | Fin de campagne : terminal, générateur, sort du matériel, bilans | BL-LORE-15 |
| D | Inventaire vérifié par source : castes, armes, archétypes, factions, lieux | BL-LORE-21 |
| E | Insertion par lots, règles d'abord, visuel en BLOCKOUT | BL-LORE-22 |
| F | Cartes : sans fin par lieu, puis campagnes par œuvre | BL-LORE-23 |

## 7. Conditions d'acceptation

1. Aucune entrée n'entre dans un registre sans source, époque et édition.
2. Statut de règles et statut visuel séparés pour chaque entrée.
3. Aucun mélange d'époques hors Archives et simulations.
4. Chaque lot passe les validateurs et les tests ; une partie complète par carte ajoutée.
5. Aucun texte ne déclare une fidélité visuelle sans revue humaine consignée.
