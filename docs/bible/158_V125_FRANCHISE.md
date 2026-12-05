# 158 — Prototype v1.25 : franchise complète en ennemis, classes USCM, armes manquantes, Survie par film

**Version :** v1.25 · **Date :** 5 décembre 2026 · **Suite de :** [157](157_V124_CONTRATS_META.md).

**Portée.** Ce chapitre décrit ce que le prototype navigateur exécute, ce que les tests Node vérifient et ce qu'un bot invulnérable a mesuré. **Aucun playtest humain n'a eu lieu.** Toutes les valeurs (PV, vitesses, dégâts, cadences, temps de recharge) sont des réglages de prototype, pas un équilibrage. Les ennemis et les armes sont dessinés en **Canvas procédural marqué « prototype »** : aucune image n'a été générée, aucun sprite n'a été produit, aucune fidélité visuelle n'est revendiquée (chapitres [03](03_ART_AUDIO.md), [12](12_PIPELINE_VISUEL_1_1.md)).

Registres : `data/franchise-roster.v125.json`, `data/franchise-arsenal.v125.json`, `data/prototype-v125.json`, `data/film-survivals.v125.json` (mesure). Contrôle : `scripts/validate_prototype_v121.py` et `prototype/franchise.test.mjs`.

## 1. Décisions du propriétaire (5 décembre 2026)

| Sujet | Décision |
| --- | --- |
| Xénos et créatures | Films + jeux licenciés (Colonial Marines, Isolation, Fireteam Elite) ; **pas d'AvP** |
| Synthétiques | Les synthétiques hostiles du canon deviennent des ennemis. Bishop, Call et Walter sont **jouables** et existent **aussi** en copies reprogrammées ennemies (**ORI**) |
| Classes USCM | Les deux : classes jouables et escouades humaines ennemies |
| Intégration | Archives (simulation mixte) + **une Survie par film** |
| Armes | Films + jeux licenciés |
| Visuels | Canvas procédural marqué « prototype », aucune image générée |
| Livraison | Un seul bloc |

## 2. Classement des sources

