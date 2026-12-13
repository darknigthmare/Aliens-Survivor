# V1.49 — Vues complémentaires et cycles restaurés

Date : 13 décembre 2026. Base du lot : `9b180844ad03e0517fd758d205a43df5994172c9`, branche `codex/v145-individual-sprites`, PR #121. Ce chapitre décrit la branche de travail ; il ne constitue pas une attestation de déploiement sur le site public.

## Résultat et accès

Deux nouvelles vues de trois quarts sont raccordées : **Rogue King, d’Aliens: Rogue**, et **Trilobite, de Prometheus**. Le Trilobite a été corrigé après rejet visuel de son premier candidat. Ces deux identités existaient déjà dans le jeu ; le lot ajoute leurs angles de dessin, sans ajouter deux castes ou modifier leurs statistiques.

Dans l’accueil ou la préparation d’une mission, sélectionner **Vue de mission → Trois quarts**. Le même choix reste accessible dans la pause de Survie et d’Expédition et accompagne la sauvegarde. Les nouvelles vues remplacent le dessin de secours lorsque ces acteurs sont présents. Les contrôles et les règles de simulation restent ceux établis en V1.47.

Le [lot V1.49 de l’atelier](../../prototype/galerie-individuels.html?lot=149) permet de consulter les deux fichiers, leurs points d’appui et leur dessin à plusieurs échelles. Les versions zénithales V1.45 restent accessibles dans les autres lots. Les deux sujets appartiennent déjà aux pools lourds des Archives ; cette passe ne change pas leur éligibilité ni leur fréquence d’apparition.

## Images réellement livrées

| Sujet | Source de contrôle | Vue nouvelle | Décision |
| --- | --- | --- | --- |
| Rogue King | Plusieurs angles de la présentation licenciée Prime 1 PMDHAL-04 | Trois quarts vers l’est | Premier candidat retenu avec réserves |
| Trilobite | Photos NECA et images de film publiées par Wētā FX | Trois quarts vers l’est | Second candidat retenu après correction anatomique |

Les PNG sélectionnés sont les sorties originales d’image_gen, copiées sans retouche de pixels. Le registre passe de **168 à 170 entrées**, de **157 à 159 fichiers distincts**, avec **162 sujets inchangés**. L’inventaire complet sous `assets/` passe de **735 à 737 PNG**. Les lots V1.47–V1.49 fournissent désormais **neuf variantes de trois quarts utilisables** ; ce nombre ne compte pas les anciens obliques limités à l’inspection.

Le [manifeste](../../data/individual-sprites-v149.json) et le [journal de génération](../../data/generation-individual-sprites-v149.json) relient chaque export à son appel réel, ses entrées, ses empreintes et ses réserves. Les nouveaux fichiers rejoignent le registre courant, le rendu des acteurs, la galerie et les constructions web/autonomes. Les anciens manifestes et PNG restent inchangés.

## Reprise des refus et correction visuelle

L’audit des journaux V1.45–V1.48 distingue les refus de service, les images reçues puis rejetées en revue et les vues différées. Les six refus du lot V1.48 portent bien le code `moderation_blocked` ; ils ne sont pas des interruptions techniques à reprendre. Aucune de ces demandes n’a été relancée dans ce lot.

Six autres sujets, déjà présents en zénithal et sans refus correspondant dans les journaux antérieurs, ont été préparés pour leur première vue oblique. Les résultats réels sont :

| Sujet | Appels V1.49 | Résultat pour la vue 3/4 |
| --- | ---: | --- |
| Hammerpede — Prometheus | 1 | Refus du générateur ; aucun PNG |
| Trilobite — Prometheus | 2 | Premier PNG rejeté en revue ; correction reçue et sélectionnée |
| Guerrier rouge — Genocide | 1 | Refus du générateur ; aucun PNG |
| Rogue King — Rogue | 1 | PNG reçu et sélectionné |
| Spitter — Fireteam Elite | 1 | Refus du générateur ; aucun PNG |
| Raven — Colonial Marines | 1 | Refus du générateur ; aucun PNG |

