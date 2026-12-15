# V1.62 — PNJ en trois quarts et synthétique original

## Résultat et accès

Cinq nouveaux PNG complètent trois personnages originaux déjà présents : le synthétique de combat Weyland-Yutani, le technicien de poste et le médecin accompagnant. Le synthétique reçoit une vue est ; les deux PNJ possèdent maintenant des vues est et ouest dessinées séparément. Les corps suivent la profondeur des acteurs et les indications de rôle ou de santé restent lisibles au-dessus des silhouettes.

Choisir **Vue de mission → Trois quarts**, puis ouvrir l’[atelier V162](../../prototype/galerie-individuels.html?lot=162). **Retrouver en jeu** conserve les destinations et conditions existantes. Les trois sujets appartiennent notamment à **Archives · simulation** (`mission_salvage`). Le synthétique reste dans son groupe d’apparition existant, disponible à partir de 45 secondes ; le médecin et le poste sont déterminés par le tirage de la mission. La graine 5 utilisée pour les scènes de contrôle place réellement le médecin en `(976, 304)` et le technicien en `(848, 528)`.

Le lot prolonge la V161 publiée au commit `737d9081276a389dc6bc49d575c38b01e3e4c529`, dans la même [PR #121](https://github.com/darknigthmare/Aliens-Survivor/pull/121). Il ajoute des vues à des identités existantes. Les règles de soins, de réparation, de combat, les positions de mission, les collisions, les tirages et le format des sauvegardes restent ceux de la simulation.

## Images et références de conception

| Sujet | Vue est | Vue ouest | Référence de conception |
| --- | --- | --- | --- |
| Synthétique de combat W-Y original | [PNG](../../assets/characters/individual_v162/fr_wy_combat_synth__three_quarter_east.png) | Absente après refus de correction ; secours conservé | [Dorsal V145](../../assets/characters/individual_v145/fr_wy_combat_synth.png) |
| Technicien de poste | [PNG](../../assets/characters/individual_v162/pnj_technicien_poste__three_quarter_east.png) | [PNG](../../assets/characters/individual_v162/pnj_technicien_poste__three_quarter_west.png) | [Dorsal V145](../../assets/characters/individual_v145/pnj_technicien_poste.png) |
| Médecin accompagnant | [PNG](../../assets/characters/individual_v162/pnj_medecin_colonie__three_quarter_east.png) | [PNG](../../assets/characters/individual_v162/pnj_medecin_colonie__three_quarter_west.png) | [Dorsal V145](../../assets/characters/individual_v145/pnj_medecin_colonie.png) |

Ces trois identités sont des créations **ORI du projet**. Le [dossier V145](../art/V145_FACTION_NPC_PROMPTS.md), les trois PNG dorsaux et les registres de contenu constituent leurs références. Les parties du visage et des vêtements auparavant invisibles sont des reconstructions originales. Aucune ressemblance avec un acteur, dimension de film ou identité canonique nouvelle n’est revendiquée.

L’agent colonial V160 sert de référence de caméra, de lumière et de peinture pour l’est. Le soldat de l’Auriga V159 sert uniquement à ces mêmes aspects pour l’ouest. Cette dernière référence conserve son attribution **F97** et le marqueur `cameraOnly`; sa casquette, ses zips rouges, son uniforme et son fusil ne sont pas des références de costume pour les sujets ORI.

Le synthétique garde sa tête pâle chauve, ses détails artificiels de cou, l’uniforme anthracite, les bandes jaunes d’épaule, le harnais, le dos segmenté et le fusil compact sombre. Le technicien conserve sa combinaison bleu-gris, sa sangle moutarde et le contrôleur jaune à petit écran vert. Le médecin garde la veste courte claire, le col vert-bleu, les gants, la sacoche olive et le paquet médical plié ; ce paquet reste un objet en tissu, sans écran ni boutons.

## Corrections et sorties réellement retenues

Le [journal de génération](../../data/generation-individual-sprites-v162.json) consigne **neuf appels réels : huit images retournées et un refus**. Cinq images sont retenues, trois sorties sont écartées après inspection. Les PNG sélectionnés sont copiés avec leurs octets et leur transparence d’origine, sans recadrage, redimensionnement, recoloration ou miroir après génération.

Les trois premières vues est ont été conservées. Les trois premiers essais ouest avaient chacun un défaut de latéralité : main de gâchette inversée pour le synthétique, poche à outils sur la mauvaise hanche pour le technicien, croix sur le mauvais bras pour le médecin. Une correction ciblée a été demandée pour chacun. Le technicien et le médecin corrigés sont retenus ; les objets du côté éloigné peuvent être cachés normalement par le corps.

La correction du synthétique ouest a été refusée par le générateur. Aucune tentative ultérieure de ce sujet n’a été effectuée. Sa vue est, obtenue auparavant, reste conservée ; la vue ouest incorrecte reste exclue du catalogue et du dossier des ressources utilisées. Cette absence est reliée au résultat réel dans le manifeste, sans miroir de remplacement.

La [revue des sources](../art/v162/source-screening-and-visual-review.md), la [revue indépendante des vues est](../art/v162/independent-output-review.md), la [revue des premiers ouest](../art/v162/west-initial-review.md) et la [revue des ouest corrigés](../art/v162/west-final-review.md) distinguent les constats et les réserves. Les images restent `GENERATED_REVIEW_PENDING`, sans approbation artistique finale.

## Échelle et appuis

Les cinq canevas mesurent **1 199 × 1 312 pixels**. Leur largeur de dessin dépend de la hauteur utile mesurée dans l’alpha, afin qu’un fusil ou une sacoche plus large ne change pas la stature affichée. La référence commune est la hauteur utile de l’agent colonial V160 : environ **62,93 pixels de jeu**. Cette valeur est une harmonisation d’affichage, pas une mesure canonique en mètres.

Chaque vue possède sa propre ancre : le milieu de deux points de contact des semelles. Les points sont estimés visuellement avec une incertitude d’environ 15 pixels source et sont contrôlés sur l’alpha utile. Les vues ouest corrigées sont remesurées, au lieu de reprendre les ancres de leurs essais rejetés.

| Vue | Contact 1, pixels source | Contact 2 | Ancre normalisée approximative | Largeur affichée approximative |
| --- | --- | --- | --- | ---: |
| Synthétique est | `(290, 1261)` | `(745, 1156)` | `(0,43161 ; 0,92111)` | 61,19 px |
| Technicien est | `(396, 1260)` | `(708, 1118)` | `(0,46038 ; 0,90625)` | 60,85 px |
| Technicien ouest | `(465, 1136)` | `(747, 1281)` | `(0,50542 ; 0,92111)` | 59,46 px |
| Médecin est | `(414, 1260)` | `(742, 1170)` | `(0,48207 ; 0,92607)` | 60,46 px |
| Médecin ouest | `(433, 1175)` | `(736, 1261)` | `(0,48749 ; 0,92835)` | 61,09 px |

Le [manifeste](../../data/individual-sprites-v162.json) conserve les valeurs non arrondies, les empreintes, les bornes d’alpha et les liens entre tentatives. Le synthétique utilise toujours le rayon 11 de sa définition de simulation ; son facteur de largeur produit la même hauteur utile que les deux PNJ.

## Directions, profondeur et indications

La sélection des flancs ouest, déjà utilisée pour l’Auriga, accepte maintenant les PNJ qui déclarent explicitement une direction dessinée. Seule une entrée de même sujet et de même catégorie, marquée comme flanc ouest non miroir, est admissible. L’est reste la vue par défaut ; le changement de cap sélectionne l’ouest réellement livré. Les caps nord et sud conservent la convention antérieure à la limite des deux côtés.

Les corps des PNJ restent dans la file de profondeur des acteurs. Le cercle d’interaction se dessine au sol, avant le corps. Le libellé et, pour un accompagnant actif, la jauge de santé sont dessinés ensuite, au-dessus de la silhouette mesurée. Ils compensent l’écrasement vertical du sol en trois quarts et conservent une taille lisible. Le poste garde ses indications d’atelier, d’utilisations disponibles et de fermeture.

Lorsqu’une vue est absente, encore en chargement, en erreur ou possède des métadonnées de géométrie invalides, le rendu de secours reste disponible. C’est notamment le cas du synthétique regardant vers l’ouest. Les vues dorsales continuent à utiliser les images et le rendu historiques. Le code de présentation n’ajoute aucun champ aux sauvegardes et ne modifie aucun tirage de mission.

## Inventaire après ce lot

| Mesure | Après V162 |
| --- | ---: |
| Entrées du catalogue individuel | 222 |
| PNG distincts du catalogue | 209 |
| Sujets distincts | 170 |
| PNG de toutes les ressources | 787 |
| Nouveaux PNG dans ce lot | 5 |
| Vues prévues / retenues | 6 / 5 |
| Identités d’ennemis couvertes par une vue individuelle trois quarts | 36 / 94 |
| Identités d’ennemis encore sans cette vue dans ce catalogue | 58 |
| Nouveaux cycles complets / assets certifiés 1:1 | 0 / 0 |

Le compteur ennemi progresse grâce au synthétique original déjà présent dans le roster. Il n’y a aucune nouvelle caste. Les deux vues supplémentaires des PNJ ne créent pas de nouveaux sujets. Les rendus historiques de Runner, Protomorphe et Isolation restent distincts de ce compteur individuel, comme documenté en V160.

## Vérifications et preuves

Le [bilan de validation](../art/v162/validation-summary.json) rapproche les rapports et leurs empreintes avec les sources livrées :

- [Suite Node complète](../art/v162/node-validation.json) : **1 896 tests réussis dans 214 fichiers**, sans échec, annulation ou test ignoré. L’empreinte des modules est identique avant et après l’exécution.
- [Validations Python](../art/v162/python-validation.json) : **29 contrôles réussis**, couvrant la bible, l’expansion, les manifestes V145 à V162, l’inventaire intégral, les deux lots de PNJ et les six validateurs du terrain V144.
- [Galerie à deux largeurs](../art/v162/gallery-dom-checks.json) : **10 sélections**, à 620 et 350 pixels, trois allers-retours entre dorsal et trois quarts, liens existants et sélection des flancs conservés.
- [Construction web et autonome](../art/v162/build-validation.json) : **six pages autonomes**, 20 comparaisons d’empreintes des nouveaux PNG et huit contrôles des modules exportés.
- [Navigation empaquetée](../art/v162/navigation-bundled.json) : **259 destinations vérifiées**, dont les 254 historiques et cinq liens supplémentaires hérités des sujets existants, avec la projection conservée.
- [Rendu natif des PNJ](../art/v162/npc-runtime-review.json) : **trois scènes préparées**, cinq PNG décodés et **20 comparaisons de pixels strictement identiques** à la V161 sur les vues dorsales et les chemins de secours contrôlés.
- [Audit courant](../art/v162/runtime-audit-current.json) et [réconciliation](../../data/art-runtime-reconciliation.v162.json) : catalogue, 787 PNG de ressources, choix historiques, routes et couverture du roster.

Les planches montrent [l’attente des deux PNJ](../art/v162/npc-salvage-waiting.png), [les acteurs de part et d’autre des corps](../art/v162/npc-salvage-depth.png) et [les flancs ouest avec santé critique et atelier fermé](../art/v162/npc-salvage-west.png). La [revue de présentation](../art/v162/presentation-review.json) consigne l’inspection visuelle des preuves.

Le [script de reproduction](../../scripts/render_npc_v162.mjs) utilise la véritable création de mission, ses tuiles, accessoires et positions PNJ. Les états de contrôle, le joueur et les quatre acteurs encadrant les PNJ sont mis en place explicitement, sans tick de simulation. Le passage réel de terrain, corps et annotations est exécuté sur Canvas natif ; le HUD et les effets périphériques sont inertes dans ce banc. Les états sauvegardés avant et après le rendu restent identiques. Les comparaisons historiques concernent les modules et chemins déclarés, pas une comparaison intégrale des deux applications.

Les **86 empreintes historiques** restent identiques. La CI prépare toujours Python 3.12 et Pillow avant les validations d’images ; V162 et son audit passent au début du workflow, et le validateur historique V161 reste exécuté. Le résultat d’une future exécution distante est à lire sur la PR, séparément de ces preuves locales.

## Limites artistiques et de validation

Les poses restent statiques. Les directions intermédiaires, cycles de marche, gestes de soins, manipulation du contrôleur et animations de tir restent à produire. La caméra de 35° est une consigne visuelle, sans calibration de modèle 3D. La sangle du médecin est cohérente entre les deux flancs, mais l’attache précise de sa sacoche largement cachée ne peut pas être certifiée depuis la seule image ouest.

Les marges hautes et basses sont inférieures aux 8 % demandés. Aucun pixel d’alpha au moins 32 ne touche le bord ; quelques pixels d’alpha 1 sont conservés dans les PNG. Les mesures d’alpha, les appuis et les tests logiciels ne constituent pas une certification artistique 1:1.

Les scènes Canvas et les contrôles DOM préparés ne sont ni un essai dans un navigateur, ni une partie humaine ou un test sur téléphone. La PR demeure un brouillon ; une publication dans sa branche ne constitue pas un déploiement du site public.
