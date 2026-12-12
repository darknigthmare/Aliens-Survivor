# 22 — Modes, progression méta et économie

**Version v1.34.** L’économie de l’expédition de survie de Hadley est décrite au §11.
Les sections marquées **[proto v1.23]** ou **[proto v1.24]** existent dans le prototype : profil, crédits, réquisitions, déblocages, score, Écarter et Passer (v1.23) ; dossiers, directives, niveau d'alerte et défi quotidien (v1.24). Le détail et les écarts sont en [156](156_META_OPERATION_V123.md) et [157](157_V124_CONTRATS_META.md). Les difficultés et l'Infini v1.30 sont documentés dans [163](163_V130_DIFFICULTES_INFINI.md). La Chasse et les coffres v1.31 sont implémentés et testés dans le moteur principal, avec preuves et limites dans [164](164_V131_GAMEPLAY_COMPLET.md). Le lot alerte/succès/progression v1.33 est implémenté et testé dans le prototype ; preuves et contrôles de présentation/charge sont documentés dans [166](166_V133_ALERTE_SUCCES_PROGRESSION.md). Les autres règles non marquées restent une **spécification**.

## 1. Modes

| Mode | Rang (00_VISION §6) | Durée | Déblocage | Récompenses |
| --- | --- | --- | --- | --- |
| Survie | 1 | 30 min | Dès le départ (Hadley's Hope) | Crédits, dossiers, déblocages |
| Opération **[prototype v1.33 testé]** | 2 | 12–18 min | Atteindre 15 min dans une Survie admissible ; Route de la Betty demande aussi le chapitre F97 | Dossiers de chapitre, héros |
| Archives **[prototype v1.33 testé]** | 3 | Variable | Gagner les longues Survies de deux chapitres distincts, toute difficulté ; Hadley/APC comptent une fois F86 | Combinaisons croisées, galerie |
| Infini **[lot v1.30]** | 1 (variante) | Illimitée ; retrait possible après 25 min, relais et premier boss | Gagner `mission_survival` (Hadley's Hope), déblocage `mode:endless` | Score local uniquement ; zéro crédit, Dossier ou déblocage |
| Chasse : Reine de LV-426 **[proto v1.31 testé]** | 2 | Défense 8 min après appel, évacuation 5 min, limite globale 15 min | Vaincre la Reine (contrat ou Opération) ; ancienne Ripley acceptée comme preuve | Récompenses normales, +150 crédits à la victoire, distinction ORI ; réquisitions permanentes de combat désactivées |
| Défi quotidien **[proto v1.24]** | 1 (variante) | 30 min | Dès le départ | Seed partagée par date, Marine au M41A, Colonial Marine forcé en v1.30, sans réquisition ni directive, aucun crédit, meilleur score du jour local |
| Exercices | 5 | < 3 min | Dès le départ | Aucune, sinon un succès |
| Coop locale | P2 | — | Après validation solo | — |

**Accès v1.33, profil neuf** : F86 Hadley's Hope reste le départ. L'ordre ORI du jeu est **F86 → F79 → F92 → F97 → P12 → C17 → F24** ; une Survie gagnée en Colonial Marine, Vétéran ou Cauchemar ouvre le chapitre suivant. Recrue peut prouver une victoire pour les Archives sans ouvrir la suite. Les 15 min des Opérations sont atteintes dans une seule Survie, tous chapitres confondus ; ce n'est pas un cumul de tentatives courtes. La Chambre de la Reine est rattachée à F86, la Route de la Betty à F97 et demande donc cet accès en plus des 15 min. Les courts contrats Reine/Sévastopol restent libres.

Le quotidien est une Survie Colonial admissible pour ces jalons ; Infini, Archives, exercices, Opérations et Dossiers de lieux ne prouvent pas une victoire de Survie. Les permissions historiques d'un ancien profil restent distinctes des victoires. [API, migrations et limites](166_V133_ALERTE_SUCCES_PROGRESSION.md).

Le contrat Chasse `mission_hunt_lv426` réutilise le site fixe de la Reine ; il garde la horde, l'XP, les offres et les évolutions, au plafond de 140 ennemis. Le verrou `mode:hunt` est contrôlé au lancement et à la reprise. La victoire demande Reine neutralisée, sécurité réarmée et maintien d'extraction de 30 s. La distinction `success:queen_hunt` est une création de gameplay ORI ; aucune variante d'arme cinématographique n'est promise par ce lot.

**Lot v1.32** : les protocoles, passifs liés et contacts d'expédition ne modifient aucun barème de crédits, achat permanent ni condition de déblocage de ce chapitre. Les restrictions de récompenses de l'Infini, d'Archives et du quotidien conservent leur périmètre. La progression des chapitres/modes et les succès spécifiques alors absents sont repris par le lot v1.33. [Périmètre et preuves](165_V132_CIBLAGE_PROTOCOLES.md).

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
| Rain | Débloquer le chapitre F24 *Romulus* ; anciennes Rain conservées sans preuve de victoire F24 inventée **[lot v1.33]** |
| Arme M56 | Atteindre le niveau 20 |
| Arme M240 | Trente œufs éliminés par un coup létal incendiaire connu dans la même partie ; total brûlé distinct des œufs simplement détruits **[lot v1.33]** |
| Sentinelle, arme de départ | Tenir le même sas normal sous menace 60 s consécutives ; cartes d’équipement ordinaires toujours disponibles **[lot v1.33]** |
| Évolutions | Les découvrir une fois : la recette apparaît dans les Archives |
| Chapitre suivant | Gagner la Survie du chapitre précédent en Colonial Marine, Vétéran ou Cauchemar, selon l’ordre ORI ci-dessus **[lot v1.33]** |

Pour le M240, les sources incendiaires comprennent M240, incinérateurs Nostromo/Prometheus et Molotov ; les fusées, plomb, balles, explosifs et acide ne sont pas des preuves de brûlure. Une source létale inconnue dans une ancienne zone ne crée aucun succès rétroactif. Le déblocage M240 déjà acquis reste valide.

La défense de sas suit 3 600 ticks sur le même passage : Marine dans 72 px, menace mobile et dommageable non étourdie dans 224 px du sas, visible depuis le Marine. Le sas peut être ouvert ; pause/choix fige, sortie/perte de menace/visibilité/changement de sas/mort/relevé recommence la tentative. Le meilleur maintien reste sauvegardé pour le règlement. La sentinelle de départ historiquement libre peut rester accessible via permission de migration, avec la mention « accès conservé, condition non prouvée ». Cette permission ne fabrique pas une tenue de sas.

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

**Prototype v1.33 testé** : le niveau initial choisi 0–5 demeure immuable pour la signature et le score. Le niveau courant, séparé et plafonné à 5, augmente une fois par relais ou cache fixe bruyant réellement accompli (infirmerie, atelier, technique). Extraction, Survie Hadley, convoi APC et Infini sont concernés ; Archives, films, Opérations et Chasse sont exclus. Les coffres d'élite/boss et les caisses soin/aimant n'ajoutent pas ces événements.

Chaque niveau courant donne les facteurs +12 % apparitions, +8 % résistance à la naissance du contact, +15 % crédits acquis ensuite, +10 % XP nouveau. Un journal borné de quatre événements empêche les doubles gains et la revalorisation rétroactive. L'objectif déclencheur garde son propre gain au risque précédent. Contacts blessés, orbes existants, crédits antérieurs et seuils initiaux d'XP ne sont pas recalculés ; les bonus fixes de coffre restent inchangés. Quotidien déterministe et restrictions de gains de profil d'Infini sont préservés. Les anciennes parties ne reçoivent aucun événement supposé. [Formules, états et limites](166_V133_ALERTE_SUCCES_PROGRESSION.md).

L'alarme locale de 10 s des caisses d'Archives conserve sa mécanique propre ; elle ne relève pas de ce niveau courant.

## 7. Score **[proto v1.24, alerte 0 à 5]**

`score = ennemis × tier + objectifs × 500 + extraction × 2 000 + temps de survie × 10 × (1 + 0,2 × alerte)`. Versionné par règles, seed et difficulté. Dans cette formule, « alerte » désigne le niveau initial immuable ; le niveau courant du lot v1.33 agit séparément sur les sources de gains selon son journal. Classement local par défaut ; aucun serveur promis.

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

**Prototype v1.33 testé** : profil version 4, progression bornée et permissions historiques distinctes des preuves (chapitres ayant atteint 15 min, victoires et victoires Colonial+). La migration validée de profils 1–3 conserve crédits, rangs, réglages et déblocages acquis. Les accès de chapitres, Opérations, Archives, Horde Hadley, Rain et sentinelle de départ anciennement ouverts reçoivent des permissions bornées sans inventer victoire, tenue de sas ou œuf brûlé. Le panneau distingue accès conservé et succès gagné.

Les nouveaux saves portent `accessVersion: 133`. Une ancienne partie complètement validée sans ce champ devient 132 et garde ce marqueur à la resauvegarde. Elle peut reprendre les nouveaux verrous de ce lot ; un redémarrage ou nouveau déploiement vérifie les conditions actuelles. Les prérequis antérieurs de Chasse et Infini restent requis. Une nouvelle sauvegarde 133 ne bénéficie pas de l'exemption. Les données bloquées restent conservées avec le motif d'accès. Le même principe est appliqué aux anciennes sauvegardes de Horde Hadley par le décodeur du monde ; aucun grant ni victoire n'est accordé au seul fait de reprendre.

**Preuves v1.33 acquises** : 629 tests Node, 49 validateurs Python, 58 sous-tests ciblés et 16 contrôles intégrés réussis ; neuf registres historiques et six références de film conservés. Les 18 replays de 30 s emploient des kits et PV accordés ; objectifs, œufs et tenue du sas sont des scénarios structurels déclarés. Les résultats ne constituent pas un équilibrage humain. [Registre](../../data/prototype-v133.json) · [QA](../../data/qa.v133.json) · [Méthode](../qa/GAMEPLAY_SIMULATION_V133.md). 27 groupes navigateur, 18 contrôles monde/menu et 33 contextes hors ligne passent ; l’A/B de 20 mesures ne démontre pas un gain par système et maintient le plafond 260. [Rapports et limites](166_V133_ALERTE_SUCCES_PROGRESSION.md).

## 10. Critères d'acceptation

- Un joueur débloque son deuxième héros en 1 à 3 parties.
- Un nouveau profil peut terminer Hadley's Hope en Recrue sans aucune réquisition.
- Toutes les conditions de déblocage sont affichées dans les Archives avant d'être remplies.
- Rembourser toutes les réquisitions restitue exactement les crédits dépensés.

## 11. Expéditions (décision du 5 décembre 2026)

| Forme | Déblocage | Récompenses |
| --- | --- | --- |
| Expédition de survie de Hadley **[v1.34]** | Gagner la Survie de Hadley ou du convoi APC (F86), ou accès historique conservé | Crédits ×1,2 sur la base de l’expédition, doublés si l’équipe est évacuée |
| Carte de campagne | Dès le départ | Aucune : c'est le menu des secteurs |
| Exploration libre | Dès le départ | Dossiers de lieux uniquement ; ni XP ni crédits |


**Accès depuis la v1.33.** L’entrée de `hadley-horde` affiche sa condition. Les contrôles couvrent l’URL, la sélection, le lancement, la reprise, le redémarrage et le changement de profil. Une sauvegarde 132 valide peut continuer sur un profil neuf. Recommencer exige l’accès actuel. Une sauvegarde 133 verrouillée reste conservée. Terminer l’Exploration libre ne prouve aucune victoire de Survie.

**Règlement v1.34.** Compter 1 crédit par groupe de 5 éliminations et 10 crédits par minute entière, jusqu’à 15 minutes pour la part de temps. Multiplier la somme par 1,2 puis par 2 en cas d’évacuation. Arrondir le résultat final à l’entier inférieur. Avec 100 éliminations à 15 min 30 s, la base de 170 donne 204 crédits à la mort ou 408 après la défense réussie. La fin de l’expédition ne valide aucune victoire de chapitre.

La sauvegarde de fin porte un reçu. Le profil v4 garde le dernier numéro réglé dans le champ facultatif `expeditionSerial`, avec le solde et le total gagné. Recharger un reçu déjà réglé ne paie rien de plus. Si l’écriture du profil échoue, le résultat enregistré permet de réessayer. Les parties terminées avant cette version restent lisibles avec un reçu nul, sans paiement rétroactif. [Règles de reprise et limites](167_V134_EXPEDITION_HADLEY.md).
