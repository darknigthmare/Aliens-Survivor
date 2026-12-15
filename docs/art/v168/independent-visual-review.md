# V168 — Revue visuelle indépendante

Revue du 14 décembre 2026, base `54d2b6fbed0decd1283f8351cc45505bf17fffab`.

## Résultat

**Les huit sorties statiques sélectionnées ont été inspectées.** Leur identité, leur orientation et leur silhouette sont suffisamment cohérentes pour une sélection provisoire assortie des limites ci-dessous. Les huit exports du dépôt correspondent exactement aux SHA-256 des PNG inspectés. Aucun PNG de runtime n'a été retouché par cette revue.

Cette conclusion ne vaut pas approbation artistique finale, certification géométrique 1:1, caméra mesurée à 35°, cycle d'animation complet ou validation des scènes natives. Les tests de sélection, de combat et de repli du runtime sont un contrôle séparé.

Le [registre JSON](independent-visual-review.json) conserve les huit identités, empreintes, dimensions, marges, diagnostics alpha, décisions et incertitudes. Les [références des castes](caste-reference-review.json) documentent les photographies primaires et leurs limites ; les [références des personnages](character-reference-review.json) établissent les identités originales du projet. Les trois masters humains V145 ont également été inspectés directement pour cette revue indépendante.

## Personnages et latéralité

| Sorties sélectionnées | Détails vérifiés | Limites restantes |
| --- | --- | --- |
| Synthétique de service — est et ouest | Textile beige/gris, liserés orange, cheveux bruns, jointure du cou, bottes, mains nues et vides ; outils sur la hanche droite dans la vue est | La poche du flanc éloigné n'est pas visible en ouest : son occlusion est plausible, son attache cachée n'est pas vérifiable. Visage et poitrine sont une reconstruction ORI |
| Technicien — est et ouest | Coiffe rembourrée, casque/micro, tenue olive, armure usée, genouillères et outils jaunes ; marquage de l'épaule droite conservé à droite | Les outils ne sont pas déplacés sur la hanche gauche visible en ouest. Les détails de doigts/gants et les surfaces frontales sont interprétés ; aucune animation de pose de mines n'est établie |
| Armurier — est E02 et ouest | Cheveux bouclés, lunettes, gilet et vêtements de travail, bottes, genouillères, outils dorsaux et ruban du côté droit ; crosse complète dans les deux orientations | Les outils et le ruban du flanc éloigné ne sont pas certifiables en ouest. Le canon supérieur conserve une apparence raccourcie héritée du prop modifié de référence |

Pour l'Armurier, la main droite tient la poignée arrière et la main gauche soutient l'avant. Dans la vue ouest, l'avant-bras gauche est proche de la caméra tandis que la prise droite reste plus éloignée : la tenue ne se résume pas à déplacer les accessoires d'un côté à l'autre.

### Crosse et canon de l'Armurier

Le premier essai est reproduisait le moignon de crosse du prop d'enchères. La référence NECA inspectée montre une crosse télescopique complète, avec une plaque arrière descendante. La correction est **E02** résout cette différence visible et conserve les éléments d'identité du personnage. L'ouest reprend la crosse complète.

Le canon supérieur semble toujours reprendre la version raccourcie du prop. Ce reste à charge est explicite : l'arme est identifiable comme M41A, sans être déclarée réplique certifiée de l'accessoire intact du film. La correction de crosse n'autorise pas une affirmation de conformité totale.

Les coordonnées ci-dessous sont des estimations dans l'image, transmises au contrôle du runtime. Elles désignent le **canon supérieur**, pas l'ouverture inférieure du lanceur.

| Vue, image 1199 × 1312 | Point approximatif | UV approximatif | Angle dans le plan de l'image |
| --- | --- | --- | --- |
| Est E02 | (1071, 353) | (0,89324 ; 0,26905) | 0 rad, vers la droite |
| Ouest | (99, 335) | (0,08257 ; 0,25534) | π rad, vers la gauche |

L'incertitude d'inspection est d'environ 5 pixels et ±0,035 rad. Ces coordonnées ne sont pas un calibrage 3D.

## Snake NECA 2019 — ouest W03

**W03 est préféré pour sa proximité avec les photographies du fabricant.** Ses grandes surfaces d'éventail et ses segments caudaux plus larges reprennent mieux la sculpture observée. La matière ventrale reste sombre, verte/noire, et la crête crânienne cuivre brun. Les défenses, les crochets, la forme serpentiforme et la lame terminale sont présents, sans ajout de membres humains.

W01 est plus proche des détails fins et de la pose de l'ancien master généré. W02 conserve ce traitement avec des accents verts plus lumineux que les photographies primaires. Le choix de W03 repose sur cette comparaison morphologique et matérielle.

Le placement des crochets, les proportions des mâchoires, les racines cachées et la projection restent reconstruits. L'image montre surtout la face ventrale de l'éventail : elle ne vérifie pas à elle seule toute sa surface dorsale cuivre, documentée par la photo fabricant de dos. La queue est plus étalée au sol que dans la vue est historique ; aucun raccord d'animation entre les deux poses n'est revendiqué.

L'appui proposé vers le coude inférieur de la queue, autour de l'ancre (0,321289 ; 0,958496), est plausible dans cette projection. Il ne prouve pas un plan de sol tridimensionnel.

