# 111 — Castes originales de jeux : preuves visuelles et backlog de sprites (v0.81)

**30 novembre 2026** · Suite du [chapitre 110](110_ORIGINAL_MORPHS_MEDIA_QA.md). Le [référentiel `alien_base`](https://github.com/darknigthmare/alien_base/pull/36) est l'autorité. Cette passe recoupe le gameplay de deux jeux arcade avec la mise à jour mobile d'*AVP: Evolution*.

## Livrables

- [Registre des 16 créatures et deux armes](../../data/franchise/references/game-original-visual-queue-v81.json), **copie de blob Git identique à `alien_base`** (règles de source/édition et incertitudes conservées).
- [Backlog d'assets spécifique aux références](../../data/media-original-art-backlog-v81.json) : **18 tâches distinctes** (11 ennemis, 5 boss, 2 armes), toutes en état `MISSING`.
- [Prompts d'art séparés par forme et par arme](../art/GAME_ORIGINAL_SPRITE_PROMPTS_V81.md), une image finale par vue et frame, 8 directions, appendices et projectiles isolés.
- L'[exporteur d'ordres de production](../../scripts/build_production_workorders.py) inclut maintenant **144 sous-tâches** supplémentaires (8 × 18) sous l'origine `media_reference_only_not_playable_roster`. Les **125 anciennes tâches artistiques et les données de gameplay restent intactes**.
- [Contrôle de source et des tâches](../../scripts/validate_media_originals_v81.py), à exécuter dans GitHub Actions.

## Recherches ciblées

| Jeu | Formes à illustrer | Référence et réserve |
|---|---|---|
| *Aliens: Armageddon* (2014) | 9 : Royal Facehugger, Flying Facehugger, Giant Chestburster, Brown Drone, Hexapodal Flying Drone, Hexapedal, quadrupède à épines, géant à crête, Giant Flying Queen | [Raw Thrills](https://rawthrills.com/games/aliens-armageddon/) confirme le jeu, ses quatre chapitres et ses « new alien enemies » ; les noms de chaque forme proviennent surtout d'un [bestiaire communautaire](https://avp.fandom.com/wiki/Aliens%3A_Armageddon) à confronter aux images |
| *AVP* Capcom (1994) | 6 : Chrysalis, Razor Claws, Arachnoid, Defender, Smasher, Royal Guard | [Index arcade](https://www.spriters-resource.com/arcade/alienvspredator/) : cinq planches nominatives retrouvées, Arachnoid non listé dans cet index ; [NECA 2018](https://toywiz.com/neca-alien-vs-predator-arcade-appearance-aliens-assortment-exclusive-7-inch-figure-razor-claws-chrysalis-arachnoid/) confirme les trois figurines adaptées |
| *AVP: Evolution* iOS/Android (mise à jour 23 avril 2013) | Berserker-Alien **jouable**, plus Shuriken et Plasma Railgun Predator ; Chopper Predator également jouable | [Article daté TouchArcade](https://toucharcade.com/2013/04/24/avp-evolution-updated-with-new-characters-weapons-missions-and-more/) et [Pocket Gamer France](https://www.pocketgamer.fr/articles/006849/une-grosse-mise-a-jour-pour-avp-evolution/) ; la géométrie du Berserker reste non homologuée |

## Décisions de fidélité

1. **Armageddon :** les neuf morphologies listées ont des besoins de dessin différents, mais les appellations précises ne deviennent pas officielles par la seule présence sur une wiki. Brown Drone reste une variante de palette/morphologie potentielle. Le quadrupède dorsal possède une **arme biologique à projectile détaché** ; le Hexapodal Flying Drone n'est pas le même asset que le Hexapedal terrestre.
2. **Capcom :** la véritable géométrie CPS2 l'emporte sur les figurines **NECA 2018**, qui montrent une sculpture et des articulations réinterprétées. **Arachnoid** a des repères de boss (deux vidéos), même s'il manque une planche à son nom dans le site consulté. **Defender**, **Smasher** et **Royal Guard** doivent disposer de sprites indépendants, pas d'un simple Warrior recoloré.
3. **Evolution :** l'ancien statut « Berserker Alien seulement hypothétique » est corrigé : **sa jouabilité après la mise à jour du 23 avril 2013 est documentée**. Son modèle exact, ses aptitudes et le lien anatomique avec son Chestburster final restent à vérifier dans le build de 2013. Le jeu remastérisé de 2015 n'est pas la preuve du modèle d'avril 2013. Les deux armes Predator sont **des armes nouvelles**, pas des castes Xénomorphes.
4. **Production :** chaque nom d'organisme reste *lié à son média précis*. Ni les figurines Kenner, ni les sculptures NECA, ni les versions d'autres jeux ne sont des modèles de substitution 1:1.
5. **Pipeline :** un sprite par fichier, animations de plusieurs directions, extraction séparée des parties mobiles, micro-animations et FX. Les feuilles de contact ne sont que des outils QA et ne remplacent pas les exports.

## Repères des deux campagnes filmées

[Armageddon longplay A](https://www.youtube.com/watch?v=S-0CiSTaI3k) : **03:01**, **09:39**, **16:50**, **23:14** (début des chapitres 1–4) ; [longplay B](https://www.youtube.com/watch?v=Ncju7gQB1UI) : **01:37**, **09:10**, **17:12**, **23:36**. On ne connaît **pas encore la minute exacte de chaque xénomorphe**.

[AVP Capcom 1994 longplay](https://www.youtube.com/watch?v=NVyv_4CWA94) : Chrysalis **03:14**, Razor Claws **08:00**, Arachnoid **10:17**. [Compilation boss](https://www.youtube.com/watch?v=UTdIpbs7BAY) : respectivement **00:27**, **01:29**, **02:34**. Ces repères sont fournis par les auteurs et restent à contrôler frame par frame.

## État de la production

Le registre apporte une file prête pour la recherche et le dessin, **pas des fichiers PNG déjà fabriqués**. Les 18 nouvelles tâches et leurs 144 étapes restent `MISSING`, la jouabilité n'est pas intégrée et aucun droit de copie des médias tiers n'est acquis. **Nombre de sprites finaux certifiés 1:1 : zéro.**
