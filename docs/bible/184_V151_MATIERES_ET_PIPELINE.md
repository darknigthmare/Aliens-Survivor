# 184 — Matières et pipeline graphique

La demande v1.51 porte sur huit techniques graphiques, à ajouter seulement si elles manquent et conviennent au moteur. Le prototype utilise Canvas 2D et des sprites issus de rendus Blender. Cette distinction détermine ce qui existe, ce qui est ajouté et ce qui demanderait un autre backend. Le [contrat technique](04_TECH.md) décrit désormais cette architecture réelle.

## État des huit techniques

| Technique demandée | État dans cette passe | Périmètre et preuve |
| --- | --- | --- |
| Albédo | Couleurs de base déjà utilisées | Les matériaux Principled des [civils](../../masters/nostromo-civilians/render_v148.py) et du [Guerrier](../../masters/warrior_1986_model.py) possèdent une entrée `Base Color`. Cela ne démontre ni des cartes d’albédo séparées calibrées ni un PBR dynamique en jeu. |
| GPU instancing | Non applicable au backend actuel | Les contextes de [Survie](../../prototype/view.mjs) et d’[Expéditions](../../prototype/world-view.mjs) sont 2D. Le code n’appelle aucun dessin GPU instancié. Les caches de terrain et d’images sont des optimisations différentes. Une migration WebGL/WebGPU serait un chantier distinct. |
| Shadow mapping | Non applicable au backend actuel | Aucun tampon de profondeur 3D ni shadow map. Les [ombres projetées](../../prototype/world-storm-art.mjs) et l’[occlusion lumineuse](../../prototype/sensing-view.mjs) existent en Canvas. Cycles calcule l’auto-ombrage des sprites avant export, avec une autre technique. |
| Atmospheric scattering | Approximation de brume déjà présente | La [météo](../../prototype/world-atmosphere.mjs) pilote les [couches de brume, vapeur et halos](../../prototype/world-atmosphere-art.mjs) de Hadley. Aucun volume physique Rayleigh/Mie n’est annoncé. Les autres mondes conservent leurs effets propres. |
| Subsurface scattering | Ajout ciblé aux quatre civils du Nostromo | Le [nouveau générateur](../../masters/nostromo-civilians/render_v151.py) applique un véritable SSS Cycles à la peau. Il est incorporé aux sprites ; il ne réagit pas aux lampes de la partie. Les paramètres et la preuve de production sont consignés dans le registre du lot. |
| Particle spray | Existant, amélioré | Les [projections communes](../../prototype/field-fx.mjs) suivent désormais l’impulsion du projectile pour l’acide et prennent en compte le rendu allégé. Les jets du Guerrier, la pluie et les projections des pneus existent déjà. |
| God rays | Faisceaux occultés 2D déjà présents | Les [faisceaux de Hadley](../../prototype/world-atmosphere-art.mjs) sont découpés contre les cloisons par rayons/AABB. La [lampe de Survie](../../prototype/deck-light.mjs) utilise aussi l’occlusion 2D. Ils ne constituent pas une intégration volumétrique GPU. |
| Filmic tone mapping | AgX déjà appliqué au pré-rendu | Les maîtres Blender appliquent AgX avant export. AgX compresse les hautes lumières ; ce n’est pas le transform historique Blender nommé `Filmic`. Aucun second tone mapper Canvas n’assombrit les sprites déjà transformés. |

## Diffusion sous la peau

La peau des quatre costumes partage un matériau isolé : visage, oreilles et mains. Le nouveau générateur conserve les maîtres historiques, les volumes, les vêtements, les accessoires, les pivots et la caméra. Le matériau utilise `RANDOM_WALK_SKIN`, un poids de 0,25 et une échelle de 0,003 m, avec des rayons relatifs `[1, 0.45, 0.25]`. Les couleurs de base et le profil AgX restent ceux des sources.

La production comprend 32 bustes sous huit caps et les 672 images des trois gestes existants. Les jambes gardent leurs sources antérieures. Les interactions sont regroupées dans 96 atlas ; les 32 bustes restent des images indépendantes. Les caches et les commandes de jeu conservent leur contrat.

Le témoin initial compare deux caps avec et sans SSS. Les deux rendus sans SSS reproduisent exactement les pixels historiques. L’activation change respectivement 887 et 579 pixels RGB, avec une transparence strictement identique. Ce contrôle vérifie un effet réel du shader ; il ne constitue pas une homologation artistique. À l’échelle de jeu, certaines différences discrètes peuvent disparaître lors du rééchantillonnage.

Les **704 rendus** ont terminé en **739,3922 secondes**, sans erreur Blender. Les **128 WebP sans perte** occupent **6 278 712 octets** : 652 206 pour les bustes et 5 626 506 pour les gestes. Le [registre des matériaux](../../data/civilian-materials.v151.json) distingue les pixels bruts de Cycles des pixels exportés.

