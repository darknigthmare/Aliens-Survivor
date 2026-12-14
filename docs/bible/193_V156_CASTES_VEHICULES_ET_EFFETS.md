# 193 — V1.56 : Snake, Bishop, véhicules et effets contextuels

## Périmètre livré

Le lot poursuit V1.55 depuis le commit `217334ac339461259d939fef7ba087f83c02a545`, dans la branche `codex/v145-individual-sprites` de la PR #121. Il ajoute **six PNG indépendants**, une identité collector jouable dans les Archives, **trois WAV originaux** et un souffle transitoire pour les mouvements acceptés du Cheyenne. Les chapitres [03](03_ART_AUDIO.md), [06](06_CANON.md) et [27](27_VEHICLES_DEPLOYABLES.md) restent les règles de référence.

La livraison modifie le code du jeu et ses destinations de mission. Elle conserve les onze lots graphiques V145–V155, leurs fichiers et leurs routes. Elle n'atteste pas une mise à jour du site public : la publication de ce travail se suit dans la PR existante.

## Six exports réellement retenus

| Sujet / identité | Vue | Dimensions PNG | Raccordement effectif |
| --- | --- | ---: | --- |
| Snake Alien NECA Kenner Tribute 2019 — `fr_snake_neca_2019` | Dessus | 1774 × 887 | Archives, pose statique dorsale du nouveau profil. |
| Même Snake — `fr_snake_neca_2019__three_quarter_east` | Trois quarts est | 1536 × 1024 | Même profil et mêmes valeurs de combat, projection de mission. |
| Bishop copie — `fr_bishop_copy__three_quarter_east` | Trois quarts est | 1024 × 1536 | Identité de simulation existante ; sa vue dorsale historique reste disponible. |
| APC M577 — `vehicle_m577__three_quarter_east` | Trois quarts est | 1774 × 887 | Véhicule pilotable de Hadley, au sol, cap est ±7,5°. |
| Cheyenne posé — `vehicle_ud4l__landed_three_quarter_east` | Trois quarts est, trains sortis | 1984 × 793 | Sélection explicite au sol ; image V155 distincte en vol. |
| Structure de refroidissement APS — `prop_aps_cooling_tower__three_quarter` | Trois quarts, façade sud | 1536 × 1024 | Structure fixe sur le processeur atmosphérique existant de Hadley. |

Chaque fichier est la sortie originale de l'outil d'image, sans retouche raster locale. Le [manifeste](../../data/individual-sprites-v156.json) donne les SHA-256, tailles, bornes alpha, ancres, usages et restrictions. Le statut reste **GENERATED_REVIEW_PENDING** ; aucune pose n'est déclarée artistiquement approuvée ou animée intégralement.

## Sources et décisions visuelles

### Snake et Bishop

