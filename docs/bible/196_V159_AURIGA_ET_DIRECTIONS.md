# 196 — Auriga, costume dorsal et orientations V1.59

## Périmètre et état

Le lot poursuit la V1.58 publiée au commit `419c256e77d8151e978dd813167cb2fc5f29027c`, dans la même branche de la PR #121. Il corrige la tenue du soldat de l’Auriga vu du dessus et ajoute son flanc ouest en trois quarts. Le moteur peut choisir cette seconde pose selon le cap du personnage, en gardant le défaut est déjà livré.

Deux recherches complémentaires portent sur le Sniper synthétique de *Fireteam Elite* et le Working Joe de protection d’*Isolation*. Elles apportent des constats utiles, mais pas de corps complet suffisamment documenté pour une génération fidèle. Aucun PNG n’est ajouté pour ces deux sujets.

Les images de l’Auriga restent des interprétations générées à revoir artistiquement. Les contrôles attestent les fichiers employés, leur échelle d’affichage et leur raccordement ; ils n’homologuent ni fidélité 1:1, ni caméra mesurée en 3D, ni animation complète.

## Livraison graphique

| Sujet | Vue | Raccordement | Historique conservé |
| --- | --- | --- | --- |
| Soldat USM de l’Auriga | Dessus vertical, costume corrigé | Nouveau défaut `fr_f97_auriga_soldier__topdown_v159` | Le PNG et l’entrée V145 restent consultables |
| Même soldat | Trois quarts ouest | Pose distincte `fr_f97_auriga_soldier__three_quarter_west`, choisie pour le cap ouest | Le défaut trois quarts est V158 reste intact |

Le manifeste ajoute **deux entrées et deux PNG**, sans réemploi compté comme une création. Les octets des images originales sont conservés : aucun découpage, miroir, redimensionnement, seuil alpha ou ajout de bord n’a été appliqué aux fichiers du générateur. Le [journal V159](../../data/generation-individual-sprites-v159.json) conserve les quatre appels réels, leurs prompts exacts, les entrées vues et les empreintes des sorties.

Deux sorties ont été écartées. Le premier dorsal pouvait donner l’impression d’une main de soutien supplémentaire ; une correction ciblée relie maintenant un poignet unique au pouce supérieur et aux quatre doigts sous le garde-main. Le premier essai ouest tournait uniquement la tête, alors que le corps et l’équipement restaient orientés à droite ; la seconde version corrige l’ensemble de la pose.

## Costume et références

