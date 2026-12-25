# V1.51 — Créatures et raccordement aux missions

Date : 13 décembre 2026. Base du lot : `31d400c36410482add2179d607cb9025be2e3975`, branche `codex/v145-individual-sprites`, PR #121. Ce chapitre décrit la branche de travail, sans attester une mise à jour du site public.

## Accès et présence en jeu

Trois PNG supplémentaires rejoignent **Vue de mission → Trois quarts**. Ce réglage existe à l’accueil, dans la préparation des missions et dans la pause de Survie et d’Expédition. La sauvegarde conserve le choix de caméra. Les sujets utilisent leurs identités, statistiques, collisions et fenêtres d’apparition déjà présentes dans le jeu.

L’[atelier V1.51](../../prototype/galerie-individuels.html?lot=151) comporte désormais un panneau **Retrouver en jeu**. Pour le sujet sélectionné, il propose les destinations établies par les registres de missions, précise les conditions d’apparition et transmet la projection choisie. Les règles de progression restent appliquées : un accès verrouillé affiche sa raison, les droits sont relus au clic et la destination conserve son propre contrôle. Le panneau ne modifie ni le profil ni une sauvegarde.

| Sujet retenu | Présence dans le jeu | Rayon existant |
| --- | --- | ---: |
| Bloodburster, néomorphe juvénile | Survie Covenant dès le début ; rencontres ordinaires des Archives après 45 secondes | 6 |
| Chestburster de l’Auriga | Pool lot 3 des Archives dès 300 secondes | 6 |
| Garde synthétique de combat, Fireteam Elite | Pool lot 4 des Archives dès 300 secondes | 10 |

L’éligibilité d’un pool ne garantit pas une apparition dans chaque partie. Le Chestburster de l’Auriga n’est pas ajouté artificiellement à la horde du contrat Resurrection. Les scènes Expédition du contrôle visuel placent volontairement les sujets pour éprouver le dessin ; elles ne démontrent pas leur apparition naturelle dans cette carte.

La navigation couvre aussi les lots antérieurs : missions des créatures, contrats des PNJ, lieux des civils, décors, armes et opérateurs. Le panneau distingue les images effectivement admissibles au rendu, les modèles d’inspection et l’illustration de briefing. Il indique notamment l’apparence de l’Offspring lors du chef final de Romulus à 24 minutes, en complément de sa présence dans les Archives. Les noms de pages autonomes restent conservés dans les liens hors ligne.

## Corrections de rendu

**Murs en trois quarts.** Le renderer vérifie maintenant la disponibilité de la projection et le chargement du PNG avant de peindre le fond d’une case. Auparavant, la présence du dorsal chargé pouvait provoquer le dessin d’une case sombre puis un succès trompeur, alors que le renderer refusait cette vue en oblique. Le décor de secours s’affiche de nouveau lorsqu’aucun dessin adapté n’est disponible. Cette correction ne crée pas de murs en volume.

**Marqueurs d’XP en bas d’écran.** Le calcul de visibilité utilise la hauteur visible du monde dans la projection active. En trois quarts, elle vaut `hauteur écran / sin(35°)` dans la transformation existante. Les marqueurs restent dessinés dans la partie basse projetée. La collecte, l’attraction, la valeur d’XP et les sauvegardes ne sont pas modifiées.

**Nom du synthétique.** Le libellé devient « Garde synthétique de combat (Fireteam Elite) ». Les références ne permettent pas d’établir « Guardian » comme son nom officiel. L’identifiant `fr_fte_synth_guardian`, ses statistiques et ses apparitions restent stables. Le Guardian de Dark Descent demeure un sujet distinct.

## Livraison et sélection réelles

**Six appels réels ont produit cinq PNG et un refus. Trois PNG sont retenus, deux sont rejetés en revue anatomique. Une sixième cible est différée faute de références suffisantes, sans appel.** Aucun résultat absent n’est compté comme une image générée.

Le registre passe de 176 à **179 entrées**, de 165 à **168 chemins distincts**, avec **162 sujets inchangés**. L’inventaire passe de 743 à **746 PNG**. Les lots V1.47–V1.51 comportent désormais **18 variantes de trois quarts utilisables**. Chaque export retenu conserve les octets originaux reçus du générateur.

| Export | Dimensions du fichier | Facteur de largeur | Ancre | Directions |
| --- | --- | ---: | --- | --- |
| Bloodburster | 1536 × 1024 | 5,5 | [0,64 ; 0,77] | Est ; ouest par miroir autorisé |
| Chestburster de l’Auriga | 1774 × 887 | 5,2 | [0,55 ; 0,72] | Est ; ouest par miroir autorisé |
| Garde synthétique FTE | 1024 × 1536 | 4,0 | [0,40 ; 0,93] | Est ; secours existant à l’ouest |

