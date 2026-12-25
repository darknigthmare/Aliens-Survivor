# 194 — V1.57 : Call, équipe de récupération, flancs des véhicules et secours

## Périmètre livré

Le lot reprend V1.56 au commit `d76f2657b81ba265be0f8088a3ff589b157b413d`, sur la branche `codex/v145-individual-sprites` de la PR #121. Il ajoute **cinq PNG originaux sélectionnés et une réutilisation explicite**, soit six entrées de catalogue. Les douze lots V145–V156 restent conservés. Les règles des chapitres [03](03_ART_AUDIO.md), [06](06_CANON.md) et [27](27_VEHICLES_DEPLOYABLES.md) restent applicables.

Trois identités d'ennemis existantes reçoivent une vue de trois quarts. L'APC et le Cheyenne reçoivent leur flanc opposé, avec deux états distincts pour le Cheyenne. Le technicien ne tire plus avec sa caméra ; le caisson médical s'affiche au-dessus du véhicule qui le transporte. Ce lot n'ajoute ni caste biologique, ni nouvelle identité d'ennemi, ni son ou cycle d'animation complet.

Cette livraison concerne le code et les assets de la PR. Elle n'atteste pas une mise à jour du site public.

## Fichiers et raccordements

| Entrée | Vue / état | Dimensions | Fichier et usage |
| --- | --- | ---: | --- |
| Copie de Call — `fr_call_copy__three_quarter_east` | Trois quarts est | 1024 × 1536 | Nouveau PNG ; identité hostile de simulation déjà présente dans les Archives. |
| Technicien de récupération — `fr_wy_recovery_tech__three_quarter_east` | Trois quarts est, caméra à l'épaule | 1024 × 1536 | Nouveau PNG ; rôle d'escouade existant, cadrage sans projectile. |
| Chef de récupération — `fr_wy_recovery_lead__three_quarter_east` | Trois quarts est | 1024 × 1536 | Réutilisation du commando V154, octets et réglages identiques. |
| APC M577 — `vehicle_m577__three_quarter_west` | Trois quarts ouest, au sol | 1774 × 887 | Nouveau flanc de service ; véhicule pilotable de Hadley. |
| Cheyenne — `vehicle_ud4l__three_quarter_west` | Trois quarts ouest, en vol | 1983 × 793 | Nouveau PNG, trains rentrés. |
| Cheyenne — `vehicle_ud4l__landed_three_quarter_west` | Trois quarts ouest, posé | 1984 × 793 | Nouveau PNG, deux appuis avant et un appui arrière. |

Les exports retenus conservent leurs octets d'origine. Le [manifeste](../../data/individual-sprites-v157.json) contient dimensions, transparence, pivots, SHA-256, sources, restrictions et décisions. Les cinq créations restent `GENERATED_REVIEW_PENDING` ; le chef réutilisé reste `REUSED_SOURCE_REVIEW_PENDING`. Aucun statut n'est une certification de fidélité 1:1.

## Sources et décisions visuelles

### Call