Sur l’ensemble du lot, 35 images brutes présentent une dérive d’alpha d’un seul pixel, au maximum 13/255. L’export conserve le masque de couverture historique, avec les RGB issus du shader. Aucun pixel n’a nécessité de reprendre les anciens RGB. La géométrie, les limites des images et les matériaux hors peau restent contrôlés séparément ; les RGB des tissus ne sont pas déclarés immuables, car les trajets lumineux peuvent recevoir un effet indirect. Les comparaisons à taille native et les parcours du paquet complètent ces contrôles de sources.

## Projections et coût visuel

Les gouttes acides suivent un éventail de 1,8 radian autour de l’angle du projectile déjà fourni par le moteur. Cet angle décrit une impulsion, pas une normale de peau ou une hitbox anatomique. La trajectoire reste cosmétique ; les dégâts et les flaques appartiennent à la simulation existante.

Le mode standard conserve neuf particules pour les impacts ordinaires et quinze pour une explosion. Le rendu allégé emploie trois particules et retire les halos décoratifs pour les cues ordinaires. Les alertes et télégraphies gardent leur présentation standard dans ce mode. L’option **Réduire les effets** conserve sa priorité et son comportement antérieur.

La file d’événements reste limitée à 64 entrées et la présentation à 48 cues. Les événements prioritaires peuvent évincer un effet ordinaire. Durée, pause et animation utilisent l’horloge du jeu. Aucun nouveau pool, champ de sauvegarde, son ou média externe n’est ajouté. Les événements anciens ne rejouent pas après restauration.

La classification des projections de certains humains et synthétiques du roster reste un écart antérieur : ce lot ne transforme pas ce signal visuel en nouvelle règle de biologie ou de dégâts.

## Preuves et reproduction

Le [registre des huit techniques](../../data/render-techniques.v151.json) distingue les états et les sources. Le [registre du lot](../../data/prototype-v151.json) consigne les contrôles réellement passés : **1 242 tests Node dans 162 fichiers**, **72 validateurs Python**, quatre tests du packaging et 33 parcours des HTML autonomes. Le vrai ZIP extrait passe **13 groupes dans Chromium 156 et 13 dans WebKit 26.5** : cinq pages, profil commun, gestes en galerie, commandes F79, protection, pause/sauvegarde/reprise et expédition active dans les trois qualités. Les pages servies correspondent aux empreintes des fichiers extraits et n’appellent aucune ressource externe.

La comparaison civile couvre les 32 bustes et 672 étapes à taille de jeu et à ×3. Les 256 rendus et sources de jambes restent identiques. Les 128 contrôles de pause, l’état de simulation, les événements et les bornes des caches passent. Les références retenues atteignent les mêmes pics avant/après : 18 350 080 octets estimés pour vues/teintes et 3 687 492 pour les atlas d’interaction. Ces valeurs ne mesurent pas la mémoire physique du navigateur ou du GPU.

Les quatre replays du spray utilisent un vrai impact et conservent une sauvegarde entière identique au contrôle sans rendu. Le comparateur isole `field-fx.mjs` sur les modules de support v1.50 ; le QA du ZIP vérifie ensuite l’intégration combinée avec les nouveaux matériaux.

L’archive locale testée occupe **122 708 967 octets**, avec cinq pages et **1 487 ressources partagées**. La décompresser entièrement, conserver `Ressources`, puis lancer `python3 Jouer.py`. Les huit paires s’assemblent avec `python3 scripts/build_fidelity_gallery_v151.py CAPTURES Atelier-visuel-v1.51.html`, sans réencoder les PNG sources. Les quatre [fiches historiques](../../.fidelity/README.md) conservent les repères v1.50 sans valider automatiquement la nouvelle variante SSS.

Le [générateur SSS](../../masters/nostromo-civilians/render_v151.py), le [comparateur civil](../../scripts/test_civilian_materials_v151.cjs) et les [tests du spray](../../prototype/field-spray-v151.test.mjs) séparent l’identité des sources, les pixels, le rendu et la simulation.

Le banc de 600 secondes avant puis 600 après de la v1.50 reste une preuve **historique** du commit `ef8a237`. Ses données et empreintes de modules sont figées ; elles ne mesurent pas la v1.51. Le validateur historique vérifie l’archive intacte et ses budgets, sans exiger que tout futur module reste identique à la v1.50. Aucun résultat de performance supplémentaire ne sera déduit de ces anciennes mesures.

Les essais sur téléphone physique, les mesures GPU/thermiques et l’approbation artistique 1:1 restent ouverts. Ce lot n’annonce ni moteur 3D temps réel ni certification AAA.

## Cinq suites maintenues

Les [cinq priorités après les gestes et les accès](05_ROADMAP.md#cinq-priorités-après-gestes-et-accès) restent ouvertes : contacts réels des mains, prise du brancard à deux, transferts du Cheyenne annulables, réactions du Guerrier près des cloisons et rejeu complet de simulation avec optimisation du rendu. Cette passe de matières et d’effets ne les clôt pas.