- **Film** (`canon_film`) : la créature, le personnage ou l'objet est montré dans le film. Son **comportement en horde** reste une **adaptation de gameplay** : *Alien* (1979) ne montre qu'une seule créature, la Survie Nostromo en aligne des dizaines.
- **Jeu licencié** (`licensed_game`) : présent dans G13 (*Aliens: Colonial Marines*), G14 (*Alien: Isolation*) ou G21 (*Aliens: Fireteam Elite*). Le classement ne remplace pas la règle de vérité de [06](06_CANON.md) : un jeu ne prime jamais sur un film.
- **Univers étendu** (`extended`) : manuel technique, romans, références secondaires (M42A, M83 SADAR, soldats de l'UPP).
- **ORI** : création du projet (synthétique de combat Weyland-Yutani, copies reprogrammées de Bishop, Call et Walter, classes Éclaireur et Technicien).
- `sourceStatus` : `film_seen` = présence attestée dans le film ; `game_seen` = présence attestée dans le jeu ; `to_verify` = nom ou détail à confirmer sur image avant tout asset. Aucun de ces statuts n'est une vérification visuelle **VERIFIED_FILM** ; tous restent au mieux **REF_GATHERED** au sens de l'audit de contenu.

## 3. Ennemis de la franchise (`prototype/franchise-roster.mjs`)

36 ennemis, préfixe `fr_`, rayon ≤ 17 px (contrat de sauvegarde). Chaque ennemi a une famille (`xeno`, `pathogen`, `synthetic`, `human`) et un archétype de comportement. Seuls les xénos laissent une flaque d'acide en mourant. L'impulsion EMP et la capacité de Call neutralisent les synthétiques.

| ID | Nom | Famille | Source | Classement | Statut source | Archétype | PV | Vit. | Dégâts |
| --- | --- | --- | --- | --- | --- | --- | ---: | ---: | ---: |
| `fr_big_chap` | Big Chap (Drone adulte) | xeno | F79 | Film | film_seen | stalker | 42 | 70 | 10 |
| `fr_runner` | Runner (Dragon) | xeno | F92 | Film | film_seen | charger | 32 | 92 | 8 |
| `fr_resurrection_warrior` | Guerrier cloné de l'Auriga | xeno | F97 | Film | film_seen | chaser | 36 | 74 | 8 |
| `fr_newborn` | Newborn | xeno | F97 | Film | film_seen | brute | 160 | 50 | 16 |
| `fr_hammerpede` | Hammerpede | pathogen | P12 | Film | film_seen | leaper | 14 | 88 | 5 |
| `fr_infected_fifield` | Fifield muté | pathogen | P12 | Film | film_seen | brute | 90 | 55 | 14 |
| `fr_deacon` | Deacon | pathogen | P12 | Film | film_seen | chaser | 50 | 80 | 10 |
| `fr_trilobite` | Trilobite | pathogen | P12 | Film | film_seen | spawner | 200 | 34 | 14 |
| `fr_neomorph` | Néomorphe | pathogen | C17 | Film | film_seen | leaper | 34 | 92 | 9 |
| `fr_bloodburster` | Bloodburster (néomorphe juvénile) | pathogen | C17 | Film | film_seen | swarm | 8 | 110 | 3 |
| `fr_spore_pod` | Sac de spores | pathogen | C17 | Film | film_seen | pod | 12 | 0 | 6 |
| `fr_protomorph` | Protomorphe | xeno | C17 | Film | film_seen | chaser | 60 | 84 | 11 |
| `fr_romulus_warrior` | Xénomorphe de Renaissance | xeno | F24 | Film | film_seen | chaser | 34 | 76 | 8 |
| `fr_offspring` | Offspring | xeno | F24 | Film | film_seen | brute | 200 | 48 | 18 |
| `fr_praetorian` | Prétorien | xeno | G21 | Jeu licencié | to_verify | brute + garde | 120 | 58 | 14 |
| `fr_crusher` | Crusher | xeno | G13 | Jeu licencié | game_seen | charger + garde | 140 | 54 | 16 |
| `fr_boiler` | Boiler | xeno | G13 | Jeu licencié | to_verify | exploder | 40 | 62 | 22 |
| `fr_lurker` | Lurker | xeno | G13 | Jeu licencié | game_seen | stalker | 40 | 80 | 10 |
| `fr_raven` | Raven | xeno | G13 | Jeu licencié | game_seen | brute + garde | 260 | 46 | 20 |
| `fr_prowler` | Prowler | xeno | G21 | Jeu licencié | game_seen | stalker | 30 | 88 | 8 |
| `fr_burster` | Burster | xeno | G21 | Jeu licencié | game_seen | exploder | 26 | 78 | 16 |
| `fr_fte_runner` | Runner (Fireteam Elite) | xeno | G21 | Jeu licencié | game_seen | swarm | 16 | 104 | 5 |
| `fr_isolation_drone` | Drone de Sévastopol | xeno | G14 | Jeu licencié | game_seen | stalker | 90 | 82 | 12 |
| `fr_ash` | Ash | synthetic | F79 | Film | film_seen | brute | 70 | 66 | 14 |
| `fr_david` | David | synthetic | C17 | Film | film_seen | spawner | 80 | 60 | 8 |
| `fr_rook` | Rook | synthetic | F24 | Film | film_seen | ranged | 60 | 40 | 6 |
| `fr_andy_reprogrammed` | Andy reprogrammé | synthetic | F24 | Film | film_seen | ranged | 55 | 62 | 6 |
| `fr_wy_combat_synth` | Synthétique de combat Weyland-Yutani | synthetic | ORI | **ORI** | film_seen | ranged | 70 | 64 | 8 |
| `fr_bishop_copy` | Copie reprogrammée de Bishop | synthetic | ORI | **ORI** | film_seen | leaper | 50 | 96 | 9 |
| `fr_call_copy` | Copie reprogrammée de Call | synthetic | ORI | **ORI** | film_seen | ranged | 45 | 78 | 6 |
| `fr_walter_copy` | Copie reprogrammée de Walter | synthetic | ORI | **ORI** | film_seen | brute | 90 | 66 | 12 |
| `fr_wy_commando` | Commando Weyland-Yutani | human | F92 | Film | film_seen | ranged | 40 | 64 | 6 |
| `fr_wy_pmc` | Mercenaire Weyland-Yutani | human | G13 | Jeu licencié | game_seen | ranged | 46 | 66 | 6 |
| `fr_upp_soldier` | Soldat de l'UPP | human | EXT | Univers étendu | to_verify | ranged | 42 | 64 | 6 |
| `fr_seegson_marshal` | Marshal de Sévastopol | human | G14 | Jeu licencié | game_seen | ranged | 40 | 60 | 6 |
| `fr_sevastopol_survivor` | Survivant hostile de Sévastopol | human | G14 | Jeu licencié | game_seen | chaser | 28 | 70 | 6 |

### Archétypes

Le temps d'armement (`rWindup`) est toujours télégraphié à l'écran (ligne pointillée) avant un bond, une charge ou un tir.

| Archétype | Comportement |
| --- | --- |
| chaser | Poursuite au contact |
| swarm | Nuée rapide et fragile |
| leaper | Bond télégraphié |
| stalker | Embuscade : invisible au-delà de 130 px hors détecteur, puis bond |
| charger | Charge en ligne droite après un temps d'armement |
| brute | Lourd : repousse le Marine au contact |
| ranged | Tir à distance télégraphié, garde ses distances |
| exploder | Éclate au contact |
| spawner | Invoque des petits |

- **Traqueur** (`stalker`) : caché au-delà de 130 px tant que le balayage du détecteur ne le couvre pas, visible pendant son bond (`rosterConcealed`).
- **Garde** (Praetorian, Crusher, Raven) : dégâts reçus ×0,5 sur un arc frontal de 60° (`rosterHurtFactor`).
- **Invocateur** : Trilobite → hammerpedes, David → bloodbursters ; 2 par cycle de 6 s, 6 vivants au plus.
- **Capsule de spores** : immobile, libère 6 spores (projectiles `spore`) à moins de 80 px puis disparaît.

## 4. Armes manquantes (`prototype/franchise-arsenal.mjs`)

16 armes. L'**objet** vient de la source indiquée ; cadence, dégâts, rangs et **évolution** sont des **adaptations de gameplay** (l'évolution est toujours ORI, [06](06_CANON.md)). Recette d'évolution : arme rang 8 + passif indiqué rang 3, coffre d'élite, comme les armes existantes.