Les photos du [costume ScreenUsed](https://www.icollector.com/Alien-Resurrection-Auriga-Crew-Costume_i18991199) montrent la veste et la combinaison gris-vert, les fermetures bordeaux, le dos sans harnais et les deux écussons du bras gauche. La casquette est documentée séparément dans le [lot de costumes Propstore](https://propstore.com/product/alien-resurrection-1997/christies-gary-dourdan-vest-and-sweater-vriess-dominique-pinon-sweater-and-auriga-soldier-hat-and-vest/) ; seuls la casquette et son badge sont retenus, pas le gilet sans manches ni les vêtements des autres personnages.

La vue est V158 sert à la continuité du personnage complet. Le vieux dorsal V145 sert seulement à la projection et à la composition : sa matière marbrée, ses sangles et ses écussons approximatifs ne sont pas repris comme autorités visuelles. Le [catalogue Propstore 2020, lot 40](https://content.propstore.com/auction/EMLA%20LA/EMLA-LA2020_Catalog_OnlineView_B2.pdf#page=20), déjà utilisé en V158, est réinspecté pour comparaison de l’équipement existant ; son image n’est pas donnée au générateur dans cette passe.

Le flanc ouest montre l’épaule droite proche sans écussons. Les marquages restent sur le bras gauche, caché en partie par le corps. La main droite conserve la poignée et la gauche le soutien. Les fermetures asymétriques des jambes gardent leur côté anatomique. Le visage anonyme, le modèle exact des bottes, les surfaces occultées et la prise de main restent reconstruits.

La [revue visuelle indépendante](../art/v159/auriga-visual-review.md) consigne les deux mains lisibles, les bottes complètes et le contrôle de transparence sur fonds sombre et gris. Elle relève aussi que la pose ouest présente davantage le profil que l’est : ce sont deux dessins cohérents de même hauteur affichée, pas un turnaround à azimut calibré. Les matières demeurent plus mates et les coutures plus marquées que sur les photos du costume.

## Taille et appuis

Les paramètres sont mesurés sur les pixels d’alpha supérieur ou égal à 32, sans modifier l’image. Le rayon de collision du soldat reste 10.

| Vue | Canevas | Bornes utiles | Facteur de largeur | Ancre |
| --- | --- | --- | ---: | --- |
| Dessus V159 | 1 254 × 1 254 | `[43,229,1213,1058]` | `3,553846153846154` | `[0,5 ; 0,5]` |
| Trois quarts est V158 | 1 254 × 1 254 | `[245,16,1072,1249]` | `6,4` | `[0,425 ; 0,958]` |
| Trois quarts ouest V159 | 1 254 × 1 254 | `[215,39,903,1222]` | `6,670498732037194` | `[0,54 ; 0,9380103739404546]` |

Le facteur dorsal `6 × 693 / 1170` conserve la largeur utile historique d’environ 33,158 unités au rayon 10. Il s’agit d’un réglage d’encombrement de l’image, pas d’une preuve d’identité des dimensions anatomiques entre les deux poses.

Le facteur ouest `6,4 × 1233 / 1183` donne une hauteur utile de **62,9282296651 unités**, identique à l’est. L’ancre verticale conserve la hauteur entre le sommet de la casquette et le pivot ; l’ancre horizontale se place visuellement entre les bottes. Le rendu natif au zoom ×6 comporte un écart d’un pixel entre les hauteurs rasterisées : l’arrondi de la grille de pixels ne change pas la géométrie continue.

## Choix de la direction et chargement

`individualSpriteForView` garde le défaut est pour le trois quarts. Le nouveau sélecteur `individualSpriteForHeading` choisit l’ouest uniquement pour une alternative explicitement déclarée : catégorie ennemi, même sujet, vue trois quarts, `projectionDefault:false`, `runtimeUse:authored_character_direction`, orientation ouest et `mirrorSafe:false`.

| Situation | Résultat |
| --- | --- |
| Cap dans l’hémisphère est | Pose est V158 |
| Cap dans l’hémisphère ouest, PNG ouest prêt | Pose ouest V159, avec son propre pivot et sa propre taille |
| Cap ouest, PNG ouest encore en chargement ou en erreur | Silhouette tactique de secours |
| Cap exactement nord ou sud | Choix est historique conservé, avec la tolérance existante |
| Vue du dessus | Nouvelle dorsale ; rotation dans le plan du sol selon le cap |

Les deux poses obliques ne sont ni retournées horizontalement ni pivotées comme des images au sol. Leur hauteur compense la projection du terrain. Le chargement de l’ouest est indépendant : une image est prête n’autorise pas l’utilisation de l’est pour un personnage tourné à l’ouest.

Les véhicules continuent d’utiliser leur propre sélection de flancs et leurs fenêtres de cap de 7,5°. Les héros, accessoires et vues d’inspection n’entrent pas dans ce sélecteur d’alternatives ennemies. Les identités de sauvegarde, statistiques, collisions et comportements de combat restent ceux du jeu existant.

## Atelier et mission

L’[atelier V159](../../prototype/galerie-individuels.html?lot=159) permet d’inspecter les deux nouvelles images. Le choix explicite de la pose ouest reste possible bien qu’elle ne soit pas le défaut générique du trois quarts. Le passage entre projections retrouve la dorsale actuelle ; l’ancienne vue V145 reste sélectionnable pour comparaison.

**Retrouver en jeu** conserve la destination existante : **Archives · simulation**, rencontres aléatoires après cinq minutes. Le lien garde la projection choisie, respecte les déblocages du profil et ne force pas l’apparition du soldat. Son hostilité demeure une adaptation de simulation, sans nouveau rôle narratif ou nouvelle arme séparée.

## Recherches différées

| Sujet | Ce qui est établi dans cette passe | Ce qui manque |
| --- | --- | --- |
| Sniper synthétique FTE | Rôle identifié ; formation promotionnelle inspectée, mais attribution de chaque figure incertaine | Modèle final nommé, corps entier et fusil spécifique suffisamment lisible |
| Working Joe de protection | Buste secondaire utile pour la capuche orange enveloppante, le bord noir, la fermeture centrale et les détails de poitrine | Corps final complet, mains, bottes, dos et attribution primaire de la capture |

Le [rapport Sniper](../art/v159/sniper-reference-review.md) relève une divergence entre le candidat promotionnel sombre et les grandes plaques blanches du dorsal V145. Le [rapport Joe](../art/v159/joe-reference-review.md) relève une capuche enveloppante dans la capture, alors que l’ancien dorsal expose largement le crâne et ajoute des accessoires non corroborés. Ces anciens fichiers ne sont pas effacés ni utilisés comme preuves de conformité.

Les dossiers distinguent les images réellement inspectées, les concepts exclus, les vues trop lointaines et les accès indisponibles. **Zéro appel de génération pour ces deux sujets.** Les décomptes de refus locaux et centraux se recoupent ; ils ne sont pas additionnés. Aucun média documentaire source n’est redistribué.

## Comptages et validations

Le [bilan de validation](../art/v159/validation-summary.json), l’[audit courant](../art/v159/runtime-audit-current.json) et l’[inventaire PNG](../../data/art-runtime-reconciliation.v159.json) distinguent entrées, images, sujets et sélections actives.

| Mesure | V159 |
| --- | ---: |
| Entrées du catalogue individuel | 211 |
| PNG distincts du catalogue | 198 |
| Sujets distincts | 168 |
| PNG de toutes les ressources | 776 |
| Ennemis disposant d’au moins une vue trois quarts | 33 / 93 |
| Ennemis encore sans vue trois quarts | 60 |
| Définitions historiques conservées | 209 |
| Fichiers historiques épinglés inchangés | 63 |

Ce lot n’augmente pas la couverture des identités d’ennemis : l’Auriga avait déjà une vue trois quarts est. Il ajoute un second flanc utile et corrige son dorsal. Les images historiques peuvent rester routées dans la galerie tout en ayant cessé d’être le défaut de leur sujet.

Les preuves natives utilisent les vrais renderers, des images décodées et des fixtures de sauvegarde déclarées. Les contrôles de galerie et de navigation exécutent les modules livrés avec des interfaces DOM/VM. Les builds web et les six pages autonomes vérifient aussi les octets des nouveaux PNG. Les nombres de tests réellement exécutés figurent dans le bilan, sans assimiler ces contrôles à une partie humaine ou à un essai sur téléphone.

La CI GitHub est suivie sur le commit publié de cette même PR. La livraison sur la branche ne constitue pas une attestation de fusion ou de déploiement public.

## Travaux ouverts

Les diagonales dédiées, les transitions de rotation, les cycles de marche/tir/rechargement, les mains et armes animées séparément ainsi que les tests sur appareils cibles restent à produire. Les autres vues manquantes demeurent suivies par l’audit. Les deux poses est/ouest ne constituent pas huit directions animées, et leur hauteur harmonisée ne crée pas une échelle canonique commune pour tout le roster.