### Réévaluation du halo présumé

Un premier aperçu brut avait fait suspecter un large halo dans l'ancien est V156 et les premiers essais ouest. **Cette assertion est retirée.** Après composition RGBA correcte sur un fond bleu opaque, ce large halo n'apparaît ni dans V156 est ni dans W01, W02 ou W03.

Un PNG peut contenir des valeurs RGB dans ses pixels entièrement transparents. Leur affichage par un aperçu brut ne démontre pas qu'elles apparaissent dans le rendu utilisant réellement l'alpha. Les motifs initiaux d'évaluation doivent rester conservés avec cette correction ultérieure. W01 et W02 ne sont pas déclarés défectueux en alpha sur cette base ; W03 n'est pas présenté comme un « nettoyage » certifié de halo.

## Rhino NECA 2020 — ouest W01

L'édition originale orange/ambre est reconnaissable : voûte crânienne massive, corne antérieure, reliefs biomécaniques sombres, quatre membres griffus, mâchoires et queue courte en lame. Les extrémités sont complètes. La version grise/verte n'a pas été substituée à cette identité.

La photo primaire frontale documente trois paires de tubes dorsaux. **Cinq tubes sont individuellement lisibles dans cette nouvelle vue**, tandis que la région du sixième est masquée par la voûte. La grande pointe recourbée de l'épaule n'est pas comptée comme un sixième tube dorsal. La présence exacte d'un tube caché ne peut pas être certifiée depuis cette projection.

Les quatre zones de griffes proposées comme appuis, (215, 910), (587, 1068), (608, 852) et (1085, 993), sont plausibles visuellement. L'ancre (0,4449 ; 0,8518) reste une estimation projetée. La posture, les petits reliefs et la traduction de la matière translucide de la figurine demeurent interprétés.

## Cadrage : silhouettes complètes, marges insuffisantes

**Aucune extrémité visible n'est coupée, mais aucun des huit exports ne respecte entièrement la marge ou l'occupation demandée dans son prompt.** Ce sont deux constats distincts ; un verdict « cadrage conforme » serait trop fort.

Les humains et Snake demandaient au moins 8 % de marge sur chaque côté. Le prompt Rhino demandait une occupation maximale de 80 % en largeur et en hauteur, avec centrage. Les mesures suivantes utilisent la boîte des pixels dont l'alpha atteint au moins 32, sans prendre les RGB cachés pour une silhouette.

| Export | Dimensions | Marge haute | Marge basse | Résultat par rapport au prompt |
| --- | --- | ---: | ---: | --- |
| Synthétique est | 1199 × 1312 | 59 px | 43 px | Marges verticales sous 8 % |
| Synthétique ouest | 1199 × 1312 | 61 px | 41 px | Marges verticales sous 8 % |
| Technicien est | 1199 × 1312 | 49 px | 41 px | Marges verticales sous 8 % |
| Technicien ouest | 1199 × 1312 | 48 px | 44 px | Marges verticales sous 8 % |
| Armurier est E02 | 1199 × 1312 | 52 px | **15 px** | Cadrage bas particulièrement serré |
| Armurier ouest | 1199 × 1312 | 45 px | 30 px | Marges verticales sous 8 % |
| Snake ouest W03 | 1536 × 1024 | **17 px** | **16 px** | Marges sous 8 %, notamment en haut et en bas |
| Rhino ouest W01 | 1402 × 1122 | 43 px | 39 px | Largeur occupée 79,96 % conforme ; hauteur 92,69 % au-delà des 80 % demandés |

Les cadrages serrés sont retenus comme limites de la sélection provisoire. Cette revue n'ajoute pas de bordure ou de pixels transparents aux exports pour masquer le non-respect du prompt.

## Transparence et preuves de revue

Le diagnostic des personnages compte les pixels dominés par le rouge selon `R > 180`, `R > 2G` et `R > 2B`, à plusieurs seuils d'alpha. C'est un indicateur, pas une preuve automatique de défaut. Les pixels détectés des deux synthétiques, des deux techniciens et de l'Armurier ouest restent sous alpha 32. Les 17 pixels rouges opaques de l'Armurier est sont localisés sur le manche rouge d'un tournevis : ils ne constituent pas une frange de contour.

Les six personnages ont ensuite été inspectés avec leur alpha réellement composé sur bleu. Aucun large halo n'est visible sur cette planche. Les observations de très faible alpha restent conservées sans assimiler l'aperçu RGB brut au résultat rendu.

Trois dérivés de contrôle sont joints, avec leurs empreintes et les hashes des sources dans le JSON. **Ils ne sont pas utilisés par le runtime.** Les PNG originaux restent inchangés ; aucune photographie protégée du fabricant n'est incluse dans ces dérivés.

- [Six personnages composés sur bleu](qa-human-six-alpha-composite.jpg) : réduction et mise en page pour la comparaison ; ce n'est pas une scène native.
- [Snake W03 composé sur bleu](qa-snake-west-alpha-composite.jpg) : dimensions source conservées.
- [Rhino W01 composé sur bleu](qa-rhino-west-alpha-composite.jpg) : dimensions source conservées.

Le contrôle des fichiers confirme que les huit exports correspondent aux PNG inspectés. La validation des animations, de l'échelle physique, des surfaces cachées et d'une fidélité géométrique 1:1 reste ouverte.
