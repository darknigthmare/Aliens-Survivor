# Skills d'agents IA — Aliens: Survivor

## Import GitHub effectué (29/11/2026)
- **32 skills dans .agents/skills** : 27 repris des dépôts frères et 5 créés pour Aliens: Survivor.
- **106 skills dans .claude/skills** : 101 issus du rapprochement des dépôts frères et les 5 skills Aliens: Survivor répliqués pour Claude Code.
- Supports importés : .claude/agents (49 fichiers), .claude/docs (130), .claude/hooks (18), .claude/scripts (35), .claude/CCGS-LICENSE (licence MIT).
- Source : darknigthmare/aliens-tantalus-frontier et darknigthmare/yautja-la-longue-chasse, révisions dans sources.json et imported-skills-manifest.json.

**Attention** : les guides copiés ne sont pas des plugins installés. Les scripts d'origine peuvent supposer un moteur, un projet.yaml ou une configuration externe absents de ce dépôt. Les hooks sont copiés comme **sources**, mais aucun settings.json ou exécution automatique n'a été activé.

## Choisir le bon skill
| Chantier | Guides à lire |
| --- | --- |
| Écrire la bible et tracer lore | aliens-survivor-design, art-bible, content-audit |
| Personnages, costumes, sprites HD, 8 directions | aliens-survivor-visual-fidelity, create-game-assets, spritecast (adaptateur seulement) |
| Armes / boss / vagues / évolutions | aliens-survivor-gameplay, team-combat, game-ai, game-feel |
| Salles / portes / extraction | level-design, team-level |
| Audit des manquants, sprites 1:1 | aliens-survivor-content-audit, asset-audit |
| Tests / régression / performance | aliens-survivor-qa, team-qa, performance-optimization |
| Spécifications et plans | speckit-*, sprint-plan, create-stories |

## Reprise future
- Lire AGENTS.md et les chapitres pertinents docs/bible/ ; la demande utilisateur et les contrats spécifiques au jeu priment.
- Choisir **seulement** le minimum de skills, ne pas exécuter ceux d'un autre moteur sans adaptation.
- Le script `python3 scripts/sync_shared_skills.py` est **lecture seule par défaut**. `--apply --with-support` ajoute les fichiers manquants, sans écraser les modifications locales. Il requiert git et internet.
- Ne jamais copier médias propriétaires, clefs, secrets, caches ou exécutables externes sans permission/licence.
- La fidélité 1:1 se démontre par audit sur références précises et par rendu en jeu, pas par une intention de prompt.

Les « skills » de personnages **dans le jeu** sont dans docs/bible/07_ABILITIES.md.
