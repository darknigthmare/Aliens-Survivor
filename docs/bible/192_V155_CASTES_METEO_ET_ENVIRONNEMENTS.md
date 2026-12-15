# V1.55 — Mantis, Cheyenne, décors et météo

**État du 14 décembre 2026, Europe/Paris.** Suite de la PR brouillon [#121](https://github.com/darknigthmare/Aliens-Survivor/pull/121), depuis `3cdc34ec128b1d8c86dfe85dac1aa38aabbeaae9`. Cette livraison regroupe les travaux parallèles sur les créatures, les vaisseaux et décors, ainsi que l’ambiance sonore et la météo. Les contrôles GitHub du commit publié sont suivis dans la PR ; une publication sur cette branche ne constitue pas un déploiement du site public.

## 1. Contenu réellement intégré

**Six PNG sélectionnés : cinq nouveaux exports et une réutilisation historique.** Sept appels réels au générateur ont produit sept images ; deux premières versions sont supersédées par des corrections. Aucun refus de génération dans ce lot. Les images sélectionnées sont copiées sans retouche de leurs pixels.

| Sujet | Vues intégrées | Emplacement et utilisation | Origine et état |
|---|---|---|---|
| Mantis Alien, NECA Kenner Tribute Series 10, 2016 | Dessus nouveau ; trois quarts historique réutilisé | Archives · simulation, éligible après 300 s | Identité de figurine licenciée, univers étendu ; nouvelle adaptation de gameplay |
| Cheyenne UD-4L | Trois quarts vers l’est | Exploration de Hadley, en vol et dans la fenêtre d’orientation compatible | Nouveau PNG ; rendu dorsal existant conservé pour les autres situations |
| Space Jockey fossilisé | Trois quarts vers l’est | Salle du pilote du Derelict, après ouverture de son quartier | Nouveau PNG corrigé ; dessus V145 conservé |
| Tour de liaison de Hadley’s Hope | Dessus et trois quarts, orientation fixe sud | Emplacement existant de la tour sur la carte de Hadley | Deux nouveaux PNG ; empreinte de collision existante conservée |

Le [manifeste](../../data/individual-sprites-v155.json) donne les dimensions, pivots, empreintes SHA-256, limites et destinations. Le [journal de génération](../../data/generation-individual-sprites-v155.json) relie chaque appel à ses références, ses entrées et sa sortie. La réutilisation du Mantis est enregistrée séparément avec le commit, le chemin, le blob Git, l’empreinte et le prompt historique d’Alien_base V10 ; elle n’est pas comptée comme une nouvelle génération.

Les deux versions supersédées sont le premier instrument du Space Jockey, trop cylindrique à son extrémité, et la première vue de dessus de la tour, encore trop frontale. Le journal conserve ces décisions. Les refus historiques restent exclus ; aucun sujet refusé n’est réintroduit par un alias.

## 2. Sélection des vues et raccordement aux missions

**Paramètres → Vue de mission → Trois quarts** conserve son fonctionnement depuis V147. Le nouveau lot utilise ce même choix dans les missions, la pause et la reprise de sauvegarde. L’[atelier V155](../../prototype/galerie-individuels.html?lot=155) ajoute une catégorie **Véhicules et vaisseaux**, affiche le sens réellement dessiné et conserve la caméra choisie dans **Retrouver en jeu**.

Les liens mènent aux missions et lieux existants, avec leurs conditions de progression. Ils ne forcent pas une apparition et ne déverrouillent pas les Archives. Le cadrage de l’atelier s’adapte aux silhouettes larges du Cheyenne ; les images complètes sont vérifiées aux largeurs de 620 et 350 px.

Toutes les images de ce lot ont le miroir horizontal désactivé. Le Mantis historique est une pose oblique de profil : son angle n’a pas été mesuré et ne devient pas artificiellement une caméra calibrée à 35°. La tour possède une orientation fixe au sud ; les autres nouveaux obliques sont dessinés vers l’est. La disponibilité d’une pose ne constitue pas une animation à huit directions.

### Cheyenne : conditions précises

Le renderer du véhicule utilise le nouveau PNG seulement en **trois quarts, en vol, dans une fenêtre de ±7,5° autour de l’est**. Une pose unique n’est pas tournée ou déformée pour simuler toutes les orientations. Au sol, sous un autre cap ou pendant le chargement de l’image, le renderer dorsal existant reste disponible. L’enveloppe de jeu antérieure de 25,2 × 10,4 m est conservée ; ce lot ne la certifie pas comme mesure canonique.

### Tour : profondeur et collision

La tour reste centrée en `(943.5, 533)`, dans son rectangle solide de **21 × 14 unités du monde**. La vue de dessus tient dans cette empreinte en conservant ses proportions. En trois quarts, la hauteur du PNG est compensée pour rester verticale à l’écran et son pied participe au tri avec les acteurs. Le filtrage hors écran inclut le haut de la tour : elle demeure visible lorsque seul son sommet est encore dans le cadre. Les coordonnées, obstacles, portails et sauvegardes ne sont pas modifiés par ces opérations de dessin.

La revue des captures a révélé un rectangle de mur provisoire sous les pieds. Sa peinture est désormais omise seulement lorsque l’image dédiée de la projection courante est prête. Le solide reste dans la carte et les collisions ; les autres murs et le secours pendant le chargement restent identiques. Deux régressions ciblées couvrent les deux projections.

## 3. Mantis : variante documentée et gameplay encadré

La source est le **Mantis NECA de 2016**, au plastique vert translucide, aux arêtes métalliques, à la crête ajourée et aux grands avant-bras. Il s’agit d’une réinterprétation licenciée du jouet Kenner. Cette identité reste classée `EXT / licensed_collectible` ; elle n’est pas présentée comme une caste biologique attestée dans les films. La [publication officielle NECA](https://store.necaonline.com/blogs/news/shipping-this-week-aliens-series-10-freddy-s-revenge-1-4-scale-freddy-and-foam-space-jockey) documente la série et son inspiration.

Le dessus est nouveau. L’oblique conservé dans Alien_base V10 est réutilisé octet pour octet, sans écrasement des variantes ou références historiques. L’apparence reste à valider sur les microdétails et l’accord entre les deux projections ; l’échelle de la figurine n’est pas convertie en taille canonique de créature.

`fr_mantis_neca_2016` rejoint exclusivement **Archives · simulation** après cinq minutes. L’intervalle secondaire existant `[0.36, 0.38)` décide son éligibilité sans consommer de tirage aléatoire supplémentaire. Ses paramètres de jeu sont une adaptation locale de poursuivant : 36 PV, rayon 10, vitesse 74, dégâts 8 et XP 3. La réaction acide générique de sa famille est une règle de cette adaptation, pas une fonction officielle de la figurine.

La revue indépendante a découvert un contournement de sauvegarde : un élite de Survie film pouvait porter le Mantis dans son champ `skin`, malgré un type d’élite valide. Le contrôle vérifie désormais **le type et le skin**. Les cas couvrent les élites ordinaires et finaux des six Survies film : douze sauvegardes légitimes restent acceptées, douze substitutions sont rejetées, et l’usage autorisé en Archives reste valide. La modification ne touche pas les pools des films.

## 4. Références de vaisseau et de décor

### Cheyenne UD-4L

Les photographies de la [maquette de tournage présentée par Propstore](https://propstore.com/product/aliens-1986/drop-ship-model-miniature/) servent à la silhouette, aux nacelles, aux empennages, au cockpit et à l’usure. La notice décrit un petit modèle de 50 cm, brun-vert, avec des éléments de train repliés. La nouvelle pose montre le vaisseau en configuration de vol ; ce lot n’ajoute ni vue de train déployé, ni ouverture animée des pods ou de la rampe.

Les détails cachés, marquages fins et proportions de projection sont reconstruits. Les dimensions de la miniature ne sont pas celles du vaisseau dans la fiction. La pose reste `GENERATED_REVIEW_PENDING`, même après le contrôle de cadrage et du renderer.

### Space Jockey

Les [photographies de production du Space Jockey](https://propstore.com/product/alien-1979/behind-the-scenes-photos-of-the-space-jockey/) constituent la référence principale ; une maquette de Giger complète seulement la lecture du socle. Le siège, la silhouette fossilisée, le grand instrument et sa terminaison aplatie ont été examinés séparément. Une seconde génération corrige la terminaison trop tubulaire du premier résultat. Le nombre et la forme des petites ouvertures, ainsi que les proportions fines du fossile, restent à confronter à des gros plans plus précis.

L’objet reste attaché à son siège solide de **3 × 3 cases**, au centre `(114.5 × 32, 25.5 × 32)`. Le changement de projection n’ouvre pas le quartier du pilote et ne déplace pas les obstacles. La preuve de rendu utilise le vrai renderer de la salle après ouverture explicite de ce quartier dans une scène de contrôle.

Le bloc procédural violet sous le siège oblique a aussi été corrigé : les neuf cases de collision dessinent le même sol de coque que la salle lorsque le PNG trois quarts est prêt. L’ancienne peinture reste utilisée pour la vue de dessus, une salle fermée, une image absente ou un chargement en cours. Les contrôles comparent également quarante cases voisines et conservent la grille, l’état de partie et le RNG. Le centre du bloc reçoit explicitement la grammaire de coque ; il ne reprend plus la grammaire générique d’une case entourée de murs.

### Tour de liaison

Les photographies de la [maquette de tournage de la tour de Hadley](https://propstore.com/product/aliens-1986/lot-13-uplink-tower-model-miniature/) montrent la tête, les panneaux, les câbles, le mât et les quatre appuis. Huit photographies complètes ont été inspectées ; les fichiers effectivement fournis au générateur sont identifiés par empreinte dans le journal. Une vignette insuffisante n’est pas requalifiée en référence complète.

La maquette a vieilli et a été réparée : ses détails d’usure ne sont pas une mesure de l’état exact dans chaque plan du film. Aucune photographie zénithale directe n’a été obtenue. La vue de dessus est donc une reconstruction, corrigée pour masquer le mât par la tête et distribuer les quatre pieds autour du socle. Ni l’élévation de caméra demandée ni la hauteur du bâtiment ne sont certifiées par un modèle 3D.

## 5. SFX, VFX et météo de Hadley

Trois **boucles originales synthétisées** sont ajoutées et chargées par le moteur audio réel. Il ne s’agit pas d’extraits des films.

| Fichier | Rôle | Format |
|---|---|---|
| `assets/audio/v155/hadley-wind.wav` | Vent extérieur de Hadley | PCM 16 bits, mono, 24 kHz, 6 s |
| `assets/audio/v155/hadley-rain.wav` | Pluie suivant le front météo existant | PCM 16 bits, mono, 24 kHz, 6 s |
| `assets/audio/v155/dropship-wash.wav` | Souffle du Cheyenne en vol proche du joueur | PCM 16 bits, mono, 24 kHz, 6 s |

Les trois fichiers totalisent **864 132 octets et 18 secondes** de matériau audio. Le script d’export reproduit les WAV à partir d’une recette déterministe. Les en-têtes, empreintes et extrémités de boucle sont contrôlés ; ces mesures ne remplacent pas une écoute sur enceintes, casque et téléphone. Le [rapport audio](../art/v155/weather-audio-review.json) conserve les valeurs mesurées.

Le souffle du Cheyenne suit la distance et le côté du véhicule : portée de 46 m, gain maximal de 0,36, atténuation par occlusion de 0,32 et panoramique borné à ±0,84. Les systèmes existants de bus, limiteur et réduction sous les alertes sont conservés. Pause, sourdine, perte de focus, onglet masqué, chargement tardif et transitions rapides font l’objet de contrôles ciblés. Ces réglages constituent un mixage original de jeu, sans équivalence revendiquée avec la bande-son du film.

La pluie aérienne reste maintenant exprimée dans l’espace écran. Auparavant, le changement de projection la compressait et modifiait sa densité : dans le cas mesuré de 660 × 380 px, **127 traits en trois quarts contre 73 dessus**. Les deux vues utilisent désormais **73 traits identiques** pour ce même cas. Le sol, ses impacts et ses ondulations gardent leur projection. La comparaison native mesure zéro canal RGBA différent pour la couche de pluie aérienne seule, avec des paramètres identiques ; ce résultat ne concerne pas toutes les scènes du jeu.

Le front météo conserve son horloge existante. Les intérieurs gardent leur ambiance de conduits et ne reçoivent pas la pluie extérieure. Le mode effets réduits retire les traits supplémentaires ; près du Cheyenne, il garde une ombre diffuse. En mode normal, le souffle ajoute des arcs au sol et vingt-quatre traits de pluie aux ancrages existants des réacteurs. Aucun nouveau modèle physique d’altitude ni tirage aléatoire de simulation n’est introduit.

Le [dossier météo](../art/v155/weather-effects-review.md) distingue l’inspiration de production, le comportement réellement implémenté et les validations. L’illustration et les sons ne constituent pas une nouvelle carte complète de LV-426 ou un nouveau système de climat planétaire.

## 6. Couverture et preuves

L’[audit du catalogue assemblé](../art/v155/runtime-audit-current.json) compte **193 entrées, 182 chemins PNG distincts et 165 sujets** : 186 entrées utilisables sous conditions par les renderers, six d’inspection et une de briefing. Chaque entrée possède une destination. L’inventaire global compte **760 PNG**. Ces totaux n’impliquent pas une présence simultanée à l’écran.

Le roster réel passe à **92 identités ennemies**. **27 disposent d’une vue trois quarts utilisable ; 65 n’en disposent pas encore.** Le nombre de sujets présents dans le seul catalogue d’images est différent du roster complet. La couverture des cycles d’animation et des autres directions reste à mesurer séparément.

Les preuves natives utilisent les vrais modules du jeu : [contenu et projections](../art/v155/content-runtime.png), [galerie](../art/v155/gallery-views.png), [météo et vol](../art/v155/weather-runtime.png). Les appels `drawImage` des PNG retenus sont tracés et leurs boîtes complètes contrôlées dans le cadre. Les scénarios sérialisés restent identiques après dessin. Le Cheyenne trois quarts est réellement sélectionné dans la scène de vol compatible et absent des sept autres panneaux météo.

Le [bilan final local](../art/v155/validation-summary.json) regroupe les résultats effectivement exécutés de la suite Node, des validateurs Python, des compilations, des comparaisons d’assets et de la navigation des pages autonomes. Les nouveaux tests ciblés sont compris dans le total complet ; ils ne sont pas additionnés une seconde fois. Les scènes natives et le DOM de test ne constituent pas un playtest dans un navigateur ou sur téléphone.

- **1 803 tests Node dans 195 fichiers**, tous réussis ; zéro échec, annulation ou test ignoré.
- **14 validateurs Python réussis**, incluant les dix lots historiques et le nouveau contrat V155.
- **8 cas de contrat**, dont sept altérations rejetées par leur garde attendue ; les 52 fichiers protégés restent inchangés.
- Compilation web et **six pages autonomes** ; **33 comparaisons SHA-256** conformes sur les PNG et WAV réellement embarqués.
- **231 destinations** contrôlées dans le module de navigation réellement compilé ; fichiers locaux existants, caméra conservée et lien des Archives retiré lorsque la progression l’interdit.
- Galerie : **12 sélections** aux deux largeurs ; contenu : six panneaux ; météo : huit panneaux. Les images ont été inspectées après les deux correctifs de décor.

## 7. Travail restant

Les vues encore mal référencées restent en attente dans leurs dossiers historiques : David en cape, Crusher FTE, Facehugger Isolation, Joe Hazard, Synth Sniper et Synth Incinerator FTE. Leur existence n’autorise pas un remplacement par une variante voisine. Aucun nouvel appel n’a été effectué pour ces lacunes pendant V155.

Le Cheyenne nécessite encore ses autres caps authentiques, ses configurations au sol et ses articulations animées. Le Mantis demande des cycles de déplacement, attaque et réaction cohérents avec ses deux poses. La tour et le Space Jockey restent des objets statiques ; les matériaux et détails fins demandent encore une validation artistique. Les autres castes, vaisseaux, props, décors et biomes du jeu ne sont pas déclarés terminés par ce lot.

Toutes les poses sélectionnées restent **`GENERATED_REVIEW_PENDING`**, avec `artisticallyApproved:false` et `completeAnimationCycle:false`. Les sources contraignent l’apparence ; les mesures de gameplay, les faces cachées et les angles reconstruits restent signalés comme tels. La cible de fidélité 1:1 demeure ouverte à la validation, sans certification prématurée.
