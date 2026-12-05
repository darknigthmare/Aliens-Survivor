# 155 — Survie v1.22 : secteur modulaire, horde, élites et butin

**Version :** v1.22 · **Date :** 5 décembre 2026 · **Suite de :** [154](154_SURVIE_CAPACITES_V121.md).

**Portée.** Ce chapitre couvre le prototype navigateur, les tests Node et 10 parties simulées par un bot. Aucun playtest humain n'a eu lieu. Toutes les valeurs sont des réglages de prototype, pas un équilibrage validé.

**Périmètre.** Tout ce chapitre s'applique au contrat **Survie (30 min)** uniquement. Extraction, Archives, Opérations et Entraînement gardent leur carte et leurs règles.

## 1. Résumé

| Axe | Livré | Ticket | Preuve |
| --- | --- | --- | --- |
| Level design | Secteur HYBRID : avant-poste fixe + 3 à 5 modules + 2 à 4 barricades par seed, validé par BFS | BL-COH-08 | 1 000 seeds sans repli, test de connexité totale |
| Ennemis | Meutes groupées, embuscades par conduits annoncées 1,5 s avant, élites par 2 puis 3, frénésie sous 40 % PV, grappes d'œufs dans les nids après 15:00 | BL-COH-21 | Tests unitaires, 10 seeds |
| Gameplay | Coffre d'élite ouvert au contact : évolution, **choix** si plusieurs, sinon 1 à 3 rangs | BL-COH-19 | Test de choix + sauvegarde |
| Gameplay | Caisses communes : soins 25 PV ou aimant d'échantillons | BL-COH-20 (partiel) | Tests |
| Gameplay | Une arme au rang 8 met son passif d'évolution en tête des offres | BL-COH-23 | 10/10 seeds évoluent avant 15:00 |
| Densité | Plafond Survie relevé à **260** après mesure du rendu | BL-COH-22 | Banc navigateur §5 |

## 2. Level design : secteur hybride (18_PROCEDURAL_LEVEL_DESIGN)

Classement : **design original**. Ce sont des modules de jeu, pas des plans de Hadley's Hope.

**Bloc fixe.** L'avant-poste de `core.layout()` ne bouge jamais : hangar, opérations, infirmerie, atelier, aile d'extraction, local technique, relais, sortie et trois conduits.

**Modules.** Ils sont creusés dans la roche autour du bloc fixe.

| Module | Taille (tuiles) | Fonction | Boucle |
| --- | --- | --- | --- |
| Dortoirs | 15 × 8, sous le hangar | Salle d'apparition, conduit, nid après 15:00 | Non |
| Laboratoire | 15 × 8, au-dessus du hangar | Salle d'apparition, conduit, nid après 15:00 | Non |
| Station radio | 16 × 6, nord-est | Relie opérations et aile est | Oui |
| Réservoirs | 17 × 8, sud-est | Relie local technique et aile est | Oui |
| Galerie de service | 2 × 5 | Raccourci opérations ↔ couloir principal | Oui |
| Coursive ouest | 4 × 2 | Raccourci hangar ↔ infirmerie, contourne le sas | Oui |

**Barricades.** Ce sont des caisses 2 × 2, posées sur 12 emplacements possibles dans les grandes salles. Elles dessinent des couloirs de circulation sans jamais fermer une salle.

