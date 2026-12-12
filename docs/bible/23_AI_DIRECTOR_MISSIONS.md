# 23 — IA, événements et missions dynamiques

## Meute de Hadley en v1.40

L’Exploration libre, la campagne et l’Expédition de survie de Hadley utilisent une [perception commune](../../prototype/world-pack.mjs). Les contacts du secteur peuvent s’orienter vers une dernière position entendue ou aperçue. L’indice sonore correspond à la source du bruit. Si un équipier intervient depuis une porte, la piste peut donc mener à cette porte. À un changement de secteur, les indices locaux s’effacent.

| Signal | Valeur du prototype | Conséquence |
| --- | ---: | --- |
| Marche | 10 | Rester discret en l’absence d’autres bruits |
| Sprint | 48 | Laisser une piste audible et accroître la pression |
| Power Loader, APC, Cheyenne en mouvement | 54, 70, 80 | Attirer l’attention sur l’engin |
| Pose ou retrait d’une défense | 60 | Attirer l’attention sur l’installation |
| Intervention d’un équipier au combat | 72 | Signaler sa position |
| Tir du joueur | 90 | Signaler la position du joueur ou de l’engin |

Le niveau sonore retient le signal le plus fort et perd 5 points par dixième de seconde. Un signal d’au moins 30 points laisse une piste pendant 6 secondes. Une observation directe à moins de 28 m alimente une mémoire visuelle de 3,5 secondes. La pression augmente à partir de 40 points de bruit et retombe deux fois plus vite en dessous. Ces unités sont des paramètres du jeu.

### Attaque par les côtés

Lorsque trois contacts ou plus sont présents, certains cherchent à déborder le groupe à gauche ou à droite. Les contacts très proches et les élites conservent une approche directe. Une installation qui coupe la route peut détourner les poursuivants. Une partie de la meute peut aussi dévier vers un générateur ou un verrou voisin. Les obstacles et la ligne de vue limitent ces manœuvres.

### Trois types de préavis

| Situation | Déclenchement et issue |
| --- | --- |
| Embuscade locale | Après 2 secondes de pression, un conduit visible à 9–24 m peut annoncer une arrivée 2,5 s à l’avance. Le délai entre deux annonces de cette famille atteint 22 s. Deux renforts vivants au maximum peuvent rester actifs dans l’expédition. |
| Console d’Opérations | Les deux arrivées prévues restent fixées à 3 et 10 s de transfert. Le compte à rebours suit la liaison. Sortir du rayon de 8 m ou perdre la ligne de vue suspend le transfert. |
| Expédition de survie | Après les 30 premières secondes, un guerrier d’une vague existante peut apparaître avec préavis. Le [directeur de horde](../../prototype/world-horde.mjs) conserve son calendrier des élites et le plafond de 110 contacts de horde. |

Les conduits d’embuscade sont placés dans les blocs D et E, à Opérations, au processeur, dans la ruche et dans la salle du pilote. Le départ, le quai et la piste de Mina restent hors de cette liste. À l’issue du préavis local, le point d’arrivée doit encore être praticable, à 5–30 m du joueur et à distance des équipiers et civils. Une arrivée peut donc être annulée. [Guide des alertes et de la défense](171_V138_BASE_ET_DEFENSE.md)

### Première vague et retour à la plateforme

En [Expédition de survie](../../prototype/world-horde.mjs), un départ sans aucune recrue ralentit temporairement l’approche des contacts ordinaires. L’effet disparaît progressivement avant la première élite et cesse dès le premier recrutement. Un équipier à terre reste une recrue. Le nombre de survivants, la durée de la défense et le calendrier des élites sont suivis séparément.

