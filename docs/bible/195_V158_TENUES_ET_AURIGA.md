# 195 — Tenues cohérentes et soldat de l’Auriga V1.58

## Périmètre et état

Le lot poursuit la V1.57 publiée au commit `d19ba3cd2df88222052cbbe89cb7eeee164056dd`, dans la même branche de la PR #121. Il corrige les costumes vus du dessus de Call et du technicien caméra, ajoute une vue trois quarts du soldat de l’Auriga et raccorde les changements aux sélecteurs de rendu et à l’atelier.

Les références photographiques, les générations et les contrôles de fonctionnement restent distincts. Les PNG sont des interprétations générées à revoir artistiquement ; aucune conformité 1:1, caméra mesurée en 3D ou animation complète n’est homologuée par les tests de code.

## Livraison graphique

| Sujet | Vue livrée | Utilisation | Limite spécifique |
| --- | --- | --- | --- |
| Annalee Call | Dessus vertical, tenue bleu marine et grise | Corps jouable, avec le pistolet de l’Auriga déjà séparé | Dos partiellement reconstruit et prise du pistolet approximative |
| Copie reprogrammée de Call | Même vue du dessus | Même PNG réemployé pour cette identité de simulation existante | Pas de deuxième image ni de nouveau personnage du film |
| Technicien caméra WY | Dessus vertical, casquette et accessoires clairs | Remplace la dorsale active ; la vue trois quarts V157 demeure | Posture plus ouverte et surfaces cachées reconstruites |
| Soldat USM de l’Auriga | Trois quarts est | Identité existante dans les Archives | Le vieux dorsal V145 garde des écarts de costume |

Le manifeste contient **quatre entrées pour trois nouveaux fichiers PNG**. Les exports historiques restent présents avec leurs identifiants et octets d’origine. La copie hostile de Call utilise explicitement le nouveau fichier du héros, sans recopier le fichier sous un autre nom ni compter une image supplémentaire.

Les sources exactes, empreintes SHA-256, photographies réellement inspectées, prompts et sorties retenues ou écartées figurent dans [le journal V158](../../data/generation-individual-sprites-v158.json). Les photos sources ne sont pas redistribuées dans le dépôt.

## Call : costume, échelle et arme séparée

Les photographies du costume de production, du visage et des vêtements portés par l’actrice établissent la tenue bleu marine et grise. La vue trois quarts V157 sert à la continuité visuelle. L’ancien dorsal V145 fournit seulement la projection verticale, le pivot et la disposition des bras ; son gilet kaki à grandes poches ne sert plus de référence de costume.

La nouvelle silhouette occupe 864 pixels de largeur utile contre 642 auparavant, dans deux canevas de 1 254 pixels. La largeur d’affichage passe de 56 à `56 × 642 / 864 = 41,611111…`. Pour la copie hostile, le facteur passe de 6 à `6 × 642 / 864 = 4,458333…`. Cela conserve l’encombrement horizontal visible sans recadrer, redimensionner ou repeindre le fichier source.

Le pistolet `weapon_auriga_pistol` conserve sa largeur 13 et son décalage `[6,5]`. Les mains du nouveau corps sont vides. La comparaison native montre une superposition proche du témoin historique, mais ne fournit ni doigts fermés sur la poignée, ni occlusion de prise, ni nouvelle animation de tir. Les chaussures restent reconstruites à partir de la description du costume déjà consultée et de la continuité V157 ; la galerie bloquée n’a pas été récupérée.

Les kits compatibles, identités de sauvegarde, collisions et règles de combat ne changent pas. La copie hostile reste un rôle original de simulation. La nouvelle dorsale n’est pas une paire corps/arme jouable en trois quarts.

## Technicien caméra : continuité de tenue

Le costume utilisé en production et la photographie de l’équipe de récupération fondent la parka claire, la capuche bordée de fourrure, la casquette, les gants et les bottes clairs, les bandes de manches et la caméra vidéo à l’épaule. Les cheveux découverts, accessoires foncés, insignes d’épaules et sac du dorsal V145 ne sont pas repris.

Le PNG original mesure 1 536 × 1 024 pixels. Le facteur `5,795911265767725` conserve la largeur utile historique, calculée à partir des bornes alpha ≥ 32. La nouvelle posture occupe davantage de hauteur au sol ; ce réglage ne certifie pas une mesure anatomique du personnage. La transparence est examinée sur deux fonds opaques sans supprimer les faibles valeurs alpha du fichier.

Le comportement introduit en V157 reste appliqué : déplacement et rôle d’escouade conservés, sans nouveaux tirs cinétiques ni annonce visuelle de tir de la caméra. Cette passe ne réécrit pas les projectiles déjà sérialisés ou les dégâts de contact.

## Soldat de l’Auriga : choix des références

Le lot de costume ScreenUsed montre la combinaison et la veste gris-vert, leurs fermetures bordeaux et les écussons du côté gauche. Des photogrammes joints au même lot permettent de confronter le vêtement porté à la pièce de production. Le catalogue Propstore 2020, page PDF 20 (page imprimée 34), lot 40, documente le USM Shock Rifle par une vue entière et des détails ; la casquette est contrôlée avec un autre lot de costume.

Ces pièces corrigent la direction visuelle de la nouvelle pose : la matière marbrée et l’arme simplifiée du dorsal V145 ne constituent pas des autorités de film. Le visage de soldat anonyme, l’angle trois quarts demandé à 35°, les surfaces cachées et les chaussures partiellement documentées demeurent des reconstructions.

Le soldat conserve le comportement de tir humain déjà implémenté. Son hostilité est une adaptation de jeu limitée aux Archives. Une image du fusil plus fidèle ne signifie pas que ses modes de fonctionnement ont été recréés depuis le film.

## Rendu et chargement

