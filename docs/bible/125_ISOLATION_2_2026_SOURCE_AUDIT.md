# 125 — Alien: Isolation 2 : média officiel oublié, premier audit des références (v0.94)

**30 novembre 2026.** Ce chapitre ajoute enfin **Alien: Isolation 2**, annoncé officiellement en juin 2026 par SEGA/Creative Assembly, au périmètre documentaire d'Aliens: Survivor. Le jeu est **à paraître** : sa date de sortie exacte **n'est pas annoncée**, ni dans [le communiqué SEGA](https://www.sega.co.jp/en/release/260608_6.html) ni dans [Steam](https://store.steampowered.com/app/4665290/Alien_Isolation_2/). Ne pas traiter les démos 2026 comme un jeu retail terminé.

## Médias originaux et neuf sources

[Registre v0.94](../../data/franchise/references/isolation2-prealpha-official-audit-v94.json) — **38 fiches** de personnages, ennemis, lieux, props, décors, interactions et mécaniques, toutes liées à leurs médias et à leur état de preuve.

- **Blake**, employée Weyland-Yutani et nouvelle protagoniste : [Xbox Wire](https://news.xbox.com/en-us/2026/06/10/alien-isolation-2-poised-to-deliver-another-bold-chapter/) et [entretien IGN de novembre](https://tech.yahoo.com/gaming/articles/alien-isolation-2-devs-tease-192647818.html). **Amanda Ripley ne devient pas automatiquement le personnage jouable** de cette suite.
- **Planète LV-921** (mentionnée dans l'entretien développeurs), base Weyland-Yutani **Kurosaki Station** ([SEGA](https://www.sega.co.jp/en/release/260608_6.html)) et extérieur colonial frappé par des tempêtes.
- **Laboratoire Projet KG-348 détaché de Sevastopol**, zone d'impact, accès, salle d'analyse et restauration du courant : [PlayStation Blog FR, prologue joué](https://blog.fr.playstation.com/2026/06/11/summer-game-fest-2026-compte-rendu-et-plus-de-details-sur-6-titres-ps5-a-venir/). Le crash explique un lien narratif avec le jeu de 2014, pas une nouvelle caste Xénomorphe.
- **Rover de l'expédition** avec deux accompagnateurs non nommés, forêt boueuse, portes, tablettes/consoles et pièces récupérées : [Xbox Wire, prologue SGF](https://news.xbox.com/en-us/2026/06/10/alien-isolation-2-poised-to-deliver-another-bold-chapter/).
- **Fusées de secours lancées pour distraire le Xénomorphe**, furtivité, cachettes et mouvements de tête ; **Motion Tracker absent du seul prologue** (ne signifie pas qu'il a été retiré du jeu entier). [PlayStation Blog](https://blog.fr.playstation.com/2026/06/11/summer-game-fest-2026-compte-rendu-et-plus-de-details-sur-6-titres-ps5-a-venir/).
- **Xénomorphe plus adaptatif**, météo changeant la visibilité et le comportement de la chasse, thèmes sonores de tempête. Les données de 2026 sont des déclarations et des démonstrations de développement, **pas** des chiffres définitifs d'IA ou d'équilibrage.
- **Plateformes annoncées** : PlayStation 5, Xbox Series X|S, Nintendo Switch 2, Steam. Le site [officiel japonais de SEGA](https://alien-survival.sega.jp/) emploie une autre appellation régionale du même titre, pas un deuxième jeu.
- **Deux présentations de prologue** : Summer Game Fest juin et [FrightFest août 2026](https://www.gamespress.com/SEGA-AND-FRIGHTFEST-JOIN-FORCES-FOR-EXCLUSIVE-ALIEN-EXPERIENCE), pas des lancements du jeu fini.

## 38 dossiers, 304 vérifications, zéro sprite fictif

[Exporteur QA](../../scripts/export_isolation2_research_v94.py) : **38 sujets × 8 étapes = 304 tâches conditionnelles**, toutes `UNASSESSED`. [Validateur](../../scripts/validate_isolation2_v94.py) : compare le JSON du dépôt avec l'empreinte Git canonique d'**alien_base**, vérifie l'édition non commercialisée, les sources et l'absence de fausse approbation.

```bash
python3 scripts/validate_isolation2_v94.py
python3 scripts/export_isolation2_research_v94.py --summary
python3 scripts/export_isolation2_research_v94.py --csv > /tmp/alien-isolation2-v94.csv
```

**Ce qui manque :** la campagne complète, les autres personnages nommés, le roster officiel de créatures et d'armements, les cartes exactes, les animations, les modèles définitifs, les droits et les sprites 1:1. L'objectif est de comparer des références de build précis, puis de générer un art compatible avec Survivor **après** validation, pas de prétendre qu'un aperçu pré-alpha est une image définitive.

**Statut :** jeu annoncé / non commercialisé, 38 pistes documentées, 304 ordres d'audit, 0 nouvel ennemi canonique, 0 PNG, 0 arme activée et 0 droits tiers acquis.
