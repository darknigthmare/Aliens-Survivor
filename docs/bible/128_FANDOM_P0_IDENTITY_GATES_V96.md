# 128 — P0 Fandom : identités, armes et parties mobiles (v0.96)

**30 novembre 2026.** La recherche de référence continue depuis la [bible v0.92](126_FANDOM_XENOPEDIA_DIFFERENTIAL_V92.md) et le [complément artiste v0.95](127_DARK_DESCENT_CREATOR_SOURCES_V95.md). Cette passe n'ajoute pas une liste arbitraire de castes : elle **isole 11 sujets P0**, leurs éditions et **8 homonymies** pouvant produire de faux sprites 1:1.

**Autorité** : `darknigthmare/alien_base`, document `docs/SURVIVOR_FANDOM_P0_IDENTITY_GATES_V96.md`. [Copie locale vérifiable](../../data/franchise/references/fandom-p0-identity-gates-v96.json), blob Git identique `4c349826eea2c8bc64e3382b0c075aa90ecf8ae4`. Le jeu n'interroge pas le dépôt privé.

## Fiches en attente de preuve visuelle

| Oeuvre | Pistes | Composants séparables pour production ultérieure |
|---|---|---|
| *Aliens* arcade Konami 1990 (GX875) | **Egg-shaped Alien** | Boss, masse dorsale, orbes orbitaux **individuels**, FX de réapparition et collision ; phase de saut à confirmer |
| Idem | **Starry-faced alien** | Corps, tête radiale, projectile acide, impact et animation mort |
| Idem | **Walled alien** | Ancrage au mur, tête vulnérable, tentacules **segmentés**, cocons éjectés et changement de palette |
| *Alien³* SNES | **Dog Queen** | Corps de boss, pattes, tête, nuage acide/projection, zone au sol ; aucune assimilation à la Queen des films |
| *Alien* (1979) / RPG | **ASSO-400**, **RXF-M5** | Props, arme, harpon et câble détachés ; pistolet et visée. Nom de nomenclature RPG distinct des plans du film et du contenu coupé |
| *Alien: Romulus* et figurine | **Scorched Xenomorph** | Tête, dôme, mâchoire interne, mains et queue ; tête alternative NECA = **accessoire de jouet**, pas une preuve d'apparence film |
| *Aliens: Dark Descent* | **Titan** | Réutiliser la provenance de concept v0.95 ; ajouter les captures du **boss livré** seulement après revue |
| *Alien: Earth* | **Drone Maginot**, **Tick**, **Trypanohyncha Ocellus** | Identité et épisodes d'abord ; 1 individu Xéno ≠ 2 organismes distincts et non-Xénos |

Les images d'une figurine, d'une capture de titre, d'un longplay sans horodatage ou d'un concept ne suffisent **jamais** à valider un sprite de la cible. **3/11** restent sur sources communautaires seules. Deux seulement ont des pages de fabricant/artiste précisément ciblées, sans validation du design final du média.

## Collisions à interdire dans les imports et le générateur de sprites

- **M42A vs M42C vs M4RA** : livre et RPG, AVP: Extinction/2010, puis Colonial Marines, chacun sa version. Le nom de concept coupé « M42A » n'est pas une arme finie M42A du jeu ACM.
- **RXF-M5 vs N79** : accessoire du Nostromo puis nom RPG distinct du pistolet Fireteam Elite.
- **Harpon Ripley vs speargun Yautja** : pas le même objet ; câble, projectile et contexte de sas doivent rester séparés.
- **Scorched / NECA**, **Titan concept / boss in-game**, **Maginot Xeno / autres spécimens**, **boss Konami / castes cinéma**, **Killscreen Generator Yautja / pouvoir biologique Xéno** : interdiction d'alias automatiques.

## Implications gameplay — uniquement contrat prévu

**Avant programmation**, créer des IDs de projet par oeuvre/édition et des sprites atomiques, puis : télégraphie, états, hitboxes de chaque sous-partie et projectiles indépendants ; vérifier la cohérence en vue 3/4, lisibilité avec hordes, 30/60 FPS et traitement de l'acide. Les comportements listés dans le JSON sont des **interprétations de gameplay non codées**, pas un moveset officiel.

**Statut** : 11 fiches recherchées, 8 garde-fous, **0** sprite / vue 1:1 approuvée, **0** caste officielle nouvelle, **0** gameplay ajouté. Rien n'est promu dans les 125 tâches artistiques déjà historiques.

Validation locale : `python3 scripts/validate_fandom_p0_v96.py` ; CI intégrée. Le contrôle vérifie la **parité des blobs Git**, les **11 noms de P0 v0.92**, les références et les statuts conservateurs. Il ne teste pas le contenu d'URL, n'ouvre pas les images et n'exécute pas de test de jeu.
