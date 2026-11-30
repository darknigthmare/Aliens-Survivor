# 124 — Concepts, contenus coupés : sources d'artistes et studios retrouvées (v0.93)

**30 novembre 2026.** Ce travail prolonge la [quarantaine des 194 références v0.92](123_VISUAL_PROVENANCE_QUARANTINE_V92.md) sans effacer l'historique de ces dossiers.

Le [registre v0.93](../../data/franchise/references/cut-concepts-source-locator-v93.json) relie les **20 dossiers cut/concept qui étaient sans URL directe dans l'archive** à une page de source potentielle, un artiste, un studio ou un développeur. **18** sont des pages sur le sujet concerné (ou des témoignages de développement directement pertinents), et **2** ne fournissent encore que le contexte de l'œuvre.

## Références principales retrouvées

- **AVP (2004)** : [galerie Edge FX](https://www.avpgalaxy.net/avp-movies/avp-movie/gallery/concept-art/) attribuée à Constantine Sekeris, **projet de candidature non retenu**, avec Warrior, Queen et Facehugger. Ce n'est pas le costume du film terminé.
- **AVP-R (2007)** : [concepts du Predalien et variations de Wolf](https://www.avpgalaxy.net/avp-movies/avp-requiem/gallery/concept-art/) de Michael Broom et Farzad Varahramyan notamment. Chaque image doit être rattachée à son auteur et à son statut (étude ou réalisation).
- **Alien: Isolation** : [livre d'art et premières études d'Amanda](https://gameinformer.com/b/news/archive/2014/10/06/take-a-look-at-some-of-alien-isolation-39-s-impressive-concept-art). Le libellé **« Prison modules » reste non confirmé** par un document primaire retrouvé : ne pas inventer d'étage de prison officiel.
- **Alien: Rogue Incursion** : [le portfolio du level designer Jeffrey Kung](https://www.jeffreykung.com/portfolio/survios) confirme une **distribution de matériaux de crafting retirée tardivement** ; ce témoignage ne livre pas un HUD ou un système jouable.
- **Romulus** : [études d'Offspring par Simon Green](https://www.artstation.com/artwork/x33Bz2), [ILM](https://www.ilm.com/art-department/alien-romulus-concept-art/) et [Framestore](https://www.framestore.com/work/alien-romulus-art-department). Séparer Offspring initial, Scorched Alien, Facehugger de leur version dans le montage final.
- **Covenant** : [MPC](https://www.mpcvfx.com/en/filmography/alien-covenant/), [Colin Shulver](https://www.avpgalaxy.net/website/interviews/colin-shulver/) et [Andrei Szasz](https://andrei_szasz.artstation.com/projects/nGnN4). Les quatre rigs baby/toddler/teen/adult du Neomorph sont **des stades de croissance**, pas quatre castes distinctes ; `Protomorph` était un nom utilisé en conception.
- **Dark Descent** : [Titan initial par Raymond Sebastien](https://www.artstation.com/artwork/qeBllR) puis [concept final Titan/Ancient Citizen par Sergey Kritskiy](https://sergeykritskiy.artstation.com/projects/8bPm2n). Comparer également le modèle de gameplay, sans remplacer le final par une version précoce.
- **AVP 1999** : [séquence PS1 E3 1997 et historique des projets annulés](https://www.gamesthatwerent.com/2020/03/aliens-vs-predator-playstation/). Le port Saturn est **annoncé puis abandonné**, mais **aucune vue de gameplay Saturn certifiée** dans ces sources.

## Ce qui reste manquant

Une **URL de page de référence** n'est ni un fichier image avec des dimensions vérifiées ni une source de redistribution autorisée. Les 20 dossiers conservent leur état **images non inspectées**. Les deux incertitudes sont « Prison modules » et les visuels Saturn, qui ne peuvent pas devenir de nouvelles entrées de gameplay officiel sur cette base.

**Statut réel :** 20 dossiers dotés de liens de provenance, **0 frame authentifiée par cette passe**, 0 turnaround 1:1, 0 nouveau sprite final, 0 droit commercial. Les 125 tâches artistiques du roster de Survivor ne sont pas modifiées.

```bash
python3 scripts/validate_cut_sources_v93.py
```
