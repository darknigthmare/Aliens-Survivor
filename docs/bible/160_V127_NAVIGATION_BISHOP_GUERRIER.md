# 160 — v1.27 : accès de la horde, Bishop et dépouilles du Guerrier

**Date :** 10 décembre 2026. **Base :** `63aa706` (v1.26). Cette livraison avance les points ouverts de [la roadmap](05_ROADMAP.md) ; elle ne clôt ni les playtests humains ni la fidélité artistique 1:1.

| Ticket | Livraison vérifiable | État après ce lot |
| --- | --- | --- |
| BL-COH-42 | Bishop : terminer une Opération sans PV perdus à l'acide ; statistiques et migration | Implémenté, testé |
| BL-COH-47 | Passages des nouveaux secteurs accessibles aux contacts de rayon 17 ; anciennes grilles préservées | Implémenté, testé sur 7 000 seeds |
| BL-COH-32 | Ordres de survie et repli propres à la horde ; cartes au clavier, tactile et manette | Interface testée ; calibrage humain ouvert |
| BL-COH-46 | Sept corrections documentaires des Dossiers | Partiel ; références primaires et revue des 243 fiches ouvertes |
| `warrior_remains` (registre v1.22) | Trois masters et trois PNG indépendants, chute et dépouille intégrées | INTEGRATED ; approbation artistique ouverte |

## Bishop et sauvegardes

Les deux Opérations éligibles sont la Chambre de la Reine et la Route de la Betty. `operationStats` compte les PV effectivement perdus dans les flaques et sur les projectiles acides. Une immunité sans perte de PV ne pénalise pas ; un soin ne remet pas le compteur à zéro. Seule une victoire avec historique complet et zéro dégât débloque Bishop. L'ancienne condition provisoire « vingt minutes avec le détecteur » est retirée.

Une sauvegarde d'Opération antérieure reste jouable, mais reçoit `tracked: false` : son historique inconnu ne prouve pas une partie sans acide. Il faut relancer une Opération pour ce succès. Les profils ayant déjà Bishop le conservent. Le format général de sauvegarde v5 et les identifiants existants sont conservés.

## Navigation des grandes créatures

Les nouvelles parties créent un secteur `revision: 2` : les connecteurs étroits sont élargis et cinq ouvertures de film décalées hors des piles de fret. Le graphe validé utilise les mêmes tests de collision aux centres de cases que le moteur pour un rayon de 17 px. Une élite peut poursuivre dans l'ancienne poche de confinement d'Auriga.

Les secteurs sans révision explicite gardent les catalogues historiques de Hadley ou de leur film. Les tests comparent leurs grilles par SHA-256 et vérifient la reprise. Une révision inconnue est refusée. Les nouvelles seeds peuvent tirer d'autres combinaisons : les nouvelles cartes et les anciennes sauvegardes ne sont donc pas supposées identiques.

Sur 1 000 seeds par plan (Hadley + six films), aucun repli sur la carte fixe et aucun îlot de navigation des grands contacts n'a été observé. Moyennes/maxima d'essais : Hadley 3,189/18 ; Nostromo 3,408/21 ; Fiorina 4,603/29 ; Auriga 4,822/32 ; LV-223 5,828/43 ; Origae-6 4,049/31 ; Renaissance 12,227/103. Budget borné à 256 essais pour la révision 2, 64 pour l'historique. Ces résultats ne reconstituent pas les plans de tournage : les agencements restent ORI.

## Expédition de survie

Le HUD affiche le temps à tenir puis le repli vers la plateforme, avec le premier passage à emprunter depuis un autre secteur. La carte et le journal utilisent cette destination par défaut ; les relevés d'Exploration libre ne sont plus proposés comme objectifs ni comme interactions de horde. L'Exploration libre garde ses relevés et ses règles.

Le bouton de tir tactile est retiré dans la horde, dont le tir à pied est automatique. À la montée de niveau : 1–3, flèches puis Entrée, clic/toucher, ou croix directionnelle puis A/Croix. Le focus reste sur les cartes ; le cache inclut niveau et rangs, même quand deux tirages se ressemblent. La fenêtre s'adapte au mobile portrait et paysage. Aucun champ de sauvegarde d'expédition supplémentaire.

## Visuels et Dossiers

Les [trois poses du Guerrier](../art/WARRIOR_DEATH_V127.md) conservent le style du sprite existant et apparaissent sous les acteurs, sans modifier collisions, acide ni récompenses. Corps plafonnés à 24, durée 7 s, pause et reprise déterministes, effets réduits pris en compte. [Capture au zoom du jeu](../art/warrior-death-in-game-v127.png). Une seule vue oblique et son miroir sont disponibles ; les proportions entre poses et le faible résidu alpha demandent encore une revue artistique. **Aucune certification 1:1 n'est accordée.** Runner, Big Chap, Protomorph et Stompy restent manquants ; leurs blocages antérieurs n'ont pas été contournés.

Les [corrections de Dossiers](../../data/dossier-review.v127.json) séparent le lieu Auriga/Betty F97 de la horde F86, classent Archives comme simulation ORI, nomment Fireteam Elite, rendent visibles les attributions incertaines et distinguent comportements inventés et sujets des œuvres. Toutes les fiches restent `review: à revoir`, `visualReview: not_assessed`.

## Vérifications réellement effectuées

- `node --test-isolation=none --test prototype/*.test.mjs` : **387 tests réussis, zéro échec** (Node 24.22.3). Comprend 7 000 générations de secteurs, migrations, déterminisme et quatre tests des dépouilles.
- Validateurs bible, expansion, prototype v1.21–1.26, inventaire artistique (573 PNG) et nouveau `validate_warrior_remains_v127.py` : PASS. Ces validations ne certifient pas les références artistiques.
- Chromium 156 sans écran : clavier 1440 × 900, tactile 390 × 844 et manette standard simulée 844 × 390. Choix de carte sauvegardé, journal et carte de repli, absence de débordement des offres, aucune erreur JavaScript/HTTP. Reproduction : `node scripts/test_horde_interface.cjs <origine> <chromium>`.
- Trois poses dessinées à l'échelle de jeu dans une partie Extraction restaurée en pause : `node scripts/check_warrior_render.cjs <origine> <chromium>` ; inspection de la capture, aucune erreur JavaScript/HTTP.

- Build web et quatre HTML autonomes reconstruits. Accueil, plein écran, pause/reprise et expédition Hadley : PASS aux trois formats sur le serveur local. Le test d'ouverture directe des HTML autonomes n'a pas pu démarrer : Chromium géré refuse les URL `file://` (`ERR_BLOCKED_BY_ADMINISTRATOR`). La génération des fichiers est validée, leur exécution hors ligne dans ce navigateur reste non évaluée.

Les parcours automatisés ne sont pas des parties humaines. Les tickets 24/31/33/43 (ressenti et difficulté), 27 (machine de référence), 44 (squelettes de cartes propres aux films), 45 (SFX validés), la revue complète 46 et les vues/animations artistiques restent ouverts.