Le garde tient son arme avec une latéralité définie : aucun miroir n’est présenté comme un dessin fidèle de son côté opposé. Les deux autres miroirs réutilisent le même PNG. Les dimensions et facteurs du tableau servent au rendu ; ils ne constituent pas une mesure de taille canonique.

## Références et limites visuelles

### Bloodburster

La référence principale est la marionnette juvénile montrée dans l’[entretien direct avec Adam Johansen sur les effets pratiques de Covenant](https://vfxblog.com/2017/06/09/practical-creature-effects-alien-covenant/), réalisée par Odd Studio / Creatures Inc. Le petit juvénile accroupi à droite de la photographie du Creature Pack de la [galerie officielle NECA](https://store.necaonline.com/blogs/news/massive-photo-gallery-alien-covenant-products-revealed-1) complète la silhouette. Le grand infant et le petit xénomorphe dressé figurant dans ce même pack ne sont pas utilisés comme cette variante.

La pose conserve quatre membres, la queue entière, la tête renflée et les deux grandes épines dorsales. Le visage reste plus osseux et les creux des joues plus marqués que sur la marionnette. Les doigts, les proportions fines et le matériau brillant sont interprétés. Il s’agit d’une posture accroupie, avec les bras relevés, et non d’une marche à quatre appuis.

### Chestburster de l’Auriga

Le [prop original conservé par ScienceFictionArchives](https://www.sciencefictionarchives.com/fr/collections/74/chestburster-alien-original), accompagné d’un plan du film montrant la créature de Purvis, guide le dôme large et arrondi, le museau court et la mâchoire. Les images du film sont identifiées dans la [fiche de références du Chestburster](https://www.avpgalaxy.net/alien-movies/alien-life-cycle/chestburster/) ; les URL exactes des images inspectées et leurs empreintes sont dans le journal.

Ces sources contraignent surtout la tête et l’avant du corps. La queue et une partie du corps sont reconstruits, en conservant la continuité avec le dorsal historique V1.45. Ce dorsal généré n’est pas une source canonique. Les deux avant-bras restent plus développés et la peau plus plissée et rosée que sur certaines références. La marionnette surdimensionnée de la chirurgie de la Reine est exclue. Une ancienne fiche Propstore représentant le buste de Wren, sans créature, est également écartée.

### Garde synthétique de combat FTE

Le sujet correspond au synthétique au fusil, deuxième depuis la gauche dans la formation officielle Cold Iron de 2021, relayée avec l’[annonce des synthétiques et ennemis Pathogen](https://www.avpgalaxy.net/2021/07/30/exclusive-field-intel-on-synthetic-pathogen-enemies-in-aliens-fireteam-elite/). L’armure blanche, le col haut, le tissu sombre et le fusil sont les points de contrôle. Les deux images utilisées sont deux résolutions de la même composition, pas deux angles indépendants.

Le visage, les marques du crâne, l’emblème et les détails de l’arme restent reconstruits. Le sprite n’ajoute ni le bouclier ni la hache du Guardian de Dark Descent, ni l’apparence rouge du Warden.

### Cibles non livrées dans ce lot

| Cible | Résultat observé | Conséquence |
| --- | --- | --- |
| Facehugger de l’Auriga | Deux PNG réellement reçus, dont une correction ciblée. Quatre pattes proches et trois éloignées restent lisibles ; l’anatomie à huit pattes n’est pas satisfaite. | Aucun des deux PNG n’est exporté dans le jeu. Le dorsal historique et le secours existant restent disponibles. |
| Praetorian FTE | Un refus du générateur, sans PNG. | Refus conservé dans le journal ; aucune nouvelle tentative sur ce sujet ou sous un alias dans cette passe. |
| Crusher FTE | Références partielles : capture de gameplay occultée, géométrie non établie par le dorsal historique. Aucun appel. | Statut `deferred_reference_gap`, avec les éléments visuels encore nécessaires. Pas de substitution par le Crusher d’un autre jeu. |

La correction du Facehugger a rectifié l’ouverture ventrale présentée de face, mais pas le nombre de pattes. La revue distingue ce rejet artistique d’un refus du générateur. Le report du Crusher est également distinct : aucune sortie et aucun refus n’ont été inventés pour lui.

## Couverture et traçabilité

L’[audit préalable](../art/v151/inventory-audit.json) prend aussi en compte les anciens journaux V1.22 et V1.28. Il relève 68 refus historiques avant V1.51, portant sur 55 identités directes et deux dépendances explicitement bloquées. Un ancien succès n’efface pas un refus ultérieur. Les sujets refusés ne sont pas réessayés sous un autre nom ou avec une nouvelle vue.

L’[audit de raccordement de départ](../art/v151/runtime-audit-baseline.json) classe les 176 entrées précédentes : 169 poses admissibles au runtime, six modèles d’inspection et une illustration de briefing. L’[audit du catalogue courant](../art/v151/runtime-audit-current.json) retrouve **179 entrées, dont 172 poses admissibles, six modèles d’inspection et une illustration de briefing**, toutes avec une destination documentée. Cela ne signifie pas que 172 PNG sont forcés à l’écran : les cycles animés existants gardent leur priorité quand elle est prévue et les images en cours de chargement utilisent leur secours.

Le [manifeste](../../data/individual-sprites-v151.json), le [journal des appels](../../data/generation-individual-sprites-v151.json) et la [réconciliation du catalogue](../../data/art-runtime-reconciliation.v151.json) consignent les prompts exacts, les références inspectées, les empreintes des fichiers, les refus et les décisions. Les photos sources ne sont pas copiées dans le dépôt. Les manifests, registres et PNG historiques restent conservés.

Le validateur reconnaît le report pour manque de références uniquement si aucun appel n’est associé à la cible, avec `path: null`, `attempted: false`, une raison, les sources et les preuves manquantes. Les compteurs de report, refus, correction et rejet QA restent séparés.

## Vérification et limites de livraison

Les tests ciblés utilisent le véritable renderer de franchise : chargement différé, choix du PNG, ratio, ancre, compensation de projection, miroir autorisé, secours à l’ouest et absence de mutation de l’acteur. Ils vérifient la reprise avec la caméra conservée, le rendu des murs et de l’XP, les fournisseurs de pools des six cibles et les contrôles d’accès de l’atelier. La [revue indépendante du code](../art/v151/code-review.json) et les [15 cas du contrat de journal](../art/v151/contract-validation.json) complètent ces vérifications.

Trois planches sont produites avec le code du jeu et Canvas natif : [appuis et projections](../art/v151/projection-creatures.png), [composition dans le renderer Expédition](../art/v151/projection-world.png) et [aperçus de la galerie](../art/v151/gallery-oblique.png). Elles ont été relues : silhouettes entières et séparées, ancres visibles, transparence propre. Le contrôle de galerie exerce les trois sujets à deux largeurs. Ces preuves ne sont pas des captures de navigateur ni un playtest sur téléphone.

La [revue artistique](../art/v151/independent-art-review.json) conserve les écarts. Les exports restent `GENERATED_REVIEW_PENDING`, sans validation artistique 1:1, sans angle calibré sur un modèle 3D et sans cycle d’animation complet. Les anciens dorsaux ne sont pas harmonisés automatiquement avec les nouvelles vues. Les autres directions, les déplacements animés, le Marine et les décors adaptés à la profondeur restent ouverts.

Les résultats de la suite complète, des validateurs Python et des constructions web/hors ligne sont consignés dans le [rapport final de validation locale](../art/v151/validation-summary.json). Les contrôles GitHub sont suivis sur le commit publié de la PR ; une PR vérifiée ne constitue pas un déploiement du site.

## Résultats finaux de validation locale

- **1 757 tests Node réussis sur 182 fichiers**, zéro échec, test ignoré ou annulé. Le premier passage a détecté le titre historique du garde dans une fiche miroir du Codex ; cette valeur a été synchronisée, puis toute la suite a été relancée.
- **Onze validateurs Python concernés réussis** : bible, expansion, lots V1.45–V1.51, inventaire PNG et données lot 4.
- **Construction web et six pages autonomes réussies**, reconstruites après la correction de la fiche. Les trois PNG gardent leurs octets dans le web et les pages Survie, Expédition et galerie, soit **12 comparaisons SHA-256**.
- **179 entrées et 213 destinations contrôlées dans le module extrait du véritable bundle autonome** : fichiers de destination présents, noms de pages corrects, projection conservée et verrou Archives respecté. Cette exécution utilise une interface DOM minimale, sans navigateur.
- **Six sélections de galerie contrôlées** à deux largeurs ; trois planches Canvas relues et provenance des PNG réellement dessinés vérifiée.

Les [résultats Node](../art/v151/node-validation.json), les [gates Python](../art/v151/python-validation.json) et les [contrôles des constructions](../art/v151/build-validation.json) conservent le détail mesuré et les limites.
