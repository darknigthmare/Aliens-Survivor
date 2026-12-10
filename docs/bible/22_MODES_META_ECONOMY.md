# 22 — Modes, progression méta et économie

**Version :** v1.31 (coffres et Chasse ; base v1.24).
Les sections marquées **[proto v1.23]** ou **[proto v1.24]** existent dans le prototype : profil, crédits, réquisitions, déblocages, score, Écarter et Passer (v1.23) ; dossiers, directives, niveau d'alerte et défi quotidien (v1.24). Le détail et les écarts sont en [156](156_META_OPERATION_V123.md) et [157](157_V124_CONTRATS_META.md). Les difficultés et l'Infini v1.30 sont documentés dans [163](163_V130_DIFFICULTES_INFINI.md). La Chasse et les coffres v1.31 sont implémentés et testés dans le moteur principal, avec preuves et limites dans [164](164_V131_GAMEPLAY_COMPLET.md). Les autres règles non marquées restent une **spécification**.

## 1. Modes

| Mode | Rang (00_VISION §6) | Durée | Déblocage | Récompenses |
| --- | --- | --- | --- | --- |
| Survie | 1 | 30 min | Dès le départ (Hadley's Hope) | Crédits, dossiers, déblocages |
| Opération | 2 | 12–18 min | Survivre 15 min dans le secteur | Dossiers de chapitre, héros |
| Archives | 3 | Variable | Terminer une Survie dans 2 chapitres | Combinaisons croisées, galerie |
| Infini **[lot v1.30]** | 1 (variante) | Illimitée ; retrait possible après 25 min, relais et premier boss | Gagner `mission_survival` (Hadley's Hope), déblocage `mode:endless` | Score local uniquement ; zéro crédit, Dossier ou déblocage |
| Chasse : Reine de LV-426 **[proto v1.31 testé]** | 2 | Défense 8 min après appel, évacuation 5 min, limite globale 15 min | Vaincre la Reine (contrat ou Opération) ; ancienne Ripley acceptée comme preuve | Récompenses normales, +150 crédits à la victoire, distinction ORI ; réquisitions permanentes de combat désactivées |
| Défi quotidien **[proto v1.24]** | 1 (variante) | 30 min | Dès le départ | Seed partagée par date, Marine au M41A, Colonial Marine forcé en v1.30, sans réquisition ni directive, aucun crédit, meilleur score du jour local |
| Exercices | 5 | < 3 min | Dès le départ | Aucune, sinon un succès |
| Coop locale | P2 | — | Après validation solo | — |

Le contrat Chasse `mission_hunt_lv426` réutilise le site fixe de la Reine ; il garde la horde, l'XP, les offres et les évolutions, au plafond de 140 ennemis. Le verrou `mode:hunt` est contrôlé au lancement et à la reprise. La victoire demande Reine neutralisée, sécurité réarmée et maintien d'extraction de 30 s. La distinction `success:queen_hunt` est une création de gameplay ORI ; aucune variante d'arme cinématographique n'est promise par ce lot.

**Lot v1.32** : les protocoles, passifs liés et contacts d'expédition ne modifient aucun barème de crédits, achat permanent ni condition de déblocage de ce chapitre. Les restrictions de récompenses de l'Infini, d'Archives et du quotidien conservent leur périmètre. La progression des chapitres/modes et les succès spécifiques encore absents restent à traiter. [Périmètre et preuves](165_V132_CIBLAGE_PROTOCOLES.md).

## 2. Monnaies

| Monnaie | Source | Usage | Règle |
| --- | --- | --- | --- |
| **Crédits de réquisition** | Ennemis (faible), objectifs, extraction (×2), niveau d'alerte | Améliorations permanentes | Conservés même en cas de mort |
| **Dossiers** **[proto v1.24]** | Premières découvertes : ennemi, arme, évolution, lieu (contrat, module de secteur, module de chambre) | Panneau « Dossier du Marine », recettes d'évolution découvertes | Unique par entrée, 300 au plus |
| **Échantillons** (XP) | Ennemis | Montée de niveau en partie | Perdus à la fin |

Aucune monnaie premium, aucun gacha, aucune publicité.

## 3. Réquisitions permanentes **[proto v1.23]**

> Décision du propriétaire (v1.24) : les valeurs réduites du prototype deviennent la référence. Le tableau ci-dessous les reprend ; le build de référence mesure un indice de puissance de 1,34 au maximum (plafond 1,35). Voir [156 §3](156_META_OPERATION_V123.md).

Coût croissant ; chaque achat remboursable à tout moment. Désactivables en Défi.

| Réquisition | Rangs | Effet par rang | Coût indicatif |
| --- | ---: | --- | --- |
| Entraînement physique | 5 | +3 PV max | 200 × rang |
| Blindage M3 | 1 | −1 dégât reçu par coup | 400 |
| Munitions perforantes | 5 | +2 % dégâts | 300 × rang |
| Maintenance d'armes | 5 | −1,5 % intervalle de tir | 300 × rang |
| Logistique avancée | 3 | +1 renouvellement des offres | 600 × rang |
| Aimant de terrain | 3 | +15 % rayon de ramassage | 250 × rang |
| Briefing | 5 | +3 % XP | 350 × rang |
| Mise à l'écart | 3 | +1 « Écarter » par partie | 500 × rang |
| Second souffle | 1 | 1 relevé par partie à 15 % PV | 2 000 |

Plafond global : l'ensemble des réquisitions ne doit pas représenter plus de **+35 % de puissance effective** mesurée sur un build de référence. **Lot v1.30** : la difficulté Cauchemar conserve 50 % de leurs bonus. Les extras entiers (renouvellements, mises à l'écart) sont arrondis en bas ; Second souffle conserve une utilisation si acheté, à 7,5 % des PV. Les rangs du profil et les remboursements ne changent pas.

**Second souffle de terrain v1.31** est un passif gagné dans la partie : au rang 5, il fournit une autre utilisation à 30 % des PV. La réquisition permanente est consommée en premier ; elle conserve son ratio ci-dessus. L'achat de profil, son remboursement et la consommation du passif de partie sont distincts.

## 4. Déblocages (succès en jeu) **[proto v1.23 pour les 7 héros jouables, le M56 et le M240 ; proto v1.26 pour les 10 héros v1.25]**

Les déblocages récompensent un **comportement**, pas du temps passé.

| Déblocage | Condition |
| --- | --- |
| Hicks | Extraire de Hadley's Hope |
| Vasquez | Éliminer 15 élites en une partie |
| Drake | Atteindre le rang 8 du M56 |
| Hudson | Survivre 10 min en ayant le détecteur équipé |
| Ripley | Vaincre la Reine |
| Apone | Extraire avec 6 armes équipées **[proto v1.26]** |
| Frost | Tuer 200 ennemis avec des explosifs en une partie **[proto v1.26 : grenades, lance-grenades, roquettes, mines, frappes APC]** |
| Dietrich | Soigner 300 PV avec la mallette en une partie **[proto v1.26 : mallette de terrain + Trousse de combat]** |
| Gorman | Ouvrir 3 caisses de réquisition en une partie **[proto v1.26 : caisses communes de Survie]** |
| Bishop | **Terminer une Opération sans perdre de PV à l’acide** (v1.27, BL-COH-42). Historique complet requis ; les anciennes Opérations reprises restent inéligibles, les profils déjà débloqués sont préservés. |
| Ferro | Terminer la Route de la Betty (ORI, v1.26) |
| Call | Gagner la Survie de l'Auriga (F97) (ORI, v1.26) |
| Walter | Gagner la Survie d'Origae-6 (C17) (ORI, v1.26) |
| Éclaireur (classe ORI) | Éliminer 1 500 contacts en une partie (ORI, v1.26) |
| Technicien (classe ORI) | Porter une arme de soutien au rang 8 (ORI, v1.26) |
| Rain | Débloquer le chapitre *Romulus* |
| Arme M56 | Atteindre le niveau 20 |
| Arme M240 | Brûler 30 œufs |
| Sentinelle | Tenir un sas 60 s |
| Évolutions | Les découvrir une fois : la recette apparaît dans les Archives |
| Chapitre suivant | Extraire du chapitre précédent en Colonial Marine |

## 5. Directives (avant la partie) **[proto v1.24, Survie et Extraction]**

Une directive change les règles ; on en équipe jusqu'à 3 (débloquées par succès). Classement : **original**.

| Directive | Effet | Déblocage (prototype) |
| --- | --- | --- |
| Silence radio | Pas de détecteur (kit détecteur et Hudson refusés) ; +25 % XP | Survivre 10 min dans une partie |
| Munitions comptées | Recharge 2× plus longue ; +30 % dégâts | Éliminer 1 000 ennemis en une partie |
| Lance-flammes seul | Seules les armes incendiaires sont proposées (M240 dans le prototype) | Débloquer le M240 |
| Escouade | Démarrer avec une sentinelle ; −20 % PV | Débloquer Hicks |
| Infestation | +50 % œufs ; facehuggers donnent 3 XP | Détruire 50 œufs en une partie |
| Panne générale | Toute la carte en pénombre hors d'un halo autour du Marine ; fusées ×2 | Extraire d'une Survie |

## 6. Niveau d'alerte (risque contre récompense)

0 à 5, choisi avant la partie et augmenté par certains objectifs bruyants. Chaque niveau : +12 % d'apparitions, +8 % PV ennemis, +15 % crédits, +10 % XP. **[proto v1.24]** le choix 0–5 avant la partie (Survie et Extraction) applique ces quatre facteurs et majore le score ; la hausse par objectifs bruyants reste une spécification. L'alarme de 10 s des caisses d'Archives en est une forme locale.

## 7. Score **[proto v1.24, alerte 0 à 5]**

`score = ennemis × tier + objectifs × 500 + extraction × 2 000 + temps de survie × 10 × (1 + 0,2 × alerte)`. Versionné par règles, seed et difficulté. Classement local par défaut ; aucun serveur promis.

### Coffres et fin de build — prototype v1.31 testé

Un coffre propose les évolutions admissibles sur deux pages de trois choix pour atteindre les six armes équipées. Annuler rend la réservation sans gain ; sauvegarde/reprise conserve le panneau et la consommation est unique. Un ancien panneau d'évolution réservé est repris en coffre d'élite ordinaire.

Le coffre `boss` privilégie une évolution admissible, sinon jusqu'à trois rangs disponibles. Sa consommation réserve 50 crédits au règlement de fin de partie dans les modes économiques autorisés. La distinction ORI Réquisition prioritaire peut être obtenue en Archives et quotidien sans crédits. Infini ne donne ni crédits ni distinction ni aucun autre déblocage/Dossier.

Lorsqu'aucun rang/évolution utile ne reste, les offres sont soin de base 25 PV (Secourisme appliqué), crédits 25 si autorisés ou score 250, et +1 % dégâts de partie plafonné à dix achats. Au plafond de dégâts, la troisième alternative devient score si les crédits sont permis, sinon munitions.

Les restrictions du mode priment : l'Infini utilise ses alternatives de score/partie et garde **zéro crédit, Dossier ou déblocage**, y compris via un coffre boss. Les dégâts de coffre ne sont pas un achat permanent et ne modifient pas les rangs du profil. [Règles et contrôles](164_V131_GAMEPLAY_COMPLET.md).

## 8. Défaite

La mort conserve crédits, dossiers et succès acquis pendant les modes qui les autorisent. **L'Infini fait exception : mort ou retrait ne donnent que le score local, aucun crédit, Dossier ou succès de déblocage.** Ni le niveau, ni les armes, ni les évolutions ne sont conservés.

## 9. Sauvegarde

Profil, déblocages, réquisitions, réglages, partie suspendue, version du contenu. Écriture atomique, copie de secours, import validé, migration non destructive. En cas de corruption : restauration et export, jamais d'effacement silencieux.

**Lot v1.30** : profil version 3, préférence `choices.difficulty`. Migration des profils précédents vers Colonial Marine sans perte de crédits, rangs ni déblocages ; les parties sans difficulté explicite reprennent également en Colonial Marine. La difficulté active est sauvegardée avec la partie. Le déblocage `mode:endless` appartient au profil, avec contrôle d'accès même depuis une URL directe.

## 10. Critères d'acceptation

- Un joueur débloque son deuxième héros en 1 à 3 parties.
- Un nouveau profil peut terminer Hadley's Hope en Recrue sans aucune réquisition.
- Toutes les conditions de déblocage sont affichées dans les Archives avant d'être remplies.
- Rembourser toutes les réquisitions restitue exactement les crédits dépensés.

## 11. Expéditions (décision du 5 décembre 2026)

| Forme | Déblocage | Récompenses |
| --- | --- | --- |
| Expédition de survie | Extraire une fois du secteur concerné | Comme la Survie, ×1,2 crédits pour la durée plus longue |
| Carte de campagne | Dès le départ | Aucune : c'est le menu des secteurs |
| Exploration libre | Dès le départ | Dossiers de lieux uniquement ; ni XP ni crédits |
