# 12 — Pipeline art 2D HD et protocole de fidélité visuelle 1:1

**Important :** « 1:1 » est un **objectif d'audit**, pas un certificat pré-attribué. Le dépôt actuel ne contient pas d'assets visuels de gameplay homologués. Les tailles ci-dessous sont des conventions de production candidates, pas des scans de matériels licenciés.

## Dossier de référence par entité

Chaque sprite doit avoir un manifeste `asset_id, media_id, continuity, exact_scene_or_frame, permitted_reference, source_owner, design_variant, height_ratio, lens_assumption, source_view, target_view, artist, review_status, confidence`.
Les références privées légalement acquises se conservent **hors de Git** avec une URI privée abstraite ; aucun screenshot complet ni extraction audio ne doit être publié.

La projection 3/4 exige une traduction volumétrique : distinguer les zones **visibles dans la scène** et les zones **reconstituées par dessin original**. Les formes impossibles à contrôler sont notées « à vérifier », même lorsque le rendu est convaincant.

## Unité visuelle et découpes atomiques

| Sujet | Pièces détachables recommandées | Animations principales |
| --- | --- | --- |
| Marine | corps, tête/tenue, harnais, bras, mains, arme, chargeur, douille, ombre | idle, walk, run, pivot, fire, reload, hit, fall, down, interact, evac |
| Smartgunner | harnais, canon, câble, gimbal, sac batterie, jambes, mains | accrochage, suivi, rafale, rotation, recul, marche |
| Facehugger | corps, pattes, queue rig, ombre, accroche | course 8 dirs, impulsion, bond, prise, détachement, mort |
| Warrior | tête, mâchoires, torse, bras, jambes, queue, griffes, acide | course, conduit, vertical, mêlée, saut, blessure, mort |
| Reine | crête, torse, membres principaux/secondaires, jambes, queue, ovipositeur | stance, marche, attaque, cri, ponte, séparation, charge, phases |
| Armes | canon, cartouches, projectiles, muzzle flash, douille, fumée | chargement, tir, récupération, chauffe, arrêt |
| Props | porte, grille, terminal, tuyauterie, caisse, nid/œuf, casier | ouvert/fermé, dommage, activation, destruction, occlusion |

**Un sprite par image** dans l'export de travail, avec alpha propre ; l'atlas n'est qu'un regroupement reproductible. Un projectile ou segment mobile n'est pas peint définitivement dans une frame de personnage s'il doit pivoter, s'étendre ou parcourir sa propre trajectoire.

## Convention de nommage

```text
assets/{category}/{entity_id}/{media}/{variant}/{action}/{direction}_{frame:04}.png
assets/{category}/{entity_id}/{media}/{variant}/manifest.json
assets/atlases/{chapter}/{category}.webp
assets/atlases/{chapter}/{category}.json
```

Manifest par sprite : `pixelWidth, pixelHeight, nominalWorldHeight, pivotFoot, anchorWeaponL, anchorWeaponR, anchorTail, collisionPolygon, hurtbox, boneOrder, frameMs, direction, layering, blend, lightingProfile`.

Proposition de source de travail : 512–1024 px pour une silhouette humaine, davantage pour la Reine et grands décors. Cible affichée ~56–112 px selon zoom ; **mesurer** la visibilité au gameplay et éviter de baisser la résolution source en production.

## Workflow à huit étapes

1. **REF_GATHERED** : lien à l'œuvre/plan précis et droits de consultation vérifiés.
2. **TURNAROUND** : silhouettes et proportions face/arrière/profil/3/4 ; points incertains signalés.
3. **BLOCKOUT** : test d'échelle top-down, pied, ombre, collisions ; pas d'armure inventée par défaut.
4. **DRAWN** : sprite peint HD original ; textures/teintes comparées à des références autorisées.
5. **SEGMENTED** : export pièces et animations 8 directions, transparence, pivots, projectiles isolés.
6. **REVIEWED** : contrôle référence vs turnaround vs sprites, feuille d'écarts et décision.
7. **INTEGRATED** : chargeur du jeu, collisions, priorité d'occlusion, VFX/SFX, animation.
8. **VERIFIED_IN_GAME** : capture/vidéo sur appareil cible, test d'actions, fichier de preuve, licence.

Un asset ne passe pas directement de « généré » à « approuvé » ; une tentative refusée reste historique et doit être redessinée, non cachée dans un nouveau nom.

## Audits quantitatifs indicatifs

**Art** : hauteur relative, longueur de tête, taille du harnais, forme de la crête, matériau, palette, armement, 8 orientations, cohérence des pièces entre frames, aliasing, transparence halo, ordre de profondeur, pivot des pieds, cadence des mouvements.

**Tech** : script d'inspection atlas, aucun PNG absent, nom d'animation stable, every target direction present, sprite/video QA, absence de « référence officielle » copiée sans droit, mesures sur zoom 75/100/125 %, 30 fps cible mobile et 60 fps cible PC.

**Acceptation** : signature humaine avec date, œuvre et limite du contrôle. Si une vue n'existe pas, accepter au mieux une reconstruction sous statut `adapted_not_1to1`, jamais une certification artificielle.

## Priorités des 3 premières passes

A : M41A, Hicks, Warrior 1986, Facehugger, œuf, couloir de Hadley's Hope, projectiles/FX.  
B : Vasquez/M56, sentinelle, équipements, salle Operations et Reine.  
C : toutes variantes de personnages, chapitres Nostromo/Fiorina et originale KESTREL-9.

Aucune génération de ce document ne constitue une livraison PNG.

