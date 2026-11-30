# 123 — Quarantaine des identités d'images, figurines et modèles (v0.92)

**30 novembre 2026.** Ce chapitre suit le travail [v0.91 par média](121_ALL_MEDIA_WORK_BY_WORK_QA.md) et l'inventaire des **1 200 références d'assets**. Il répond au problème récurrent d'images qui peuvent ne pas représenter la bonne variante ou le bon média.

## Résultat : 194 ordres de vérification prioritaires

| Risque détecté | Cas | Pourquoi |
| --- | ---: | --- |
| Source URL directe absente | **20** | Retrouver la preuve producteur, build, photo originale ou plan officiel avant tout dessin |
| Nom identique à une entrée d'`alien_base` | **166** | Un nom partagé n'identifie **pas** la même morphologie ni la même version |
| Prévisualisation/miniature insuffisante | **11** | L'angle arrière, les proportions et la résolution de l'asset final ne sont pas prouvés |
| **Union après recoupement** | **194** | Des risques se cumulent sur certaines entrées ; pas 197 entités |
| Familles de médias touchées | **10** | Films, jeux, concepts, figurines, crossovers, romans et autres |

Le [registre v0.92](../../data/franchise/references/all-media-image-identity-escalations-v92.json) conserve l'identifiant exact de chaque dossier v0.91, le nom, le titre, la nature, les preuves manquantes et l'action de QA. Le [CSV](../../scripts/export_visual_provenance_v92.py) exporte une tâche par dossier, toujours en statut `QUARANTINED_PENDING_DIRECT_REVIEW`.

## Huit confusions interdites sans comparaison directe

Gorilla Alien (Kenner/NECA contre boss *Infestation* et formes 16 bits) ; Flying Queen (figurine contre boss *Armageddon*) ; Queen Facehugger (figurine contre royal version arcade) ; Predalien Queen (*Extinction* contre *AVP-R*) ; Reine Xénomorphe (*Dead by Daylight* contre film *Aliens* 1986) ; Scorched Alien (*Romulus*, VFX concept et screen-used) ; M41A du film contre M41A3 *Fireteam Elite 2* ; Mantis Alien Kenner/NECA/Mondo.

**Ces cas ne prouvent pas que les images de la bible sont erronées.** Ils interdisent simplement de les valider comme « 1:1 » tant qu'une source authentifiée n'existe pas.

## Protocole avant création d'un sprite

Identifier le média exact, l'édition, la version/ROM ou l'année de la figurine. Trouver un lien original fiable et ses crédits. Comparer les éléments anatomiques, accessoires, proportions, palettes et poses ; séparer les parties mobiles et projectiles. Ne jamais remplir une vue invisible à partir d'une autre œuvre en prétendant la certifier. Contrôler la redistribution légale. Ensuite seulement autoriser une sortie PNG par partie, direction, état et frame, puis un test de lisibilité en gameplay.

Les **20 sources absentes**, **166 collisions** et **11 aperçus** sont des **dossiers en attente**, non 194 nouveaux personnages jouables. Le backlog historique des 125 tâches artistiques demeure inchangé.

## Validation

```bash
python3 scripts/validate_visual_provenance_v92.py
python3 scripts/export_visual_provenance_v92.py --summary
python3 scripts/export_visual_provenance_v92.py --csv > /tmp/alien-visual-v92.csv
```

**Statut :** 0 sprite PNG final, 0 vue certifiée, 0 nouvelle caste officielle, 0 droits de copie tiers acquis.
