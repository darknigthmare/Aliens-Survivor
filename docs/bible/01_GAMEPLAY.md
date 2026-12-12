# 01 — Boucle de jeu, combat et progression

**Version v1.41.** Les valeurs **[proto]** de la base v1.21 viennent du moteur principal. Les variantes plus récentes précisent leur périmètre et leur version. Les autres valeurs sont des **cibles de design** à mesurer en jeu.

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
| Se déplacer | ZQSD/WASD/flèches | Stick gauche, croix | Croix tactile | 8 directions normalisées |
| Tirer | — | — | — | Tir automatique. Visée manuelle envisagée en Vétéran et pour l’accessibilité |
| Interagir | E | A / Croix | Interagir | Relais, coffres, extraction |
| Ouvrir ou fermer un sas | G | B / Rond | Sas | **[proto]** Sas le plus proche à portée |
| Capacité du héros | Espace | LT / L2 | Bouton | Recharge 20–60 s (cible) |
| Objet tactique | F | Haut | Bouton | Sentinelle **[proto]** |
| Mallette de soins | H | RB/R1 | Bouton | **[proto]** v1.20 |
| Bruiteur | V | LB/L1 | Bouton | **[proto]** v1.19 |
| Pause / choix | Échap | Start | Bouton | La montée de niveau met la simulation en pause en solo |

La cible de conception reste de **quatre touches d’action** au-delà du déplacement. Le prototype dépasse cette cible. Toute nouvelle touche doit en remplacer une. Au toucher, relâcher une direction après l’ouverture d’un choix ne doit sélectionner aucune carte.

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

