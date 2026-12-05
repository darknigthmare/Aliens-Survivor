# 156 — Prototype v1.23 : méta-progression, Écarter/Passer, Opération de la Reine, carte de campagne

**Version :** v1.23 · **Date :** 5 décembre 2026 · **Suite de :** [155](155_SECTEUR_HORDE_V122.md).

**Portée.** Ce chapitre décrit ce que le prototype navigateur exécute, ce que les tests Node vérifient et ce que des bots ont mesuré. Aucun playtest humain n'a eu lieu. Toutes les valeurs sont des réglages de prototype, pas un équilibrage validé.

## 1. Résumé

| Ticket | Livré | Preuve | Reste à faire |
| --- | --- | --- | --- |
| BL-COH-25 (et fin de BL-COH-20) | « Écarter » (B) et « Passer » (X) en montée de niveau, dans Survie, Extraction et Archives | 5 tests, sauvegarde et migration ; vérification Chromium | Playtest |
| BL-COH-07 (R4) | Profil local, crédits de réquisition, 9 réquisitions permanentes remboursables, 9 déblocages, score, panneau « Dossier du Marine » | 8 tests (achat, remboursement exact, plafond +35 %, relevé, blindage, crédits, déblocages, copie de secours) | Dossiers, directives, niveau d'alerte, Défi quotidien ; mesure humaine des critères 22 §10 |
| BL-COH-10 | Partie complète simulée pour les 6 héros jouables en Survie | `data/survival-heroes.v123.json` (3 seeds par héros) | Écart Hudson (§5) ; playtests |
| BL-COH-02 (R5, partiel) | Contrat **Opération : Chambre de la Reine** (≈ 13 min) : horde continue, courbe d'XP de Survie, 3 élites, coffres | 4 tests ; 10 seeds : 16 à 20 montées de niveau | Route de la Betty ; navigation du bot pendant l'évasion |
| BL-COH-05 | « Pas feutrés » ne s'applique plus qu'à la jonction Remus–Romulus | 3 tests | — |
| BL-COH-06b | Carte de campagne : chaque secteur lance sa Survie ou son Opération | Test des liens contre les contrats | — |
| BL-COH-06c | Les expéditions sont étiquetées « Exploration libre · mode bonus · ni XP ni crédits » | Test : aucune XP ni crédit dans le moteur d'expédition | Dossiers de lieux |

**Non livré dans cette passe :** BL-COH-06a (Expédition de survie avec horde dans le monde ouvert), BL-COH-03 (tir automatique en expédition), BL-COH-28 (modules de la Chambre de la Reine), BL-COH-26 (sprites dédiés). Voir §8.

## 2. Écarter et Passer (01_GAMEPLAY, 22 §3)

Classement : **adaptation de gameplay** des conventions du genre ; aucune source Alien.

| Commande | Clavier | Effet | Limite |
| --- | --- | --- | --- |
| Renouveler | R | Remplace les cartes | 1 par partie, +1 par rang de « Logistique avancée » |
| **Écarter** | B, puis la carte (clic ou 1–3) | Retire la carte du tirage **pour toute la partie** et la remplace | 1 par partie, +1 par rang de « Mise à l'écart » |
| **Passer** | X | Ferme le panneau et donne 10 % de l'XP du niveau en échantillons | Illimité |

Règles :
- On peut écarter une arme (à équiper ou à améliorer), un passif ou le passif de l'arme principale. On ne peut pas écarter l'amélioration de l'arme principale, les soins, la mallette ni le bruiteur.
- Écarter une arme supprime aussi ses cartes d'amélioration ultérieures.
- Un choix d'évolution de coffre ne peut être ni passé ni renouvelé : sinon l'évolution serait perdue.
- La manette garde ses commandes : son bouton du bas confirme déjà la carte. Écarter et Passer y passent par les boutons tactiles.

**Sauvegarde.** L'état `levelTools {banish, banished, refresh}` est enregistré. La validation impose :
- `banish + écartées = 1 + rang de Mise à l'écart` ;
- aucune offre déjà écartée dans le panneau en cours ;
- une sauvegarde v1.22 sans cet état reçoit l'allocation de base.

## 3. Méta-progression (22, BL-COH-07)

**Profil.** Il est stocké dans `localStorage` sous `aliens-survivor-profile-v1`. L'écriture garde une copie de secours. Un profil invalide n'est jamais écrit. Un profil corrompu se recharge depuis la copie de secours ; si aucune copie n'est valide, un profil neuf est créé (22 §9). Rien n'est envoyé hors de l'appareil.

