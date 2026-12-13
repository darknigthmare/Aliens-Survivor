# V1.48 — Nouvelles vues et profils des Archives

Date : 13 décembre 2026. Base du lot : `30a2abfb0142010920b55c176a2d86b0f7b5c714`, branche `codex/v145-individual-sprites`, PR #121. Ce chapitre décrit les changements de la branche et leurs limites ; il n’atteste pas un déploiement sur le site public.

## Accéder aux nouvelles vues

Dans l’accueil ou la préparation d’une mission, choisir **Vue de mission → Trois quarts**. Le même réglage reste accessible dans la pause de Survie et d’Expédition. La perspective fait partie de la sauvegarde ; une reprise respecte donc la vue de cette partie. Le contrat de caméra et les commandes inverses établis en V1.47 restent applicables.

Le [lot V1.48 de l’atelier](../../prototype/galerie-individuels.html?lot=148) permet d’inspecter les quatre PNG, leurs appuis et leurs dimensions. Les nouveaux acteurs des Archives sont présents indépendamment de la caméra choisie. Une vue absente utilise le dessin tactique de secours ; changer de vue ne relance aucun tirage d’ennemis.

## Quatre PNG, trois sujets

| Sujet | Zénithale | Trois quarts | Raccordement |
| --- | --- | --- | --- |
| Guardian — Dark Descent | Nouvelle | Nouvelle | Nouveau profil d’humain modifié, réservé aux Archives. Aucun miroir horizontal de l’équipement asymétrique. |
| Chestburster — Dark Descent | Absente, génération refusée | Nouvelle | Nouveau profil de stade larvaire, réservé aux Archives. Petit gabarit et dessin de secours en zénithal. |
| Néomorphe — Alien: Covenant | V1.45 conservée | Nouvelle | Identité et comportement existants ; le PNG oblique remplace le secours dans cette vue. |

Guardian et Chestburster ajoutent deux identités de modèle. Il ne s’agit pas de deux nouvelles castes biologiques : le premier est un humanoïde modifié et le second une variante d’un stade larvaire. Le Néomorphe conserve son identité existante. Les angles n’ajoutent aucun ennemi au catalogue.

Le total des PNG contrôlés passe de **731 à 735**. L’atelier réunit **168 entrées, 157 fichiers distincts et 162 sujets**. Les trois nouvelles vues obliques portent à **sept** le nombre de variantes de trois quarts utilisables ajoutées en V1.47–V1.48. Les anciens dessins obliques limités à l’inspection ne sont pas inclus dans ce chiffre.

Les quatre PNG sont les sorties originales d’image_gen, copiées sans retouche de pixels. Ils restent des **candidats avec réserves**, sans certification de conformité 1:1, d’angle photographique exact ou de cycle d’animation complet.

## Identités et références

