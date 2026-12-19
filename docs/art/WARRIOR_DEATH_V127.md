# Guerrier d’Aliens — chute et dépouille v1.27

Trois images indépendantes **fall**, **collapse**, **grounded** remplacent la disparition immédiate du Guerrier de 1986. Les [masters](../../masters/warrior_remains/v127) sont conservés sans retouche ; les [exports RGBA](../../assets/enemies/xeno_warrior/aliens_1986/remains) font 640 × 512 px. Le [manifeste](../../data/warrior-death-art.v127.json) conserve empreintes, pivots, dimensions, provenance et limites.

## Production et référence

Le dessin existant `prowl_a/east_000.png` sert de référence de style à la première édition par `image_gen`. Chaque pose suivante dérive de la précédente. Le crâne côtelé, les tubes dorsaux, la cage thoracique et la queue segmentée restent lisibles. Ces trois générations ont réussi le 10 décembre 2026 ; les quatre autres créatures bloquées lors du lot v1.22 n’ont pas été régénérées.

La référence documentaire demeure [la fiche multivue du Guerrier](../../data/franchise/references/aliens-1986-warrior-multiview-v110.json), notamment les archives de l’atelier de Stan Winston. La chute et sa cadence sont une **interprétation de gameplay originale**. Aucune nouvelle comparaison image par image du film n’a été effectuée. La génération n’est pas une preuve de conformité.

## Intégration

`warrior.mjs` charge les trois poses et les dessine au sol, sous les acteurs. La dépouille ne reçoit aucune collision et ne modifie ni l’acide, ni l’XP, ni les éliminations. Le moteur conserve au plus 24 corps pendant 420 ticks (7 s), avec les changements de pose à 12 puis 26 ticks et un fondu sur la dernière seconde. Le réglage effets réduits affiche directement la pose au sol.

L’affichage est de 90 × 72 unités, avec un pivot commun `[0.5, 0.85]`. Une seule vue oblique est dessinée ; le miroir est/ouest reste une approximation. Les six autres directions de mort sont encore manquantes. La pause arrête la simulation et donc la pose. Une ancienne sauvegarde reprend avec une liste vide, sans fabriquer l’historique des morts ; les nouvelles conservent les dépouilles et leurs âges.

## Contrôles effectués et écarts

- Inspection des trois images générées à leur résolution source : silhouette entière, absence de décor ou d’effets de blessure, trois poses distinctes.
- Contrôle RGBA, tailles, fichiers sources et empreintes SHA-256 ; exports reproductibles par `python3 scripts/export_warrior_remains_v127.py` (Pillow, redimensionnement uniquement).
- Quatre tests automatisés : élimination/récompenses/acide inchangés ; pause et reprise déterministes ; plafond/expiration et rejet des sauvegardes incohérentes ; sélection/fondu/pivot/effets réduits.
- Le crâne et les tubes changent légèrement de proportions entre le modèle vivant et les générations. La continuité anatomique et le déplacement au pivot demandent une revue humaine.
- Les masters ont un résidu d’alpha inférieur à 8/255 hors silhouette principale, conservé dans les exports ; le contour visible à alpha 64 reste entièrement dans la cellule. Aucun nettoyage de l’alpha n’a été effectué.
- [Capture de l’intégration réelle](warrior-death-in-game-v127.png) : trois âges de dépouille dans une partie Extraction restaurée en pause, Chromium 156 sans écran, 1440 × 900. Sprites lisibles au zoom du jeu, sans erreur JavaScript ni HTTP. Reproduction : `node scripts/check_warrior_render.cjs <origine> <chromium>`. Cette inspection technique ne vaut pas revue artistique humaine.

**Statut : INTEGRATED, fidélité artistique `pending_art_approval`.** Pas de certification 1:1, pas de cycle de mort complet en huit directions.
