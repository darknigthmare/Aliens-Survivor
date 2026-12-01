# 137 — Konami 1990 : les boss « Egg-shaped », « Walled » et « Starry-faced » (v1.05)

**1 décembre 2026.** Ce chapitre poursuit les P0 de [v0.96](128_FANDOM_P0_IDENTITY_GATES_V96.md) après les [différences US/JP v1.04](136_RETRO_EXACT_SPRITES_AND_REGIONS_V104.md). Il confronte trois **noms communautaires** à des noms descriptifs donnés par la [FAQ GameFAQs/Cypher publiée en 2000](https://gamefaqs.gamespot.com/arcade/583941-aliens/faqs/10271), stages 3, 5 et 7. Le [registre central du jeu](../../data/franchise/references/konami-p0-boss-alias-crosswalk-v105.json) est une copie identique d'`alien_base`, blob SHA `a6e2aba068f2305f9548d760d4b8c4c9650e44a0`.

## Correspondances possibles, pas nouvelles castes

| P0 v0.92 | Désignation du guide | Niveau de confiance |
| --- | --- | --- |
| [**Egg-shaped Alien**](https://avp.fandom.com/wiki/Egg-shaped_Alien) | Pod-Bearing Beetle Alien | **Correspondance comportementale forte mais pas vérifiée par comparaison de captures originales.** |
| [**Walled alien**](https://avp.fandom.com/wiki/Walled_alien) | Resin-Encased Tentacled Alien | **Correspondance structurelle forte, non certifiée par image.** |
| [**Starry-faced alien**](https://avp.fandom.com/wiki/Starry-faced_alien) | Alien orange à projectile dans le segment du Power Loader | **Ambigu** : pas de nom Starry-faced dans la FAQ ; projectile qualifié « feu » par la FAQ et « acide » par le wiki. |

## Découpe mécanique et source avant tout sprite

### Egg-shaped : le même boss possède deux rencontres

**Stage 5**, premier combat contre le Beetle : le guide signale une protection orbitale faite de pods **indestructibles**. **Stage 7**, second combat : ces pods deviennent **destructibles et réapparaissent**.

Les pièces à vérifier : `beetle_main_body`, `egg_shaped_dorsal_mass`, `orbiting_pod_individual`, `shield_formation`, `pod_respawn_fx`, `body_hitbox`. Les orbes restent des **éléments mobiles indépendants**, leur rôle de « réceptacle de Facehugger » n'étant pas confirmé par le guide. **Ne pas créer une caste supplémentaire parce que les pods changent de règles en stage 7.**

### Walled : boss fixe avec démembrement progressif

Au stage 3, une créature emprisonnée dans une paroi de résine possède **deux tentacules/membres destructibles**, une tête vulnérable et une seconde phase projetant des cocons **rebondissants**, décrits comme **non éclos pendant ce combat**.

Les sprites candidats doivent être **séparés** : `resin_wall_anchor`, `stationary_head_target`, `left_tentacle_segments`, `right_tentacle_segments`, `severed_arm_fx`, `bouncing_cocoon_projectile`, `impact_fx`. Ni l'`Egg Chamber` Capcom CPS2, ni une reine de cinéma ne fournissent des références substituables.

### Starry-faced : ne pas deviner le matériau du projectile

Le wiki évoque une tête étoilée et des tirs acides, tandis qu'au stage 3 la FAQ décrit un **Alien orange crachant des boules semblables au feu**. Ce sont des indices de scène, **pas encore une identification croisée vérifiée**.

Créer uniquement une **fiche de contrôle** avec `star_shape_head_unverified`, `orange_or_brown_body_by_region`, `vertical_blocker_pose`, `ranged_round_separate`, `projectile_impact_fx`. Le projectile doit rester `unknown_material_until_original_frame` tant qu'on n'a pas inspecté le bon build.

## Gate visuel nécessaire avant toute génération « 1:1 »

Il faut retrouver les séquences du jeu d'origine, enregistrer **région et version du ROM**, stage, screenshot original ou timecode, proportion taille/pose, palette, angle, animation, et identifier la séparation corps/tentacule/orbe/projectile/FX. Sans ces données, une image peinte en vue 3/4 sera une **adaptation originale** et non un frame officiel.

`python3 scripts/validate_konami_p0_v105.py` contrôle les trois IDs P0, le SHA du registre, les phases, les écarts de sources et le statut non approuvé. Cette passe **ne crée pas trois nouveaux boss jouables ni de nouveaux assets** : elle approfondit trois dossiers existants, sans dupliquer leurs tâches QA.
