# 204 — V1.67 : personnel de la Compagnie et armurier

## Livraison et portée

Quatre PNG apportent deux flancs dessinés séparément à deux PNJ originaux déjà présents dans les Archives : l’employée de la Compagnie et l’armurier à son comptoir. Leurs vêtements, leurs accessoires, leurs appuis et leur taille à l’écran sont conservés entre les vues. Les comportements, rencontres, collisions, sauvegardes et règles de ravitaillement utilisent leurs définitions existantes.

La base est le commit V166 corrigé `ba055312c23150ede1ed27e1684b66adecb3b63f`, arbre `9a2ab42b42b345efe224e92543df0fb66b3b6a5b`. Le [manifeste](../../data/individual-sprites-v167.json), le [registre compilé](../../prototype/individual-sprite-registry-v167.mjs) et l’[atelier V167](../../prototype/galerie-individuels.html?lot=167) ajoutent les quatre vues sans remplacer les anciens exports.

Le [journal](../../data/generation-individual-sprites-v167.json) conserve **six appels exécutés, six sorties, quatre sélections et deux sorties écartées en QA**, sans refus de service ni panne technique. Le [rapprochement indépendant des reçus](../art/v167/source-output-verification.json) vérifie les prompts exacts, leurs **quatorze références ordonnées**, les six fichiers retournés et les quatre copies sélectionnées. Les PNG restent identiques octet pour octet aux sorties de génération ; aucun recadrage ni nettoyage d’alpha n’a été appliqué.

L’[audit courant](../art/v167/runtime-audit-current.json) compte **251 entrées, 238 fichiers individuels distincts et 176 sujets**, pour **816 PNG d’assets** dans le [rapprochement d’inventaire](../../data/art-runtime-reconciliation.v167.json). Il distingue **243 entrées admissibles au rendu, 7 réservées à l’inspection et 1 de briefing** ; 250 entrées possèdent une destination. La couverture des PNJ du catalogue passe de **2 à 4 sujets sur 16** disposant d’une vue individuelle trois quarts. La couverture ennemie reste **40 sur 94**, avec 54 identités sans vue individuelle trois quarts.

Les quatre vues restent `GENERATED_REVIEW_PENDING`, `artisticallyApproved:false` et `completeAnimationCycle:false`. L’acceptation pour intégration, la QA technique et la relecture artistique ne certifient pas une reproduction 1:1 de la franchise ni un cycle animé complet.

## Identités et latéralité

| Sujet | Source locale de l’identité | Flancs livrés | Accessoires à conserver |
| --- | --- | --- | --- |
| `pnj_personnel_compagnie` | Corps V145 et [définition V142](../../data/content-lot3.v142.json) | `__three_quarter_east` et `__three_quarter_west` | Chignon, veste taupe, chemise bleu pâle, tablette documentaire portée à deux mains, pochette et badge à la hanche droite |
| `pnj_armurier_comptoir` | Corps V145 et [définition V143](../../data/content-lot4.v143.json), réalisation de l’ancien rôle `pnj_armurier_poste` | `__three_quarter_east` et `__three_quarter_west` | Tablier de cuir usé, chemise de travail sombre, brosse dans la main gauche, pochettes et petits outils à la ceinture |

La [provenance](../art/v167/reference-provenance.json) sépare les deux corps V145 des deux vues du médecin V162, utilisées seulement comme exemples de caméra et d’échelle. Ce sont des illustrations originales du projet. Les visages et les surfaces jusque-là cachées sont reconstruits ; ils ne sont pas déduits d’un costume ou d’un acteur de film. Aucune photographie tierce n’est jointe aux appels de cette production ORI.

Dans la vue dorsale historique orientée vers l’est, la hanche en bas de l’image correspond au côté droit du personnage. La pochette de l’employée y reste attachée. Dans la vue ouest, elle passe principalement derrière le corps ; le badge est occulté. La brosse de l’armurier reste dans sa main gauche : lointaine à l’est, proche à l’ouest. Chaque flanc porte `mirrorSafe:false` et sa couverture `east_authored` ou `west_authored`.