Le sélecteur de projection connaissait déjà les révisions par `subjectId`. Trois remplacements de vue sont désormais déclarés explicitement : `annalee_call`, `fr_call_copy` et `fr_wy_recovery_tech`. Leurs anciennes définitions restent consultables, mais les missions prennent la nouvelle dorsale lorsqu’elle est prête.

Le contrôle du héros chargeait encore l’entrée historique par `crewId` alors que le dessin pouvait résoudre un autre corps. Avec un ancien corps prêt et un nouveau encore en chargement, cela pouvait désynchroniser la décision de rendu et la couche d’arme. Le correctif vérifie l’entrée active et utilise sa largeur réelle. Une image indisponible ou en échec laisse le rendu de secours approprié ; une image historique en échec ne bloque plus le nouveau corps prêt.

Deux tests de régression exercent les images prêtes, en attente et en erreur, l’association corps/arme, l’ancre, le rapport de dimensions et la reprise de sauvegarde. Ils échouent tous deux contre le module exact du commit de base et passent après correction. Le test avec une arme intégrée au torse est une fixture de rendu ; il n’ajoute aucune compatibilité d’équipement à Call.

## Atelier et accès aux missions

L’[atelier V158](../../prototype/galerie-individuels.html?lot=158) expose le nouveau lot. Après un changement de projection qui rend la sélection précédente indisponible, l’atelier préfère la vue active du même sujet lorsqu’elle appartient aux options visibles. Une sélection historique explicite reste consultable, et le filtre de lot continue de s’appliquer.

Le cycle « dessus actuel → trois quarts → dessus » retrouve donc la tenue actuelle. Choisir une ancienne dorsale pour comparaison n’impose pas cette ancienne image à la mission. Les destinations et les conditions de progression restent celles des identités existantes.

| Sujet inspecté | Destination existante | Condition |
| --- | --- | --- |
| Call jouable | Archives, sélection dans Pause → Déploiement | Arme compatible et déblocages du profil |
| Copie de Call | Archives | Rencontres aléatoires après 45 secondes |
| Technicien caméra | Archives | Escouades aléatoires après 45 secondes |
| Soldat de l’Auriga | Archives | Rencontres aléatoires après 5 minutes |

Ouvrir une destination ne force pas une apparition et ne contourne pas les déblocages. La caméra choisie est conservée dans les liens et dans les sauvegardes selon les contrats existants.

## David reste en attente de références

La recherche porte sur David dans la phase en cape d’*Alien: Covenant*. Les cinq photos réexaminées ou récupérées montrent un dos masqué par une table, un visage dans la phase de déguisement final, une autre tenue technique ou des scènes sans David identifiable. Elles ne permettent pas d’assembler une tenue complète et cohérente.

Le lot « Hat and Jacket » concerne le déguisement en Walter ; le lot de capes d’Ingénieurs n’attribue aucune pièce à David. Aucun nouveau sprite n’est généré pour ce sujet. Le [rapport de références](../art/v158/david-reference-review.md) précise les vues encore nécessaires et les sources exclues.

## Comptages et vérification

Les comptages finaux sont produits depuis le registre assemblé et les fichiers présents : [audit courant](../art/v158/runtime-audit-current.json), [inventaire PNG](../../data/art-runtime-reconciliation.v158.json) et [bilan de validation](../art/v158/validation-summary.json). Une entrée du catalogue, un fichier PNG, un sujet, une pose actuellement sélectionnée et une animation complète sont des unités distinctes.

| Mesure vérifiée | V158 |
| --- | ---: |
| Entrées du catalogue individuel | 209 |
| PNG distincts de ce catalogue | 196 |
| Sujets distincts du catalogue | 168 |
| PNG du répertoire de ressources complet | 774 |
| Ennemis disposant d’une vue trois quarts | 33 / 93 |
| Ennemis restant sans cette vue | 60 |
| Définitions et routes V157 préservées | 205 |
| Tests Node réussis | 1 852 dans 206 fichiers |
| Validateurs Python réussis pour cette passe | 17 |
| Destinations contrôlées | 247, dont 243 historiques inchangées |

Quatre appels au générateur ont rendu quatre images ; trois sont retenues. Le premier Auriga est écarté pour son angle trop frontal, sa marque d’épaule droite et sa lampe allumée. Aucun refus ni échec technique du générateur dans cette passe. David représente une recherche sans appel de génération.

Les preuves natives utilisent les vraies fonctions de rendu, des PNG décodés et des états de mission déclarés. Les contrôles DOM/VM vérifient les interactions de l’atelier et les liens des exports autonomes. Ils ne remplacent pas un essai humain dans un navigateur, sur téléphone ou avec une manette physique.

Les tests, les validateurs historiques et actuels, la construction web et les six pages autonomes sont consignés dans les rapports du lot. GitHub Actions vérifie séparément le commit publié dans la PR. Le statut de cette branche ne constitue pas une attestation de fusion ou de déploiement public.

## Travaux encore ouverts

Il reste à harmoniser le dorsal du soldat de l’Auriga avec son costume mieux documenté, à produire les directions complémentaires et les cycles de déplacement/tir, à améliorer la prise du pistolet de Call et à compléter les références de David. Les autres vues manquantes, les essais de fluidité et la validation artistique restent recensés par l’audit courant.

Les réglages de taille vérifiés ici empêchent l’agrandissement accidentel des nouvelles dorsales et rapprochent le soldat de son témoin commando. Ils ne constituent pas une échelle humaine commune homologuée entre tous les personnages et angles trois quarts des lots historiques.

Cette passe ajoute une vue d’ennemi existant et corrige trois sélections dorsales ; elle ne crée pas une nouvelle caste biologique, un nouvel ennemi de roster, un système de combat ou une animation complète.
