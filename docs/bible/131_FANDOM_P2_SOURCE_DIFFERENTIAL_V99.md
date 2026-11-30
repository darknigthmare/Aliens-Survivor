# 131 — P2 Fandom : 25 médias identifiés, 44 sources mal catégorisées, 71 manques (v0.99)

**30 novembre 2026.** Après le [chapitre 130 v98](130_FANDOM_P2_MEDIA_EDITIONS_V98.md), ce dossier reprend exclusivement **les 96 P2 qui n'avaient que le titre d'une catégorie communautaire pour justification de leur nom**. Le [manifeste synchronisé avec `alien_base`](../../data/franchise/references/fandom-p2-source-differential-v99.json) garde les **96 IDs exacts** et contient **25 approfondissements documentaires**. SHA Git du JSON central et de cette copie : `19b87047659d9709962f905cc6ef5815e60b19b4`.

## Première correction systématique

**44** fiches avaient hérité à tort du lien générique `GAME_CATEGORY` : **10 hôtes**, **27 faunes non-Xénomorphes**, **7 crossovers**. L'original de v0.92 contenait leurs vraies catégories wiki (HOSTS/NONXENO/CROSSOVER) ; la v99 les rétablit comme **périmètre de recherche** sans modifier les archives. Cela ne prouve toujours pas leur œuvre d'origine, sauf indication d'une source précise.

## Cinq passes documentaires renforcées

### 1 — *Predator: Badlands* (Genna, 2025)

- **Bud** : juvénile Kalisk, non une nouvelle espèce. [Conception du Kalisk et du Bud adulte par Jerad S. Marantz](https://jsmarantz.artstation.com/projects/nJKl0O) : l'artiste explique qu'une idée de blindage organique fut abandonnée au profit d'autres solutions pour le design final. Distinguer concept précoce, dessin approuvé à l'époque et créature filmée.
- **Bone Bison** : [concepts du créateur](https://jsmarantz.artstation.com/projects/NqOo21) et [interview du réalisateur](https://filmmakermagazine.com/132542-interview-dan-trachtenberg-predator-badlands/) ; bec pour écarter Razor Grass, plaques protectrices, corps quadrupède et armure récupérée par Dek = **animal + prop de costume**, deux jeux de ressources visuelles.
- **Razor Grass** : danger de niveau (collision et VFX) et matériau de fouet ; **pas un PNJ ni une caste**. **Rock Biter** : silhouette d'un organisme gigantesque **en arrière-plan**, pas assez de vues pour un boss 1:1 validé.

### 2 — Jeux et éditions distincts

- **Drone (Mendel)** : [trailer du jeu mobile *Alien: Blackout* publié par D3 Go!](https://www.youtube.com/watch?v=QzWQwBEmkGw), jeu sorti en 2019 ; sans identité commune automatiquement certifiée avec les drones de *Alien: Isolation* (2014).
- **Gunnison Queen** : attribuée au [jeu *Aliens vs Predator: Requiem* PSP (2007)](https://gamefaqs.gamespot.com/psp/942783-aliens-vs-predator-requiem/data) par la fiche wiki. L'édition PSP est réelle ; **la capture de ce boss précis reste non vérifiée**.
- **Queen (LV-412)** : Reine individuelle de *AVP: Evolution* (2013) capturée par des Super Predators, à produire seulement après identification de la bonne scène et du bon build.
- **Queen (Katanga)** : finale de *Aliens: Fireteam Elite* (2021), garder son environnement de raffinerie et les phases de poursuite propres au jeu.

### 3 — Comics / jeu de rôle / roman

- **Goreburster (Kidnapped)** : [Aliens: Kidnapped #1 (1997)](https://www.comics.org/issue/337171/?display=list) et [notice détaillée qui rattache le nom XX121AB au jeu de rôle de 2021](https://www.avpcentral.com/goreburster). Différencier l'animal immature du comic, son nom RPG ultérieur et l'effet résiduel toxique rose.
- **Bol'Shoy** : Biodrone expérimental nommé dans *Colonial Marines Operations Manual* (2021) ; **un individu**, pas une seconde caste XX121B. **Reapers** : humanoïdes d'une BD Dark Horse de 1991, pas les insectes de la nouvelle homonyme *Reaper* de 2017.
- **Trixie** : Drone de *Aliens: Labyrinth* équipé d'un harnais métallique ; **Ol' Blue** et **Mozart** : deux individus distincts dans *Aliens: Music of the Spears*, l'un pisteur muselé et l'autre captif d'expérimentation sonore.
- **Wraith** : Xénomorphe blanc de *Aliens: Wraith* (1998), sans preuve d'un nouveau génome. **Rhynth** : bétail hôte des comics de Ryushi, sans identité de Xénomorphe.
- **The Alien (USSCS Snark)** : design **de la BD tirée d'un scénario non tourné d'Alien**, pas modèle original du film de 1979. **The Dragon** : Runner individuel d'*Alien³*, chien hôte en cinéma 1992, bœuf en version Assembly Cut 2003 ; ne pas dupliquer automatiquement l'adulte.

### 4 — Humains hôtes et évènements séparés

**Hannah** (*Alien: Harvest*, 2019), **Kay Harrison** (*Alien: Romulus*, 2024) et les **membres de l'équipage Xarem** (*Alien Resurrection*, 1997) doivent être identifiés comme humains. Leurs costumes, portraits et événements d'infestation peuvent former des tâches distinctes, mais jamais de nouvelles castes de Xénomorphes.

### 5 — Crossovers indépendants

**Killer Croc Xenomorph**, les **hybrides de Catherine Fortune** (*Batman/Aliens II*, 2003) et la **Queen de Mega-City One** (*Judge Dredd vs. Aliens: Incubus*, 2002–03) restent des designs de crossover sous licence, hors de la continuité cinéma. Les six hybrides Arkham (Dent, Crane, Fries, Isley, Joker et Croc) sont à cataloguer par personnage et scène, non six espèces primaires.

## Couverture et production

| Mesure documentaire | Valeur |
| --- | ---: |
| Restes P2 historiques examinés | **96** |
| Fiches avec nouvelles références ciblées | **25** |
| Fiches dont l'œuvre exacte reste à chercher | **71** |
| Liaisons génériques incorrectes identifiées | **44** |
| Tâches de preuve v98 **réutilisées** | **576** |
| Nouveaux sprites 1:1 approuvés | **0** |

`python3 scripts/validate_fandom_p2_source_v99.py` contrôle les identités, liens et garde-fous. `python3 scripts/export_fandom_p2_source_v99.py --csv` exporte la **matrice enrichie de 96 lignes**, sans dupliquer les 576 ordres QA de la v98.

**Une référence d'auteur ou de wiki ne fournit pas l'autorisation de reproduire un art tiers.** L'emplacement du sprite, sa vue, les hitboxes et la qualité 1:1 restent à examiner avec le vrai film/jeu/comics ou avec l'œuvre illustrée sous licence.
