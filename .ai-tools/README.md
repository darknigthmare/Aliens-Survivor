# Skills d'agents IA — portage entre dépôts

**But** : Aliens: Survivor réutilise les méthodes de production des dépôts **Aliens: Tantalus Frontier** et **Yautja — La Longue Chasse**, sans présumer leur moteur ou leurs installations.

## Répertoires
- `.agents/skills/` : guides compatibles avec des agents qui lisent des SKILL.md, incluant portages en provenance des dépôts frères et compétences Aliens: Survivor.
- `.claude/skills/` : skills Claude Code **uniquement si réellement copiés et présents**.
- `.ai-tools/sources.json` : références et révisions à lire avant mise à jour des outils externes.
- `AGENTS.md` : règles du projet supérieures aux conventions génériques.

## Choix d'un skill
| Chantier | Priorité |
| --- | --- |
| Documenter le jeu et l'adaptation Alien | aliens-survivor-design + art-bible |
| Personnage ou créature en 8 directions | aliens-survivor-visual-fidelity + create-game-assets + spritecast si plugin installé |
| Toutes animations et pièces séparées | aliens-survivor-visual-fidelity |
| Boss/armes/passifs | aliens-survivor-gameplay + game-ai / game-feel |
| Salles, portes et objectifs | level-design + aliens-survivor-gameplay |
| QA / audit références | aliens-survivor-content-audit + asset-audit |
| FPS/overdraw/hordes | performance-optimization |
| Spécifications/roadmap | speckit-workflow et skills speckit-* présents |

## Portage sûr
Les fichiers d'adaptation décrivent parfois des plugins externes, sans les fournir : SpriteCast, Sand3D, CodeGraph, Superpowers, Spec Kit, Claude Code Game Studios, Obscura, etc. Les instructions d'installation spécifiques à un autre projet et les chemins moteur doivent être vérifiés localement. Ne pas annoncer qu'un plugin ou des binaires fonctionnent sans test.

**Import / synchronisation :** les scripts d'import éventuels doivent préserver les licences, les fichiers de support, la provenance et les changements locaux. Ne jamais synchroniser des clés/API, captures privées, caches, dépendances installées ou médias protégés. La simple copie de SKILL.md ne copie pas le plugin original.

Les sections 01_GAMEPLAY et 07_ABILITIES décrivent les **skills dans le jeu**. Le présent dossier documente uniquement les **skills IA pour la réalisation du jeu**.