- En **Survie v1.35**, les échantillons ambrés visibles se rapprochent dès que le joueur est à moins de 96 px, ou de 192 px en accalmie. Le ramassage de base se fait à moins de 48 px. Ramassage et Aimant de terrain étendent ces portées.
- Le seuil de base **[proto]** suit `8 + 6 × (niveau − 1) + 4 × max(0, niveau − 3)`, soit 8, 14, 20, 30, 40, 50… La [courbe des contrats longs](11_SYSTEMES_EQUILIBRAGE.md#1-courbe-dxp) augmente les seuils après les niveaux 20 et 40. Les cibles restent le niveau 10 vers 5 min, 25 vers 15 min et 40 ou plus à l’extraction.
- En Survie, le premier choix à pleine santé sans arme de soutien favorise une seconde arme offensive et le passif lié. Les choix suivants tiennent compte des blessures, des réserves et des recettes à compléter. Le [chapitre 168](168_V135_SURVIE_GUIDAGE.md) détaille les contraintes de cette sélection.
- **Renouveler** propose d’autres cartes dans la limite des charges disponibles. **Écarter** retire une carte admissible pour le reste de la partie. **Passer** donne 10 % du seuil d’XP du niveau en cours, arrondis à l’entier supérieur.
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

**[proto v1.35]** Le coffre accorde une seule évolution. Si plusieurs armes remplissent les conditions, le joueur peut consulter toutes les pages avant de choisir. Fermer un coffre ouvert au contact permet de repartir. **Interagir** le rouvre sur place, ou le joueur peut quitter son rayon puis revenir.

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

### Expéditions en solo v1.41

**Solo · Escouade** reprend l’Exploration libre de Hadley. Trois [équipiers](26_SQUADS_COMPANIONS.md) sont disponibles à Hadley, sur Fiorina et sur Planète 4. À Hadley, le joueur peut appeler trois spécialistes supplémentaires depuis la plateforme. Les équipiers qui restent proches ou qui se portent secours développent des liens. Les commandes de l’expédition diffèrent de celles des contrats de Survie. **E** sert à recruter ou à secourir un équipier à pied. **R** ouvre les ordres d’escouade. **V** permet de monter ou de descendre d’un engin.

Sur ces sites, le joueur peut confier une porte à un équipier, guider un civil de sa balise à l’abri et entretenir les [véhicules](27_VEHICLES_DEPLOYABLES.md) à pied avec **H**. À Hadley, le Power Loader dégage le passage sud, charge les transports et livre des caisses de soins au quai. Ces activités restent facultatives en Exploration libre et en Expédition de survie. [Commandes et première livraison](169_V136_ESCOUADE_VEHICULES.md).

**Campagne · Hadley** ouvre une sauvegarde distincte pour les [trois premières missions](170_V137_CAMPAGNE_SECOURS.md). Le joueur confirme son engagement avant le premier départ. Il évacue un civil, puis libère le passage et charge un transport lors de la deuxième sortie. La troisième mission demande de défendre la liaison d’Opérations pendant 18 s. Chaque mission se termine à pied sur la plateforme.

Le joueur peut ensuite **Accepter la relève** depuis le bilan et poursuivre avec la même équipe. Dans [Sous pression](172_V139_RELEVE_ET_CONVOI.md), il doit maîtriser une fuite et un incendie puis guider les occupants d’un monte-charge à l’abri. Dans **Le dernier convoi**, il récupère Liv au Power Loader et conduit le groupe au poste médical en APC ou en Cheyenne. L’incident et le secours de Liv existent aussi comme activités facultatives en Exploration libre et en Expédition de survie.

Après le transfert médical, **Répondre à Sacha** ajoute [cinq sorties facultatives](173_V140_DERNIERE_FREQUENCE.md). Le joueur accompagne un brancard, escorte une navette de fret en APC puis rétablit trois cellules du réseau. Les circuits préservés donnent du temps pour répondre à deux appels. La dixième sortie demande de tenir la liaison depuis la balise avant d’extraire. Le bilan et les postes rétablis déterminent l’une des quatre fins.

Les panneaux **Secours → Brancard** et **Secours → Conduite** permettent aussi de prendre en charge un équipier à terre ou de déléguer le volant de l’APC. Le secours de Sacha, le fret sur rail et le diagnostic du réseau restent facultatifs en Exploration libre et en Expédition de survie à Hadley.

Les [interventions de Hadley](174_V141_INTERVENTIONS_DE_HADLEY.md) ajoutent quatre choix à **Secours**. **Évacuation** permet de charger la civière dans un transport. **Convoi** confie un trajet libre à un équipier dans l’APC. **Chantier** et **Logements** donnent une destination à suivre. Terminer le chantier avant l’alerte permet de ventiler plus vite et de limiter les effets des fuites. Les interventions laissent inchangées les conditions d’extraction du mode choisi.

En campagne, l’extraction rapporte de l’expérience aux équipiers rassemblés. Les retardataires reviennent blessés. Une recrue encore à terre à la fin de la sortie est perdue définitivement pour cette campagne, même en cas d’échec. La mission en cours reste jouable avec les survivants. L’usure des engins et les évacuations civiles persistent entre les sorties.

À la [base de campagne](171_V138_BASE_ET_DEFENSE.md), le joueur répartit le stock entre les quatre salles et choisit un soutien avant de partir. Les niveaux de salle et les liens passent à la sortie suivante. Les matériaux de fortification se renouvellent à chaque sortie.

Dans les trois parcours de Hadley, **G** ouvre les fortifications à pied. Le joueur peut protéger un passage, mais un verrou bloque aussi ses équipiers et les civils. Le bruit attire la [meute](23_AI_DIRECTOR_MISSIONS.md). Un compte à rebours signale les conduits actifs pour que le joueur puisse se repositionner.

À Hadley, la posture de groupe, les pertes et les soins influencent le [comportement des équipiers](26_SQUADS_COMPANIONS.md). **L** ouvre les secours, les affectations à bord et le treuil. Quand le retour est possible, un volontaire peut aller relever un blessé près de la plateforme. L’extraction reste un choix du joueur en campagne. En horde, la fin des 30 secondes de défense déclenche le départ.

## 13. HUD

PV et armure, barre d'XP et niveau, chronomètre, 6 icônes d'armes + 6 de passifs avec rangs, capacité et objet tactique avec recharge, détecteur (coin ou boîtier plein écran), objectif courant, alertes d'acide et de conduit. Rien d'opaque au centre de l'écran.

En v1.34, **Pause → Arsenal et passifs** détaille les emplacements et recettes des contrats à progression du moteur principal. La consultation en pause couvre une partie de la cible d’affichage ci-dessus. L’expédition a son propre panneau de recettes et suit à l’écran la phase, les contacts, l’XP et le temps de défense.

En Survie v1.35, le guide affiche l’objectif, la phase de la horde et la direction du prochain passage vers le relais ou la plateforme. Un sas fermé exige une action du joueur. Le bilan de défaite identifie le coup fatal quand la sauvegarde en conserve l’origine.

## 14. Sauvegarde

Seed + états des générateurs aléatoires + tick + inventaire + PV + objectifs + sas + ennemis + phase du boss. **[proto]** versionnée et migrée à chaque contrat.

**Rejouer ce secteur** lance une nouvelle partie de Survie avec la même graine et les accès actuels du profil. La sauvegarde manuelle précédente reste disponible jusqu’au prochain enregistrement.

## 15. Définition de « intégré »

Une fonctionnalité n'est *intégrée* que si elle est spécifiée, codée, chargée dans une partie, contrôlable, testée, documentée, mesurée en performance et accompagnée d'une capture et d'un test de non-régression. Une ligne de bible, un sprite généré ou un prototype isolé ne suffisent pas.
