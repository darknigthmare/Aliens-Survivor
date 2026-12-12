# 01 — Boucle de jeu, combat et progression

**Version v1.34.** Les valeurs **[proto]** de la base v1.21 viennent du moteur principal. Les variantes plus récentes précisent leur périmètre et leur version. Les autres valeurs sont des **cibles de design** à mesurer en jeu.

## 1. Les trois boucles

| Boucle | Durée | Contenu | Récompense |
| --- | --- | --- | --- |
| **Micro** | 1–5 s | Se placer, contourner l'acide, ramasser l'XP, esquiver une télégraphie | Survie, orbes |
| **Partie** | 30 min | Monter de niveau, assembler un build, ouvrir des caisses, déclencher les évolutions, tenir jusqu'à l'extraction | Score, crédits de réquisition, dossiers |
| **Méta** | Semaines | Débloquer héros, armes, secteurs, directives ; compléter les Archives | Nouvelles combinaisons, nouveaux défis |

## 2. Règle « pas de mode sans build »

Survie, Opération et Archives contiennent toujours : horde continue, XP au sol, montée de niveau à 3 offres, coffres d'élite, au moins une évolution atteignable. Les objectifs de mission s'ajoutent à cette boucle. Un contenu qui la retire est un Exercice ou un Récit (voir 00_VISION §6).

## 3. Déroulé d'une partie de Survie (30 min)

| Minute | Phase | Menace | Ce que le joueur fait | Événements |
| --- | --- | --- | --- | --- |
| 0–2 | **Déploiement** | Drones isolés, œufs rares | Premières montées de niveau rapides (une toutes les 15–20 s) | Le détecteur annonce les premiers contacts |
| 2–5 | **Contact** | Guerriers en paires, facehuggers | Choisir sa 2e et 3e arme | 1er élite à 3 min → 1re caisse |
| 5–10 | **Infestation** | Groupes de 10–30, conduits actifs | Construire les synergies | Panne de courant locale, 1re relais à activer |
| 10–15 | **Verrouillage** | Spitters ou équivalent du chapitre, élites doubles | Premières évolutions | Sas à tenir, caisse de réquisition larguée |
| 15–20 | **Invasion** | Murs d'ennemis (150–300 actifs) | Build complet, placement | Nid découvert, œufs en grappes |
| 20–25 | **Siège** | Vagues pic + élites lourds | Maintenir le couloir de fuite | Appel de l'extraction à 25:00 |
| 25–30 | **Extraction** | Boss du chapitre (Reine en P0) et ruée finale | Atteindre la zone, la tenir 30 s | Départ du dropship ; à 30:00, la colonie bascule en « purge » : apparitions illimitées |

Les cycles montée → pic → accalmie (00_VISION §5) se superposent à ce tableau.
**[proto]** Le banc d'essai condense ces phases en 5 min : élites à 75/120/165/210/255 s, élite final à 300 s, extraction après sa mort.

## 4. Contrôles

| Action | Clavier | Manette | Tactile | Note |
| --- | --- | --- | --- | --- |
| Se déplacer | ZQSD/WASD/flèches | Stick gauche, croix | Stick virtuel | 8 directions normalisées |
| Tirer | — | — | — | Automatique. Visée manuelle : option Vétéran / accessibilité |
| Interagir | E | Bas | Bouton | Relais, caisses, extraction, sas |
| Capacité du héros | Espace | Droite | Bouton | Recharge 20–60 s (cible) |
| Objet tactique | F | Haut | Bouton | Sentinelle **[proto]** |
| Mallette de soins | H | RB/R1 | Bouton | **[proto]** v1.20 |
| Bruiteur | V | LB/L1 | Bouton | **[proto]** v1.19 |
| Pause / choix | Échap | Start | Bouton | La montée de niveau met la simulation en pause en solo |

Au maximum **quatre touches d'action** au-delà du déplacement. Toute nouvelle touche doit en remplacer une.

## 5. Ciblage automatique