Les deux premières vues ouest ont été remplacées. Celle de l’employée rendait la grille et le module métallique de la tablette comme un miroir sur le bord proche. Celle de l’armurier inversait le bras tenant la brosse et le côté de la ceinture. Les corrections ont été obtenues par de vrais appels imagegen, avec les sorties précédentes et les vues est comme références. Ces non-sélections de QA ne sont pas des refus de service. Leur historique reste dans le [journal](../../data/generation-individual-sprites-v167.json), la [sélection root](../art/v167/selection-review.json) et la [revue indépendante finale](../art/v167/independent-visual-review.json).

Les limites acceptées sont explicites : le bras de l’armurier est plus plié dans la pose ouest ; un seul petit contenant métallique est clairement visible de ce côté, sans certification de l’occultation du second. Les détails de tablette et du badge occulté restent à revoir. Le visage de l’employée ressemble au guide du médecin utilisé pour la caméra ; le dorsal historique ne permet pas de confirmer ce visage. Ces observations empêchent d’assimiler la paire à un turnaround final approuvé.

## Appuis, échelle et profondeur

Chaque fichier mesure **1199 × 1312 px**. Les [placements](../art/v167/npc-placements.json) utilisent le milieu de deux points de contact des semelles, choisis visuellement avec une incertitude d’environ 15 px source par point. La largeur de dessin résulte d’une échelle uniforme : `62.92822966507178 × largeur du canevas / hauteur des bornes alpha ≥ 32`. Cette hauteur utile reprend les PNJ V162 et leur référence de l’agent colonial V160 ; elle exprime une harmonisation à l’écran, pas une taille canonique en mètres.

| Vue | Bornes alpha ≥ 32, exclusives | Ancre en pixels source | Largeur du canevas à l’écran |
| --- | --- | --- | ---: |
| Employée est | `[375,21,835,1291]` | `[584.5,1211]` | 59,41019478 px |
| Employée ouest | `[334,23,771,1292]` | `[574,1210]` | 59,45701132 px |
| Armurier est | `[355,58,888,1271]` | `[566,1204]` | 62,20193518 px |
| Armurier ouest | `[363,55,812,1285]` | `[600.5,1213.5]` | 61,34223363 px |

Les quatre silhouettes ont donc une hauteur utile de **62,92822967 px**. Le helper [PNJ V162](../../prototype/npc-art-v162.mjs) maintient leur ratio natif et compense une seule fois la compression du sol. Les corps restent dans la file de profondeur à la coordonnée de leur appui. L’anneau d’interaction se dessine au sol, tandis que le texte et l’éventuelle jauge restent droits et au-dessus de la silhouette mesurée.

Le registre choisit le flanc est dans le demi-plan est et le flanc ouest dans le demi-plan ouest. Les directions exactement nord et sud gardent la vue est existante ; elles n’ont pas de dessin propre. Il n’existe donc que deux poses statiques de trois quarts par PNJ, sans animation de marche, d’interaction ou de changement de prise.

Une image absente, en attente ou en échec garde le rendu tactique déjà utilisé. Les exports dorsaux V145 restent employés en vue zénithale. La [preuve native](../art/v167/npc-runtime-review.json) vérifie les transitions d’images à caméra fixe et la parité avec V166 dans les chemins de repli. Aucun nouveau branchement n’est ajouté à `view.mjs`, ni au moteur, ni aux modules des deux PNJ.

Les marges transparentes de 8 % demandées dans les prompts n’ont pas été obtenues : les corps restent entiers, avec des marges supérieures et inférieures plus étroites. De faibles résidus alpha sont conservés autour des silhouettes. Le manifeste mesure les bornes alpha ≥ 32 et conserve aussi les bornes ≥ 128 ; il ne prétend pas que tous les pixels non nuls forment un détour parfait.

## Rencontres réelles et accès

L’employée et l’armurier conservent leurs rencontres conditionnelles dans **Archives · simulation**. Le [module de destinations existant](../../prototype/individual-sprite-missions-v151.mjs) sait déjà résoudre leur `subjectId` : chaque nouvelle entrée retrouve la même mission et conserve `vue=three-quarter`. Aucun accès fictif, nouveau contrat ou déblocage n’est ajouté.