| ID | Arme | Source | Classement | Statut source | Motif | Chargeur | Intervalle | Dégâts | Évolution (ORI) |
| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | --- |
| `weapon_ithaca37` | Fusil à pompe Ithaca 37 | F86 | Film | film_seen | spread | 4 | 46 | 7 | Chevrotine lourde |
| `weapon_u1_launcher` | Lance-grenades U1 | F86 | Film | film_seen | rocket | 4 | 80 | 20 | Salve U1 |
| `weapon_m42a` | Fusil à lunette M42A | EXT | Univers étendu | to_verify | pierce | 6 | 70 | 26 | Tir traversant |
| `weapon_m83_sadar` | Lance-roquettes M83 SADAR | EXT | Univers étendu | to_verify | rocket | 1 | 210 | 48 | Ogive thermobarique |
| `weapon_m41ae2` | Fusil lourd M41A-E2 | G13 | Jeu licencié | game_seen | burst | 40 | 22 | 6 | Rafale lourde |
| `weapon_nostromo_incinerator` | Incinérateur du Nostromo | F79 | Film | film_seen | cone | 18 | 20 | 9 | Torche de coursive |
| `weapon_cattle_prod` | Aiguillon électrique | F79 | Film | film_seen | melee | 1 | 40 | 12 | Décharge en arc |
| `weapon_fiorina_lead` | Plomb en fusion de la fonderie | F92 | Film | film_seen | zone | 3 | 110 | 9 | Coulée de la fonderie |
| `weapon_johner_gun` | Fusil de Johner | F97 | Film | to_verify | spread | 2 | 40 | 9 | Double détente |
| `weapon_auriga_pistol` | Pistolet de l'équipage du Betty | F97 | Film | to_verify | pierce | 10 | 22 | 12 | Tir de contrebandier |
| `weapon_prometheus_flamethrower` | Lance-flammes de l'expédition Prometheus | P12 | Film | film_seen | cone | 22 | 18 | 10 | Purge stérile |
| `weapon_covenant_rifle` | Fusil d'assaut du Covenant | C17 | Film | to_verify | burst | 30 | 20 | 6 | Rafale de colon |
| `weapon_seegson_revolver` | Revolver de Sévastopol | G14 | Jeu licencié | game_seen | pierce | 6 | 40 | 22 | Balle magnum |
| `weapon_bolt_gun` | Pistolet à goujons | G14 | Jeu licencié | game_seen | pierce | 3 | 60 | 30 | Goujon traversant |
| `weapon_molotov` | Cocktail Molotov | G14 | Jeu licencié | game_seen | zone | 2 | 120 | 8 | Mur de flammes |