**Crédits.** Seules la Survie et l'Extraction en rapportent. Archives (simulation), Opérations et Entraînement n'en donnent pas (22 §1).

`crédits = ⌊Σ XP de base des ennemis tués / 5⌋ + 50 × objectifs + 10 × minutes survécues`, doublés en cas d'extraction.

- Les objectifs sont le relais et l'élite finale.
- La mort conserve les crédits et les déblocages (22 §8).
- Une partie n'est payée qu'une fois : sa signature est mémorisée.

**Score (22 §7, alerte 0).** `Σ XP de base + 500 × objectifs + 2 000 × extraction + 10 × secondes`.

### Réquisitions permanentes

Elles s'appliquent en Survie et en Extraction uniquement. Elles sont nulles ailleurs, même si une sauvegarde les falsifie.

Les effets de puissance sont **plus faibles que les valeurs indicatives de 22 §3**, pour tenir le plafond de +35 %.

| Réquisition | Rangs | Effet par rang (v1.23) | 22 §3 indicatif | Coût |
| --- | ---: | --- | --- | --- |
| Entraînement physique | 5 | +3 PV max | +5 | 200 × rang |
| Blindage M3 | 1 | −1 dégât par coup (minimum 1) | 3 rangs | 400 |
| Munitions perforantes | 5 | +2 % dégâts | +3 % | 300 × rang |
| Maintenance d'armes | 5 | −1,5 % d'intervalle | −2 % | 300 × rang |
| Logistique avancée | 3 | +1 renouvellement | = | 600 × rang |
| Aimant de terrain | 3 | +15 % de rayon de ramassage | = | 250 × rang |
| Briefing | 5 | −3 % d'XP requise par niveau (≈ +3 % d'XP) | = | 350 × rang |
| Mise à l'écart | 3 | +1 « Écarter » | = | 500 × rang |
| Second souffle | 1 | 1 relevé par partie à **15 %** des PV, 2 s d'invulnérabilité | 30 % | 2 000 |

**Plafond (`metaPower`).** Il se calcule sur un build de référence : Marine, 100 PV, contre un Guerrier qui inflige 8 dégâts par coup.
- offensive = dégâts × cadence ;
- défense = PV effectifs, en comptant blindage et relevé ;
- indice = √(offensive × défense).

Au maximum de toutes les réquisitions, l'indice vaut **1,34** (≤ 1,35, vérifié par test). Rayon, XP, renouvellements et Écarter ne sont pas comptés : ils servent le build, pas la puissance brute.

Le remboursement d'un rang rend son coût exact. « Tout rembourser » restitue tout ce qui a été dépensé, et le validateur impose `crédits + dépensé = gagné` (22 §10, vérifié par test).

### Déblocages (22 §4)

Ils ne verrouillent que le menu de **Survie**. Extraction, Opérations, Archives et Entraînement restent libres pour tester. Toutes les conditions sont affichées avant d'être remplies.

| Déblocage | Condition dans le prototype | Écart avec 22 |
| --- | --- | --- |
| Marine | Dès le départ | — |
| Rain Carradine | D'office (Archives seulement) | Le chapitre *Romulus* n'existe pas |
| Hicks | Extraire une fois (Extraction ou Survie) | = |
| Vasquez | 15 élites en une partie | = |
| Drake | M56 au rang 8 | = |
| Hudson | 10 min de partie avec le détecteur équipé | = |
| Ripley | Vaincre la Reine (contrat court ou Opération) | = |
| M56 (arme de départ) | Niveau 20 | = |
| M240 (arme de départ) | 30 œufs **détruits** en une partie | 22 dit « brûler » ; l'arme qui tue n'est pas suivie |

En Survie, Vasquez, Drake et Ripley demandent aussi leur arme (M56 ou M240), qui a son propre déblocage.

**Interface.**
- Le panneau « Dossier du Marine » sous la zone de jeu affiche les crédits, l'indice de puissance, l'achat et le remboursement rang par rang, et la liste des déblocages.
- La fin de partie affiche le score, les crédits gagnés et les déblocages obtenus.
- Vérifié dans Chromium sans écran : achat de deux rangs (crédits 3 000 → 2 400, PV 106/106 à la partie suivante), M56/M240 verrouillés en Survie, aucune erreur console.

