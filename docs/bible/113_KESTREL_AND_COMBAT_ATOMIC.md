# 113 — KESTREL original complet et gameplay atomique (v0.83)

**30 novembre 2026.** Suite de la [v0.82](112_MEDIA_ORIGINAL_REMAINDERS.md), centralisée dans [alien_base](https://github.com/darknigthmare/alien_base).

## Résultat du nouveau passage

- [14 nouveaux briefs anatomiques KESTREL](../../data/franchise/references/kestrel-morphology-completion-v83.json) complètent les six premières propositions v80 pour atteindre **20/20 rôles originaux** documentés. Aucun n'a été proclamé caste biologique officielle. Les 14 fiches mettent en rapport rôle, silhouette, composants animables, télégraphe de capacité, contre-jeu, huit rotations et QA.
- [37 dossiers atomiques de gameplay/armurerie](../../data/franchise/references/gameplay-weapon-atomic-audit-v83.json) requalifient des entrées sous-référencées de v76/v77 : **19 capacités/équipements de Colonial Marines multijoueur**, **7 objets craftables d'Isolation**, **6 mécaniques/armes de Primal Hunt** et **5 armes du patch 4 de Fireteam Elite 2 (24 novembre 2026)**.
- [Prompts individuels](../art/KESTREL_AND_COMBAT_ATOMIC_PROMPTS_V83.md) : 14 designs entièrement originaux et 37 items spécifiques aux médias, **51 briefs**, découpés par directions, états, pièces indépendantes, projectiles, VFX et collision.
- Les **125 tâches artistiques historiques** restent le même roster. Les 14 originales sont **enrichies sur place** ; aucun art terminé n'est revendiqué. Les 37 dossiers de référence produisent **296 sous-tâches additionnelles** de recherche/production non jouables, sans toucher aux 144 tâches v81 ni aux 216 tâches v82.

## Décisions d'identité et d'édition

| Périmètre | La référence atteste | Ne pas faire |
| --- | --- | --- |
| [ACM MP, SEGA](https://www.youtube.com/watch?v=NUjbIaymHPE) + [interview Gearbox](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) | 3 classes ordinaires Soldier/Lurker/Spitter, personnalisation, marche sur murs/plafonds | Traiter Boiler et Crusher comme une 4e/5e classe normale ; déclarer noms précis de talents « officialisés » sur simple liste communautaire |
| [Alien: Isolation : objets](https://alienisolation.fandom.com/wiki/Items) + [guide de trophées](https://www.playstationtrophies.org/game/alien-isolation/guide/) | 7 craftables dont Medikit, Smoke, Noisemaker et EMP | Classer tous les objets comme pistolets ou ajouter une nouvelle arme par niveau de plan |
| [AVP2 Primal Hunt](https://www.gamespot.com/articles/e3-2002-avp2-primal-hunt-impressions/1100-2867954/) | Sentry entreprise et Energy Flechette, version extension 2002 | Réemployer sans preuve les modèles de la campagne PC originale 2001 ou universaliser une aptitude multijoueur |
| [Daybreak, notes officielles](https://www.daybreakgames.com/press/afe2/article/afe2-112426-patchnotes) + [Steam](https://store.steampowered.com/news/app/3448650/view/710040868515481046) | M41A3 Pulse Burst, N79 EVA Laser II, Thunderbolt Mk.3, CMP-1 Compass Cryo Disperser, M240A2 Incinerator Unit ajoutés dans **Patch #4 du 24/11/2026** | Faire passer ces versions pour les armes d'origine d'AFE1 (2021) ou la base d'AFE2 (25/08/2026) |

Le journal de Steam reprend la note de l'éditeur : **ce n'est pas une deuxième source indépendante de géométrie**. Les visuels de jeux, vidéos, modèles et textures doivent être vérifiés manuellement par un contrôleur d'identité avant d'être homologués comme **fidélité 1:1**.

## Pipeline et tests

Le nouveau validateur Python vérifie les deux SHA de blob communs à `alien_base`, les 20 identifiants de rôles, les 14 tâches originales modifiées, les 37 items atomiques et les **296** nouveaux ordres. Aucune entrée n'est comptée comme asset fini ou événement jouable.

```bash
python3 scripts/validate_survivor_v83.py
python3 scripts/validate_media_originals_v82.py
node --test prototype/core.test.mjs
```

**Statuts sincères :** 0 sprite 1:1 vérifié sur les nouveaux lots, 0 droit de copie de média tiers, 0 nouveau comportement directement ajouté au prototype par cette passe. Les spécifications sont prêtes pour une implémentation contrôlée.
