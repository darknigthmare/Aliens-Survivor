# 197 — Rhino et agent colonial V1.60

## Périmètre et état

Le lot poursuit la V1.59 au commit `b93dbd9f7e49abf146c93a63105d04ebdcce7fdd`, sur la même branche de la PR #121. Le Rhino Alien de la gamme NECA Kenner Tribute reçoit deux projections statiques et rejoint les rencontres des Archives. L’agent de l’administration coloniale reçoit une vue trois quarts est qui prolonge sa conception originale V145, avec ses paramètres de combat et sa destination existants.

Le Panther Alien dispose aussi d’une nouvelle vue du dessus, conservée pour inspection. Sa demande trois quarts a été refusée alors que les deux appels étaient déjà lancés simultanément. Le sujet reste hors du roster de combat et sans route de mission. Aucun nouvel essai, changement d’identité ou export de remplacement n’a suivi ce refus.

Les quatre images restent au statut `GENERATED_REVIEW_PENDING`, avec `artisticallyApproved:false`. Leur présence dans le registre et les preuves de rendu ne certifient ni fidélité 1:1, ni taille biologique, ni caméra mesurée en 3D, ni animation complète. Le [journal V160](../../data/generation-individual-sprites-v160.json) conserve les appels, les prompts exacts, les références réellement transmises, les empreintes des sorties et la restriction du Panther.

## Livraison graphique

| Sujet | Vue et ID | Usage du fichier |
| --- | --- | --- |
| Rhino Alien NECA 2020 | Dessus, `fr_rhino_neca_2020` | Défaut dorsal du nouveau sujet dans les Archives |
| Même Rhino | Trois quarts est, `fr_rhino_neca_2020__three_quarter_east` | Pose oblique du même sujet dans les Archives |
| Agent de l’administration coloniale | Trois quarts est, `fr_colonial_agent__three_quarter_east` | Nouvelle projection du personnage ORI existant ; dorsal V145 conservé |
| Panther Alien NECA 2022 | Dessus, `fr_panther_neca_2022` | Inspection uniquement ; aucune activation en combat |

Le [manifeste individuel](../../data/individual-sprites-v160.json) ajoute **quatre entrées et quatre PNG distincts** : **trois fichiers utilisables par le rendu de combat et un fichier d’inspection**. Il n’y a aucun réemploi compté comme une création et aucun ancien défaut remplacé. Les octets PNG et l’alpha originaux sont conservés sans découpage, redimensionnement, miroir, ajout de bord ou retouche.

Le bilan réel du générateur est de **cinq appels, quatre sorties et un refus**, sans échec technique ni relance. La sortie dorsale Panther déjà en cours a abouti dans le même lot parallèle ; sa conservation documentaire n’autorise pas une intégration ou une nouvelle demande sur cette identité. La [revue Panther](../art/v160/panther-topdown-review.json) relève notamment un drone dorsal plus large et plus anguleux que la sculpture photographiée.

## Références, identité et reconstruction

Le [dossier des figurines](../art/v160/collector-reference-review.json) distingue les éditions exactes et les photographies inspectées. Les références retenues sont des photos publiées par NECA : Panther2, Panther3, Panther8 et Panther5 pour le Panther ; 516922, 516923 et 516924 pour le Rhino. Le catalogue du journal associe à chaque fichier sa page d’origine, son URL, son hash, ses dimensions et les observations de l’inspection.

