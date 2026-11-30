# 110 — Castes originales et variantes encore sous-référencées (v0.80)

**30 novembre 2026** · Référence de recherche commune : **Alien_base v0.80** — PR #35, commit `c56240803edce39ddbad14586eb3d8776e18f68d`.

Suite du [chapitre 109](109_ORIGINAL_CASTES_AND_VARIANTS.md), la v0.80 ne renomme aucune lignée et n’ajoute pas d’espèce canonique arbitraire. Elle reprend dans Survivor **18 dossiers ciblés** et **six fiches anatomiques originales KESTREL-9**, issus du [registre central](../../data/franchise/references/original-caste-deep-dive-v80.json), en complétant les **six tâches existantes** du [backlog artistique](../../data/art-backlog.v1.json). Les **125 tâches** historiques sont conservées, avec 0 asset produit.

## Compléments importants réellement retrouvés

### Konami 1990 : une même caste peut avoir des animations de région différentes

Le [guide AVP Galaxy](https://www.avpgalaxy.net/games/aliens-arcade/), le [guide GameFAQs](https://gamefaqs.gamespot.com/arcade/583941-aliens/faqs/10271) et [Arcade-History](https://www.arcade-history.com/game/63/aliens-model-gx875) établissent les différences de **version japonaise** suivantes :

- **Adulte surgissant du mur**, dans les conduits au Stage 5 : pose, angle et animation particuliers ; **pas une nouvelle caste établie**.
- **Reine qui lance des doubles d'elle-même** : flash blanc, images-projectiles et attaques propres à l'édition japonaise ; **aucune raison de créer une nouvelle Reine**.
- **Shrinky-Dink miniaturisé entouré d'un anneau orange**, plus une rencontre où un des quatre quitte le combat après sa transformation.
- Adultes et Facehuggers à **palette régionale différente**, tir 3-Way avec couleur de faisceau modifiée, ennemis volants remplaçant les coupeurs de câble dans l'ascenseur.

La solution d'assets est de produire **palette, animation, projectile et VFX séparés** avec un identifiant `KON90-JP` ou `KON90-WORLD`, pas d'enregistrer huit nouvelles castes.

### Evolution : lignée hôte Berserker en deux étapes

La [fiche de communauté Berserker-Alien](https://avp.fandom.com/wiki/Berserker-Alien) distingue un adulte **ajouté via mise à jour** et un **Chestburster de la cinématique de fin**. La jeune forme est décrite avec mandibules tandis que le modèle adulte n'en possède pas clairement ; ces apparences doivent être **comparées au bon correctif iOS/Android**. Une même lignée hôte, deux modèles distincts et aucune fusion automatique avec le Predalien du film AVPR.

### Kenner : créations exclusives et confusions de noms

- **Hive Warrior Alien, série Hive Wars (1998)** : [article dédié](https://www.lulu-berlu.com/aliens-kenner-hive-wars-hive-warrior-alien-a2348.html) et [catalogue de la gamme](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&mode=1&series=alienskenner&ssid=-1).
- **Arachnid Alien** de l'assortiment **Drake vs Arachnid**, distinct visuellement et historiquement de l'**Arachnoid** de Capcom CPS2.
- **Reine du Queen Hive Playset** : variante de sculpture et accessoire du jouet, pas une autre caste royale.
- Le nom **« Lasershot Alien »** reste en quarantaine, car la gamme connaît notamment un **Lasershot Predator** ; ne pas inventer de Xénomorphe sur une erreur d'attribution.

### Capcom, Armageddon et Infestation

La **Royal Guard** de Capcom est décrite parfois comme un Prétorien, mais ses animations, modèle et palette **restent propres à Capcom 1994**. La **Chrysalis du Round 7** n'est pas une nouvelle espèce malgré les différences de couleur ou de PV.

Raw Thrills décrit [*Aliens: Armageddon*](https://rawthrills.com/games/aliens-armageddon/) comme **quatre chapitres avec de nouveaux ennemis Xénomorphes**, mais les neuf noms détaillés viennent principalement d'un [bestiaire communautaire](https://avp.fandom.com/wiki/Aliens%3A_Armageddon) : garder chaque nom en statut `source à confronter au modèle en jeu`.

Le dernier boss d'*Infestation*, surnommé **« Uber Queen »** dans la description d'un longplay, peut être simplement une variante de rencontre Reine, faute de libellé officiel homologué.

## Six morphologies originales : première vraie spécification anatomique

Les créatures existaient dans `data/original-expansion.json` comme **ennemis spécialisés**. Elles reçoivent maintenant un **concept d'anatomie proposé**, une fonction au sein de la ruche, leurs armes biologiques distinctes, contre-mécaniques et animations.

| Original KESTREL-9 | Parent initial | Forme proposée et attaques |
|---|---|---|
| Maçon de résine | `ori_resin_worker` | Glandes de résine dorsales, avant-bras producteurs, projection de résine et fermeture d'accès |
| Coureur saumâtre | `ori_brine_runner` | Longue queue en quille, doigts élargis, nage/sprint en eau saumâtre |
| Veilleur d'ovomorphes | `ori_chamber_guardian` | Carapace ventrale, collerette protectrice, défense des nids, balayage de queue |
| Rempart des scories | `ori_slag_bulwark` | Carapace striée de résidus métalliques, épaules larges, poussée massive et projections de débris |
| Plieur de gaines | `ori_conduit_lurker` | Articulations repliables, crâne étroit, déplacement dans conduits et plafond |
| Réservoir corrosif | `ori_acid_ambusher` | Sacs thoraciques acides, projection contrôlée, éclaboussures et flaques séparées |

Ces propositions **ne sont ni des castes officielles ni six nouvelles espèces biologiques confirmées**. Aucune origine d'hôte, évolution reproductive ou taille exacte n'est imposée sans design review. Pour chaque variante, les tâches du backlog disposent désormais de `casteCandidateV80`, avec 8 directions de sprite ciblées, poses front/dos/profil, animations et composants mobiles détaillés.

## Format de rendu et séparation des assets

**Une entité par fichier, orientation et frame** (pas de collage avec arrière-plan dans les sprites d'ennemis) : personnage de base, tête/dôme, queue, avant-bras, projectiles, glandes, résine/eau/acide/scories et ombre au sol. Les feuilles de contacts sont des outils QA, jamais un asset isolé de production. La caméra 3/4 top-down et les proportions d'origine de Survivor imposent des vues exploitables dans toutes les directions ; les designs entièrement originaux doivent être cohérents avec l'univers tout en restant identifiés comme fan-game.

Chaque capacité a une cinématique explicite : télégraphe → charge/pose → action → projectile/impact → récupération → mort. Les glandes et les appendices mobiles ne doivent pas être « peints » sur un corps réutilisé si leur animation est indépendante.

## Validation

```bash
python3 scripts/validate_original_castes_v80.py
```

Vérifie **l'égalité de blob Git avec Alien_base**, les 18 dossiers de recherche, les six morphologies et l'enrichissement des six tâches historiques sans gonfler le backlog. **Aucun asset n'est présumé prêt ni aucune licence acquise**.

**Statut actuel :** recherche et spécifications de production intégrées, mais **0 image finale, 0 vue 1:1 certifiée, 0 création biologique canonique nouvelle, 0 comportement nouvellement implémenté**.
