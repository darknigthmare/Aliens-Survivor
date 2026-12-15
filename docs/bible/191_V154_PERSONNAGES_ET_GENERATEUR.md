# V1.54 — Andy, Walter, commando et générateur en trois quarts

**État du 14 décembre 2026, Europe/Paris.** Suite de la PR brouillon [#121](https://github.com/darknigthmare/Aliens-Survivor/pull/121), depuis le commit `97df3e1f6609fdccbede2d775bfd807ed9ea2f6f`. Le lot précédent V153 a passé ses 139 étapes GitHub ; le résultat du nouveau commit est suivi séparément dans la PR. Cette livraison n’atteste aucune fusion ni mise à jour du site public.

## 1. Livraison réelle

Quatre appels au générateur ont retourné quatre PNG. Trois sont retenus : Andy, le commando corrigé et Walter. Le premier commando est conservé dans le journal comme supersédé après correction du manche de couteau au tibia ; il n’est pas exporté. Aucun refus de génération dans ce lot. David a été recherché, puis différé sans appel faute de vue complète de sa cape.

| Vue ajoutée | Apparence de référence | Raccordement existant | Présentation |
|---|---|---|---|
| `fr_andy_reprogrammed__three_quarter_east` | Andy, *Alien: Romulus* | Survie Romulus dès 600 s ; Archives dès 45 s | Ancre `[0.485,0.955]`, facteur 4 |
| `fr_wy_commando__three_quarter_east` | Commando Weyland-Yutani, *Alien³* | Survie Fury 161 dès 900 s ; Archives dès 45 s | Ancre `[0.45,0.95]`, facteur 4,3 |
| `fr_walter_copy__three_quarter_east` | Walter en tenue d’expédition, *Covenant* | Archives dès 45 s | Ancre `[0.48,0.95]`, facteur 4 |

Ces seuils sont des conditions d’entrée dans les pools, pas une garantie d’apparition immédiate. La copie reprogrammée de Walter est un rôle original du jeu ; le film fournit sa référence d’apparence. Aucune nouvelle identité, statistique ou règle d’apparition n’est ajoutée par un changement de vue.

Les trois PNG sont des originaux RGBA de 1024 × 1536, copiés sans retouche dans `assets/enemies/individual_v154/`. Leurs empreintes et les références réellement fournies sont consignées dans le [manifeste](../../data/individual-sprites-v154.json) et le [journal des quatre appels](../../data/generation-individual-sprites-v154.json). Le journal et le manifeste portent le même commit de base.

## 2. Sélection et utilisation en mission

Dans les paramètres, **Vue de mission → Trois quarts** active les poses compatibles. L’[atelier V154](../../prototype/galerie-individuels.html?lot=154) permet l’inspection puis **Retrouver en jeu** conserve la projection dans le lien vers la mission, avec les verrous de progression existants.

Les nouveaux sprites sont dessinés vers l’est. **Le miroir horizontal est désactivé pour les trois** : pochette et écusson d’Andy, gants et équipement du commando, détails latéralisés de Walter. Dans les orientations non couvertes, le moteur conserve son repli existant. Il ne présente pas une pose retournée comme une vue ouest authentique.

Les réglages, sauvegardes et reprises conservent leurs priorités existantes. La revue n’a identifié aucune nouvelle anomalie du choix de caméra lui-même. Les dorsaux V145 et les neuf lots historiques restent inchangés. Pour Walter, la tenue ancienne à tête nue diffère de la nouvelle tenue d’expédition à capuche/casquette : cette cohérence entre vues reste à reprendre explicitement.

## 3. Références et décisions de fidélité

### Andy

Deux photogrammes de la [galerie officielle 20th](https://www.20thcenturystudios.com/movies/alien-romulus) contraignent le visage, les cheveux courts, la combinaison grise, la capuche rabattue, les poches obliques et la latéralité. Des [photographies originales du costume exposé à El Capitan](https://hollywoodmoviecostumesandprops.blogspot.com/2024/08/david-jonssons-alien-romulus-movie.html) complètent pantalon et baskets. L’attribution du costume exposé vient du photographe ; elle n’a pas été authentifiée matériellement par ce chantier.

La pochette est déplacée sur le mannequin d’exposition. Le photogramme prime : pochette et écusson restent du côté anatomique gauche. La teinte magenta de l’exposition n’est pas reproduite. La ressemblance, les fines coutures et les faces cachées restent reconstruites.

### Commando Weyland-Yutani

Les photographies [Propabilia du sous-costume de production](https://www.propabilia.com/store/p20/ALIEN_3_Weyland_Yutani_Trooper_Costume_%5BSOLD%5D.html) montrent tissu ivoire, col doublé et pantalon. Les [photographies originales de la figurine NECA chez OAFE](https://www.oafe.net/monkey/necaa3wyc.php) servent de complément secondaire pour le rembourrage, le sac, les protections et l’équipement. Elles ne deviennent pas des photogrammes du film.

Le [casque décrit par Propstore](https://propstoreauction.com/lot-details/index/catalog/456/lot/171831) est une réplique faite par Terry English ; seule une petite vignette a été inspectée. La [notice du fusil à carénage Alien³](https://propstoreauction.com/lot-details/index/catalog/456/lot/171824) corrobore son aspect noir. Aucune mesure exacte de l’équipement n’est déduite de ces documents.

La première génération avait transformé le manche du couteau au tibia gauche en deux renflements. Une édition avec le gros plan de référence produit désormais un seul manche sombre, un pommeau plat et une courte garde, lame rangée. La revue indépendante confirme la correction sans régression matérielle de la pose ou de la prise du fusil. De petites variations de texture existent ailleurs : aucune conservation pixel par pixel n’est revendiquée.

### Walter et report de David

La tenue de Walter repose sur une photo de production Mark Rogers publiée avec l’[entretien de Craig Green](https://www.dazeddigital.com/fashion/article/36032/1/craig-green-on-creating-costumes-for-alien-covenant-interview). Un [photogramme du court officiel Meet Walter](https://mubi.com/es/cl/films/alien-covenant-meet-walter) complète son visage. Le vêtement intérieur du court et le costume du prologue au piano sont exclus de la tenue d’expédition.

Pour David, le visage officiel disponible correspond à une autre phase de costume ; l’image Framestore montre la cape uniquement de dos, masquée en partie par une table. Le lien historique Propstore concerne David déguisé en Walter. Ces éléments ne suffisent pas à produire une cape frontale complète cohérente. L’ouverture, le tombé, les jambes, les bottes et la coiffure pour cette tenue restent à documenter : `deferred_reference_gap`, zéro appel.

## 4. Correctif du générateur de base

Le texte et la jauge du générateur annulaient le zoom mais gardaient la compression verticale du sol. En trois quarts, la police nominale de 11 px devenait environ 6,31 px. Le cartouche annule désormais les deux facteurs : texte nominal de **11 px** et jauge de **3 px** à l’écran, tandis que le socle conserve sa projection au sol.

Le filtrage hors écran tient compte de l’étendue du cartouche. Une étiquette encore partiellement visible est conservée lorsque le centre dépasse l’ancienne marge de 4 m. Trois nouveaux tests échouaient avant la correction et passent après, dont un passage par le véritable `drawScene`. La campagne sérialisée reste identique avant et après dessin.

La [comparaison native avant/après](../art/v154/generator-label-comparison.png) couvre générateur intact, endommagé et détruit. Les trois panneaux centraux zénithaux comparés ne présentent aucun canal RGBA différent. Cette égalité ne concerne pas toutes les images du jeu ; 11 px désigne la police après transformation, pas la hauteur d’encre des glyphes.

## 5. Couverture et vérifications

Le catalogue actuel compte **187 entrées, 176 chemins distincts et 162 sujets** : 180 entrées utilisables par les renderers sous leurs conditions, six d’inspection et une de briefing. Tous possèdent au moins une destination ; aucun lien de mission n’est inventé pour le nouveau lot. L’inventaire contient **754 PNG**.

La couverture atteint **26 ennemis sur 91 avec une vue trois quarts utilisable**. Il reste 65 sujets sans cette vue. Cette comptabilité ne mesure ni les cycles d’animation complets, ni la couverture de toutes les directions, ni la présence simultanée à l’écran.

- Suite Node : **1 774 tests dans 188 fichiers**, tous réussis ; zéro échec, annulation ou test ignoré. Les tests ciblés sont compris dans ce total.
- Compilation web et six pages autonomes ; **12 comparaisons SHA-256** des nouveaux assets conformes.
- Galerie réelle exécutée avec interfaces DOM de test et Canvas natif : trois vues aux largeurs 620 et 350 px, zoom demandé 6 avec ajustement du cadrage.
- [Rendu comparatif des personnages](../art/v154/projection-creatures.png), [scènes Expédition contrôlées](../art/v154/projection-world.png) et [galerie](../art/v154/gallery-oblique.png) inspectés. Les scènes sont des mises en place de vérification, pas la preuve d’une apparition naturelle dans cette salle.
- Les validateurs Python, cas de contrat et liens des pages autonomes sont détaillés dans le [bilan final local](../art/v154/validation-summary.json).

Le journal conserve chaque tentative, entrée, sortie, empreinte et décision. Les sources téléchargées restent des références de travail ; le dépôt conserve leurs adresses et empreintes. Aucun refus historique n’est relancé ou requalifié.

## 6. Éléments restant à traiter

Les cinq lacunes de référence identifiées en V153 restent suivies dans leur dossier : Crusher FTE, Facehugger Isolation, Joe Hazard, Synth Sniper et Synth Incinerator FTE. Elles n’ont pas été réauditées ou relancées en V154. David s’ajoute à la file des vues à documenter.

Les vues ouest authentiques, cycles de mouvement et d’action, cohérence des tenues dorsales et contrôle final des microdétails restent ouverts. La revue de code signale aussi des cartouches abri/réseau/secours et BOSS/RUPTURE encore à examiner pour une compression similaire ; cette passe ne les modifie pas.

Toutes les nouvelles poses restent **GENERATED_REVIEW_PENDING**, `artisticallyApproved:false`, `completeAnimationCycle:false`. La caméra à 35° est une consigne artistique sans mesure issue d’un modèle 3D. Ces preuves natives ne constituent pas un playtest navigateur, téléphone, performances ou équilibrage.