Motifs de tir : `spread` (gerbe), `pierce` (perforant), `burst` (rafale), `rocket` (projectile explosif), `cone` (flammes, incendiaire), `melee` (arc au contact, étourdit 0,5 s les non-élites), `zone` (flaque persistante). Les armes à flammes et le cocktail Molotov sont incendiaires pour les directives.

## 5. Classes USCM et synthétiques jouables (`prototype/heroes.mjs`)

Les rôles viennent d'*Aliens* (1986) ; passifs et capacités sont des adaptations de gameplay, jamais des faits de film.

| Héros | Classe | Source | Arme de départ | Passif | Capacité (recharge) |
| --- | --- | --- | --- | --- | --- |
| Sgt. Al Apone | Sergent | F86 | M41A | +5 % de dégâts par arme équipée | Formation : 2 sentinelles 10 s (60 s) |
| Pvt. Ricco Frost | Démolition | F86 | Grenades | Explosions +20 % | Charges maîtrisées : 3 mines (45 s) |
| Cpl. Dietrich | Infirmière de combat | F86 | M41A | 1 PV toutes les 3 s | Trousse de combat : +40 PV, ralentissement retiré (50 s) |
| Lt. Gorman | Officier | F86 | Pistolet | +10 % d'XP | Commandement : armes 30 % plus rapides 8 s (50 s) |
| Cpl. Ferro | Pilote | F86 | Pistolet | Vitesse +8 % | Passage de mitraillage : 6 impacts en ligne (55 s) |
| Bishop | Synthétique | F86 | Motion tracker + M41A de secours | Insensible à l'acide au sol | Diagnostic : détection 900 px et +20 % de dégâts 6 s (45 s) |
| Annalee Call | Synthétique (Auton) | F97 | Pistolet de l'équipage du Betty | Armes de soutien 10 % plus rapides | Prise de contrôle : synthétiques neutralisés 6 s, autres ralentis de 50 % à moins de 300 px (50 s) |
| Walter | Synthétique | C17 | Fusil d'assaut du Covenant | −15 % de dégâts reçus | Garde rapprochée : −60 % de dégâts reçus 6 s (50 s) |
| Éclaireur | Classe générique | **ORI** | M42A | Portée +20 % | Tir de précision : +40 % de dégâts 6 s (40 s) |
| Technicien | Classe générique | **ORI** | Mines | Rechargement −20 % | Déploiement rapide : 1 sentinelle (45 s) |

Les dix héros v1.25 n'avaient **pas de condition de déblocage** en v1.25 (disponibles d'office). **Mise à jour v1.26** : une condition par héros, verrouillée en Survie ([159](159_V126_SECTEURS_ESCOUADES_DOSSIERS.md) §3, [22](22_MODES_META_ECONOMY.md) §4).

Classes (`USCM_CLASSES`) : Fusilier, Smartgunner, Sergent, Démolition, Infirmier de combat, Officier, Pilote, Synthétique, Éclaireur (ORI), Technicien (ORI).

Escouades humaines ennemies : commando WY (*Alien 3*), PMC WY (G13), soldat de l'UPP (EXT), marshal Seegson et survivant de Sévastopol (G14). Ce sont des tireurs à distance (archétype `ranged`, garde ses distances) ou des poursuivants ; ils ne laissent pas d'acide.

