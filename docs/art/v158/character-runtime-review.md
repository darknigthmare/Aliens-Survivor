# V158 — Relecture du rendu des personnages

## Support et portée

La [planche native](character-runtime.png) et son [rapport de traces](character-runtime.json) ont été produits par `scripts/render_art_v158.mjs`, puis inspectés visuellement. Le script utilise les PNG décodés et les renderers livrés. Les panneaux historiques appellent explicitement `drawIndividualResource` : ils montrent les fichiers conservés, pas le choix par défaut du jeu actuel.

L'assemblage final contrôlé comprend **douze panneaux, 1 920 × 3 334 pixels** : Call jouable, sa copie de simulation, le technicien caméra et le soldat Auriga. Le zoom ×6 et les pivots de panneau sont communs ; chaque sujet conserve son rayon de collision historique. Les marges transparentes et les fichiers sources restent entiers ; aucun recadrage ou nettoyage raster n'est appliqué.

## Observations

- **Call jouable.** Le nouveau dorsal remplace le grand gilet à poches de l'ancienne image par une combinaison gris bleu, visuellement cohérente avec la vue V157 présentée pour sa copie. La largeur de corps réellement passée au renderer est **41,611111111111114**, contre 56 pour l'ancienne inspection. Le volume visible reste comparable au témoin. Le pistolet du Betty conserve sa largeur 13 et son offset `[6,5]` ; il croise la zone poignet/main. Cette composition reste approximative et ne constitue pas une prise de tir validée.
- **Copie hostile de Call.** Le dorsal courant utilise exactement le même nouveau PNG que l'héroïne, avec le facteur **4,458333333333333** et le rayon historique. La comparaison montre un encombrement proche du dorsal précédent. L'image oblique V157 demeure distincte et reste affichée par le renderer réel.
- **Technicien caméra.** Le nouveau dorsal affiche une coiffe claire, la tenue claire et une caméra portée. Il rapproche ces éléments de la vue oblique V157 sans reprendre les écussons et le couvre-chef du dorsal ancien. Les vues restent des interprétations séparées : la géométrie des mains, de l'appareil et des plis n'est pas identique d'une projection à l'autre. Le panneau courant est dessiné après 16 ticks du moteur ; aucun projectile ni trait de préparation au tir n'apparaît dans cette fixture.
- **Corps de Call en attente.** Le dernier panneau de la première rangée utilise le vrai secours : jambes et torse non armé du Marine historique, accompagnés du même pistolet Auriga. Le corps reste visible. Le fait que l'ancien PNG de Call soit déjà décodé ne libère pas la nouvelle ressource encore indisponible et ne lui substitue pas silencieusement l'ancien costume comme défaut courant.
- **Soldat Auriga.** La nouvelle vue est rendue avec le facteur 6,4 et le rayon historique 10. La tenue gris vert, la casquette sombre, les insignes et le fusil sont lisibles ; les deux chaussures et l'extrémité de l'arme restent dans le panneau. Le dorsal historique est plus sombre et porte un équipement de torse différent : son raccord de costume reste incomplet et n'est pas corrigé par cette nouvelle vue. À l'ouest, le renderer conserve un repère tactique procédural très simplifié ; il ne dessine aucun PNG et ne retourne pas les insignes ou le fusil par miroir.

## Contrôles distincts de la revue visuelle

Les traces vérifient les sources effectivement dessinées, les proportions, les pivots, l'absence de miroir, les canevas entiers dans les panneaux et les douze sauvegardes inchangées. L'écart maximal mesuré entre le pivot d'image et celui du jeu est inférieur à **0,0001 pixel** dans ces rendus natifs. Le [rapport de régression du héros](hero-regression.json) conserve séparément les mêmes deux tests exécutés contre le module V157 puis le module corrigé : **0/2 avant, 2/2 après**. Il inclut le programme de reproduction en mémoire et les empreintes des modules et tests, actualisées avec le registre final de 209 entrées.

Les trois anciens dorsaux restent dans le catalogue et sur disque. Le [bilan courant](runtime-audit-current.json) distingue leurs anciennes lignes de traçabilité des trois nouveaux choix par défaut. Une entrée routée et éligible dans le catalogue historique n'est pas nécessairement la pose actuellement sélectionnée.

## Limites

Cette preuve native repose sur des scènes préparées, pas sur une partie navigateur ou un appareil physique. Les pieds, mains, détails de costume, angles demandés, dimensions métriques, prises d'arme et mouvements complets restent non certifiés. Les images gardent leur statut de revue artistique en attente. Le secours générique visible durant le chargement ne représente pas un nouveau costume de Call.
