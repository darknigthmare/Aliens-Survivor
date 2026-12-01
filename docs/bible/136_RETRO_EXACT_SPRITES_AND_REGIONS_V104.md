# 136 — v1.04 : sprites rétro identifiés, mais sans fausse certification 1:1

**1 décembre 2026.** Après la [matrice Fandom v1.03](135_FANDOM_ALL_214_ROLLUP_V103.md), l'audit recherche la **source exacte de chaque visuel** (jeu, région, sprite d'origine, effecteur, décor, costume). Deux fichiers viennent d'`alien_base`, copiés **octet pour octet** :

- [**Capcom CPS2 1994 — 22 fiches de sprites nommées**](../../data/franchise/references/capcom-cps2-named-sheets-v104.json) — SHA Git `1898aae9cbde8ee63d8661999a2429a646a13764`.
- [**Konami GX875 1990 — 12 variantes régionales documentées**](../../data/franchise/references/konami-gx875-regional-sprite-matrix-v104.json) — SHA Git `9624467f76a968243468579445a82297881028ae`.

## Capcom 1994 : nouveaux liens précis, aucun nouveau modèle en jeu

La page [**Alien vs. Predator (Capcom, arcade)** chez The Spriters Resource](https://www.spriters-resource.com/arcade/alienvspredator/) liste **24 éléments** : **3 personnages jouables**, **19 fiches d'ennemis/boss** et **2 éléments divers** (`APC` et `Character Select`). Les **22 fiches nominatives** ont une URL individuelle ; la source est **un catalogue d'extraction tiers**, non un dépôt officiel d'assets libres de droits.

Parmi les fiches de boss/ennemis figurent onze noms de Xénomorphes, de groupes ou de stades biologiques, un **décor de ruche**, et sept ennemis ou équipements humains/Predator. Les 22 pages sont indexées dans le JSON, y compris les quatre déjà connus depuis v97.

| Fiche | Localisateur nominatif | Pièces/erreurs à vérifier |
| --- | --- | --- |
| **Alien Queen** | [asset 102122](https://www.spriters-resource.com/arcade/alienvspredator/asset/102122/) | Cette fiche date de **2018** : l'ancienne remarque de **2017** disant qu'aucune fiche Queen n'existait est obsolète. La crête, le corps et la queue sont à inspecter par frames ; pas de mélange avec Queen Konami 1990 ou film 1986. |
| **Royal Guard** | [asset 55355](https://www.spriters-resource.com/arcade/alienvspredator/asset/55355/) | **Pas** d'identité 1:1 présumée avec Palatine/Elite Guard comics/RPG ; vérifier le sprite CPS2 réel. |
| **Chrysalis** | [asset 55354](https://www.spriters-resource.com/arcade/alienvspredator/asset/55354/) | Carapace, pattes, queue et poses ; fig NECA séparée. |
| **Razor Claws** | [asset 102110](https://www.spriters-resource.com/arcade/alienvspredator/asset/102110/) | Lames/claws, portées, FX, état de frappe ; fig NECA séparée. |
| **Alien Defender** | [asset 52866](https://www.spriters-resource.com/arcade/alienvspredator/asset/52866/) | Garde et posture propres à ce jeu, pas Sentry de Fireteam/Extinction. |
| **Alien Smasher** | [asset 52835](https://www.spriters-resource.com/arcade/alienvspredator/asset/52835/) | Boss/ennemi CPS2, ne pas recycler un autre « Smasher ». |
| **Power Loader** | [asset 102024](https://www.spriters-resource.com/arcade/alienvspredator/asset/102024/) | Machine, pinces, bras mécaniques et pilote séparés ; non Xénomorphe. |
| **Egg Chamber** | [asset 113847](https://www.spriters-resource.com/arcade/alienvspredator/asset/113847/) | Salle/prop fixe, pas un « egg-shaped Alien » de Konami ni nouveau monstre. |

**Absence relevée :** la fiche nommée `Arachnoid` n'existe pas dans **les 24 lignes du catalogue observé**, même si l'ennemi est mentionné dans des archives de gameplay. Cette absence concerne **l'index actuel**, pas le personnage en jeu. La revue d'images de NECA et une capture de gameplay de 1994 sont des sources **différentes**.

## Aliens de Konami (1990) : les régions changent le gameplay et les sprites

La [FAQ originale de Cypher sur GameFAQs](https://gamefaqs.gamespot.com/arcade/583941-aliens/faqs/10271), partie VI, décrit **12 ensembles de variations US/World contre Japon**. Les données restent `RESEARCH_ONLY`, car les frames des builds exacts MAME n'ont pas été auditées en face-à-face.

- **Version japonaise :** les deux séquences APC sont supprimées, ainsi que l'histoire de Newt. Quatre Shrinky-Dink deviennent trois boss combattus ; une nouvelle vue d'Alien surgit du mur en zone de conduits ; un petit Alien isolé possède un **anneau d'énergie orange**.
- **Palettes :** aliens adultes maron/pourpre selon la région, Facehuggers verts/ton chair ; **3-Way** avec rayons violets contre orange. Ce sont des palettes **et des projectiles d'arme**, pas de nouvelles castes ou armes dans la continuité cinéma.
- **Reine finale :** version occidentale décrite avec souffle/jet sortant de sa bouche ; version japonaise décrite avec **images multiples de la Queen comme projectiles** après flash blanc. **Conserver deux types de projectiles séparés** : `western_breath_projectile` et `japanese_clone_image_projectile`, sans créer plusieurs Queen.
- **IA/stages :** la Queen japonaise charge même face au Power Loader ; l'ascenseur reçoit des ennemis volants qui n'endommagent pas les câbles. Les différences de zone et de collisions ne sont pas un nouveau biome complet.

## Prochain contrat artistique

Les fiches indiquent les membres/objets atomiques à comparer : queue, mâchoire interne, griffes, ressorts, bras mécaniques, tirs, projectiles, FX et hitboxes. Un éventuel rendu top-down/3⁄4 doit rester **adapté** à cette vue : il ne faut pas inventer une vue dorsale « photographique officielle » quand seule une pose latérale a été trouvée.

Les contrôles `python3 scripts/validate_retro_source_v104.py` et `python3 scripts/export_retro_source_v104.py --csv` produisent une file de **34 dossiers** (22 + 12), **sans recopier 34 images ni dupliquer les 1 284 tâches QA historiques**.

**0 sprite 1:1 approuvé, 0 frame certifiée, 0 droit commercial, 0 nouveau gameplay implémenté par cette passe.**