Le total est de **7 appels, 3 images reçues, 4 refus, 2 PNG exportés et 1 candidat rejeté après revue**. La correction du Trilobite porte sur une image effectivement reçue, pas sur une demande bloquée. Les erreurs exactes et identifiants de requête sont conservés dans le journal ; aucune raison particulière n’est déduite de la catégorie non précisée par le service.

Les manques de trois quarts restent explicites. Une vue absente n’entraîne ni fichier fictif ni réemploi d’un dorsal tourné sur lui-même. Les acteurs concernés conservent le secours existant dans cette projection.

## Fidélité des deux candidats

### Rogue King

La référence est le [Rogue Alien Battle Diorama PMDHAL-04 de Prime 1 Studio](https://www.prime1studio.com/dhal-rogue-alien-battle-diorama/PMDHAL-04.html). La revue compare la couronne ramifiée, les longues épines, la plaque frontale bordeaux, les prolongements faciaux, les cornes d’épaule, les quatre membres et la queue segmentée complète. Cette présentation est une sculpture licenciée ; ses photos portent la mention de prototype en attente d’approbation. Elles ne constituent pas une géométrie finale calibrée ni une certification de correspondance aux planches du comic.

Le candidat conserve une pose plutôt frontale tournée à droite, avec des marges haute et basse serrées mais sans silhouette coupée. Certains doigts se superposent au tibia proche. Les reflets sont plus clairs que sur plusieurs photos, dont les éclairages varient. Le dorsal V1.45 a une tête plus générique et une queue plus courte : l’harmonisation anatomique entre vues demeure ouverte.

### Trilobite

Les références comprennent le [modèle licencié NECA](https://store.necaonline.com/blogs/tru-exclusives/coming-soon-prometheus-battle-damaged-engineer-vs-trilobite-2-pack-is-toys-r-us-exclusive) et la [galerie de production de Wētā FX pour Prometheus](https://www.wetafx.co.nz/films/filmography/prometheus). Les photographies permettent de comparer le corps central compact, les grands tentacules bifides et les appendices ventraux, sous plusieurs angles.

Le premier candidat prolongeait trop le dos en membrane triangulaire et en pointe arrière, proche de l’interprétation du dorsal V1.45. Ce candidat est rejeté et n’entre pas dans le registre. La correction réduit le corps central et supprime cette grande pointe. Les grands tentacules, leurs extrémités et les appendices plus fins restent visibles. Le relief de la peau, le recouvrement des racines et les appuis demandent encore une revue artistique plus poussée.

La posture rampante au sol est une adaptation de jeu. Le comportement historique qui invoque des Hammerpedes reste lui aussi une adaptation mécanique ; il ne décrit pas un cycle biologique établi par le film. Les mesures des figurines ne sont pas converties en dimensions officielles de la créature.

## Taille, appuis et directions

| Export | Rayon de jeu | Facteur de largeur | Ancre normalisée | Couverture |
| --- | ---: | ---: | --- | --- |
| Rogue King 3/4 | 17 | 6,0 | [0,555 ; 0,903] | Est dessiné, ouest par miroir |
| Trilobite 3/4 | 17 | 5,9 | [0,48 ; 0,65] | Est dessiné, ouest par miroir |

Les ancrages suivent respectivement la zone entre les deux pieds et la zone d’appui sous la masse centrale. Le moteur conserve le ratio des PNG lors de la compensation de projection. Ces réglages servent la lisibilité et la cohérence avec les rayons de collision ; ils ne mesurent pas une taille canonique en mètres.

Les deux organismes n’ont pas d’accessoire latéralisé identifié qui interdise le miroir. Ce miroir ne remplace pas un ensemble de directions dessinées. L’élévation de 35° est demandée au générateur, sans mesure sur un modèle 3D calibré. Les vues de face/dos, les cycles complets et la synchronisation entre angles restent à produire. Aucun de ces deux exports n’est certifié conforme 1:1.

## Régression d’animation corrigée

L’arrivée des miniatures individuelles V1.45 avait fait passer une pose fixe avant certains cycles zénithaux. Le vrai rendu du Spitter FTE dessinait alors `alert` pendant la préparation de tir, au lieu de `brace`. L’essaim de Facehuggers Romulus restait sur `feel` en mouvement au lieu d’avancer dans son cycle.

La sélection des images donne maintenant priorité à leurs cycles historiques en vue zénithale. La préparation, le relâchement du tir et les quatre poses de déplacement du Spitter redeviennent accessibles ; le Facehugger Romulus retrouve ses poses de déplacement. Les overrides explicites de frames gardent leur priorité et les autres identités ne reçoivent pas l’anatomie de ces deux sujets.

En trois quarts, ces cycles dorsaux ne sont pas réutilisés comme faux angles obliques. Le Spitter n’ayant pas reçu de nouveau PNG, aucun raccordement oblique n’est inventé pour le type générique `spitter`, dont les chemins Survie et Expédition restent distincts du renderer de franchise. La correction n’altère aucune statistique, sauvegarde ou règle de combat.

Les quatre tests de régression portent sur le renderer réellement utilisé : les deux défauts étaient observés avant la correction. Ils vérifient les poses dessinées, l’absence de double corps, l’absence de mutation de l’acteur, le maintien des overrides et le secours lors d’une vue oblique absente.

## Preuves et limites

- [Comparaison des projections dans le rendu Survie](../art/v149/projection-creatures.png).
- [Composition de contrôle avec le rendu Expédition](../art/v149/projection-world.png). Les acteurs y sont placés pour contrôler le dessin ; cette scène ne prouve pas une apparition naturelle dans ce mode.
- [Aperçus de l’atelier](../art/v149/gallery-oblique.png) et [contrôles du module de galerie](../art/v149/gallery-dom-checks.json).
- [Revue artistique croisée](../art/v149/independent-art-review.json) et [audit des journaux antérieurs](../art/v149/inventory-audit.json).
- [Réconciliation des 737 PNG](../../data/art-runtime-reconciliation.v149.json) et [résultats des validations](../art/v149/validation-summary.json).

Les preuves visuelles utilisent le code de rendu du jeu avec Canvas natif. Le navigateur de contrôle ne peut pas atteindre le serveur local dans cet environnement ; aucun contrôle interactif sur navigateur ou téléphone, test d’équilibrage ou résultat de performance sur appareil réel n’est revendiqué. La revue des fichiers, les tests et les constructions ne remplacent pas ce playtest.

Les sources photographiques consultées restent hors du dépôt. Le journal conserve leurs URL et leurs empreintes. Les refus précédents, les autres castes et vues absentes, les animations, le Marine et les décors en profondeur restent des travaux ouverts.

## Résultats finaux de validation locale

- **1 746 tests Node réussis sur 179 fichiers**, zéro échec ou test ignoré.
- **Huit gates Python concernés réussis**, incluant la bible, l’expansion, les cinq lots individuels et l’inventaire complet.
- **Construction web et six pages autonomes réussies** ; les deux PNG conservent leurs octets dans le web et les pages Survie, Expédition et galerie, soit **huit comparaisons d’empreintes**.
- **Quatre sélections dans la galerie contrôlées**, à deux largeurs, avec conservation du sujet et effacement du lien lorsque le filtre est vide.
- Les planches de projection et de galerie ont été relues ; les deux silhouettes sont distinctes et entières dans la composition Expédition.

Les autres commandes historiques du workflow sont suivies sur le commit publié dans la PR. Le [rapport local](../art/v149/validation-summary.json) précise le périmètre et les limites de ces preuves.
