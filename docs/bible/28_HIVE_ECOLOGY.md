# 28 — Biologie et écologie de la ruche

**Version v1.42 (12 décembre 2026).** Remplace l'ébauche de deux lignes. Ce chapitre fixe ce que la fiction établit, œuvre par œuvre, et ce que le jeu en fait. Rattachement : [09](09_ENEMIES_BOSSES.md), [06](06_CANON.md), [175](175_AUDIT_LORE_CONCEPT_V141.md).

**Statut des affirmations.** Les lignes « établi par l'œuvre » résument ce que montre le film cité. Elles sont rédigées de mémoire de l'œuvre et restent `UNVERIFIED` au sens de [06](06_CANON.md) tant qu'un plan précis n'a pas été inspecté pour un asset donné. Elles ne certifient aucun sprite.

## 1. Règle de séparation

Quatre notions ne se remplacent jamais l'une l'autre :

| Notion | Exemple | Règle |
| --- | --- | --- |
| **Espèce ou lignée** | Xénomorphe, Néomorphe, créatures du liquide noir | Une lignée par œuvre. Le Néomorphe n'est pas une caste de la Reine. |
| **Stade** | œuf, Facehugger, Chestburster, adulte | Un stade n'apparaît que dans une mission dont la source le montre. |
| **Morphotype d'hôte ou d'époque** | adulte lisse de 1979, Guerrier côtelé de 1986, Runner quadrupède de 1992 | Silhouette propre, jamais un recoloriage. |
| **Caste de jeu** | Praetorian, Spitter, Crusher, Lurker, Prowler, Burster | Univers étendu (G13, G21, EXT). Jamais attribuée à un film. |

## 2. Cycle par œuvre

| Code | Ce que l'œuvre établit | Conséquence pour le jeu |
| --- | --- | --- |
| F79 | Un œuf s'ouvre à l'approche d'un hôte. Le Facehugger implante puis se détache et meurt. Le Chestburster sort de l'hôte, grandit vite et devient un adulte unique. Sang acide. Déplacements par les gaines. | Un seul adulte par rencontre en mode cinéma. La Survie *Alien* est une simulation de horde, annoncée comme telle. |
| F79, version de 2003 | Une scène rétablie montre des membres d'équipage en cours de transformation dans un cocon. | Variante d'édition. Elle contredit la ponte par une Reine de F86 : ne pas combiner les deux dans une même mission. |
| F86 | Une Reine pond par un ovipositeur dont elle peut se détacher. Les adultes immobilisent des hôtes vivants dans la résine, près des œufs. Le nid occupe les niveaux bas du processeur atmosphérique, autour des échangeurs de chaleur. Les adultes passent par les faux plafonds et les planchers techniques. | Base de la Survie et des Opérations. La Reine garde ses œufs : toute attaque contre les œufs peut la provoquer. |
| F92 | L'adulte né d'un animal quadrupède court à quatre pattes et sur les parois. L'hôte diffère selon l'édition (chien en salle, bœuf dans la version de travail). Une porteuse d'embryon de Reine est épargnée. | Runner = morphotype d'hôte, pas une caste de ruche. Pas de meute de Runners en mode cinéma. |
| F97 | Reine clonée à ADN mêlé, portée d'un nouveau type et Newborn. Les adultes nagent. Ils sacrifient l'un des leurs pour percer une cellule à l'acide. | Nage et évasion coordonnée autorisées à bord de l'Auriga seulement. Le Newborn est un boss unique. |
| P12 | Liquide noir, formes vermiformes, Trilobite, Deacon. Aucun Xénomorphe classique. | Aucune ruche. Dangers biologiques et créatures propres à LV-223. |
| C17 | Spores, Néomorphe, puis œufs issus des expériences de David et adulte propre à ce film. Gestation très courte. | Deux lignées distinctes. Le nom « Protomorphe » vient des fans et de produits dérivés (EXT), pas du film. |
| F24 | Facehuggers conservés puis ranimés, sensibles à la chaleur corporelle. Stade de cocon avant l'adulte. Acide en apesanteur. Hybride né d'un composé dérivé du liquide noir (Offspring). | Le cocon et l'acide flottant sont réservés à la station Renaissance. L'Offspring n'est jamais une Reine. |

## 3. Comportement de ruche retenu pour le jeu

| Comportement | Source | Traduction en jeu | État |
| --- | --- | --- | --- |
| Arrivée par conduits, plafonds et planchers | F79, F86 | Embuscades télégraphiées, détecteur de mouvements | Prototype testé ([155](155_SECTEUR_HORDE_V122.md)) |
| Coupure du courant avant l'assaut | F86 | Directive « Panne générale » : carte en pénombre, fusées deux fois plus fréquentes | Prototype (`rules.mjs`) |
| Capture d'hôtes vivants | F86 | Objectif de secours, jamais transformation gratuite d'un PNJ | Spécifié |
| Défense des œufs par la Reine | F86 | Brûler une grappe d'œufs près de la Reine déclenche sa charge | Spécifié, non codé (BL-LORE-09) |
| Sang acide | Tous les films à Xénomorphe | Flaques bornées, corrosion de props | Prototype testé |
| Résine et chaleur | F86 | Sol, parois, cocons et colonnes de résine servant de barricades dans la Chambre | Prototype (`hive-modules.mjs`, `queen-chamber.mjs`) ; aucun effet de chaleur |
| Sacrifice pour l'acide | F97 | Événement d'évasion de cellule (Auriga) | Spécifié, non codé |

Les adultes n'ont pas de connaissance omnisciente du joueur. Un contact hors écran suit le graphe de conduits réellement reliés.

## 4. Ce que le jeu invente (ORI ou adaptation)

- La **horde de plusieurs centaines** d'adultes est une convention de genre. Seul F86 montre un assaut en nombre ; aucune œuvre n'en montre 260 à l'écran.
- La **frénésie**, les **meutes à élite**, la **grappe d'œufs réapparaissante** et les **coffres d'élite** sont des adaptations de gameplay.
- Les **rôles KESTREL** forment une ruche originale, tenue dans sa propre continuité ([13](13_EXTENSION_ORIGINALE.md)).
- La destruction d'un nid réduit localement les renforts. Elle ne supprime pas les vagues de la partie.

## 5. Boss et arène

Une Reine adulte exige une arène à son gabarit ([09](09_ENEMIES_BOSSES.md)). Le prototype emploie une élite finale par film ; elle porte la silhouette du boss, pas encore ses phases. La Reine de l'Opération a ses phases propres ([156](156_META_OPERATION_V123.md)).

## 6. Tests attendus

Budget de population par stade, nid détruit puis sauvegarde, navigation des grands gabarits, absence d'apparition d'un stade hors de sa source (contrôle par contrat).