Le Guardian s’appuie sur les vues du [modèle de Tamás Kerti pour Dark Descent](https://tomycurti.artstation.com/projects/PXvWG8) : humanoïde chauve, respiration assistée, fenêtre thoracique ronde, réservoirs cyan, pantalon et hache. Son identité reste séparée des autres adversaires nommés Guardian dans la franchise. Son harnais asymétrique interdit de retourner artificiellement la pose oblique.

Le Chestburster suit le [modèle Dark Descent du même créateur](https://tomycurti.artstation.com/projects/zPLvr6), avec un corps serpentin segmenté, un crâne lisse allongé, des bourgeons latéraux et une longue queue. Sa posture au sol adapte des présentations suspendues. Le créateur précise que ces images sont des rendus de présentation et que ses animations de test ne sont pas celles du jeu. Les proportions sont adaptées à la lisibilité d’un jeu de stratégie ; elles ne fournissent pas une échelle métrique officielle.

Le Néomorphe utilise plusieurs vues de la [figurine licenciée NECA d’Alien: Covenant](https://store.necaonline.com/blogs/news/massive-photo-gallery-alien-covenant-products-revealed-1). La queue, les membres, les prolongements crâniens et le dos ont été comparés sur les photographies inspectées. Une figurine reste une référence dérivée ; ce lot ne la présente pas comme un modèle de tournage. L’ancien dorsal V1.45 est préservé et garde ses propres limites anatomiques.

Le [Titan de Kerti](https://tomycurti.artstation.com/projects/BXPZEz) a été documenté comme un individu boss avec deux bras massifs, de très petits membres postérieurs, un manteau crânien étendu et une queue segmentée. Il n’est assimilé ni à une Reine, ni à un Ultramorph, ni à ses concepts préliminaires. Son profil préparé reste désactivé, faute d’export reçu.

Les photos consultées restent hors du dépôt. Le journal conserve leurs URL, empreintes, états d’inspection et prompts exacts. Aucun identifiant local nouveau ne devient automatiquement un alias de l’index Alien Base.

## Appuis, échelle et directions

| Export | Rayon de jeu | Facteur de largeur | Ancre normalisée | Direction |
| --- | ---: | ---: | --- | --- |
| Guardian zénithal | 11 | 3,4 | [0,75 ; 0,47] | Orientation au sol autorisée |
| Guardian trois quarts | 11 | 4,2 | [0,497 ; 0,93] | Est dessiné ; miroir interdit |
| Néomorphe trois quarts | 10 | 5,8 | [0,439 ; 0,897] | Est dessiné ; miroir ouest autorisé |
| Chestburster trois quarts | 6 | 6,0 | [0,59 ; 0,82] | Est dessiné ; miroir ouest autorisé |

Le moteur conserve le ratio du PNG en compensant la projection verticale du sol. Le point d’appui du Guardian suit ses bottes ; celui du Chestburster suit la masse ventrale. Les facteurs ne sont pas des dimensions officielles : ils règlent la lisibilité autour des rayons de collision du jeu. Le Chestburster conserve une silhouette nettement plus petite que les adultes.

Quand le Guardian regarde vers l’ouest en trois quarts, le moteur affiche le secours tactique au lieu de renverser sa hache et son harnais. Les directions de face, de dos et les cycles d’action restent à dessiner. Le « 35° » est le contrat de projection demandé ; il n’a pas été mesuré sur un modèle 3D calibré. Le dorsal du Guardian est une reconstruction en vue haute, avec une profondeur du torse encore imparfaite.

La revue Canvas confirme une transparence exploitable sur fond clair et sombre. Certains aperçus bruts exposent les couleurs conservées dans des pixels d’alpha nul ; elles ne produisent pas de fond visible dans le moteur. Le maximum alpha254 du Guardian oblique ne justifie pas une retouche automatique.

## Comportements dans les Archives

Les deux profils actifs apparaissent dans **Archives · simulation** à partir de **300 secondes**, au sein d’une petite portion du tirage existant. Ils partagent l’intervalle de probabilité sans ajouter de tirage aléatoire. Ils ne sont pas ajoutés aux survies de film ni aux rencontres naturelles de Hadley.

| Profil actif | Archétype réutilisé | PV | Rayon | Vitesse | Dégâts de contact | XP |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Guardian | Brute | 84 | 11 | 55 | 14 | 7 |
| Chestburster DD | Nuée | 10 | 6 | 110 | 3 | 1 |

Ces valeurs sont **ADAPTED_GAMEPLAY**. Elles ne prétendent pas reproduire les statistiques ou les séquences du jeu Dark Descent. Le Guardian utilise le contact de mêlée existant et ne laisse pas de sang acide. Le Chestburster utilise le petit poursuivant rapide ; sa mort laisse l’acide du système xénomorphe existant. Aucune éclosion, métamorphose ou animation d’attaque complète n’a été ajoutée dans cette passe.

Les exports minimaux sont définis par profil. Le Guardian exige ses deux vues ; le Chestburster exige seulement son vrai trois-quarts et déclare explicitement son dorsal absent. `art_ready` signifie ici que ce minimum utilisable est présent, sans valider toutes les vues ou la fidélité artistique. La caméra ne participe pas aux règles d’apparition.

Le Titan garde `art_ready:false` et aucun export disponible. La branche prépare son identité de boss et ses garde-fous de sauvegarde, mais le chef des Archives à cinq minutes reste l’élite générique historique. Les sauvegardes refusent un Titan injecté, un profil des Archives placé dans une autre mission et des indicateurs de boss incohérents.

## Vues non livrées

| Cible | Vue | Résultat |
| --- | --- | --- |
| Drone — Dark Descent | Trois quarts | Refus de génération, aucun PNG |
| Runner — Dark Descent | Trois quarts | Refus de génération, aucun PNG |
| Guerrier — Alien Resurrection | Trois quarts | Refus de génération, aucun PNG |
| Titan — Dark Descent | Trois quarts | Refus de génération, aucun PNG |
| Reine — Dark Descent | Trois quarts | Refus de génération, aucun PNG |
| Chestburster — Dark Descent | Zénithale | Refus de génération, aucun PNG |
| Titan et Reine — Dark Descent | Zénithale | Deux vues différées après le refus du même sujet |

Le journal totalise **10 appels réellement effectués, 4 images reçues et sélectionnées, 6 refus et 2 vues différées**. Aucun fichier manquant n’est remplacé par un lien fictif. Aucun appel refusé n’a été relancé ou envoyé à un autre fournisseur. Les raisons détaillées et identifiants de requête restent dans le journal ; aucune cause anatomique supposée n’est affirmée.

Les manquants historiques, les autres obliques, les vues du Marine et les décors en profondeur restent ouverts. Cette livraison n’achève pas le bestiaire ni la conversion artistique intégrale du jeu en trois quarts.

## Preuves et validation

- [Manifeste des quatre PNG](../../data/individual-sprites-v148.json), [journal des générations](../../data/generation-individual-sprites-v148.json) et [réconciliation de l’inventaire](../../data/art-runtime-reconciliation.v148.json).
- [Profils et règles d’apparition](../../data/content-named-profiles.v148.json), synchronisés avec le module de jeu.
- [Comparaison des projections dans le rendu Survie](../art/v148/projection-creatures.png), y compris le secours zénithal du Chestburster.
- [Composition de contrôle dans le rendu Expédition](../art/v148/projection-world.png). Les trois modèles y sont placés pour contrôler le dessin ; cette scène ne prouve pas une apparition naturelle dans ce mode.
- [Aperçus de l’atelier](../art/v148/gallery-oblique.png) et [huit contrôles du module galerie](../art/v148/gallery-dom-checks.json), sur interfaces DOM de test et Canvas natif.
- [Revue artistique indépendante](../art/v148/independent-art-review.json) et [rapport de validation locale](../art/v148/validation-summary.json).

Les tests ciblés couvrent les attaques et morts des deux nouveaux profils, la sauvegarde, le refus des états incohérents, les contacts identiques après changement de vue, le choix du bon fichier, les pivots, le miroir et le secours asymétrique. Les registres historiques et leurs empreintes sont préservés.

Le navigateur de contrôle ne peut pas atteindre le serveur local. Les preuves utilisent donc le moteur Canvas du jeu et les tests automatiques ; elles ne constituent pas une validation interactive sur navigateur ou téléphone, un playtest d’équilibrage ou une mesure de performance sur appareil réel. Les résultats complets de la suite et des constructions sont consignés dans le rapport de validation ; les contrôles GitHub sont suivis sur le commit publié.

## Résultats finaux de validation locale

- **1 739 tests Node réussis sur 177 fichiers**, zéro échec, annulation ou test ignoré.
- **76 commandes de validation du workflow réussies**, couvrant 81 scripts Python distincts avec les huit validateurs appelés par le contrôle V1.21. Les quatre modes V77 portent le total à 84 invocations.
- **Construction web et six pages autonomes réussies**.
- **16 comparaisons d’empreintes réussies** : les quatre nouveaux PNG sont identiques octet pour octet dans le build web et les pages Survie, Expédition et galerie individuelle.
- **Huit sélections de galerie contrôlées**, à deux largeurs, avec conservation du sujet, absence de faux export et transparence réelle.
- Les trois preuves Canvas finales ont été relues. Aucun contrôle interactif sur navigateur ou téléphone n’est revendiqué.

[Journal des contrôles Python](../art/v148/python-validation.json) · [Constructions et identité des PNG](../art/v148/build-validation.json).