Les preuves de rendu utilisent deux parties distinctes : graine **7** pour l’employée, graine **9** pour l’armurier. Leurs conditions de tirage empêchent de les obtenir naturellement ensemble dans ces tables. Les [fixtures](../../scripts/npc_v167_fixtures.mjs) gardent les types et les positions de départ issus de ces graines ; les états et caméras préparés servent seulement l’inspection. Les planches [employée](../art/v167/npc-company-states.png) et [armurier](../art/v167/npc-armorer-states.png) montrent chacune quatre cas. Elles ne constituent pas une partie humaine ou une mesure d’équilibrage.

La [revue visuelle des scènes](../art/v167/npc-runtime-visual-review.json) conserve un écart réel de placement déjà présent : la graine 9 place le poste de l’armurier à `(720,624)`, dans la première cellule du sas ouvert `hangar_bulkhead` (`x704–736`, `y608–736`). Le nouveau volume du personnage rend le cadre historique à plat plus voyant. Aucun déplacement de la rencontre n’a été effectué pour embellir la preuve ; la résolution de ce raccord de décor reste ouverte. Le marqueur de mort de l’employée garde aussi son ancien petit tracé, sans nouvelle animation de décès.

## Refus historiques et candidats reportés

Le [screening](../art/v167/source-screening.json) lit **28 sources locales**, dont le journal réel V166, et vérifie leurs SHA. Il conserve les **60 sujets historiquement bloqués**. Les deux identités sélectionnées et l’alias retiré `pnj_armurier_poste` ne correspondent à aucun de ces sujets. La tablette, les documents et la petite brosse de maintenance des corps existants ne sont pas des équipements refusés. L’employée est explicitement décrite comme neutre et non armée dans V142.

La [lecture centrale réelle](../art/v167/central-refresh-check.json), effectuée le 14 décembre 2026 à 16:02:18 UTC, retrouve `alien_base/main` au commit `b7aad70211333c4d71859cd3adf5756eae706e8f`. Le dernier répertoire daté publié reste celui du 5 décembre, avec la liste V10 de **15 sujets**. Ses 7377 octets sont identiques au snapshot V155. Le snapshot historique reste intact ; aucune actualisation de branches non fusionnées ou de refus non enregistrés n’est prétendue.

La [revue des autres candidats](../art/v167/character-reference-review.md) conserve les observations et les URLs sans publier leurs photographies tierces. Burke, Ferro et Spunkmeyer possèdent des corps dorsaux mais pas de corps jouables en trois quarts raccordés à leur équipement. Leur pistolet de départ est un sujet déjà refusé ; aucune arme n’a été régénérée. Le colon survivant est reporté parce que les vues inspectées de sa tenue sont incomplètes et que son écusson d’épaule historique diffère du badge Acheron rigide porté à la poitrine dans la source. Ces quatre candidats totalisent **zéro appel et zéro nouveau refus**.

Les [179 empreintes historiques](../art/v167/historical-pins.json) comprennent les 163 héritées V166 et les sources supplémentaires nécessaires : anciennes entrées, registres figés, corps V145, exemples de caméra V162 et preuves V166. Les renderers mutables ne sont pas artificiellement figés comme fichiers d’art historiques.

## Vérifications acquises

| Contrôle | Résultat observé | Preuve |
| --- | --- | --- |
| Intégrité et provenance | 4 PNG inchangés, 6 appels réels, 14 références ordonnées, 179 pins historiques | [Validateur](../../scripts/validate_individual_sprites_v167.py), [reçus vérifiés](../art/v167/source-output-verification.json) |
| Registre | 3 tests réussis : anciens choix conservés hors des deux nouvelles vues par défaut, URLs littérales et vrais accès Archives | [Tests registre](../../prototype/individual-sprites-v167.test.mjs) |
| PNJ ciblés | 6 tests réussis : vrais états, disponibilité, profondeur, indications et sauvegardes | [Tests PNJ](../../prototype/npc-art-v167.test.mjs) |
| Renderer complet natif | 8 scènes, 36 parités V166 ciblées, 4 séquences attente → prêt → échec → prêt à caméra fixe | [Rapport natif](../art/v167/npc-runtime-review.json) |
| Galerie native | 8 cas à 620 et 350 px, 2 allers-retours entre projections, contrôles et liens réels | [Rapport DOM](../art/v167/gallery-dom-checks.json), [inspection des planches](../art/v167/gallery-visual-review.json) |
| Revue des images | 4 SHA et appuis revus, 2 corrections ouest retracées, limites d’identité et d’accessoires déclarées | [Revue indépendante](../art/v167/independent-visual-review.json) |

