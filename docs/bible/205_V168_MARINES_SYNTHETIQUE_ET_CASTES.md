# 205 — V1.68 : Marines, synthétique de service et flancs de castes

## Livraison et portée

Huit PNG complètent cinq identités déjà présentes : deux flancs pour le Technicien des Marines, deux pour l’Armurier de bord, deux pour le synthétique de service, puis les flancs ouest manquants du Snake NECA 2019 et du Rhino NECA 2020. Les corps de Marines sont raccordés à leur équipement réel : mines déployées au sol pour le technicien, M41A porté pour l’armurier. Le synthétique conserve son rôle d’entretien neutre et non armé. Les deux créatures gardent leurs vues est historiques et leurs rencontres existantes.

La base est le commit `54d2b6fbed0decd1283f8351cc45505bf17fffab`, arbre `194af3b7d099538b20f6505e5cd4c289f3528b04`. Le [manifeste](../../data/individual-sprites-v168.json), le [registre compilé](../../prototype/individual-sprite-registry-v168.mjs) et l’[atelier V168](../../prototype/galerie-individuels.html?lot=168) conservent les anciennes identités, images, accès et conditions de déblocage.

L’[audit courant](../art/v168/runtime-audit-current.json) compte **259 entrées, 246 fichiers individuels distincts et 176 sujets**, pour **824 PNG d’assets** dans le [rapprochement d’inventaire](../../data/art-runtime-reconciliation.v168.json). Il distingue **251 entrées admissibles au rendu, 7 réservées à l’inspection et 1 de briefing** ; 258 entrées possèdent une destination. La couverture des PNJ passe à **5 sujets sur 16** disposant d’une vue individuelle trois quarts. Les **2 sujets de héros sur 25** désormais présents dans cette projection restent soumis au couple corps/arme de leur renderer. La couverture ennemie demeure **40 sur 94**, avec 54 identités sans vue individuelle trois quarts : Snake et Rhino possédaient déjà leur vue est.

Les huit vues restent `GENERATED_REVIEW_PENDING`, `artisticallyApproved:false` et `completeAnimationCycle:false`. L’intégration et ses contrôles ne certifient ni un modèle 1:1 de la franchise ni un cycle animé complet.

## Identités, équipement et références

| Sujet | Vues ajoutées | Identité et contraintes visibles | Usage réel |
| --- | --- | --- | --- |
| `class_tech` | Est et ouest | Casque souple à écouteurs, micro, armure olive, outils à la hanche droite, mains vides | Corps réservé au kit `weapon_mines` ; mines posées par le comportement existant |
| `arch_ship_armorer` | Est et ouest | Cheveux bouclés, lunettes claires, tenue de travail olive, outils dans le dos, rouleau de ruban à droite, M41A tenu à deux mains | Corps réservé au kit `weapon_m41a` ; arme intégrée à la pose |
| `pnj_synthetique_service` | Est et ouest | Cheveux bruns, textile beige/gris à liseré orange, joint de nuque, petites pochettes d’entretien à droite | PNJ d’entretien non armé dans les Archives |
| `fr_snake_neca_2019` | Ouest | Sculpture NECA Series 13 : corps sans membres, éventail costal, capuchon cuivre, défenses claires, queue segmentée | Rencontre des Archives éligible dès 300 s |
| `fr_rhino_neca_2020` | Ouest | Édition NECA 51692 orange/ambre, voûte crânienne et corne, quatre membres, tubes dorsaux et queue courte à lame | Rencontre des Archives éligible dès 300 s |

La [revue des corps originaux](../art/v168/character-reference-review.json) et la [provenance des appels](../art/v168/reference-provenance.json) séparent les trois masters V145 du technicien V162 utilisé comme exemple de caméra. Les trois personnages sont des créations ORI. Les visages et les surfaces jusque-là cachées sont reconstruits. Les outils restent sur le même côté anatomique ; leur occultation à l’ouest ne justifie pas leur duplication sur la hanche gauche visible. Aucun flanc n’est obtenu par miroir du PNG opposé.

Le synthétique de service a été comparé au synthétique de combat W-Y déjà refusé. Ce dernier porte une armure noire et jaune, un crâne chauve, des gants et une arme ; le sujet retenu porte une tenue textile beige/orange, des cheveux bruns et des mains nues vides. Les identités et les rôles étaient distincts avant V168. Le master de combat n’a servi qu’à cette comparaison, jamais à la génération.