**Non implémenté :** Dossiers, directives (22 §5), niveau d'alerte (§6), Défi quotidien, difficulté Cauchemar, classement local.

## 4. Opération : Chambre de la Reine (R5, BL-COH-02)

Classement : **reconstruction originale jouable** de la chambre de *Aliens* (1986), comme le contrat court de [149](149_CHAMBRE_DE_LA_REINE_V117.md). La descente de 12 minutes est une **adaptation de gameplay** : rien dans le film.

**Deux contrats.** Le contrat court (5 s de défense) reste dans le menu sous le nom « Chambre de la Reine · scénario court », avec ses tests. Le nouveau contrat `mission_queen_operation` reprend la même chambre :

| Phase | Durée | Règle |
| --- | --- | --- |
| Approche | Libre | La horde arrive dès le premier tick |
| Descente du monte-charge | **12:00** après l'appel | La Reine reste sur sa ponte et frappe de la queue comme dans le contrat court. Le compte à rebours est affiché. |
| Rupture et évasion | 1,7 s + 38 s | Identiques au contrat court. La horde s'arrête ; les contacts présents restent. |

**Horde.**
- Composition *Aliens* (1986) uniquement : Guerriers, facehuggers, œufs.
- 8 bouches d'apparition : angles de la chambre, coursive, plateforme. Une bouche est retenue seulement à plus de 300 px du Marine et sur un chemin praticable.
- Meutes de 1 contact, +1 toutes les 4 min, 4 au plus. Intervalle de 1,5 s, qui descend jusqu'à 0,6 s.
- Plafond de 140 ennemis.
- Élites à 4:00, 8:00 et 11:00 (180, 240 et 300 PV). Leurs coffres s'ouvrent au contact, avec choix d'évolution comme en Survie.
- Courbe d'XP et gain d'échantillons de la Survie.

**Mesure** (`scripts/sim_queen_operation.mjs`, 10 seeds ; brut : `data/queen-operation.v123.json`). Le bot est invulnérable, placé au pupitre, tourne dans la moitié est et prend la première offre.

| Mesure | Résultat | Cible |
| --- | --- | --- |
| Montées de niveau avant la rupture (12:01) | 16–20 | ≥ 10 (BL-COH-02) ✔ |
| Niveau à 9:00 | 10–14 | — |
| Pic d'actifs | 50–63 | — |
| Dégâts subis (soignés par le bot) | 605–1 996 PV | À juger en playtest |
| Élites | 3/3 sur chaque seed | — |