Le Rhino est l’édition **ambre-orange translucide et brun-noir, référence 51692, annoncée pour avril 2020** dans la [fiche NECA](https://necaonline.com/2019/10/aliens-7-scale-action-figure-rhino-alien-kenner-tribute/). Sa haute voûte crânienne, sa grosse corne nasale, ses trois paires de tubes dorsaux, ses longs bras, ses cuisses massives et sa queue courte à crochet guident les deux dessins. La variante grise/verte, le jouet Kenner ancien et les Crusher des jeux restent des identités distinctes. Les dimensions commerciales du jouet ne donnent aucune taille biologique à la créature.

La [revue Rhino](../art/v160/rhino-review.json) constate une continuité des grands volumes et de la palette entre les deux projections. **Six tubes sont séparables dans la vue du dessus ; cinq sont directement visibles dans le trois quarts**, la région dorsale éloignée étant occultée par la voûte crânienne. Cette différence de visibilité ne permet pas de vérifier chaque implantation cachée. Aucune photo officielle strictement arrière ou verticale n’a été trouvée dans la galerie inspectée : le dos vu du dessus demeure une reconstruction à partir de la face et des vues obliques opposées.

Le Colonial utilise le [PNG V145](../../assets/characters/individual_v145/fr_colonial_agent.png) comme continuité d’une **création originale ORI**. Ce fichier est épinglé au commit de départ ; il ne constitue pas une photographie de film, un costume de production ou un personnage canonique. La nouvelle pose conserve la veste gris ardoise, le col clair, le pantalon bleu sombre, les sangles et la ceinture brunes, les bottes, la radio noire et la pochette de papiers beige. La [revue indépendante](../art/v160/colonial-agent-review.json) relève deux bras, deux poignets et deux mains lisibles autour de l’accessoire déjà tenu, ainsi que des bottes complètes.

Le visage anonyme, le devant et la fermeture de la veste, ses poches et le devant de chemise ne sont pas établis par le dorsal V145. Ils restent des compléments de conception originale. L’usure du pantalon est un peu plus marquée dans la nouvelle image. Aucune ressemblance d’acteur ni conformité à un uniforme de film n’est revendiquée, et aucun export autonome d’arme n’est ajouté.

## Présence dans les Archives et adaptation de jeu

Le [registre de contenu V160](../../data/content-castes-v160.json) active une seule nouvelle identité de combat, `fr_rhino_neca_2020`. Elle est classée comme adaptation jouable d’un design de figurine sous licence, avec `productionReady:false`, sans correspondance centrale Alien_base certifiée, apparition de film revendiquée ou nouvelle caste biologique attestée.

| Sujet | Destination | Condition conservée ou ajoutée |
| --- | --- | --- |
| Rhino NECA 2020 | `mission_salvage` — Archives · simulation | Rencontres à partir de **300 secondes**, bande de tirage **`[0.40, 0.42[`** |
| Agent colonial ORI | `mission_salvage` — Archives · simulation | Escouades de faction à partir de **45 secondes**, destination historique conservée |
| Panther NECA 2022 | Atelier seulement | Aucun roster, aucune mission, aucun rayon de combat |

La bande Rhino utilise les tirages déjà présents dans les Archives, sans appel aléatoire supplémentaire. Elle ne modifie pas les Survies de film ni les apparitions de Hadley. Le choix de caméra ne modifie pas la sélection des rencontres. La largeur de cette bande ne constitue pas, à elle seule, une mesure de la fréquence du Rhino sur une partie complète.

Le Rhino reprend un profil local de brute : **160 PV, rayon 15, vitesse 50, dégâts de contact 16 et 12 XP**. Il utilise la poursuite lourde, le recul au contact et le sang acide générique déjà associés à cette famille. Ces valeurs sont une adaptation de jeu ; aucune charge spécifique, cuirasse invulnérable ou attaque officielle n’est déduite du jouet. L’équilibrage avec des joueurs reste à mesurer.

Le Colonial garde sa faction, son rayon 10, ses statistiques, son tir et son comportement existants. Seule sa projection visuelle est ajoutée. Les routes et leurs conditions sont conservées dans le [sélecteur de missions](../../prototype/individual-sprite-missions-v151.mjs).

## Taille affichée, appuis et cadrage

Les réglages utilisent les bornes des pixels d’alpha supérieur ou égal à 32. Ils placent les images dans le moteur sans modifier leurs pixels. Les dimensions des canevas diffèrent : la taille rendue tient compte de leur rapport largeur/hauteur réel.

| Vue raccordée au combat | Canevas | Bornes utiles | Facteur de largeur | Ancre |
| --- | --- | --- | ---: | --- |
| Colonial trois quarts | 1 199 × 1 312 | `[218,37,1020,1274]` | `6,099510700761606` | `[0,5 ; 0,9345864018950407]` |
| Rhino dessus | 1 774 × 887 | `[69,70,1708,799]` | `6,8` | `[0,52 ; 0,5]` |
| Rhino trois quarts | 1 402 × 1 122 | `[150,9,1310,1111]` | `7,472203822541007` | `[0,47 ; 0,91]` |

La silhouette utile du Colonial en trois quarts mesure environ **62,92823 unités affichées**, soit la même hauteur que le soldat de l’Auriga. Celle du Rhino atteint environ **88,09952 unités**, soit **1,4 fois cette hauteur**, avec son rayon de collision 15. Il s’agit d’un choix de lisibilité et d’encombrement dans le jeu ; le rapport de hauteur des silhouettes et le rapport des rayons de collision sont deux mesures distinctes. Aucun de ces réglages n’établit une taille canonique en mètres.

La silhouette Rhino trois quarts tient entièrement dans son canevas, mais ses marges utiles ne sont que de **9 pixels en haut et 11 pixels en bas**. Le contrat de marge généreuse demandé à la génération n’est donc pas rempli. Cette limite reste explicitement conservée dans le manifeste et la revue ; aucun ajout de bord n’a été appliqué pour la masquer. Les angles de 90° et 35° sont des projections demandées, pas des angles certifiés depuis un modèle 3D.

## Directions et atelier

Les deux nouvelles vues trois quarts sont dessinées vers l’est. **Aucun flanc ouest dédié n’est ajouté** au Rhino ou au Colonial. Le rendu oblique utilise la pose disponible pour les caps pris en charge ; à l’ouest ou pendant le chargement, il conserve le secours tactique existant. La pose asymétrique n’est pas retournée horizontalement. Le dorsal Rhino peut tourner dans le plan du sol selon le cap, conformément au rendu du dessus.

L’[atelier V160](../../prototype/galerie-individuels.html?lot=160) conserve le passage entre les deux projections du même sujet : Colonial V145 et nouvelle pose oblique, ou paire Rhino V160. Le Panther reste sélectionnable pour inspection, sans lien **Retrouver en jeu**. La sélection du flanc ouest de l’Auriga livré en V159 reste disponible.

Les [contrôles de galerie](../art/v160/gallery-dom-checks.json) vérifient ces choix et les destinations avec le module livré, des fixtures DOM déclarées et les PNG locaux décodés. Les aperçus [large](../art/v160/gallery-oblique.png) et [étroit](../art/v160/gallery-oblique-narrow.png) accompagnent ce contrôle ; ils ne constituent pas un essai sur téléphone ou une validation CSS dans un navigateur.

## Couverture du catalogue et rendus historiques

Le lot porte la couverture individuelle à **35 identités d’ennemis sur 94**, laissant **59 identités sans vue trois quarts dans ce catalogue**. Le gain vient du Colonial, déjà présent sans cette projection, et du Rhino, qui ajoute une identité et ses deux vues. Le Panther d’inspection reste hors du roster de combat. Le [rapprochement des ressources](../../data/art-runtime-reconciliation.v160.json) distingue les fichiers, leurs usages et les exports encore manquants.

| Mesure | V160 |
| --- | ---: |
| Entrées du catalogue individuel | 215 |
| PNG distincts du catalogue | 202 |
| Sujets distincts du catalogue | 170 |
| PNG de toutes les ressources | 780 |
| Nouveaux PNG | 4 |
| Nouveaux PNG de combat / d’inspection | 3 / 1 |
| Ennemis avec une vue trois quarts dans le catalogue individuel | 35 / 94 |
| Cycles complets ajoutés / assets certifiés 1:1 | 0 / 0 |

Trois rendus dédiés historiques doivent être distingués de cette couverture : **Runner** (`fr_runner`), **Protomorphe** (`fr_protomorph`) et **xénomorphe d’Isolation** (`fr_isolation_drone`). Leur module de rendu historique, nommé `film`, affiche déjà des PNG obliques même si leurs entrées du registre individuel sont classées pour inspection. Le nom de ce module ne transforme pas le xénomorphe d’*Isolation* en modèle de film.

L’[audit de ces trois rendus](../art/v160/legacy-film-renderers.json) et sa [planche native](../art/v160/legacy-film-renderers.png) relient les textures réellement dessinées, les états de chargement, les directions et les échantillons de mouvement. Ils ne représentent aucun nouveau PNG V160. Le système historique peut retourner horizontalement son unique vue latérale ; ce comportement n’équivaut pas à un flanc ouest dessiné séparément. Les échantillons des cycles existants ne sont pas de nouveaux cycles complets ni une homologation artistique. Le compteur individuel 35/94 garde son périmètre propre.

## Recherches différées

Le [dossier des personnages](../art/v160/character-reference-review.json) conserve les recherches du Working Joe de protection et des Fanatics de *Dark Descent*. Les entrées reportées sont `fr_joe_hazard`, `fr_dd_cultist`, `fr_lethe_cultist` et `fr_lethe_cult_gunner`. **Aucun appel de génération n’a été effectué pour ces quatre vues.**

Pour le Joe, aucune nouvelle référence primaire inspectée ne réunit le modèle final complet, les mains, les bottes et le dos. Pour les Fanatics, le portfolio repéré contient des concepts, dont un Guardian V01 rejeté ; ses images n’ont pas pu être inspectées. Les sept captures et images promotionnelles accessibles examinées ailleurs ne fournissent aucun corps complet de Fanatic ordinaire identifié. Marines, commandos et Guardian ne sont pas substitués au sujet recherché.

Les dossiers conservent les refus d’accès, les attributions incertaines et les raisons d’exclusion. Les [contrôles de refus des personnages](../art/v160/character-refusal-screening.json) et des [figurines](../art/v160/collector-refusal-screening.json) distinguent le dépistage préalable du refus Panther survenu pendant ce lot. Les sources indisponibles n’ont pas été contournées et les photographies de référence ne sont pas redistribuées dans les assets.

## Vérifications du lot

Les rapports suivants sont présents et portent un résultat réussi pour leur périmètre déclaré :

| Preuve disponible | Ce qu’elle vérifie | Limite |
| --- | --- | --- |
| [Rendu V160](../art/v160/creature-runtime.json) et [planche](../art/v160/creature-runtime.png) | Trois entrées de combat avec le vrai renderer, un fichier d’inspection séparé, sources décodées, pivots, chargement et secours ; fixtures de sauvegarde conservées | Rendu natif préparé, sans partie humaine ou essai navigateur |
| [Galerie](../art/v160/gallery-dom-checks.json) | Quatre entrées à 620 et 350 pixels, changements de projection, liens de mission, Panther non jouable et ouest Auriga conservé | Fixtures DOM et Canvas ; aucune mesure de performance sur appareil |
| [Rendus historiques](../art/v160/legacy-film-renderers.json) | Trois sujets, douze cas de vue et douze échantillons de cycles existants, sans nouvelle image | Vérification du choix de texture et de son rendu, sans certification d’animation complète |

La [suite Node complète](../art/v160/node-validation.json) passe **1 873 tests sur 1 873**, dans **210 fichiers**, sans échec, annulation ni test ignoré. Le premier passage a révélé une ancienne assertion qui exigeait une mission pour toute image, y compris un sujet explicitement réservé à l’inspection ; la [correction documentée](../art/v160/node-initial-finding.json) maintient les destinations obligatoires pour les entrées runtime et vérifie le statut sans présence jouable des exceptions d’inspection. La suite complète a été relancée après correction.

Les [19 validations Python](../art/v160/python-validation.json) passent : bible, expansion, chaque manifeste V145 à V160 et inventaire des 780 PNG. Le [contrôle de construction](../art/v160/build-validation.json) confirme la version web et les six pages autonomes, avec 16 comparaisons d’empreintes des nouveaux PNG et six modules web identiques aux sources. La [navigation du vrai bundle](../art/v160/navigation-bundled.json) contrôle **252 destinations**, dont les **249 destinations historiques inchangées** et trois nouvelles, ainsi que l’absence de destination du Panther et quatre profils de verrouillage des Archives.

L’[audit courant](../art/v160/runtime-audit-current.json) confirme 215 entrées, 170 sujets, 202 chemins de PNG, 207 entrées utilisables par le rendu, sept d’inspection et une de briefing. Il conserve les 211 fiches historiques et les 70 fichiers épinglés. L’union conditionnelle du catalogue individuel (35) et des trois anciens rendus dédiés couvre 38 identités sur 94 ; les 56 restantes ne sont pas couvertes par ces deux mécanismes audités, ce qui ne signifie pas absence de tout dessin tactique ou procédural.

Ces preuves restent des contrôles logiciels et des rendus préparés. L’état de la CI du commit publié se suit dans la [PR #121](https://github.com/darknigthmare/Aliens-Survivor/pull/121). Les essais humains, la validation CSS dans un navigateur et les mesures sur appareils ne font pas partie des résultats ci-dessus.

## Travaux ouverts

Les flancs ouest du Rhino et du Colonial, les diagonales dédiées, les transitions, les cycles de marche et de combat, ainsi que les essais sur appareils cibles restent à produire. La faible marge verticale du Rhino, la construction dorsale non documentée par une photo officielle et les détails reconstruits du devant Colonial restent des réserves artistiques explicites. Le lot améliore les projections disponibles sans clore la fidélité 1:1, l’équilibrage humain ni la couverture complète du roster.