La galerie et les scènes utilisent le vrai code du prototype, des PNG décodés et un Canvas natif. Le DOM de la galerie est déclaré pour le contrôle ; il ne vérifie ni CSS ni navigateur. Les comparaisons de repli sont limitées aux cas documentés et ne remplacent pas un parcours complet de jeu. Aucun essai humain dans un navigateur, sur téléphone ou sur appareil de référence n’est revendiqué.

## Vérifications globales et empaquetage

Les [27 validations Python finales](../art/v167/python-validation.json) passent. La [première passe](../art/v167/python-validation-initial.json) avait obtenu 26 réussites sur 27 : l’inventaire exhaustif s’arrêtait à V166 et signalait les quatre nouveaux PNG comme non recensés. Un bloc V167 strict a été ajouté au [validateur d’inventaire](../../scripts/validate_hatchery_art.py), avec conservation des gardes historiques, contrôle des identités, chemins, empreintes et ancres, puis rapprochement des **812 anciens fichiers et des 4 nouveaux, soit 816 PNG**. La [synthèse locale](../art/v167/validation-summary.json) conserve les deux passes et les preuves acquises.

La [suite Node locale](../art/v167/node-validation.json) a validé **1 960 cas dans 226 fichiers**, sans échec, annulation ni test ignoré, en **200,46 s**. Les sources étaient stables avant et après cette exécution, avec l’empreinte prototype `589bebfd0c5c7671d493d616f02a559f250a78b462a853fd5b9c2b53b4c2009c`.

Après cette passe, un seul texte de galerie a été corrigé : le libellé affiche désormais **« cible : 35° au-dessus du sol · angle non mesuré »**. Le [reçu de cette retouche](../art/v167/gallery-wording-followup.json) vérifie que **481 modules sont inchangés** et qu’un module ne diffère que par ce remplacement. Les huit cas de galerie ont été rejoués après la retouche, avec contrôle du libellé exact. La suite Node locale n’est donc pas présentée comme une réexécution après cette modification ; le résultat ciblé ultérieur est distinct.

Les [builds finaux](../art/v167/build-validation.json) utilisent l’empreinte `42115bf6ced54d70e5d96a9bd1d9864430b1f3220ce0814c72b9a662e44c0af5`, stable avant et après leur construction. Leurs vérifications portent sur **un build web et six pages HTML autonomes complètes**, totalisant **1 831 118 577 octets**. Les **16 comparaisons SHA de PNG** couvrent les quatre images dans le web, la galerie autonome, la mission autonome et l’expédition autonome. Les dix modules runtime web et les deux sources d’interface contrôlés correspondent également aux sources finales.

La [navigation empaquetée](../art/v167/navigation-bundled.json) exécute les vrais modules incorporés et vérifie **306 destinations : 302 historiques conservées et 4 nouvelles entrées de vue vers les Archives**. Elle garde le paramètre de caméra, les conditions d’accès du profil déclaré et l’absence de faux lien jouable pour le Panther d’inspection. La lecture du HTML reste bornée ; les six fichiers complets ont été vérifiés avant le nettoyage des copies temporaires de build.

La [revue visuelle root](../art/v167/root-final-visual-review.json) inspecte les quatre planches natives et conserve leurs limites, dont le raccord du sas de l’armurier. Les contrôles d’empaquetage gardent `browserValidated:false` : ils ne constituent ni un essai humain dans un navigateur, ni un essai sur appareil physique, ni une preuve de mise à jour du site public. La publication continue dans la branche de travail de la PR #121.