**Réglage.** Un premier réglage (meutes de 5, intervalle de 0,4 s, courbe d'XP standard) donnait le niveau 32 à 12:00 et environ 4 PV/s de dégâts subis. Il a été abandonné. Les dégâts subis du réglage actuel restent élevés pour un humain : premier point à vérifier en playtest.

## 5. Partie complète par héros (BL-COH-10)

**Méthode.** `node scripts/sim_survival_seeds.mjs 3 --heroes` (brut : `data/survival-heroes.v123.json`).
- Même bot que BL-COH-01 : invulnérable, ses dégâts subis sont comptés puis soignés.
- Capacité active déclenchée toutes les 50 s.
- Kit de départ propre à chaque personnage.
- Rain n'est jouable qu'en Archives : elle est exclue de la Survie.

| Héros | Kit | 25:00 + extraction | Niveau final | Niveau à 15:00 | 1re évolution | Dégâts subis |
| --- | --- | --- | --- | --- | --- | --- |
| Marine | M41A | 3/3 | 43–45 | 24–25 | 7:06–7:20 | 999–1 259 |
| Hicks | M41A | 3/3 | 42–45 | 21–25 | 7:04–7:33 | 588–899 |
| Vasquez | M56 | 3/3 | 44–45 | 21–25 | 5:58–7:31 | 880–1 155 |
| Drake | M56 | 3/3 | 36–44 | 23–26 | 7:10–7:23 | 1 008–1 367 |
| Hudson | M314 + M41A de secours | 3/3 | 34–42 | 17–20 | 8:07–9:09 | **5 756–9 590** |
| Ripley | M240 | 3/3 | 41–45 | 22–25 | 5:07–9:34 | 493–714 |

**Lecture.**
- Les six héros tiennent la partie structurellement.
- **Hudson subit 5 à 10 fois plus de dégâts.** Son arme principale ne tue pas ; seul le M41A de secours, au rang 1, fait des dégâts. Il monte aussi moins vite.
- Correctif proposé (BL-COH-29), non appliqué sans playtest : M41A de secours au rang 3, ou balayage M314 qui inflige des dégâts.
- Ripley n'utilise sa capacité que 16 fois, contre 31 pour les autres, car sa recharge est de 60 s.

## 6. « Pas feutrés » limité à un secteur (BL-COH-05)

**Avant.** La marche silencieuse (C) marchait dans toute l'expédition Renaissance.

**Maintenant.** Elle ne vaut que dans les zones marquées `quietSector`, et seule la jonction Remus–Romulus l'est. Dans le dépôt cryogénique et sur le pont de fret, C n'a plus d'effet.

Les tests vérifient trois choses :
- aucune autre zone d'expédition ne porte ce marqueur ;
- le Marine ralentit dans la jonction seulement ;
- la Survie, l'Opération et le secteur modulaire n'ont aucune entrée furtive.

## 7. Carte de campagne et Exploration libre (BL-COH-06b, 06c)

**Carte de campagne (06b).** La boîte « Cartographie » de l'accueil s'appelle désormais « Carte de campagne ». Elle liste les secteurs :

| Secteur | Contrat |
| --- | --- |
| Hadley's Hope | Survie (30 min) |
| Hadley's Hope | Extraction (6 min) |
| Processeur atmosphérique | Opération : Chambre de la Reine |
| Sévastopol | Transit de maintenance |

Un test vérifie que chaque lien ouvre un contrat existant, classé sous Survie ou Opérations.

**Exploration libre (06c).** Les mondes d'expédition sont regroupés sous « Exploration libre · mode bonus ». La page d'expédition porte la mention « ni XP ni crédits ». Un test vérifie que le moteur d'expédition n'appelle ni XP, ni montée de niveau, ni crédits.

**Toujours absent :** les Dossiers de lieux. L'**Expédition de survie (06a)** demande de porter le directeur de horde dans le moteur d'expédition, qui gère un monde ouvert à zones et à véhicules : ce n'est pas fait.

## 8. Reste à faire

| ID | Travail | Critère |
| --- | --- | --- |
| BL-COH-06a | Expédition de survie : horde, XP, montée de niveau et tir automatique dans le monde de Hadley | ≥ 15 montées de niveau ; terminable sans touche de tir (BL-COH-03) |
| BL-COH-02 (suite) | Route de la Betty avec horde | ≥ 10 montées de niveau |
| BL-COH-28 | Modules pour la Chambre de la Reine | Contrat de validation de 155 §2 |
| BL-COH-29 | Écart Hudson en Survie (§5) | Dégâts subis dans l'écart des autres héros sur 3 seeds, après playtest |
| BL-COH-30 | Dossiers, directives, niveau d'alerte (22 §2, §5, §6) | Tests + sauvegarde du profil |
| BL-COH-31 | Mesure humaine des critères de 22 §10 (2e héros en 1–3 parties ; Hadley sans réquisition) | 3 playtests |
| BL-COH-24, 26, 27 | Playtests, sprites, machine de référence | Inchangés (155 §8) |

## 9. Fichiers

| Fichier | Rôle |
| --- | --- |
| `prototype/meta.mjs` | Profil, réquisitions, plafond, crédits, score, déblocages, stockage avec secours |
| `prototype/meta-panel.mjs` | Panneau « Dossier du Marine » |
| `prototype/core.mjs` | `levelTools`, `banishOffer`, `skipLevel`, effets méta, statistiques de partie, horde de l'Opération |
| `prototype/queen-site.mjs` | `QUEEN_OPERATION`, `OPERATION`, durée de descente, meutes |
| `prototype/save.mjs` | Validation de `meta`, `stats`, `levelTools` ; Opération |
| `prototype/world-engine.mjs`, `world-renaissance.mjs` | Secteur silencieux unique |
| `prototype/accueil.html`, `expedition.html` | Carte de campagne, étiquette Exploration libre |
| Tests | `meta-levelup` (14), `queen-operation` (4), `quiet-sector` (3), `campaign-map` (2) : 23 nouveaux, **294** au total |
| `scripts/sim_queen_operation.mjs`, `sim_survival_seeds.mjs --heroes` | Mesures reproductibles |
| `data/prototype-v123.json` | Registre vérifié contre le code par `validate_prototype_v121.py` |