**Contrat de validation** (`validSector`). Une tentative est rejetée si :
- elle n'a aucun module à boucle ;
- une ancre (départ, relais, sortie, conduits, caisses d'archives) n'est pas atteignable ;
- une barricade est à moins de deux tuiles d'une ancre ;
- une tuile de sol est isolée ;
- une barricade n'a pas de passage 3 × 3 sur au moins deux côtés.

Après 64 tentatives rejetées, le jeu reprend la carte authored. Sur 1 000 seeds testées en CI, ce repli n'arrive jamais ; il faut au plus 15 tentatives.

**Sauvegarde.** La liste des modules et des barricades est enregistrée, pas seulement la seed, comme le demande 18 §« Contraintes ». Une sauvegarde de Survie v1.21, sans secteur, se recharge sur la carte authored. Un secteur falsifié est refusé.

## 3. Ennemis et directeur (09, 11 §3–4, 23)

Toutes ces règles sont des **adaptations de gameplay** dans la continuité *Aliens* (1986). Aucune caste étendue n'est ajoutée en Survie.

| Règle | Valeur | Contre-jeu |
| --- | --- | --- |
| Meute | 1 contact + 1 toutes les 5 min, +1 au pic, 1 pendant l'accalmie, 7 au maximum. Les contacts apparaissent groupés autour d'un point d'apparition, à plus de 330 px du Marine. | La meute arrive d'une seule direction |
| Embuscade par conduit | Dès 8:00, 7 % des apparitions de Guerriers. Un conduit à 150–720 px est annoncé 90 ticks (1,5 s) à l'avance par un anneau ambré, « CONDUIT ×n » et un son. Au plus 3 annonces en attente. | S'éloigner, préparer une arme de zone |
| Élites | 1 avant 10:00, 2 jusqu'à 20:00, puis 3, conformément à 11 §3 | Garder les élites séparées |
| Frénésie | Sous 40 % de PV : vitesse ×1,35, dégâts +4, message et son | Finir l'élite vite ou temporiser |
| Nids | Après 15:00, les œufs arrivent par grappes de 3 dans les Dortoirs ou le Laboratoire. Au plus 15 œufs (6 avant). | Brûler le nid ou l'éviter |

**Plafond.** Il passe de 180 à **260** en Survie (§5).

**XP.** Un adulte donne **2 échantillons** en Survie au lieu de 3. Le +1 toutes les 10 minutes de 11 §2 n'est pas appliqué : la horde plus dense suffit à tenir la courbe.

## 4. Gameplay : butin et build

**Coffre d'élite.** Il s'ouvre au contact, sans touche (11 §5).
- Si une seule évolution est admissible, elle s'applique.
- Si plusieurs le sont, un panneau propose le choix (**BL-COH-19**). Ce choix est sauvegardé ; une offre d'évolution falsifiée est refusée.
- Sinon, le coffre donne 1 à 3 rangs d'arme, ou 25 PV si toutes les armes sont au rang 8.

**Caisse commune.** 0,16 % des éliminations, au plus 4 au sol.
- **+** soigne 25 PV.
- **◎** aspire tous les échantillons de la carte en 2 s : c'est l'aimant d'XP de 11 §5.
- « Écarter » et « Passer » : livrés en v1.23 ([156 §2](156_META_OPERATION_V123.md)).

**Recette visible.** Dès qu'une arme atteint le rang 8 sans être évoluée, son passif d'évolution passe en tête des offres tant qu'il est sous le rang 3. Avant cette règle, le passif du M41A n'était qu'au rang 2 au niveau 30 : la rotation fixe des offres le cachait.

## 5. Densité : mesures

**Simulation seule** (`scripts/bench_density.mjs`, Node 22, 4 cœurs ; brut : `data/density-benchmark.v122.json`)

| Ennemis | p95 ms/tick |
| ---: | ---: |
| 180 | 0,49 |
| 260 | 0,53 |
| 500 | 0,73 |
| 1 500 | 1,84 |

**Simulation + rendu Canvas** (`scripts/bench_render.cjs`, page `?densite=N`, Chromium 158 sans écran, 1280 × 900 ; brut : `data/density-render.v122.json`)

| Ennemis | Images/s | p95 image (ms) | Tient 60 im/s |
| ---: | ---: | ---: | --- |
| 100 | 60 | 16,8 | ✔ |
| 180 | 60 | 16,7 | ✔ |
| 250 | 59,5 | 16,8 | ✔ |
| 300 | 59,3 | 16,8 | ✔ |
| 350 | 55,3 | 33,3 | ✘ |
| 500 | 41,4 | 33,4 | ✘ (30 im/s ✔) |
| 1 500 | 15,9 | 66,8 | ✘ |

**Décision : plafond Survie à 260.**
- 300 Guerriers tiennent 60 im/s au p95.
- On garde une marge de 40 pour les tirs, l'acide et les effets, qui ne sont pas dans le banc.
- La rastérisation est logicielle : c'est une borne basse, pas la machine de référence de 24.

## 6. Parties simulées (10 seeds)

**Méthode** (`scripts/sim_survival_seeds.mjs` ; brut : `data/survival-seeds.v122.json`). Le bot :
- est invulnérable et tourne en rond ;
- va chercher coffres et caisses à moins de 900 px ;
- classe les offres vers l'évolution ;
- démarre avec le relais déjà activé.

| Mesure | 10 seeds | Cible (11) | Verdict |
| --- | --- | --- | --- |
| 25:00 atteint, élite finale 24:00, extraction 25:00 | 10/10 | 10/10 | ✔ BL-COH-01 |
| Pic d'actifs 20–25 min | 259 (plafond) | 200–400 | ✔ BL-COH-21 |
| Pic 15–20 min | 160–250 | 150–300 | ✔ |
| Pic 10–15 min | 108–175 | 100–180 | ✔ |
| Pic 5–10 min | 75–98 | 60–120 | ✔ |
| Niveau à 5:00 | 7–10 | 10 | Un peu lent |
| Niveau à 15:00 | 20–26 | 25 | ✔ |
| Niveau à 25:00 | 39–45 | 40 | ✔ |
| Première évolution | 5:03–7:33 | 10–15 min | ✔ BL-COH-23 (< 15:00), mais plus tôt que la cible |
| Évolutions par partie | 2–4 | — | — |
| Embuscades par partie | 65–96 | — | À juger en playtest |
| Caisses ramassées | 6–16 | 8–12 | ✔ en moyenne |
| Accalmies avant le boss | 7 de 20 s | ≥ 6, ≤ 40 s (11 §4) | ✔ par construction |

**Lecture.**
- La structure tient. La densité et la courbe d'XP suivent maintenant 11 §1 et §3.
- La première évolution arrive trop tôt pour la cible de 10–15 min, parce que le bot vise directement les évolutions. Un humain aura un autre rythme : à revoir au premier playtest.
- Le bot ne prouve ni la difficulté, ni la lisibilité d'une meute en pic.

## 7. Tests

`prototype/survival-sector.test.mjs` contient 15 tests :
- générateur sur 1 000 seeds, connexité totale, rejets ;
- sauvegarde et migration du secteur ;
- meutes groupées, embuscade annoncée puis lâchée ;
- élites groupées, frénésie, grappes d'œufs ;
- caisses ;
- coffres : rangs, évolution, choix sauvegardé ;
- recette visible ;
- plafond à 260.

La suite complète compte **271 tests**. La page a été vérifiée dans Chromium sans écran : une sauvegarde de Survie à 16:00 se recharge, et le module, les caisses et l'annonce « CONDUIT » sont dessinés, sans erreur console.

## 8. Reste à faire

| ID | Travail | Critère |
| --- | --- | --- |
| BL-COH-24 | Playtests filmés de la Survie v1.22 (3) | Lisibilité des meutes en pic, embuscades jugées justes, rythme d'évolution |
| BL-COH-25 | « Écarter » / « Passer » en montée de niveau | Tests + sauvegarde |
| BL-COH-26 | Sprites dédiés aux barricades, au conduit annoncé et aux caisses communes (dessins de prototype aujourd'hui) | Revue visuelle 12_PIPELINE |
| BL-COH-27 | Banc de rendu sur la machine de référence de 24, avec tirs et acide | Rapport images/s ; plafond ajusté |
| BL-COH-28 | Modules pour un deuxième secteur (Opération Chambre de la Reine, R5) | Même contrat de validation |

> **Suite :** BL-COH-25 (Écarter/Passer), la méta-progression et l'Opération de la Reine sont traités en v1.23 : [156](156_META_OPERATION_V123.md).
