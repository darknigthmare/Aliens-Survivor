# 108 — Alien_base est la base commune des références ; v0.78 gameplay rétro

**Date : 30 novembre 2026.** Cette passe suit l'[audit gameplay 277 tâches v0.77](107_GAMEPLAY_GAPS_CASTES_WEAPONS.md) et centralise la recherche documentaire **dans le dépôt privé `darknigthmare/alien_base`**.

## A. Migration complète des références

La PR de fédération `alien_base` **#33 est fusionnée** dans `main` au commit `7f707120e1849b399172b7e19a9fd84f9f557378` ; elle a importé une copie contrôlée de **175 fichiers de recherche** (96 JSON de `data/franchise/`, 77 docs/bible et 2 fichiers de liaison) vers :

`alien_base/data/research/aliens-survivor/2026-11-30/source/`

- [Manifeste local de référence](../../data/franchise/alien-base-reference-federation.v78.json) : **96 fichiers JSON** conservés ici avec leurs **SHA de blobs Git exacts**. Les **175/175 SHA** du lot archivé correspondent aux originaux du commit Survivor `170e05ff`.
- Le manifeste central complet, le catalogue thématique et un export d'index d'URL commun résident dans `alien_base`.
- Les anciens `data/franchise/references/*.json` demeurent dans Survivor par compatibilité, mais l'**autorité des nouvelles recherches** et futures corrections documentaires revient à la base centrale.
- Les snapshots `data/franchise/base/*` préexistants ne sont pas rapatriés : ils sont dérivés de la base et ne doivent pas faire autorité à sa place.
- Les statistiques de combat, gameplay, animations jouables et sauvegardes restent locales au jeu, sans auto-fusion de deux modèles `Queen`, `Runner`, `Praetorian`, `M41A` homonymes.

**Important :** `alien_base` est privé ; le prototype et le navigateur du jeu ne doivent **jamais** demander d'accès direct ni utiliser de jeton Github privé. Les fichiers de ce dépôt sont des **snapshots publics revus** et intégrés par PR.

## B. Poursuite des manquants, gameplay v0.78

Le nouveau [lot de 52 dossiers ciblés](../../data/franchise/references/gameplay-remainders-v78.json) est d'abord rédigé dans `alien_base` puis copié ici **à l'identique**, avec **20 sources** et **42 timecodes de longues vidéos**. Tout horodatage est celui de l'auteur : aucune vidéo n'est présentée comme intégralement inspectée.

| Plateforme/édition | Dossiers | Castes, ennemis, armes et gameplay à documenter |
|---|---:|---|
| *AVP* SNES 1993 | 13 | Aquatic/Croc, Gorilla, essaim Chestbursters, Bat/Gargoyle, Snake, Queen ; armes Predator, sous-versions régionales |
| *AVP: Requiem* PSP 2007 | 11 | Double canon avec alternance gauche/droite, projectiles fusionnés chargés, lance, disques, mines, visions, boss hélicoptère à vérifier |
| *Aliens: Thanatos Encounter* Game Boy Color 2001 | 9 | Docking Bay, Cargo Bay, Main Body, Living Quarters, trois séquences d'évacuation : ennemis/armes exacts à identifier |
| *AVP* Atari Jaguar 1994 | 3 | **Lance-grenades non présent en retail** ; fusil à impulsion supplémentaire et conduits |
| *Aliens* Electric Dreams C64 1986 | 5 | Radar, équipe à fatigue individuelle, verrouillage de portes, Reine capable de les briser |
| *Aliens* Activision C64 1986 | 6 | Six phases de gameplay et armes par type de niveau, **jeu distinct d'Electric Dreams** |
| *Alien 3* portages et Game Gear | 4 | Ennemis par palette, objectifs spécifiques au support, captures supplémentaires |
| *Alien* C64 1984 | 1 | Jeu top-down original différent des deux adaptations de 1986 |
| **Total** | **52** | **Tâches et états de jeu, pas 52 nouvelles castes** |

### Sources clés pour les sprites et les attaques

- [*AVP* SNES : longplay 1993](https://www.youtube.com/watch?v=CV_cFeq3Vtg) : boss reportés à 14:00 (Croc/Aquatic), 27:18 (Gorilla), 44:28 (Chestbursters), 50:18 (Gargoyle/Bat), 1:17:32 (Snake), 1:29:29 (Queen). Les alias « Croc » et « Gargoyle » doivent être comparés au [guide](https://strategywiki.org/wiki/Alien_vs_Predator/Walkthrough), ne pas devenir des castes doublons.
- [*Requiem* PSP : gameplay complet](https://www.youtube.com/watch?v=5po3lZoIX3M) et [guide d'armes](https://www.avpgalaxy.net/games/avp-requiem/predator-weapons-equipment/) : la mécanique **deux canons qui alternent** et les bolts fusionnés exigent des sprites/FX distincts. Ne pas ajouter d'ennemi non-jouable de cette édition par confusion avec la version mobile ou le film.
- [*Thanatos Encounter* GBC : parties complètes](https://www.youtube.com/watch?v=iORXTBVMwfo) et [table des niveaux](https://strategywiki.org/wiki/Aliens%3A_Thanatos_Encounter) : repères vidéo de 2:33 à 1:57:36 par groupe de salles, sans nom inventé pour un sprite non identifié.
- [Entretien Atari 1994](https://www.neperos.com/article/pwn9dx74bc80f880) : le lance-grenades **n'a pas été implémenté dans la version commercialisée Jaguar**, même si des sources ultérieures l'incluent par amalgame. Conserver dans `cut_content`, jamais comme arme jouable d'origine.
- [Electric Dreams C64 1986](https://www.computinghistory.org.uk/det/12738/Aliens/) ≠ [Activision C64 1986](https://www.c64-wiki.com/wiki/Aliens_%28Activision%29) ≠ [*Alien* 1984](https://www.lemon64.com/game/alien-argus-press-software).

## C. Préparation des sprites réellement manquants

Chaque fiche du lot précise ses **pièces séparées** : modèle, variations de couleurs, griffes, queue, masque, charge, projectile, effets d'impact, dégâts, animation de mort et éléments mobiles. Le pipeline visé reste la fidélité visuelle aux **images de la bonne version commerciale**, sans affirmer qu'un extrait de gameplay produit de lui-même une vue arrière homologuée.

La validation de fusion s'exécute depuis Survivor avec :

```bash
python3 scripts/validate_alien_base_federation_v78.py
```

Elle recalculera les empreintes de **96 fichiers** et celle de l'addendum v0.78, vérifiera les IDs, les sources vidéo et les exclusions retail, et refusera une divergence silencieuse.

**Statut de livraison :** catalogue documentaire centralisé et nouvelles recherches structurées ; **aucun sprite 1:1 final, aucune permission d'image et aucune animation de jeu nouvelle validée** par cette opération. Le prototype technique du jeu reste en v0.65.
