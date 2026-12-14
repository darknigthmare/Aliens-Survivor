# V159 — Galerie et navigation des vues de l’Auriga

**Résultat : PASS pour les contrôles DOM/VM et Canvas natif décrits ci-dessous.** Deux nouveaux PNG sont inspectables ; le catalogue contient **211 entrées, 198 fichiers distincts et 168 sujets**. Les images et les scripts historiques V158 n’ont pas été modifiés par ces contrôles.

## Méthode et périmètre

[check_projection_gallery_v159.mjs](../../../scripts/check_projection_gallery_v159.mjs) exécute le vrai module de galerie avec une interface DOM minimale et le Canvas natif. Il charge les PNG locaux, vérifie leurs SHA256 et exerce les contrôles. Il lit le HTML source de la galerie ; il ne nécessite pas de paquet autonome.

[check_bundled_navigation_v159.mjs](../../../scripts/check_bundled_navigation_v159.mjs), lancé avec `node --experimental-vm-modules`, lit les ancres et l’import map du véritable HTML autonome V159. Il exécute le module de navigation embarqué dans `vm.SourceTextModule`, résout chaque lien vers les six pages construites et contrôle les ancres du build web. Les chemins sont fournis par `--build-dir` et `--web-dir`.

Ces preuves **ne valident pas un navigateur**, son CSS, les interactions tactiles, les requêtes HTTP ou une partie jouée. Aucun profil utilisateur réel n’a été lu ou modifié.

## Galerie : deux fichiers aux deux largeurs

Les [planches à 620 px](gallery-oblique.png) et [à 350 px](gallery-oblique-narrow.png) ont été inspectées visuellement après l’exécution du script. Le corps, les pieds et l’équipement restent dans la zone de prévisualisation aux deux largeurs. Le dessin dorsal regarde vers l’est ; le personnage en trois quarts regarde vers l’ouest. Les limites du costume et de la pose générée restent celles du manifeste : cette inspection ne constitue pas une approbation artistique 1:1.

Le zoom demandé est ×6 ; la galerie applique son propre calcul de place disponible et d’ancrage :

| Entrée | Largeur du Canvas | Zoom effectif | Orientation affichée |
| --- | ---: | --- | --- |
| `fr_f97_auriga_soldier__topdown_v159` | 620 px | ×6 | 0° |
| `fr_f97_auriga_soldier__three_quarter_west` | 620 px | ×5.17 | Pose dessinée · ouest |
| `fr_f97_auriga_soldier__topdown_v159` | 350 px | ×6 | 0° |
| `fr_f97_auriga_soldier__three_quarter_west` | 350 px | ×3.94 | Pose dessinée · ouest |

La vue ouest garde `projectionDefault: false`. Sa sélection explicite survit au passage à tous les lots, à toutes les vues, au filtre ennemi et au filtre trois quarts. Son lien ouvre toujours son propre PNG. En parallèle, la vue trois quarts générique du sujet reste la pose **est V158**, et la sélection runtime avec un cap ouest résout la pose **ouest V159**.

Le parcours **dessus V159 → trois quarts est → dessus** revient à la tenue V159. Le dorsal V145 demeure explicitement sélectionnable dans son lot, son hash reste identique et son avis de vue historique est affiché. Supprimer le filtre de lot ne remplace pas cette sélection volontaire. Un filtre sans résultat supprime l’ancien lien d’image.

## Navigation : destinations et accès conservés

Le [rapport de navigation](navigation-bundled.json) mesure **249 destinations**, dont les **247 historiques** exactement identiques à celles du [rapport V158](../v158/navigation-bundled.json), avec les mêmes identifiants, fichiers et paramètres de caméra. Les deux destinations ajoutées correspondent aux deux nouvelles vues de l’Auriga et ouvrent les Archives avec `vue=topdown` ou `vue=three-quarter`.

Le code de navigation embarqué possède aussi le même SHA256 que celui contrôlé en V158. Les quatre entrées de l’Auriga — dorsal V145, est V158, dorsal V159 et ouest V159 — déclarent la même rencontre aléatoire **dès 300 secondes**, sans garantie d’apparition au lancement.

| Profil synthétique de contrôle | Résultat pour les quatre vues |
| --- | --- |
| Aucune victoire | Archives verrouillées ; `href` absent et clic empêché |
| Une victoire dans F86 | Archives verrouillées ; `href` absent et clic empêché |
| Victoires dans F86 et F79 | Archives ouvertes ; caméra de l’entrée conservée |
| Ancienne permission `mode:archives` | Archives ouvertes ; permission historique conservée |

Le profil reste identique après chaque série. La nouvelle direction ne change ni les conditions d’accès ni le moment d’éligibilité de cette identité.

## Empreintes des preuves inspectées

| Fichier | SHA256 |
| --- | --- |
| [gallery-oblique.png](gallery-oblique.png) | `ddc4650a292cfc2eb141e63757071aff3306e3a9effabd8cac6e4f416b318b1e` |
| [gallery-oblique-narrow.png](gallery-oblique-narrow.png) | `b8b881ef84db84348eb724505004ec252c5457bc7e8a6f69765d7568ff8420be` |
| [gallery-dom-checks.json](gallery-dom-checks.json) | `f0a16b80ec69157abe837948d5f5721ba8b7aa2b1e4bc7bcee9db6485e817106` |
| [navigation-bundled.json](navigation-bundled.json) | `6fa22c57fe836ae95ef44a098c7581fcb464530a6222b1f274f2bed389276ae4` |

Les résultats détaillés de galerie sont dans [gallery-dom-checks.json](gallery-dom-checks.json). Les scripts ont tous deux terminé avec un code de sortie 0 ; la seule alerte émise est l’avertissement standard de Node sur `vm.SourceTextModule` expérimental.
