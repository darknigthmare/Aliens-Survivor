# V159 — Synth Sniper de Fireteam Elite

**Décision : `deferred_reference_gap`. Aucun appel image_gen, aucun nouveau PNG.**

Identité : `fr_fte_synth_sniper`, *Aliens: Fireteam Elite* (G21), jeu de base de 2021. Revue effectuée depuis le commit `419c256e77d8151e978dd813167cb2fc5f29027c`. La fiche locale `data/content-lot2.v142.json` conserve `sourceStatus: to_verify` ; son rayon de gameplay vaut 9. Les statistiques locales ne démontrent ni la taille canonique ni le modèle visuel.

## Audit des refus

Le dossier [sniper-refusal-audit.json](sniper-refusal-audit.json) conserve les empreintes des journaux consultés. Il recoupe les sujets refusés V122/V128, le registre de couverture V145 et les journaux V146–V158, ainsi que le snapshot central V155.

- 58 identités locales et 15 identités centrales. Les deux ensembles se recouvrent : ce ne sont pas 73 sujets uniques.
- Aucun refus du Synth Sniper trouvé sous son ID ou ses alias de la même œuvre.
- Les refus d’armes, notamment M42A/M42A3, restent en vigueur. Aucune arme joueur n’est attribuée au Sniper à partir d’une ressemblance ou d’un nom.

Le report résulte du manque de preuve visuelle, pas d’un refus de génération.

## Références inspectées et exclusions

| Source | Ce qui est établi | Ce qui manque | Décision |
| --- | --- | --- | --- |
| [GameSpot, guide du 26 août 2021](https://www.gamespot.com/articles/aliens-fireteam-elite-synthetic-enemy-guide-every-type-and-how-to-kill-them/1100-6495625/) | Nom et rôle du Sniper. | Section Sniper sans photo dédiée ; les deux photos exposées sont légendées Warden et Heavy. | Texte seulement ; aucun modèle substitué. |
| [AvP Central, formation promotionnelle](https://www.avpcentral.com/combat-androids) | Quatre modèles ; figure centrale pâle aux yeux rouges, torse/épaules sombres, col droit, ceinture et bottes. L’image 1150×750 a été inspectée localement. | Attribution individuelle au modèle final non prouvée, côté gauche partiellement masqué, aucun fusil long de sniper lisible. | Référence contextuelle seulement. |
| [AvPGalaxy, inventaire de joueurs](https://www.avpgalaxy.net/forum/index.php?topic=64799.0) | La description indexée associe au Sniper un vêtement noir et des yeux rouges. | Texte secondaire ; aucune capture du sujet inspectée. | Indice d’identité, non autorité de construction. |
| [Art Bully, galerie d’armes](https://www.artbully.co/aliens-fireteam-elite-weapons-gallery) | Le prestataire nomme un L33 Pike parmi ses modèles. | Pas d’attribution du L33 au Synth Sniper. | Arme non utilisée. |
| [Gamepressure, Contact](https://www.gamepressure.com/aliens-fireteam-elite/contact/zef323) | Nouvelle piste de capture ; le texte situe un sniper et son laser rouge dans la mission. | Les clics image ne fournissent pas de média accessible ; la récupération directe de la page a renvoyé HTTP403. | Aucun cliché inspecté, arrêt après 403. |
| [Dorsal généré V145](../../../assets/characters/individual_v145/fr_fte_synth_sniper.png) | Orientation dessus/est, proportions et construction historiques du dessin. | Plusieurs grandes plaques blanches aux épaules et au dos, contrairement au candidat promotionnel sombre ; fusil long clair non attribué au modèle du jeu. | Ne constitue pas une source de costume ou d’arme. |

La formation téléchargée porte le SHA256 `69a1b512379114294e6bed3c571e6912322bdf669aca1704905bac78c22391b0`. L’ancien dorsal porte `6cc0d940b246b1370bcc7cb13c118d9b8f673be7fe6acf4f14767de3933655f2`. Aucun fichier source n’est proposé à la redistribution.

## Manques qui empêchent la reconstruction

1. Une vue du jeu publié de2021 ou une planche finale d’un artiste de production, explicitement attribuée au **Synth Sniper** et montrant le corps complet.
2. Le fusil de ce même modèle, suffisamment net pour identifier crosse, corps, lunette, chargeur, canon, longueur relative et position des mains. Le L33 Pike et le M42A3 ne sont pas des remplaçants autorisés par ces données.
3. Une vue latérale ou trois quarts lisible des épaules, du col, du torse, des flancs, de la ceinture, des jambes et des bottes ; idéalement une vue du dos si un équipement s’y fixe.
4. La concordance des couleurs et des plaques du modèle final avant toute reprise du dorsal généré. La présence d’yeux rouges seule ne prouve pas l’identité.
5. Une comparaison de taille dans la même scène avant d’ajuster le sprite à un humain dans le moteur. Aucune ancre ni largeur trois quarts n’est inventée.

## Accès refusés et limites de récupération

Le média GamePro `https://images.cgames.de/images/gsgp/226/aliens-fireteam-elite-shooter-passage_6150414.jpg` a renvoyé HTTP403 ; aucune relance. La récupération directe de Gamepressure a également renvoyé HTTP403 ; aucun essai via un autre chemin après ce refus.

Deux ouvertures web des pages AVPGalaxy ont échoué avec `Internal Error` **avant** que la mention de leurs anciens HTTP403 soit repérée dans le dossier Incinerator V153. Aucun média n’a été téléchargé depuis ces pages et aucune nouvelle ouverture n’a suivi ce constat. Ce déroulement est consigné pour ne pas présenter cette récupération comme réussie ou comme une absence totale de relance historique.

## Résultat pour l’intégration

[sniper-reference-review.json](sniper-reference-review.json) fournit `entries: []`, `attempts: []`, le catalogue des références, les limites et une cible différée. Le chemin de PNG V159 demandé n’a pas été créé. La recherche n’a changé ni manifeste, ni code de jeu, ni sprite ; les seuls ajouts au dépôt sont les rapports documentaires. Aucun commit n’a été créé par cette sous-tâche. Les paramètres demandés — trois quarts est, caméra 35° non certifiée, miroir désactivé — restent une spécification de future vue, pas une couverture acquise.