À l’appel du dropship, les équipiers disponibles se rapprochent du joueur. Un volontaire peut quitter la formation pour un [secours de dernier recours](26_SQUADS_COMPANIONS.md#secours-de-dernier-recours). Le maintien se poursuit pendant l’aller-retour. Pour évaluer une partie, relever à la fois la sortie du joueur, les alliés évacués et les personnes laissées sur le terrain.

## Incident de la piste est

L’[intervention](../../prototype/world-incident.mjs) commence à la balise. Elle est obligatoire dans **Sous pression** et facultative en exploration et en horde. Les deux dangers actifs cumulent leurs effets sur la cabine. La fuite peut attirer le joueur à moins de 4,25 m. Le foyer s’étend de 2,3 m à 4,2 m de rayon. À pied, le joueur perd 5 PV près de la fuite ou 9 PV dans le feu, avec 0,8 seconde de répit.

Le capot levé bloque les marcheurs. Une recrue déjà dessus peut en sortir. Si un ordre visait ce point, elle attend à côté jusqu’au dégagement. La remise sous tension exige la fermeture de la vanne, l’extinction du feu et la destruction du capot. Le [guide de la relève](172_V139_RELEVE_ET_CONVOI.md) précise les seuils d’exposition et la procédure d’évacuation.

## Réseau nord et transmission de la balise

Le [réseau de Hadley](../../prototype/world-grid.mjs) relie trois cellules alignées d’ouest en est. Au diagnostic, la chaleur de A passe à 64 et la pression de C tombe à 45. La brèche de C est encombrée. Chaque seconde, les trois cellules évoluent à partir du même état initial. Un incident se propage au plus à la cellule voisine lors de cette mise à jour. Fermer un sas coupe les échanges entre les deux cellules concernées.

| Indicateur | Conséquence dans le prototype |
| --- | --- |
| Chaleur à 40 ou plus | Foyer actif, hausse de température et propagation de chaleur vers les voisins encore reliés |
| Fuite ouverte ou pression sous 40 | Risque de perte de pression et attraction vers le cœur de la cellule |
| Circuit atteint | Une cellule instable perd 3 points par seconde, auxquels peuvent s’ajouter les effets des circuits voisins endommagés |
| Circuit à zéro | Nouvelle brèche, intervention locale puis remise en service en dérivation. La réserve correspondante est perdue |

Les vannes sécurisent les cellules instables. Le joueur doit ensuite dégager et colmater les brèches signalées, fermer les sas adjacents et réparer les relais. La galerie sud reste le chemin de contournement. Le redémarrage demande les trois relais en service. Les [réserves restantes](30_NARRATIVE_CAMPAIGN.md) modifient les deux dernières sorties.

Lors de **Dernière fréquence**, les tentatives d’embuscade suivent le temps de transmission actif. Une [alerte de la meute](../../prototype/world-pack.mjs) exige un point libre et respecte la limite des renforts locaux. Une alerte en cours empêche de superposer un deuxième décompte. Le temps de liaison s’arrête si le joueur quitte le cercle ou embarque.

## Propagation et évacuation dans les logements en v1.41

Le [réseau d’air](../../prototype/world-colony.mjs) relie le bloc A, la poste, le bloc B et le bloc D. Une alerte volontaire amorce un feu en A et une dépression en D. Les échanges se calculent chaque seconde à partir de l’état précédent des pièces. Fermer un sas ou condamner une porte interrompt les échanges sur cette liaison. La fermeture affecte aussi les chemins des équipiers. La réouverture locale permet de franchir le passage.

Une chaleur d’au moins 40 ou une pression sous 50 fait augmenter les dégâts du bloc. Un circuit intact après redémarrage du réseau réduit cette progression de moitié. Le ventilateur rétablit 10 points de pression et retire 10 points de chaleur par seconde. Le générateur du chantier et le circuit local préservé ajoutent chacun 10 points par seconde. L’étai réduit de moitié les pertes de pression et l’attraction vers une fuite. Dans le bloc D, il réduit également de moitié les dégâts dus au manque d’air tant que la chaleur reste sous 40.

À chaleur nulle et pression maximale, les habitants peuvent partir. À partir de 75 points de dégâts, une intervention de soin est nécessaire. Chaque personne marche vers sa sortie. Un verrou sur l’accès extérieur suspend le passage. [Parcours des logements](174_V141_INTERVENTIONS_DE_HADLEY.md#sauver-les-habitants)

## Cibles de conception à suivre

- Poursuivre la navigation par graphe de salles et chemins locaux, la réservation de passages et la séparation des groupes. Examiner les conduits connectés et les obstacles hors écran.
- Préserver les états de perception, d’investigation, de poursuite, de flanc, d’embuscade, de préavis, d’attaque, de récupération et de mort. Limiter les recalculs et interdire une apparition invisible au contact du joueur.
- Garder les boss et les scènes fixes scriptés. Le directeur peut varier la composition et le rythme des groupes. Les règles de base restent constantes.
- Mesurer la pression, la densité, les moments de récupération et les quotas d’attaques spéciales. Conserver des variations lisibles sans pénalité cachée liée à la santé du joueur.
- Étudier les itinéraires de rechange, nids, ravitaillements, contaminations et extractions déplacées. Chaque événement demande des conditions d’entrée, un préavis, une durée, une issue, une récompense éventuelle et un itinéraire de secours.
- Vérifier le passage du briefing à la mission, à l’extraction puis au bilan. Tester les événements simultanés, les sauvegardes à chaque phase et les objectifs bloqués. Un même bilan ne doit attribuer ses gains qu’une fois.
- Tester les alarmes, les relais et les portes détruites avec les objectifs principaux. Définir les incompatibilités entre événements et garantir un trajet de secours sans dépendre d’un objet aléatoire.