La [revue M41A](../art/v168/m41a-reference-review.json) relie les photographies d’un [accessoire attribué par Propstore à Vasquez dans *Aliens*](https://propstore.com/product/aliens-1986/vasquezs-jeanette-goldstein-screen-matched-lightweight-m-41a-pulse-rifle/) et la [miniature officielle NECA](https://necaonline.com/wp-content/uploads/2017/05/51630-Arsenal-Pack.jpg). L’annonce d’enchères décrit un canon supérieur raccourci et une crosse incomplète. La première sortie reprenait la crosse endommagée ; une correction de génération rétablit une crosse rétractable ajourée inspirée de la miniature. Le canon compact demeure. Ce mélange de deux états documentés est une adaptation identifiable, sans certification d’un M41A de production standard à l’identique. Seul le M41A en haut à gauche de la planche NECA intervient dans les prompts ; les autres armes et accessoires de cette planche sont exclus.

La [revue des castes](../art/v168/caste-reference-review.md) conserve les six photographies de fabricant, leurs pages, empreintes et limites d’occultation. Le Snake est celui de la [Series 13 annoncée en février 2019](https://store.necaonline.com/blogs/news/shipping-this-week-aliens-series-13-godzilla-1963). Le Rhino est l’[édition orange/ambre annoncée pour 2020](https://necaonline.com/2019/10/aliens-7-scale-action-figure-rhino-alien-kenner-tribute/), distincte de la Version 2 grise. Ces deux identités de collection ne deviennent pas de nouvelles apparitions filmiques ou des castes biologiques universelles. Les photographies restent des références hors dépôt.

## Appels réels et choix de QA

Le [journal de génération](../../data/generation-individual-sprites-v168.json) conserve **11 appels exécutés, 11 sorties, 8 sélections et 3 non-sélections de QA**, sans refus de service ni panne technique. Le [rapprochement des reçus](../art/v168/source-output-verification.json) conserve les empreintes des requêtes, résultats, **30 références ordonnées**, sorties et copies retenues. Les huit PNG sont identiques octet pour octet aux fichiers retournés ; aucun nettoyage d’alpha ni recadrage n’a été appliqué après génération.

La première vue est de l’armurier est écartée pour la crosse endommagée. Sa correction conserve le costume, les prises et le rouleau de ruban, avec une légère dérive générative du reste du dessin signalée dans le manifeste. La vue ouest maintient la crosse corrigée et la main droite à la poignée arrière ; la main gauche soutient l’avant.

Le Snake a produit trois variantes. Les premiers aperçus ont laissé croire à un halo étendu ; l’inspection avec composition alpha a corrigé ce diagnostic. Les valeurs colorées étendues de ces aperçus sont principalement stockées sous alpha nul et ne constituent pas une brume visible. Les remarques initiales et leur réévaluation sont conservées dans le journal. La troisième variante est choisie pour son éventail plus proche des photographies, sa segmentation et ses verts plus contenus. Les deux précédentes restent des alternatives non retenues, sans être qualifiées d’exports affectés d’un halo rendu.

## Appuis, échelle et profondeur

Les six personnages mesurent **1199 × 1312 px**. Le Snake ouest mesure **1536 × 1024 px**, le Rhino ouest **1402 × 1122 px**. Les ancres sont des estimations de contacts projetés, avec une incertitude d’environ 15 px source par point : milieu de deux semelles pour les humains, milieu de deux points sur le coude bas de queue pour Snake, centroïde de quatre zones griffues pour Rhino. Elles ne constituent pas une reconstruction du sol en 3D.

| Vue | Ancre en pixels source | Largeur du canevas à l’écran ou facteur | Hauteur utile à l’écran |
| --- | --- | ---: | ---: |
| Synthétique est | `[562.5,1164]` | `drawWidth` 62,35615485 px | 62,92822967 px |
| Synthétique ouest | `[582.5,1167]` | `drawWidth` 62,35615485 px | 62,92822967 px |
| Technicien est | `[555,1197.5]` | `drawWidth` 61,74381945 px | 62,92822967 px |
| Technicien ouest | `[589.5,1189.5]` | `drawWidth` 61,84503883 px | 62,92822967 px |
| Armurier est | `[509,1203]` | `drawWidth` 60,60317058 px | 62,92822967 px |
| Armurier ouest | `[685,1188.5]` | `drawWidth` 60,99510701 px | 62,92822967 px |
| Snake ouest | `[493.5,981.5]` | `widthFactor` 11,35822402 à `r=10` | 73,28125 px |
| Rhino ouest | `[623.75,955.75]` | `widthFactor` 7,91766213 à `r=15` | 88,09952153 px |

La hauteur utile utilise les bornes alpha ≥ 32. Pour les humains, la largeur vaut `62.92822966507178 × largeur du canevas / hauteur utile source`, suivant les PNJ V162/V167 et l’agent colonial V160. Les deux créatures reprennent exactement la hauteur utile de leur est historique à leur rayon réel de simulation. Le ratio natif de chaque image est préservé. Ces valeurs harmonisent la taille à l’écran ; elles ne donnent pas une taille canonique en mètres.

Le renderer conserve les corps dans la profondeur des acteurs et compense une seule fois la compression du sol. Les flancs sont dessinés séparément avec `mirrorSafe:false`. Les caps nord et sud utilisent la pose est à la frontière des demi-plans ; aucune vue propre à ces directions n’est ajoutée. Les marges transparentes de 8 % demandées pour les humains et le Snake restent plus étroites en haut et en bas. Le Rhino demandait une occupation maximale de 80 % en largeur et hauteur : il atteint 79,96 % en largeur et 92,69 % en hauteur. Les silhouettes sont complètes et les faibles franges d’alpha sont conservées. Pour le Rhino, cinq tubes dorsaux indépendants sont discernables ; la zone du sixième reste occultée par la voûte. La pointe courbe de l’épaule n’est pas comptée comme ce sixième tube.

## Sélection des héros et effet de bouche

Le [helper de héros V168](../../prototype/hero-art-v168.mjs) exige `class_tech` avec `weapon_mines` ou `arch_ship_armorer` avec `weapon_m41a`. Il sélectionne la vue est/ouest d’après le cap, puis exige une image prête. Un autre équipement, une image absente, en attente ou en échec conserve le rendu historique. Le sélecteur générique de flancs PNJ/ennemis n’est pas élargi aux héros. La vue zénithale reste fondée sur les exports antérieurs.

Le technicien utilise ses mains vides pendant que les mines sont déployées par les règles existantes. Le M41A de l’armurier appartient à sa pose complète : aucune arme modulaire ni animation de recharge ou de tir n’est ajoutée. Ses deux points de bouche visuels sont `(1071,353)` à l’est et `(99,335)` à l’ouest, dans leur canevas 1199 × 1312. Les axes visuels sont respectivement 0 et π, avec une incertitude de quelques pixels et d’environ 2°.

L’événement visuel du seul tir primaire M41A reçoit une attribution éphémère au joueur et au kit. Le flash attaché au PNG conserve le point et le flanc au moment de l’émission, même si le joueur se déplace ou se retourne ensuite. Les événements de PNJ, véhicule, soutien ou sans attribution gardent leur placement antérieur. Les projectiles, la visée, les collisions et les dégâts utilisent leurs trajectoires et règles au sol existantes ; l’alignement exact canon/projectile dans toutes les directions n’est pas certifié. Aucun schéma de sauvegarde n’est étendu pour cet effet.

Le rendu des deux opérateurs concerne le moteur de Survie/Extraction/Archives, qui possède l’identité d’équipage. Le joueur d’expédition ne possède pas ce même `crewId` et n’est pas raccordé à ces corps par ce lot. Les liens de galerie des cinq sujets gardent la véritable destination Archives et le paramètre de caméra ; ils n’ajoutent aucune mission ni apparition garantie au lancement.

## Refus conservés et candidats encore reportés

Le [screening V168](../art/v168/source-screening.json) lit **29 sources locales**, dont le journal réel V167, et vérifie leurs SHA. Les **60 sujets historiquement bloqués** restent inchangés. L’examen couvre les identités, alias et équipements effectifs. Les mines du technicien, le M41A de l’armurier, les outils d’entretien et les deux sculptures NECA ne correspondent pas aux sujets refusés répertoriés.

La [lecture centrale](../art/v168/central-refresh-check.json) retrouve `alien_base/main` au même commit `b7aad70211333c4d71859cd3adf5756eae706e8f` et au même arbre que V167. Le snapshot V155 des **15 sujets centraux** conserve son empreinte ; le reçu V167 décrit la précédente lecture de son contenu. La lecture V168 du même objet Git immuable ne prétend pas avoir réexaminé des branches non fusionnées.

Le Crusher de *Fireteam Elite* et le Facehugger d’*Isolation* sont des identités distinctes des refus ACM/Dark Descent/Covenant. Ils restent reportés faute de références complètes établissant leur modèle exact ; le rendu tiers retrouvé pour le Crusher n’est pas promu en preuve primaire. Le clone raté V145 est un composite interprétatif des séries 1 à 7, sans spécimen filmique identifié. Les rôles Éclaireur et Conducteur d’APC sont reportés avec leurs armes de départ déjà refusées, M42A et pistolet. Ces reports n’ont produit aucun appel ni nouveau refus en V168.

## Contrôles acquis

| Contrôle | Résultat observé | Preuve |
| --- | --- | --- |
| Exports et provenance | 8 PNG inchangés, 11 appels, 30 références ordonnées, 189 fichiers historiques inchangés | [Validateur V168](../../scripts/validate_individual_sprites_v168.py), [pins historiques](../art/v168/historical-pins.json) |
| Inventaire exhaustif | 816 fichiers antérieurs et 8 ajouts recensés exactement, soit 824 PNG ; toutes les gardes précédentes conservées | [Validateur hatchery](../../scripts/validate_hatchery_art.py) |
| Registre | 3 tests V168 et 3 tests V167 réussis : anciens choix, URLs littérales, couples d’équipement et accès réels | [Tests V168](../../prototype/individual-sprites-v168.test.mjs), [tests V167](../../prototype/individual-sprites-v167.test.mjs) |
| Audit courant | Comptages séparés des entrées, sujets, PNJ, héros sous condition d’équipement et ennemis | [Audit courant](../art/v168/runtime-audit-current.json) |
| Héros dans le renderer natif | 10 scènes, 18 parités de pixels avec les chemins V167 et 4 séquences de disponibilité | [Rapport héros](../art/v168/hero-runtime-review.json) |
| Galerie native | 16 cas pour les 8 entrées à 620 et 350 px, 5 changements de projection de sujet, liens réels | [Rapport galerie](../art/v168/gallery-dom-checks.json) |
| Synthétique et castes dans le renderer natif | 12 scènes, 14 parités historiques et 3 séquences de disponibilité | [Rapport synthétique/castes](../art/v168/casts-synth-runtime-review.json) |
| Suite complète finale | 1 975/1 975 tests Node dans 229 fichiers, zéro échec/annulation/ignoré ; empreinte des 487 modules stable | [Rapport Node](../art/v168/node-validation.json) |
| Validations de contenu | 28 commandes Python réussies ; quatre contrôles concernés revérifiés après la précision du contrat Rhino | [Rapport Python](../art/v168/python-validation.json) |
| Builds complets | Un build web, six HTML autonomes ; 32 contrôles SHA de PNG et 13 modules web vérifiés | [Empaquetage](../art/v168/build-validation.json) |
| Navigation empaquetée | 314 destinations, dont 306 historiques conservées et 8 liens supplémentaires | [Navigation](../art/v168/navigation-bundled.json) |
| Relectures | Huit sources et neuf planches revues, limites de cadrage et de perspective consignées | [Revue indépendante](../art/v168/independent-visual-review.md), [revue finale](../art/v168/root-final-visual-review.json) |

L’audit V167 est explicitement borné aux lots jusqu’à 167 pour conserver sa vérification historique après cet ajout. Son rapport épinglé reste identique ; l’audit V168 porte les comptages courants. La CI ajoute le gate V168 et conserve les validations précédentes.

Les scènes natives utilisent de vrais PNG décodés et le Canvas du prototype, avec des états de fixture déclarés. La galerie utilise un DOM de test et ne mesure pas le CSS d’un navigateur. Ces preuves ne constituent ni un playtest humain, ni un essai sur téléphone, ni une validation artistique finale ou une preuve de mise à jour du site public. Les rapports globaux de validation et d’empaquetage sont suivis séparément de ces contrôles de contenu.

## Résultat global et correction du contrôle historique

La première exécution complète compte 1 974 réussites et un échec sur 1 975 tests : le contrôle V160 interrogeait le registre courant et attendait encore l’absence du flanc ouest Rhino. Le [reçu initial](../art/v168/node-validation-initial.json) est conservé. Le [correctif ciblé](../art/v168/historical-test-followup.json) borne l’assertion au catalogue jusqu’à V160 et vérifie aussi le refus de dessin de ce flanc absent, même avec l’est prêt. Les tests V168 vérifient le nouveau flanc présent. La reprise complète finale réussit en 181.4 s, sur la même empreinte du prototype avant/après. Le collecteur de résultats utilise explicitement TAP après une erreur initiale de lecture du reporter spec ; cet incident de collecte n’est pas assimilé à un nouvel échec du jeu.

Les deux harness cumulent **22 scènes natives, 32 parités ciblées et 7 séquences de disponibilité**. La description de mission de la galerie évite une phrase répétée lorsque les deux notes sont identiques ; les destinations et contrôles d’accès sont conservés. Le [bilan consolidé](../art/v168/validation-summary.json) lie les preuves aux fichiers vérifiés. La publication et la CI distante sont contrôlées séparément sur le commit réellement envoyé ; ces reçus locaux ne prétendent pas attester un déploiement.