Priorité de visée (de la plus haute à la plus basse) :
1. Facehugger en préparation ou en saut vers le héros.
2. Ennemi qui arme une attaque télégraphiée dans un rayon court.
3. Ennemi le plus proche en ligne de vue.
4. Élite marqué.
5. Menace sur un objectif à défendre.

Hystérésis de 250 ms pour éviter le tremblement de cible. Jamais de tir à travers une paroi opaque. Chaque arme peut avoir sa propre règle (le M240 vise la plus forte densité dans son cône ; la grenade vise le groupe).

**Prototype v1.32 — moteur principal testé** : parasite agrippé en priorité absolue ; dans 160 px, bond puis préparation du facehugger et attaque annoncée passent avant la cible ordinaire. Le verrou est retenu 15 ticks (250 ms) tant que sa cible reste admissible, avec interruption immédiate pour danger plus urgent, décès, obstruction ou perte de portée. Le M240 choisit son cône dense et la grenade son groupe visible ; égalités départagées par distance/ID, sans tirage RNG. L'alternance M56, le verrou F44AA et la file de riposte du pistolet ont leurs règles spécifiques. [Détail et preuves](165_V132_CIBLAGE_PROTOCOLES.md).

**Moteur principal v1.34.** Pour départager les contacts ordinaires, le sélecteur considère les cibles jusqu’à 32 px au-delà de la plus proche. Dans cette bande, il privilégie une élite marquée par le détecteur, puis une menace mobile capable d’infliger des dégâts dans un rayon de 96 px du point défendu, en vue de ce point. Le contexte dépend d’une défense en cours sur la plateforme, la Route de la Betty ou un sas. Les urgences, le verrou encore valable et les patrons spécialisés conservent leurs règles. [Détails du ciblage](167_V134_EXPEDITION_HADLEY.md#ciblage-et-arsenal-du-moteur-principal).

## 6. Montée de niveau

- **XP** : chaque ennemi lâche un orbe ambré (« échantillon »). Rayon de ramassage **[proto]** 48 px, augmenté par le passif Acquisition.
- **Seuil** **[proto]** : `needed(niveau) = 8 + 6 × (niveau − 1) + 4 × max(0, niveau − 3)`. Soit 8, 14, 20, 30, 40, 50… Cible de design : niveau 10 vers 5 min, niveau 25 vers 15 min, niveau 40+ à l'extraction. La courbe devra être allongée pour une partie de 30 min (voir 11_SYSTEMES §3).
- **Offres** : 3 cartes. Au moins une est utilisable. Catégories équilibrées : nouvelle arme, rang d'arme, passif, soin/ravitaillement.
- **Renouvellement** **[proto]** : 1 par partie. Cible : 1 + bonus méta (max 3). Ajouter **Écarter** (retirer définitivement une carte de la partie) et **Passer** (gagner 10 % d'XP).
- **Quand tout est au maximum** : soins, crédits de réquisition, ou « +1 % dégâts » plafonné.
- La carte d'une arme au rang 7 affiche la recette de son évolution **[proto]**.

## 7. Emplacements et rangs

| Élément | Nombre | Rangs | Remarque |
| --- | --- | --- | --- |
| Armes | 6 **[proto]** | 1–8 **[proto]** | La première est l'arme du héros |
| Passifs | 6 **[proto]** | 1–5 **[proto]** | Un passif compte un emplacement dès le rang 1 |
| Capacité de héros | 1 | Fixe, renforcée par des cartes dédiées | Non implémentée (COH-10) |
| Objet tactique | 1 | Charges | Sentinelle, mallette, bruiteur **[proto]** |

## 8. Évolutions (« protocoles de terrain »)

Recette générale : **arme au rang 8 + passif lié au rang ≥ 3 + caisse d'élite ouverte**. Si plusieurs armes sont admissibles, le joueur choisit. Une évolution change le **patron de tir**, pas seulement les chiffres, et garde la silhouette de l'arme. La liste complète est dans [07_ABILITIES](07_ABILITIES.md).
**[proto]** Une évolution par caisse ; l'arme principale est prioritaire.

## 9. Combat

- **Balistique** : rafales, dispersion, pénétration, cadence. Le chargeur et la recharge automatique créent un micro-tempo. **[proto]** recharge automatique sur toutes les armes.
- **Feu** : zone persistante, bonne contre les groupes en couloir, moins efficace contre les élites, éclaire temporairement.
- **Explosif** : zone instantanée, recul, détruit les œufs.
- **Électrique / IEM** : n'affecte que les synthétiques et les machines par défaut.
- **Acide xénomorphe** : chaque Xénomorphe tué au contact laisse une flaque **[proto]** de 2 s environ. Elle blesse le héros (−3 PV toutes les 20 ticks, réduit par le passif Filtre). Elle n'abîme jamais un mur indestructible.
- **Contact** : cooldown par paire attaquant/cible ; invulnérabilité de 0,55 s après un coup (cible).

## 10. Ennemis : rôles dans la horde

| Rôle | Exemple P0 | Fonction | Contre |
| --- | --- | --- | --- |
| Masse | Drone, Guerrier | Remplir l'écran, pousser vers les bords | Zone, cadence |
| Rapide | Facehugger, Runner (P2) | Punir l'immobilité | Ciblage prioritaire, feu |
| Contrôle de zone | Œuf, flaque d'acide, Spitter (EXT) | Fermer des couloirs | Explosif, déplacement |
| Embuscade | Sortie de conduit | Casser la lecture des bords | Détecteur, sentinelle |
| Élite | Guerrier blindé, Praetorian (EXT) | Porter une caisse | Précision, évolutions |
| Boss | Reine | Clore le chapitre | Mouvement, build complet |

Chaque ennemi a une **seule** télégraphie lisible sans son. Fiches détaillées : [09_ENEMIES_BOSSES](09_ENEMIES_BOSSES.md).

## 11. Systèmes propres à l'univers Alien

| Système | Règle | État |
| --- | --- | --- |
| Détecteur de mouvements | Affiche les contacts dans un demi-disque de 30 m (expédition) ou 500 px (survie). Les contacts hors écran sont annoncés 1–3 s avant leur arrivée. | **[proto v1.31] testé** : demi-disque et disponibilité du kit dans les contrats core ; expéditions à distinguer (BL-COH-50) |
| Conduits | Points d'apparition signalés par un cercle ambre et un son avant la sortie. | **[proto]** |
| Œufs et facehuggers | L'œuf s'ouvre à proximité ; un seul facehugger à la fois prépare un bond. Prise = dégâts + immobilisation courte, jamais mort instantanée. | **[proto v1.31] testé** : prise courte, tir/capacité interruptibles ; pose dédiée manquante (BL-COH-52) |
| Acide | Anti-stationnement, voir §9. | **[proto]** |
| Pénombre | Les zones sans courant réduisent la portée de détection et de ciblage de 30 %. Fusées et projecteurs la rétablissent. | **[proto v1.31] testé** : −30 % sous Panne générale, sources lumineuses avec visibilité (BL-COH-51) |
| Sas | Fermer un sas coupe une voie d'arrivée pendant un temps limité ; les Guerriers finissent par le forcer. | **[proto v1.31] testé** : sas normaux forcés après 4 s de contact continu du Guerrier ; cloisons scénarisées exclues (BL-COH-53) |
| Niveau d'alerte | Le relais et les trois caches fixes peuvent augmenter l’alerte jusqu’à 5. | [Prototype v1.33](166_V133_ALERTE_SUCCES_PROGRESSION.md). L’alarme locale des Archives conserve ses 10 s. |

## 12. Difficulté

Quatre niveaux : **Recrue / Colonial Marine / Vétéran / Cauchemar**. On règle d'abord la densité, la composition, la fréquence des élites et la pression sur les objectifs, jamais seulement les PV. Anti-blocage : sortie toujours accessible, aucune arme obligatoire, aucune partie mathématiquement impossible.

**Prototype v1.30** : les identifiants `recruit`, `colonial`, `veteran` et `nightmare` sont sélectionnés avant la partie et mémorisés dans le profil. Colonial Marine conserve la référence historique et s'applique aux anciennes sauvegardes ainsi qu'au défi quotidien. Les variantes modifient apparitions, pondération des contacts spéciaux, jalons d'élite intermédiaires et conduits ; les plafonds et avertissements sont conservés. En Cauchemar, les bonus permanents valent 50 %, avec extras entiers arrondis en bas et Second souffle à 7,5 % des PV, une fois si acheté. Ces réglages ORI ne constituent pas un équilibrage validé. [Facteurs, périmètre et preuves](163_V130_DIFFICULTES_INFINI.md).

**Infini** : variante de Hadley's Hope après victoire de la Survie de référence. Elle garde XP, armes et évolutions, continue au-delà de 30 min et permet un retrait après 25 min, relais et premier boss. Seul le score local est récompensé. Le calendrier du directeur reste borné et le plafond à 260. Voir [22 §1](22_MODES_META_ECONOMY.md).

### Extension gameplay v1.31 — moteur principal testé

Dans les contrats utilisant `core.mjs`, les extractions concernées demandent Interagir puis un maintien de 30 s à moins de 40 px de la plateforme ; sortie ou décès annule, pause/choix de niveau fige, sauvegarde conserve. Les Opérations et exercices avec une sortie scénarisée gardent leur logique propre. **Chasse : Reine de LV-426** utilise le site de la Reine, une défense de 8 min après l'appel, puis sa neutralisation et une évacuation sous 5 min, avec plafond global de 15 min et horde à 140 maximum.

Treize passifs généraux, Chargeur tactique, Logistique, cinq évolutions à patrons distincts et les choix de coffre de toutes les armes sont implémentés et testés dans le moteur principal. Les récompenses de fin de build comprennent soin, crédits si permis ou score, dégâts plafonnés puis munitions. L'Infini conserve strictement ses restrictions de profil. [Périmètre précis, migrations, valeurs et preuves](164_V131_GAMEPLAY_COMPLET.md). Ces adaptations ORI ne modifient pas les statuts artistiques 1:1.

### Expédition de survie de Hadley v1.34

Dans le monde ouvert, le tir à pied est automatique. L’expérience va directement au compteur à chaque élimination. Les accalmies donnent le temps de rejoindre les coffres d’élite. Les trois recettes de l’expédition utilisent ses propres rangs. Le joueur peut refermer un coffre et revenir le chercher.

Après 15 min, rejoindre la plateforme à pied et utiliser **Interagir** lance la défense de 30 s. Rester à moins de 5 m du centre jusqu’à la fin. Sortir ou embarquer annule l’appel. Une pause ou un choix de carte fige la défense. [Commandes, phases, évolutions et reprise](167_V134_EXPEDITION_HADLEY.md).

## 13. HUD

PV et armure, barre d'XP et niveau, chronomètre, 6 icônes d'armes + 6 de passifs avec rangs, capacité et objet tactique avec recharge, détecteur (coin ou boîtier plein écran), objectif courant, alertes d'acide et de conduit. Rien d'opaque au centre de l'écran.

En v1.34, **Pause → Arsenal et passifs** détaille les emplacements et recettes des contrats à progression du moteur principal. La consultation en pause couvre une partie de la cible d’affichage ci-dessus. L’expédition a son propre panneau de recettes et suit à l’écran la phase, les contacts, l’XP et le temps de défense.

## 14. Sauvegarde

Seed + états des générateurs aléatoires + tick + inventaire + PV + objectifs + sas + ennemis + phase du boss. **[proto]** versionnée et migrée à chaque contrat.

## 15. Définition de « intégré »

Une fonctionnalité n'est *intégrée* que si elle est spécifiée, codée, chargée dans une partie, contrôlable, testée, documentée, mesurée en performance et accompagnée d'une capture et d'un test de non-régression. Une ligne de bible, un sprite généré ou un prototype isolé ne suffisent pas.