Le [fabricant NECA, annonce Series 13 du 18 février 2019](https://store.necaonline.com/blogs/news/shipping-this-week-aliens-series-13-godzilla-1963), identifie le Snake comme une réinterprétation du modèle Kenner. Trois photographies officielles de la sculpture, de face, oblique et de dos, ont été inspectées. Le corps serpentiforme, la crête ajourée, les défenses, l'éventail costal, les projections crochues et la longue queue segmentée constituent les critères de cette passe. La première dorsale a été remplacée après correction ciblée des nervures cuivrées ; les deux essais sont conservés dans le journal.

La [galerie NECA Bishop Series 3](https://store.necaonline.com/blogs/news/facehugger-friday-aliens-series-3-bishop-action-figure) fournit la combinaison marine, les fermetures diagonales, la ceinture, les manches retroussées et les chaussures claires avec détails rouges. Cinq images et le sprite dorsal existant ont été inspectés. Le rôle de « copie » hostile appartient à la simulation du jeu ; il n'est pas attribué au personnage du film.

La liaison centrale du Snake pointe vers `data/entities.v1.json`, identité `profile.whw.extended.kenner-snake`, dans Alien_base au commit `b7aad70211333c4d71859cd3adf5756eae706e8f`. Ce lien est documentaire : aucune statistique d'un autre moteur n'est importée.

### APC et Cheyenne

La [maquette APC de tournage, Propstore stock 163215](https://propstore.com/product/aliens-1986/lot-6-light-up-remote-controlled-photo-matched-1-12th-scale-apc-model-miniature-and-collection-of-production-materials/) sert à comparer la silhouette basse, l'avant asymétrique, les roues, la porte latérale et les tourelles. Ses restaurations restent une limite de la référence photographique actuelle.

Pour le Cheyenne, la [grande maquette stock 148115](https://propstore.com/product/aliens-1986/lot-17-bug-stomper-smart-ass-dropship-model-miniature/) est recoupée avec les [photographies de production du hangar, stock 117670](https://propstore.com/product/aliens-1986/colour-photos-of-the-dropship-and-landing-bay/). Les photographies de production attestent les deux supports avant déployés sous les nacelles ; le gros plan de la maquette documente le support arrière articulé. Les éléments remplacés de la maquette exposée ne suffisent pas seuls à définir une configuration posée.

La première image du Cheyenne était trop proche du profil. Une correction ciblée de caméra, avec la vue dorsale de la miniature et les photographies des trains, a donné la sortie retenue. L'élévation demandée à 35° reste une reconstruction visuelle non calibrée. Les inscriptions et petites articulations restent à revoir.

### Refroidissement du processeur

La [miniature originale de refroidissement, The Prop Gallery](https://www.thepropgallery.com/aliens-original-aps-cooling-tower-miniature/), apporte une façade étroite avec panneau nervuré, paire de tuyaux centrale, deux pointes supérieures, grande ouverture basse et longs contreforts latéraux. Les vues de détail et une photographie de tournage ont été inspectées avant génération.

L'asset représente **une seule structure**. Il ne reconstitue pas l'usine complète. La façade plane en perspective forcée trouvée pendant la recherche a été écartée comme preuve d'un volume complet. Les petites vignettes du portfolio de John Lee ne certifient pas de microdétails.

Le modèle du jeu conserve son empreinte de **146 × 120 unités métriques de gameplay**, ses deux entrées et son décor dorsal. La nouvelle façade occupe 0,88 fois la largeur, son point d'appui se situe à `y + 0,30h`, et son ordre de peinture correspond au bord avant `y + h/2`. Son ancrage et le rapport d'image sont conservés. Le test de visibilité inclut la partie haute lorsque le pied du bâtiment sort de l'écran.

Cette implantation et cette échelle sont adaptées à la carte existante. Le reste de la centrale conserve notamment sa géométrie circulaire historique ; ce lot ne la valide pas comme reconstitution du film. Aucune vue zénithale dédiée du refroidissement n'est déclarée. En vue du dessus, ou pendant un chargement défaillant, le processeur existant reste visible.

## Génération et traçabilité

Le [journal V156](../../data/generation-individual-sprites-v156.json) enregistre **10 demandes**, **8 sorties récupérées**, **6 PNG sélectionnés**, **2 sorties remplacées après QA** et **2 erreurs techniques séparées**. Aucun nouveau refus de génération n'a été reçu.

Une erreur concernait six références fournies à une opération limitée à cinq ; la demande a été corrigée. L'autre était une coupure de transport avec remplacement du runtime : aucun résultat correspondant n'a été récupéré lors de la vérification des sorties, puis le même prompt a été repris. Cette entrée ne prétend pas établir ce qui a pu s'exécuter côté service avant la coupure.

Les 58 identités bloquées de l'historique local et les 15 enregistrements du snapshot central ont été contrôlés avant la sélection. Ces deux ensembles se recoupent : ils ne représentent pas 73 identités distinctes. Aucun sujet bloqué n'a été renommé ou retenté avec une autre vue.

## Archives : comportement et sauvegarde

Le Snake est une **variante de figurine EXT**, limitée au contrat `mission_salvage` à partir de **300 secondes**. Son intervalle `[0,38 ; 0,40[` suit celui du Mantis V155 sans modifier les intervalles historiques testés. Le directeur réutilise ses tirages existants ; le choix de caméra n'ajoute aucun tirage et ne change pas les rencontres.

Son comportement utilise le chasseur de mêlée existant : poursuite, contact et sang acide générique. Les valeurs locales `hp=36`, `r=10`, `speed=74`, `damage=8`, `xp=3` sont des adaptations du prototype. Elles ne décrivent pas une caste biologique officielle, une taille réelle ou une attaque propre au jouet. Les proportions visuelles sont réglées pour la lisibilité ; la queue et l'éventail ne créent pas de nouveaux volumes de collision.

Le garde d'apparition empêche l'identité hors Archives. La restauration vérifie `type`, `skin` et `stats.kinds`, y compris un changement de silhouette d'élite. Les tests comparent aussi la reprise déterministe et la sélection réelle du directeur dans les deux perspectives.

## Véhicules et choix de perspective

Le réglage **Vue de mission → Trois quarts** et les destinations depuis l'atelier restent les points d'entrée. L'APC et le Cheyenne utilisent leurs nouvelles poses uniquement dans la fenêtre est ±7,5°. Les autres directions utilisent le dessin dorsal existant ; aucun miroir ne fabrique l'autre flanc.

L'APC conserve sa longueur visible de 9,2 et son enveloppe 9,2 × 3,65 ; le Cheyenne conserve 25,2 et 25,2 × 10,4. Ce sont les enveloppes du jeu, pas des dimensions nouvellement certifiées par les photographies. La largeur compense les marges transparentes de chaque PNG. Les pivots sont `[0,5 ; 0,7]` pour l'APC et `[0,5 ; 0,87]` pour le Cheyenne posé.

La pose posée du Cheyenne porte `projectionDefault:false` et `landedOnly:true`. L'index générique ne la substitue donc pas à la vue en vol V155. Le renderer la sélectionne directement selon l'état, et la galerie la montre par son ID. Un échec de chargement dans un état ne supprime pas le secours de l'autre état. Le changement de pose est immédiat ; un cycle de déploiement des trains reste manquant.

Les chargeurs de véhicules et de sons emploient des URL explicites pour être pris en charge dans les six pages autonomes, en plus de la version web. La construction autonome a détecté puis permis de corriger les deux URL dynamiques initiales ; le bundler et ses protections n'ont pas été assouplis.

## Sons, météo et effets

| Son original | Durée | Format | Déclenchement |
| --- | ---: | --- | --- |
| `apc-drive.wav` | 4 s, boucle | PCM16 mono, 24 kHz | APC en mouvement : vitesse, distance et occlusion du monde courant. |
| `cheyenne-lift.wav` | 1,9 s | Même format | Événement existant `jetLift`, après décollage accepté. |
| `cheyenne-settle.wav` | 1,55 s | Même format | Événement existant `jetSettle`, après pose acceptée. |

Les trois fichiers totalisent **357 732 octets**. Ce sont des synthèses originales déterministes ; aucun audio de film n'a été extrait. La boucle remplace le son APC intermittent pour éviter deux moteurs superposés. Le convoi existant exige encore que le joueur reste embarqué ; cette passe n'ajoute pas de convoi autonome à pied.

Le mix respecte distance, occlusion, alertes prioritaires, volume, pause et perte de focus. Une transition nouvelle fond la précédente. Les sons historiques couvrent un chargement tardif sans rejouer ensuite un événement passé. La boucle a un raccord PCM identique ; les deux sons courts commencent et finissent à zéro. Les détails et mesures sont dans [vehicle-effects-review.md](../art/v156/vehicle-effects-review.md) et [vehicle-audio-review.json](../art/v156/vehicle-audio-review.json).

Le souffle graphique se dessine au sol, sous les véhicules, avec une intensité tenant compte de la pluie existante. Il dure 1,55 seconde au décollage et 1,35 à la pose, sur l'horloge de simulation. Il est figé en pause, expiré au changement de zone et absent en mode effets réduits. Son cache reste extérieur aux sauvegardes. Aucun mouvement de coque, état de vol, collision ou événement de simulation n'est ajouté.

## Vérification et preuves consultables

Le [bilan de validation](../art/v156/validation-summary.json) réunit les résultats finaux et les empreintes des fichiers vérifiés. Les nombres du catalogue proviennent du [registre assemblé et des vraies routes](../art/v156/runtime-audit-current.json), pas d'une estimation de fichiers disponibles.

- **199 entrées individuelles, 188 chemins PNG distincts, 168 sujets**, tous avec destination déclarée ; 192 poses éligibles au runtime, 6 modèles d'inspection et 1 illustration de briefing.
- **766 PNG** dans l'inventaire graphique global contrôlé, contre 760 au point de départ V155.
- **93 identités d'ennemis** dans le roster réel, dont **29 avec vue trois quarts utilisable** ; 64 en sont encore dépourvues.
- **1 832 tests Node dans 200 fichiers**, plus les validateurs documentaires, de provenance et d'inventaire ; les résultats finaux sont enregistrés après les corrections d'empaquetage.
- Huit scénarios du contrat d'assets vérifient notamment qu'une pose posée ne peut devenir le défaut générique et qu'un SHA audio cohérent ne masque pas un raccord de boucle cassé. Les 55 fichiers protégés restent inchangés.
- Les six pages autonomes et le site web sont construits ; les contrôles vérifient les octets des nouveaux PNG/WAV et les destinations de mission avec leur perspective.

Les planches [contenu](../art/v156/content-runtime.png), [APC](../art/v156/apc-renderer-proof.png), [Cheyenne](../art/v156/cheyenne-renderer-proof.png), [effets](../art/v156/vehicle-effects-runtime.png) et [galerie](../art/v156/gallery-views.png) utilisent les renderers livrés avec Canvas natif. Elles ont été inspectées. Les fixtures et agrandissements éventuels sont déclarés dans leurs rapports ; ce ne sont pas des captures d'un playtest navigateur.

Les revues croisées [audio/VFX](../art/v156/vehicle-effects-independent-review.json) et [environnement](../art/v156/environment-independent-review.json) n'ont trouvé aucun blocage concret dans leur périmètre. La revue environnement conserve explicitement les limites de géométrie et d'échelle du processeur historique.

## Manquants et limites encore ouverts

**Call en trois quarts reste manquante.** La page source a pu être lue en texte, mais l'accès aux photographies a répondu HTTP403 ; aucune vue complète n'a été extrapolée depuis cette description seule. Les autres lacunes historiques de références restent ouvertes et ne sont pas effacées par ce lot.

Les 64 identités d'ennemis sans vue trois quarts, les directions supplémentaires, les animations, les trains mobiles, la géométrie complète du processeur et les nouvelles familles de vaisseaux restent à traiter selon leurs références et leur état réel. Une pose dessinée ne clôt aucun cycle d'animation.

Aucune fidélité visuelle ou sonore 1:1, échelle diégétique mesurée ou caméra calibrée n'est certifiée par cette génération. Les comparaisons de silhouette, de matériaux et d'ancrage ont été effectuées, mais la revue artistique finale reste ouverte. Aucune écoute physique, session sur téléphone, validation de performances prolongée ou partie navigateur n'est revendiquée.
