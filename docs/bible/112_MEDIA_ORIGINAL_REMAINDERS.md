# 112 — 21 morphologies et variantes restantes : contrôle intersupports (v0.82)

**30 novembre 2026.** Le [dépôt central `alien_base`](https://github.com/darknigthmare/alien_base/pull/37) reçoit la source ; ce dépôt conserve la **copie figée** et les règles de gameplay propres à *Aliens: Survivor*. Suite du [chapitre 111](111_GAME_ORIGINAL_VISUAL_QA.md).

## Portée exacte : 37 candidats couverts sans double comptage

- **v79 :** 37 pistes de morphologies ou variantes par média, dont des figurines et des rôles non-canoniques.
- **v81 :** 16 dossiers d'art (9 *Aliens: Armageddon*, 6 *AVP* Capcom, 1 *Evolution*) + 2 armes Predator déjà inventoriées.
- **v82 :** **21 pistes restantes**, plus 6 lots d'éléments d'attaque ou FX non traités comme des castes supplémentaires. Les 37 pistes ont désormais au moins un dossier v81 ou v82, mais **la couverture du backlog ne signifie pas fidélité visuelle certifiée**.

[Registre v82](../../data/franchise/references/media-original-complementary-visual-queue-v82.json) · [Prompts visuels](../art/MEDIA_ORIGINAL_COMPLEMENT_PROMPTS_V82.md) · [Validateur](../../scripts/validate_media_originals_v82.py).

| Support | Nombre | Noms / limites |
|---|---:|---|
| Konami *Aliens* arcade 1990 | 4 | Shrinky-Dink quartet, miniature bouclée protégée (édition JP), Flying Alien, humains mutés. Ces derniers **ne sont pas des Xénos** ; palette/région ne vaut pas caste. |
| *Aliens vs Predator: Extinction* 2003 | 3 | K-Series Praetorian, K-Series Queen, Predalien Queen. Les deux K-Series sont une souche expérimentalement modifiée ; la Predalien Queen ne se confond pas avec le film *AVP-R*. |
| *Aliens: Infestation* 2011 | 2 | Jockey-Xenomorph et Gorilla Alien Praetorian ; boss DS, **pas** des reprises 1:1 des jouets Kenner. |
| *Alien vs Predator* SNES 1993 | 3 | Aquatic (alias uploader Croc), Bat (alias uploader Gargoyle), Snake ; modèles et pouvoirs propres à la version SNES. |
| Kenner 1992–1998 | 9 | King, Flying Queen, Queen Facehugger, Rhino, Killer Crab, Wild Boar, Night Cougar, Swarm et Hive Wars Acid Alien ; sculptures/packaging à reconstituer séparément. |

## Sources et niveaux de preuve

Le [manuel *Extinction*](https://gamingalexandria.com/ps2/Aliens%20Versus%20Predator%20Extinction/Aliens%20Versus%20Predator%20Extinction%20-%20Manual.pdf) atteste les ramifications Prétorien → Reine/Carrier/Ravager, **pas les modèles K-Series précis**. [AVP Galaxy](https://www.avpgalaxy.net/games/avp-extinction/aliens/) et [StrategyWiki](https://strategywiki.org/wiki/Aliens_versus_Predator%3A_Extinction/Walkthrough) fournissent les pistes K-Series, qui exigent inspection directe du build.

[Nintendo France](https://www.nintendo.com/fr-fr/Jeux/Nintendo-DS/Aliens-Infestation-270000.html) atteste le jeu DS, mais **pas les noms des deux boss**. [Longplay Infestation](https://www.youtube.com/watch?v=deZMyVTMW6M) : chapitres annoncés à **1:36:38** (Jockey) et **3:05:51** (Gorilla). Ces horodatages **ne constituent pas des frames contrôlées**.

[Guide SNES StrategyWiki](https://strategywiki.org/wiki/Alien_vs_Predator/Walkthrough), [GameFAQs](https://gamefaqs.gamespot.com/snes/563511-alien-vs-predator/faqs/32566) et [longplay](https://www.youtube.com/watch?v=CV_cFeq3Vtg) : chapitres uploader Aquatic **14:00**, Bat **50:18**, Snake **1:17:32** ; noms non officialisés par les descriptions vidéo seules.

[Comparatif régional Konami](https://www.avpgalaxy.net/games/aliens-arcade/) et [guide GameFAQs](https://gamefaqs.gamespot.com/arcade/583941-aliens/faqs/10271) : distinguer JP et version mondiale. [Catalogue FigureRealm](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) + [inventaire Kenner indépendant](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98) : noms de jouets, pas chronologie biologique du cinéma.

## Armes et attaques détachées, sans gonfler les castes

Six ensembles spécifiés : double/projectile de Reine Konami JP, triple faisceau orange 3-Way Laser JP, duplication Facehugger dans *Extinction*, transformation Prétorien → Reine/Carrier/Ravager, ponte Reine et nœuds de ruche d'*Extinction*, emprise rapprochée du Snake Alien SNES. **Projetiles, VFX et pièces mobiles doivent être des sprites distincts de l'organisme.**

## Étape de validation 1:1

Pour chaque jeu ou objet physique : capture authentique à l'édition/ROM nommée, comparaison face/dos/profils, trois-quarts, attaque et mort ; vérification du rapport d'échelle et des couleurs ; attribution d'URL/hachage/timecode exact ; veto aux illustrations 3D modernes servant de prétendue preuve d'une animation CPS2/SNES. Pour la création de sprites de jeu, **un PNG par partie, direction et frame**, aucune image non sourcée déclarée homologuée.

Le document *ne prétend pas* que les vidéos ont été visionnées frame par frame, que les images appartiennent au projet, ou que les **21 créatures sont de nouvelles castes canon**.

**Statut réel :** 21 ordres de recherche ajoutés ; **0 sprites finaux**, **0 vues approuvées**, **0 droits tiers**, **0 nouveaux comportements jouables implémentés**.

### Validation reproductible

```sh
python3 scripts/validate_media_originals_v82.py
```
