# Instructions de travail — Aliens: Survivor

Ce dépôt est un jeu **en préproduction**, dont la source de vérité est docs/bible/. Les demandes utilisateur priment dans le cadre des contraintes techniques, légales et de sécurité.

## Avant toute tâche
1. Identifier branche, commit, arbre et fichiers existants. Ne jamais écraser un travail local ou déclarer « terminé » ce qui n'est que spécifié.
2. Lire README, docs/bible/00_VISION.md, 03_ART_AUDIO.md, 05_ROADMAP.md et seulement la bible spécialisée utile au changement.
3. Séparer : **référence vérifiée**, **interprétation mécanique**, **création originale**, **à vérifier**. Chaque nouveau contenu a une source, un statut et un audit visuel.
4. Éviter les faux visuels 1:1 : vérifier proportion, accessoires, vues, cohérence entre frames, transparence, animation, effets et scale. Une image générée ne prouve rien à elle seule.
5. Conserver les données traçables par IDs stables. Pas de réutilisation d'assets de Tantalus ou Yautja sans vérifier droits, format, projection, compatibilité et autorisation.

## Skills d'agents
- Lire .ai-tools/README.md, sélectionner seulement les skills pertinents dans .agents/skills/ et, si présents, .claude/skills/.
- Les guides de projets sources peuvent renvoyer vers des **installations externes non vendorizées**. Ne pas prétendre qu'un plugin est installé. Ne jamais copier des clés, secrets, données privées, cache ou commandes destructrices.
- Priorité aux skills spécifiques aliens-survivor-* puis aux guides génériques; les commandes d'un autre moteur ne s'appliquent pas ici sans adaptation.
- Le catalogue d'agents ne remplace ni le code ni les tests.

## Gameplay et production
- Priorité : fun et lisibilité du survival + tension d'Alien. Une partie jouable doit passer parcours HUD, contrôles, collisions, hitboxes, perf, sauvegarde, extraction, boss et QA.
- Livrables distingués : document, sprite source, sprite export, metadata, code intégré, test manuel/automatisé.
- Les contenus des autres continuités restent rangés dans leur propre chapitre jusqu'à validation de leur mélange.
- Pour toute PR : récapituler les ajouts, les contrôles réellement effectués, les tâches restantes et les limites. Ne jamais présenter un test non exécuté comme réussi.

## Règle de diffusion
Le nom et les assets de la franchise nécessitent une revue de droits avant toute exploitation commerciale. Ne pas packager d'œuvre audiovisuelle protégée en guise de référence.

## Synchronisation Alien_base (v0.2)
- Lire [docs/bible/08_ALIEN_BASE.md](docs/bible/08_ALIEN_BASE.md) et [data/alien-base-links.v1.json](data/alien-base-links.v1.json) avant toute fusion de lore, caste, arme ou identité.
- La PR Alien_base #32 est le parent documentaire ; **ne pas** importer directement les statistiques d'un autre moteur, les cartes TCG comme canon, ni les visuels protégés.
- Après ajout de contenu, lancer les deux validations : `python3 scripts/validate_bible.py` et `python3 scripts/validate_expansion.py`. Les nouveaux objets doivent rester `planned/spec_only` tant que le jeu et les assets ne sont pas audités.

<!-- BEGIN:assistant-skills -->
## Compétences de projet

- Appliquer [Ponytail](.agents/skills/ponytail/SKILL.md) aux tâches de code et de revue. Chercher la solution complète la plus simple et la vérifier.
- Suivre [Caveman](.agents/skills/caveman/SKILL.md) pour des réponses de travail concises dans la langue demandée. Préserver la précision, les explications demandées et le style des livrables.
- Pour retrouver une décision antérieure, consulter [Claude-Mem](.agents/skills/claude-mem/SKILL.md) dans le projet courant si le service est disponible. Sinon, utiliser la documentation et l’historique Git.

Respecter les préférences explicites de la session et les consignes du projet. Voir les [sources et conditions d’activation locale](.ai-tools/assistant-skills/README.md).
<!-- END:assistant-skills -->
