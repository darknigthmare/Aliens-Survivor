# KESTREL-9 — Prompts de production des 6 morphologies originales (v0.80)

**Statut : préparation artistique.** Les six concepts sont **créés pour le fan-game**, pas des castes biologiques établies de la franchise. Le document exploite les spécifications centrales `data/franchise/references/original-caste-deep-dive-v80.json`, sans copier les images d'une œuvre commerciale.

## Contrat commun à appliquer à chaque modèle

**Direction :** personnage 2D UHD dans l'univers biomécanique horrifique de science-fiction, **silhouette tridimensionnelle crédible**, détails anatomiques lisibles à la taille réelle du jeu, aucun rendu vectoriel, aucune stylisation cartoon, ombres et carapace cohérentes. Chaque variante originale doit être différenciée par **une silhouette, un système organique et une locomotion propres**, pas par une simple recoloration.

**Sorties atomiques à produire plus tard :** une pose et une direction par image PNG à fond transparent ; huit directions (N/NE/E/SE/S/SO/O/NO), face/dos/profils et vues trois-quarts QA ; variations tête/mandibules, queue, griffes, équipements biologiques, projectiles, VFX et ombre **sur fichiers séparés**. Sont aussi nécessaires : idle, marche/course, charge, attaque, réception, dégâts, mort, sortie d'évent ou d'eau si applicable. Conservation de l'échelle anatomique et des attaches entre les images.

**Consigne négative :** pas de logos, pas d'armes humaines, pas de carapace totalement lisse générique, pas de prothèses Yautja, pas de corps en double, pas de feuilles composites dans les exports d'animation, pas de nouveau bras/appendice apparu par accident, pas de rôle de ponte ou transformation Reine non justifié.

## 1. Maçon de résine — `ori_resin_worker`

**Prompt de modèle :** grand adulte biomécanique sombre, anatomie volontairement asymétrique mais fonctionnelle, cage thoracique élargie supportant des chambres de stockage semi-rigides le long des flancs dorsaux, avant-bras munis de digits en peigne, carapace striée de conduits à résine visqueuse, queue raccourcie et plus lourde servant de contrepoids. Posture accroupie de maçon devant un corridor industriel. Les sacs de résine sont **prolongements organiques**, pas des bidons ou des armures collées. Aucune structure d'ovipositeur.

**Animations :** déplacement lourd, collecte de matière, compression du thorax, ouverture des glandes, projection d'un globule résineux séparé, application d'une couche au mur, repli défensif, blessure des glandes, mort. **Parties séparées :** résine volante, coulée, segment de mur résineux, ombre.

## 2. Coureur saumâtre — `ori_brine_runner`

**Prompt de modèle :** morphologie quadrupède à poitrine étroite, longueur des membres antérieurs légèrement supérieure aux postérieurs, griffes incurvées et large appui des doigts pour sols noyés, queue longue latéralement aplatie en quille, côtes souples et peau gris anthracite reflétant l'eau saumâtre. Profil très bas de prédateur de caniveau industriel ; dôme crânien étroit avec mandibule secondaire identifiée. Ni nageoire de poisson ni transformation magique en créature aquatique.

**Animations :** approche dans les flaques, ruade dans l'eau, nage de surface, sortie d'eau, sprint sur dalle humide, glissade sur sol sec, morsure, mort. **FX séparés :** vaguelette, éclaboussure, traînée mouillée, reflet.

## 3. Veilleur d'ovomorphes — `ori_chamber_guardian`

**Prompt de modèle :** défenseur grand et massif, carapace ventrale épaissie et épaules abaissées, anneau osseux sous la tête ressemblant à une collerette protectrice, deux avant-bras pouvant se joindre comme un écran devant la ruche, longue queue à impact latéral, silhouette clairement distincte d'un Prétorien à crête géante. Le rôle est la **défense des œufs**, sans ponte ni création de Facehuggers.

**Animations :** garde immobile, pas latéral pour fermer le passage, écran d'avant-bras, protection de l'Ovomorph, balayage de queue, ouverture d'une faiblesse, réaction à un bruit lointain, mort. **Pièces séparées :** écran résineux, poussière de sol, télégraphe du balayage.

## 4. Rempart des scories — `ori_slag_bulwark`

**Prompt de modèle :** adulte trapu et lourd à carapace biomécanique recouverte **de dépôts minéraux et de scories industriels** non fusionnés biologiquement en lave, tête aplatie contre les impacts frontaux, membres postérieurs puissants, articulations dorsales visibles à travers les fissures des plaques. Les plaques doivent être cassables et révélatrices de tissus plus vulnérables en dessous. Teintes charbon, acier et rouille avec rougeoiement environnemental discret.

**Animations :** marche lourde, posture d'impact, poussée d'obstacle, ramassage de débris, lancer de fragment, décollement d'une plaque, refroidissement, stagger, mort. **Parties séparées :** plaques, éclats, traînée de poussière, shimmer thermique.

## 5. Plieur de gaines — `ori_conduit_lurker`

**Prompt de modèle :** chasseur d'embuscade très étroit avec cage thoracique articulée qui **se replie sans diminuer de volume**, omoplates mobiles, articulation des poignets inclinée pour adhérer aux parois, crâne allongé et bas, griffes de préhension et queue mince à forte flexion. Silhouette lisible lorsqu'il se déplie d'un conduit vertical ; proportions cohérentes en pose normale et comprimée. Pas de téléportation ni métamorphose instantanée.

**Animations :** pliage anatomique complet, crawl de conduit, sortie de bouche d'aération, accrochage plafond, saut offensif, réception, flinch, mort. **FX séparés :** grille de ventilation, poussière, ombre au plafond, chute de débris.

## 6. Réservoir corrosif — `ori_acid_ambusher`

**Prompt de modèle :** adulte biomécanique avec sacs thoraciques **segmentés** en retrait sous des côtes semi-translucides, membrane tendue lors de la charge d'une projection d'acide, cou renforcé, mâchoire interne reconnaissable, abdomen compact et base caudale robuste pour absorber le recul. L'anatomie doit rendre le projectile crédible sans copier l'apparence du Spitter de Fireteam Elite. Conserver les mains et la queue fonctionnelles.

**Animations :** sacs au repos, gonflement progressif, visée, gouttes de précharge, jet acide, recul, sacs crevés, réaction à l'interruption, mort. **Sprites séparés :** globule, jet, flaque corrosive, vapeur, effet de rupture.

## Avant toute déclaration « 1:1 »

La cible de conformité pour les nouveaux personnages est **la bible approuvée de Survivor**, puisqu'aucun modèle officiel de ces six variantes originales n'existe. Revue humaine de la silhouette et des proportions, contrôles d'attaches entre les directions, conformité des frames et vérification des droits sont obligatoires. Les sources de la franchise servent de **contrainte d'univers**, pas d'autorisation de recopier une image.

**Aucun PNG n'a été généré par la création de ces prompts.** Les six tâches existantes `art_ori_*` restent `MISSING`.
