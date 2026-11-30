# 121 — Inventaire des éléments sous-référencés, asset par asset (v0.91)

**30 novembre 2026.** Après l'[audit v0.90](120_ALL_MEDIA_OMISSIONS_V90.md), la base `alien_base` fournit désormais un [index priorisé v0.91](../../data/franchise/references/all-media-asset-evidence-v91.json). **Il ne s'agit pas de 1 200 nouveaux Aliens ou armes** : ce sont 1 200 occurrences historiques déjà consignées dans 13 registres différents, requalifiées comme **preuves précises à récolter**.

## Couverture des 13 registres

| Média / source | Occurrences |
| --- | ---: |
| Films, AVP et AVPR : bestiaire, scènes, accessoires et versions | 129 |
| Jeux PC/consoles : castes et armes par édition | 228 |
| PSP, jeux portables et mobiles spécifiques | 127 |
| Figurines et variations physiques | 137 |
| Crossovers licenciés et costumes alternatifs | 60 |
| Mobile historique J2ME/BREW | 45 |
| Galeries d'artistes/turntables | 25 |
| Contenus coupés et concepts | 20 |
| Jeux de rôle et plateau | 34 |
| Attractions à costumes et décors réels | 33 |
| Romans, personnages et lieux décrits | 54 |
| Comics et séries rares | 31 |
| Attaques, évolutions, projectiles et phases de gameplay | 277 |
| **Total des lignes documentaires** | **1 200** |

Les 13 sources originales et les 13 fichiers d'analyse de détail sont centralisés dans [alien_base — audit-v91](https://github.com/darknigthmare/alien_base/tree/main/data/research/aliens-survivor/2026-11-30/audit-v91). Le JSON miroir Survivor reprend **exactement le même blob Git** pour préserver les identifiants, les priorités, les notes et les contrôles de doublons.

## Les lacunes de preuve mesurées

- **0 ligne dispose d'un turnaround certifié** dans ces registres. Les **11 observations de petites images** ne valent pas inspection d'un sprite ou modèle 3D complet.
- **20 lignes n'ont pas d'URL de source directement résolue** dans leur registre. Il faut la rechercher dans les sources d'archive avant tout dessin.
- **166 lignes correspondent textuellement au nom d'une entité existante** dans Alien_base : cela n'autorise ni fusion de castes ni copie d'un modèle d'un autre média.
- **2 318 occurrences de liens de source**, parfois répétés et rarement certifiés individuellement ; ce n'est pas le nombre de vues disponibles ou validées.

Un album de screenshots de *Alien 3* pour une plateforme **ne certifie pas** la version d'une autre console. L'édition SNES de *Alien vs Predator*, les figurines Kenner, une Reine de carte illustrée et une Queen de film peuvent porter des noms proches sans avoir de silhouette, échelle ou animation communes.

## Contrat de restitution des images et mécaniques

**P0 — créatures, boss, costumes, armes et stages.** Recouper œuvre/plateforme/édition/ROM/région/patch ; vérifier les silhouettes réellement visibles ; constituer face/dos/profils uniquement lorsque les sources montrent ces angles. Capturer animations, parties détachables, projectiles et collision si le jeu permet d'observer ces états.

**P1 — romans, comics, plateau, attractions et concepts.** Valider d'abord texte, issue, artiste, SKU de figurine, version/éditeurs et droits. Les romans et productions audio n'ont pas automatiquement de formes visuelles officielles ; une création dessinée à partir du texte est une interprétation **originale**, pas un sprite 1:1 du média original.

**Cut content et exclusivités.** Prototypes, skins, DLC ou promotions n'entrent pas dans un roster retail sans preuve de commercialisation et sans localisation du build source. Une animation d'un costume de *Dead by Daylight* n'ajoute pas une nouvelle caste biologique aux films.

## Fichiers nouveaux

La source de vérité des 13 listes détaillées reste `alien_base`. Survivor possède :

- [Miroir de l'index v91](../../data/franchise/references/all-media-asset-evidence-v91.json) — 1 200 lignes priorisées, source, média, édition et statut de preuve.
- [Validateur de conformité](../../scripts/validate_media_asset_evidence_v91.py) — vérification SHA source, groupe et compteurs, absence de faux assets, conservation des 125 tâches artistiques et 20 ennemis originaux.
- [Exporteur JSON/CSV et prompts ciblés](../../scripts/export_media_asset_evidence_v91.py) — **1 200 ordres de recherche**, aucun personnage jouable, arme inventée ou image produite.

```bash
python3 scripts/validate_media_asset_evidence_v91.py
python3 scripts/export_media_asset_evidence_v91.py --summary
python3 scripts/export_media_asset_evidence_v91.py --csv > /tmp/alien-media-v91.csv
python3 scripts/export_media_asset_evidence_v91.py --prompt v91:crossovers-outfits:003
```

**État réel :** source et priorité de traitement structurées, **0 sprite PNG final certifié**, **0 droit tiers acquis**, **0 nouvelle forme biologique canonique confirmée** et **0 comportement jouable ajouté** par cette v0.91. Les **20 rôles KESTREL** du prototype restent indépendants et aucun calcul de pourcentage global du jeu ne peut être extrapolé à partir de ces 1 200 lignes.