Le [costume de tournage présenté par Propstore](https://propstoreauction.com/lot-details/index/catalog/496/lot/192064/13-Annalee-Call-s-Winona-Ryder-Distressed-Ensemble-ALIEN-RESURRECTION-1997), une [photographie du film distribuée par Bridgeman](https://www.bridgemanimages.com/en-US/noartistknown/alien-resurrection-by-jean-pierre-jeunet-1997/film-still/asset/4044756) et une [photographie de production dans The Art of Costume](https://theartofcostume.com/2024/04/26/costuming-alien-resurrection-the-nightmare-reborn/) ont été inspectés. Ils renseignent la veste bleu marine à fermetures diagonales, la combinaison bleu gris, ses zones nervurées, la coupe courte du pantalon et le visage. Les manches longues suivent la photographie du costume ; la vue de production aux manches retroussées sert de comparaison complémentaire.

Les chaussures restent une **reconstruction à partir du texte** du [lot Heritage](https://entertainment.ha.com/itm/movie-tv-memorabilia/costumes/alien-resurrection-tcf-1997-winona-ryder-annalee-call-signature-jumpsuit-ensemble/a/7433-38332.s). Sa galerie photographique n'a pas été inspectée. Leur géométrie, les petits détails et les couleurs secondaires ne sont donc pas validés. Les photos utilisées avaient été obtenues avant les restrictions d'accès consignées dans le journal ; aucune barrière d'accès n'a été contournée.

L'ancien sprite dorsal V145 conserve une veste kaki et de grandes poches. Il reste inchangé et n'est pas validé rétroactivement par cette nouvelle vue. L'entrée concerne **la copie hostile de simulation** ; elle ne fournit pas un nouveau corps de Call jouable compatible avec l'ensemble des armes.

### Équipe de récupération d'Alien³

Le [costume Camera Man présenté par Heritage](https://entertainment.ha.com/itm/movie-tv-memorabilia/weyland-yutani-camera-man-uniform-from-alien-3/a/997059-1505.s) et une [photographie de production du film](https://www.imdb.com/title/tt0103644/mediaviewer/rm2892544768) documentent la parka claire, la capuche à fourrure rabattue, la casquette, les gants, les bottes et la caméra noire. Les photos ont été inspectées avant génération. Les petites commandes, les coutures cachées et le visage restent reconstruits.

Le rôle hostile est une adaptation de simulation. Le matériel représenté est bien une caméra : la correction de comportement ci-dessous supprime les tirs cinétiques nouveaux. Le sprite dorsal historique diffère dans les couleurs et les écussons ; il n'a pas servi d'autorité visuelle pour ce nouveau PNG.

Le chef de récupération réemploie le [commando V154](191_V154_PERSONNAGES_ET_GENERATEUR.md), comme le rôle réutilisait déjà l'uniforme du commando dans le catalogue dorsal. Aucun costume distinct de chef n'est inventé. Son nouveau chemin de registre pointe vers le même PNG, le même SHA, l'ancre `[0,45 ; 0,95]` et le facteur de largeur `4,3`. Il apporte une vue au rôle, pas un sixième fichier inédit.

### APC M577 et Cheyenne

La [miniature APC photographiée par Propstore](https://propstore.com/product/aliens-1986/lot-6-light-up-remote-controlled-photo-matched-1-12th-scale-apc-model-miniature-and-collection-of-production-materials/) permet de distinguer les deux flancs. La nouvelle vue ouest montre **deux grilles de service, deux petits évents et un accès avant**, au lieu de recopier la grande porte passagers du côté est. La tourelle, les canons et les roues restent visuellement accentués ; les microdétails et la caméra ne sont pas calibrés.

La [miniature du Cheyenne](https://propstore.com/product/aliens-1986/lot-17-bug-stomper-smart-ass-dropship-model-miniature/) est recoupée avec les [photos de production du hangar](https://propstore.com/product/aliens-1986/colour-photos-of-the-dropship-and-landing-bay/). La vue en vol n'a aucun appui sorti. La vue posée possède trois patins entiers : deux à l'avant et un à l'arrière. Les éléments restaurés de la miniature sont une limite de la référence.

Le modèle photographié comporte des habillages `01` et `02` sur des flancs différents. Les nouvelles vues conservent **`02`** pour suivre le véhicule déjà présent dans le jeu : ce choix est une adaptation explicite, pas la reproduction littérale de chaque habillage de la miniature. Les inscriptions sont dessinées dans leur sens normal ; aucun miroir ne crée la vue ouest.

La [relecture indépendante](../art/v157/vehicle-art-independent-review.json) conserve plusieurs écarts : texture du Cheyenne trop craquelée, patins et vérin arrière plus massifs, différences entre les deux coques. La largeur utile du PNG posé dépasse celle du vol de **13 px, soit environ 0,68 %** ; son sommet se situe **6 px** plus haut dans le canevas. Les pivots partagés limitent le déplacement à l'écran sans rendre les deux coques identiques.

## Perspective, états et navigation

Dans l'[atelier V157](../../prototype/galerie-individuels.html?lot=157), sélectionner une entrée puis **Retrouver en jeu** conserve **Vue de mission → Trois quarts** et les conditions d'accès existantes.

| Contenu | Destination réelle | Condition de disponibilité |
| --- | --- | --- |
| Copie de Call | Archives · simulation | Rencontre aléatoire admissible après 45 s. |
| Technicien et chef | Archives · simulation | Escouade aléatoire admissible après 45 s. |
| APC M577 | Expédition · Hadley's Hope | Au sol, en mouvement ou à l'arrêt, cap ouest ±7,5°. |
| Cheyenne en vol | Expédition · Hadley's Hope | En vol, cap ouest ±7,5°. |
| Cheyenne posé | Expédition · Hadley's Hope | Au sol, cap ouest ±7,5°. |

Une destination ne force pas l'apparition de l'ennemi et ne débloque pas une progression verrouillée. Les 199 chemins et destinations antérieurs sont conservés. Les trois descriptions des véhicules est précisent maintenant **cap est ±7,5°**, au lieu d'un « secteur Est » ambigu, et reconnaissent les nouvelles poses ouest. Seul leur texte d'aide change ; les destinations, rôles et conditions d'accès restent identiques.

Le renderer des véhicules choisit directement l'image selon **type, état, cap et chargement**. Les trois nouvelles entrées portent `projectionDefault:false` : elles ne remplacent pas la vue est dans le résolveur générique. Chaque image ouest couvre uniquement ±7,5° autour de π. La rotation appliquée est le petit écart par rapport au cap dessiné, jamais un retournement de 180° de l'image. Une image absente conserve le rendu dorsal historique ; elle n'emprunte ni l'autre côté ni l'autre état de vol.

La longueur visible reste **9,2** pour l'APC et **25,2** pour le Cheyenne, avec les enveloppes physiques préexistantes. Ce sont les mesures du jeu, pas des dimensions nouvellement certifiées par les photographies. La largeur compense les marges transparentes ; l'image conserve son rapport de dimensions. Les directions supplémentaires et le déploiement animé des trains restent manquants.

Les trois personnages utilisent la vue est uniquement dans le demi-plan pris en charge par le renderer d'ennemis. Le côté opposé conserve le secours existant sans miroir. Leur fenêtre de direction n'est pas celle des véhicules. Aucun fichier ne fournit à lui seul un cycle de marche ou de rotation.

## Deux corrections de comportement et de rendu

### Caméra sans projectile

`rosterUsesCamera` identifie uniquement `fr_wy_recovery_tech`. Le technicien garde les mouvements, les contournements et les temporisations d'escouade. Son callback de tir n'émet plus de projectile. Sa phase `rWindup` devient un cadrage et n'affiche plus la ligne de préparation d'une arme. Aucun flash, son, gadget ou tirage aléatoire de remplacement n'est ajouté.

Les données historiques V142 et le format des sauvegardes restent inchangés. Le commando armé continue de tirer. Les contrôles couvrent 600 ticks avec trois cadrages, une reprise en cadrage et pendant un déplacement, la présence d'alliés armés, le RNG et les deux perspectives : [rapport de comportement](../art/v157/recovery-camera-runtime-proof.json).

Un ancien projectile déjà enregistré ne possède pas d'identité de tireur ; il termine donc sa course normalement. La correction empêche les **nouvelles émissions** du technicien. Les dégâts de contact historiques restent à 5. Le ciblage tactique générique et l'esquive des escortes peuvent encore interpréter `rWindup` comme une urgence ; la coordination générique du chef reste applicable si ce technicien devient le plus petit ID survivant. Ces points n'ajoutent pas de capacité de caméra attestée dans le film.

### Caisson médical au-dessus de son porteur

En trois quarts, les véhicules étaient différés dans le tri de profondeur, alors que le caisson était peint avant leur coque. La coque pouvait donc le masquer. Il est maintenant peint **dans le même groupe de profondeur, après son véhicule et avant les acteurs de premier plan**.

Chaque pose possède un point de toiture adapté à son image. `vehicleObliqueLayout` fournit au véhicule et au caisson la même image, la même ancre et le même angle résiduel. La croix et la jauge évitent une seconde compression verticale. La vue dorsale conserve son ordre et ses coordonnées.

La [preuve avant/après](../art/v157/medical-vehicle-runtime.png) utilise le vrai `drawScene`. Dans les trois fixtures, la correction modifie **312 pixels** pour l'APC, **945** pour le Cheyenne posé et **143** en vol. Les comparaisons dorsales ont **zéro pixel différent**. La [planche des six directions et états](../art/v157/vehicle-directions-runtime.png) montre les points de toit, pivots et enveloppes. Ce caisson reste un soutien médical **ORI du jeu**, sans prétendre être un accessoire du film.

## Production, conservation et preuves

Le [journal de génération](../../data/generation-individual-sprites-v157.json) consigne **6 appels, 6 sorties, 5 PNG sélectionnés et 1 sortie non retenue**, sans erreur technique ni nouveau refus. Le sixième appel reprenait Call pour un halo supposé ; la composition Canvas a ensuite montré que le premier PNG était déjà propre. La sortie initiale a été retenue, sans nettoyage par seuil ni modification raster.

La transparence a été vérifiée sur des fonds réellement opaques. Du RGB caché sous alpha nul ne constitue pas un fond visible. Quelques pixels d'alpha faible atteignent les bords de certaines images ; ils sont conservés et documentés. Les photographies de référence ne sont pas redistribuées dans le dépôt : leurs URL, empreintes et usages sont consignés.

Les **50 fichiers historiques épinglés** du lot, comprenant manifestes, registres, réconciliations, journaux et exports réutilisés, restent identiques. Les 58 sujets bloqués de l'historique local et le snapshot central de 15 enregistrements ont été vérifiés avant sélection ; ces ensembles se recoupent. Aucun refus n'a été renommé ou retenté avec une autre vue.

Le [bilan final de validation](../art/v157/validation-summary.json) réunit les contrôles exécutés. Le [registre assemblé](../art/v157/runtime-audit-current.json) distingue :

- **205 entrées**, **193 chemins PNG distincts** et **168 sujets** ; 198 entrées éligibles au rendu, 6 réservées à l'inspection et 1 au briefing.
- **771 PNG** dans l'inventaire graphique complet, contre 766 au départ.
- **32 identités d'ennemis sur 93** avec une vue de trois quarts utilisable ; **61 restent sans cette vue**.
- **1 849 tests Node dans 204 fichiers**, tous réussis, sans échec, abandon ou test ignoré ; **16 validateurs Python** réussis pour la bible, les lots et l'inventaire.
- Un site web et six pages autonomes construits ; 24 vérifications des octets des six entrées sur le web et les pages concernées.
- **243 destinations de navigation**, dont les six du lot, vérifiées dans les modules empaquetés avec conservation de la caméra et du verrouillage de progression.

Les [personnages dans leur renderer](../art/v157/character-runtime.png), la [galerie en trois quarts](../art/v157/gallery-oblique.png), les véhicules et le caisson ont des preuves Canvas natif. Les scripts emploient le code livré et déclarent leurs fixtures. Les contrôles DOM et de navigation intégrée vérifient les liens et la perspective ; ils ne constituent pas une partie navigateur ou un test sur téléphone.

## Travaux restant ouverts

La lacune photographique principale de Call est résolue pour le costume et le visage, avec la réserve des chaussures décrite plus haut. Les autres lacunes historiques de références restent ouvertes. Les **61 identités manquantes** sont nommées dans le rapport courant ; la réutilisation du chef est comptée comme une vue utilisable, sans être comptée comme une création.

Les anciennes vues dorsales de Call et du technicien méritent une reprise documentée. Les angles supplémentaires, les cycles complets, les transitions de trains, l'harmonisation des deux états du Cheyenne, les microdétails, l'étalonnage des dimensions et les familles de vaisseaux manquantes restent à traiter. La géométrie complète du processeur, le level design des autres lieux et les sons encore manquants ne sont pas clôturés par ce lot.

La revue artistique 1:1 reste ouverte. Aucune écoute physique, session sur téléphone, mesure prolongée de performances ou partie humaine complète n'est revendiquée.
