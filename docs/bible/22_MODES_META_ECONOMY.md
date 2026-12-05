# 22 — Modes, progression méta et économie

**Version :** v1.23 (refonte de l'ébauche v0.3).
Les sections marquées **[proto v1.23]** existent dans le prototype : profil, crédits, réquisitions, déblocages, score, Écarter et Passer. Le détail et les écarts sont en [156](156_META_OPERATION_V123.md). Le reste est une **spécification**.

## 1. Modes

| Mode | Rang (00_VISION §6) | Durée | Déblocage | Récompenses |
| --- | --- | --- | --- | --- |
| Survie | 1 | 30 min | Dès le départ (Hadley's Hope) | Crédits, dossiers, déblocages |
| Opération | 2 | 12–18 min | Survivre 15 min dans le secteur | Dossiers de chapitre, héros |
| Archives | 3 | Variable | Terminer une Survie dans 2 chapitres | Combinaisons croisées, galerie |
| Infini | 1 (variante) | Illimitée | Extraire une fois de Hadley's Hope | Score uniquement |
| Chasse | 2 | 8–15 min | Vaincre le boss du chapitre | Variantes d'évolution |
| Défi quotidien | 1 (variante) | 30 min | Dès le départ | Seed partagée, classement local |
| Exercices | 5 | < 3 min | Dès le départ | Aucune, sinon un succès |
| Coop locale | P2 | — | Après validation solo | — |

## 2. Monnaies

| Monnaie | Source | Usage | Règle |
| --- | --- | --- | --- |
| **Crédits de réquisition** | Ennemis (faible), objectifs, extraction (×2), niveau d'alerte | Améliorations permanentes | Conservés même en cas de mort |
| **Dossiers** | Premières découvertes : ennemi, arme, évolution, lieu | Galerie Archives, conditions de déblocage | Unique par entrée |
| **Échantillons** (XP) | Ennemis | Montée de niveau en partie | Perdus à la fin |

Aucune monnaie premium, aucun gacha, aucune publicité.

## 3. Réquisitions permanentes **[proto v1.23]**

> Le prototype réduit les effets de puissance pour tenir le plafond de +35 % : physique +3 PV, blindage à 1 rang, perforantes +2 %, maintenance −1,5 %, relevé à 15 %. Voir [156 §3](156_META_OPERATION_V123.md).

Coût croissant ; chaque achat remboursable à tout moment. Désactivables en Défi.

| Réquisition | Rangs | Effet par rang | Coût indicatif |
| --- | ---: | --- | --- |
| Entraînement physique | 5 | +5 PV max | 200 × rang |
| Blindage M3 | 3 | −1 dégât de contact | 400 × rang |
| Munitions perforantes | 5 | +3 % dégâts | 300 × rang |
| Maintenance d'armes | 5 | −2 % intervalle de tir | 300 × rang |
| Logistique avancée | 3 | +1 renouvellement des offres | 600 × rang |
| Aimant de terrain | 3 | +15 % rayon de ramassage | 250 × rang |
| Briefing | 5 | +3 % XP | 350 × rang |
| Mise à l'écart | 3 | +1 « Écarter » par partie | 500 × rang |
| Second souffle | 1 | 1 relevé par partie à 30 % PV | 2 000 |

Plafond global : l'ensemble des réquisitions ne doit pas représenter plus de **+35 % de puissance effective** mesurée sur un build de référence. La difficulté Cauchemar les neutralise à 50 %.

## 4. Déblocages (succès en jeu) **[proto v1.23 pour les 7 héros jouables, le M56 et le M240]**

Les déblocages récompensent un **comportement**, pas du temps passé.

| Déblocage | Condition |
| --- | --- |
| Hicks | Extraire de Hadley's Hope |
| Vasquez | Éliminer 15 élites en une partie |
| Drake | Atteindre le rang 8 du M56 |
| Hudson | Survivre 10 min en ayant le détecteur équipé |
| Ripley | Vaincre la Reine |
| Apone | Extraire avec 6 armes équipées |
| Frost | Tuer 200 ennemis avec des explosifs en une partie |
| Dietrich | Soigner 300 PV avec la mallette en une partie |
| Gorman | Ouvrir 3 caisses de réquisition en une partie |
| Bishop | Terminer une Opération sans perdre de PV à l'acide |
| Rain | Débloquer le chapitre *Romulus* |
| Arme M56 | Atteindre le niveau 20 |
| Arme M240 | Brûler 30 œufs |
| Sentinelle | Tenir un sas 60 s |
| Évolutions | Les découvrir une fois : la recette apparaît dans les Archives |
| Chapitre suivant | Extraire du chapitre précédent en Colonial Marine |

## 5. Directives (avant la partie)

Une directive change les règles ; on en équipe jusqu'à 3 (débloquées par succès).

| Directive | Effet |
| --- | --- |
| Silence radio | Pas de détecteur ; +25 % XP |
| Munitions comptées | Recharge 2× plus longue ; +30 % dégâts |
| Lance-flammes seul | Seules les armes incendiaires sont proposées |
| Escouade | Démarrer avec une sentinelle ; −20 % PV |
| Infestation | +50 % œufs ; facehuggers donnent 3 XP |
| Panne générale | Toute la carte en pénombre ; fusées ×2 |

## 6. Niveau d'alerte (risque contre récompense)

0 à 5, choisi avant la partie et augmenté par certains objectifs bruyants. Chaque niveau : +12 % d'apparitions, +8 % PV ennemis, +15 % crédits, +10 % XP. **[proto]** l'alarme de 10 s des caisses d'Archives en est la première forme.

## 7. Score **[proto v1.23, alerte 0]**

`score = ennemis × tier + objectifs × 500 + extraction × 2 000 + temps de survie × 10 × (1 + 0,2 × alerte)`. Versionné par règles, seed et difficulté. Classement local par défaut ; aucun serveur promis.

## 8. Défaite

La mort conserve crédits, dossiers et succès acquis pendant la partie. Elle ne conserve ni le niveau, ni les armes, ni les évolutions.

## 9. Sauvegarde

Profil, déblocages, réquisitions, réglages, partie suspendue, version du contenu. Écriture atomique, copie de secours, import validé, migration non destructive. En cas de corruption : restauration et export, jamais d'effacement silencieux.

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