## 6. Continuité (bible 06, « un chapitre = une continuité »)

| Contrat | Héros, armes et ennemis admis |
| --- | --- |
| Extraction, Survie, Survie : convoi APC | **Sphère F86** : F86 + EXT + G13 + G21 + ORI |
| Survie par film | Le film du contrat + ORI |
| Archives (`mission_salvage`) | Tout ; bandeau **SIMULATION** ; après 45 s, 30 % des apparitions viennent du registre de la franchise (boss de film : 4 % de ces tirages) |
| Opérations, Entraînement | Inchangé |

`create` refuse un héros ou une arme hors de la continuité du contrat ; la sauvegarde refuse la même falsification ; le menu masque les héros et les armes non admis. Les offres de montée de niveau ne proposent que des armes admises.

## 7. Survie par film

Six contrats de 30 min sur la chronologie de la Survie (élite finale à 24:00, extraction à 25:00). L'élite finale porte la silhouette du boss du film (`skin`). Les embuscades de conduit utilisent le type de base de la horde du film. Mallette de terrain, bruiteur, crédits de réquisition et méta s'appliquent ; directives, alerte et défi quotidien restent réservés aux contrats de 22 §4.


| Contrat | Film | Horde (type, dès s, poids) | Élite finale |
| --- | --- | --- | --- |
| `mission_survival_f79` | F79 | fr_big_chap 0 s ×1 ; egg 120 s ×0.14 ; hugger 300 s ×0.1 ; fr_ash 600 s ×0.04 | Big Chap |
| `mission_survival_f92` | F92 | fr_runner 0 s ×1 ; hugger 420 s ×0.05 ; fr_wy_commando 900 s ×0.08 | Dragon |
| `mission_survival_f97` | F97 | fr_resurrection_warrior 0 s ×1 ; egg 120 s ×0.12 ; hugger 300 s ×0.1 | Newborn |
| `mission_survival_p12` | P12 | fr_deacon 300 s ×1 ; fr_hammerpede 0 s ×0.5 ; fr_infected_fifield 480 s ×0.08 | Trilobite |
| `mission_survival_c17` | C17 | fr_neomorph 0 s ×1 ; fr_bloodburster 0 s ×0.3 ; fr_spore_pod 60 s ×0.1 ; fr_protomorph 600 s ×0.25 ; egg 900 s ×0.06 ; hugger 900 s ×0.06 ; fr_david 1200 s ×0.02 | Protomorphe alpha |
| `mission_survival_f24` | F24 | fr_romulus_warrior 0 s ×1 ; hugger 0 s ×0.35 ; egg 180 s ×0.1 ; fr_andy_reprogrammed 600 s ×0.03 ; fr_rook 900 s ×0.03 | Offspring |

David n'apparaît pas dans la Survie *Prometheus* : son invocation produit des bloodbursters, créatures d'*Alien: Covenant* (écart relevé par la mesure, corrigé avant livraison).

Arme de départ proposée (`FILM_STARTERS`) : incinérateur du Nostromo (F79), plomb en fusion (F92), fusil de Johner (F97), lance-flammes de l'expédition (P12), fusil du Covenant (C17), F44AA (F24). Les valeurs de l'incinérateur, du plomb et du fusil de Johner ont été **réglées en v1.26** ([159](159_V126_SECTEURS_ESCOUADES_DOSSIERS.md) §6) ; le tableau du §4 garde les valeurs v1.25.

**Limite importante (v1.25)** : les six Survies se jouaient **sur le secteur modulaire de Hadley's Hope**. **Mise à jour v1.26** : chaque film a son secteur modulaire (squelette fixe partagé, voir [159](159_V126_SECTEURS_ESCOUADES_DOSSIERS.md) §2).

## 8. Mesures

Script : `node scripts/sim_survival_seeds.mjs 2 --film` → `data/film-survivals.v125.json` (v22.23.5). Méthode : Même bot que BL-COH-01 (invulnérable, offres classées vers l'évolution, relais activé d'office, élite finale comptée vaincue 30 s après son apparition), Marine (Rain pour le F44AA) avec l'arme de départ du film.

**Résultat : passé** — sur les 12 parties (6 films × 2 seeds) : 25:00 atteint, élite finale à 24:00 avec la silhouette du boss du film, extraction ouverte à 25:00, aucune menace hors du film.

| Contrat | Héros, arme | Niveau final | Éliminations | Pic 20–25 min | 1re évolution | Menaces vues | Temps de calcul |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| `mission_survival_f79` | marine, `weapon_nostromo_incinerator` | 48–50 | 7063–7064 | 259–260 | 324–430 s | egg, elite, fr_ash, fr_big_chap, hugger | 22–23 s |
| `mission_survival_f92` | marine, `weapon_fiorina_lead` | 44–47 | 7877–8014 | 259–259 | 429–437 s | elite, fr_runner, fr_wy_commando, hugger | 17–18 s |
| `mission_survival_f97` | marine, `weapon_johner_gun` | 42–45 | 6780–6845 | 259–260 | 482–547 s | egg, elite, fr_resurrection_warrior, hugger | 20–25 s |
| `mission_survival_p12` | marine, `weapon_prometheus_flamethrower` | 46–48 | 7652–7783 | 259–259 | 439–445 s | elite, fr_deacon, fr_hammerpede, fr_infected_fifield | 22–23 s |
| `mission_survival_c17` | marine, `weapon_covenant_rifle` | 46–48 | 5646–6426 | 260–260 | 360–434 s | egg, elite, fr_bloodburster, fr_david, fr_neomorph, fr_protomorph, fr_spore_pod, hugger | 16–19 s |
| `mission_survival_f24` | rain_carradine, `weapon_f44aa` | 38–43 | 7164–7200 | 259–259 | 423–474 s | egg, elite, fr_andy_reprogrammed, fr_romulus_warrior, fr_rook, hugger | 20–21 s |

**Limites** : Prouve la tenue structurelle (25:00 sans blocage, horde du seul film, boss du film à 24:00) ; ne mesure ni difficulté, ni plaisir, ni lisibilité, ni fidélité visuelle. Deux seeds par film seulement. Le temps de calcul est celui de la simulation Node sans rendu, pas une mesure de fréquence d'image.

## 9. Tests réellement exécutés

- `node --test prototype/*.test.mjs` : **343 réussis, 0 échec**.
- `prototype/franchise.test.mjs` (14 tests) : registre synchronisé avec `data/` ; les 36 ennemis apparaissent et agissent 4 s ; bond télégraphié, tir cinétique, éclatement, 6 spores, invocation ; traqueur caché puis révélé par le détecteur ; garde frontale ×0,5 ; acide réservé aux xénos ; 6 Survies de film sans aucune menace hors du film pendant 260 s ; élite finale à 24:00 avec la silhouette du boss, restaurée par la sauvegarde ; continuité (refus, admission, offres) ; les 16 armes blessent ; aiguillon qui étourdit ; les 10 héros déclenchent leur capacité ; sauvegarde restaurée à l'identique et 7 falsifications refusées ; mélange des Archives ; héros v1.25 non verrouillés en Survie ; sauvegarde en plein tir pour chacune des 16 armes et après chaque capacité de héros.
- Chromium (Playwright, fichiers servis depuis le disque) : Survie Origae-6, Survie Nostromo et Archives chargées sans erreur JavaScript ; HUD « Franchise n » ; menus filtrés par continuité ; page d'accueil avec 6 liens de Survie par film.

## 10. Risques de performance

- Les archétypes ajoutent un appel de comportement par ennemi de la franchise et par tick ; plafond d'ennemis inchangé (260 en Survie).
- Les dessins Canvas procéduraux tracent 10 à 25 primitives par ennemi ; non mesurés au banc de densité (`?densite=N` n'utilise que des Guerriers). À mesurer avant de viser 500 ennemis de la franchise à l'écran (BL-COH-37).
- Les spores et tirs humains partagent le plafond de 1 500 projectiles ennemis.

## 11. Reste à faire

Voir [14](14_BACKLOG_EXECUTION.md), suivi v1.25 : BL-COH-35 à BL-COH-41.
