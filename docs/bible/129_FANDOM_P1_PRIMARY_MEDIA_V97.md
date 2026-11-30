# 129 — P1 Fandom : manuel AVP Extinction, arcade Capcom et médias oubliés (v0.97)

**30 novembre 2026.** Suite de [l'audit 128 P0](128_FANDOM_P0_IDENTITY_GATES_V96.md). Le [registre central `alien_base`](../../data/franchise/references/fandom-p1-manual-arcade-source-audit-v97.json) a été **copié sans modification** dans Survivor ; SHA blob Git 749ed8fd3b2aa441336a259c1741f19cd1b53a4f. Identités [des 26 dossiers P1 v0.92](126_FANDOM_XENOPEDIA_DIFFERENTIAL_V92.md) conservées avec titre/édition, preuves, parties animables à confirmer et statut `research_only`.

## Quatre comportements détaillés dans le manuel commercial de 2003

Le [manuel original d'AVP: Extinction](https://db.hfsplay.fr/files/2019/09/19/Aliens_Versus_Predator_-_Extinction_001_kgcGTen.pdf), imprimé pages **18–20**, a été contrôlé par vue de deux doubles pages. Les manuels français et anglais **ne sont pas deux oeuvres de gameplay indépendantes**.

| Sujet | Propriété spécifique de ce jeu | Contrat de sprites / effets candidat |
|---|---|---|
| Carrier | 6 Facehuggers ; 12 après évolution ; libération des passagers et acide à la mort non provoquée par le feu | corps, 6 à 12 huggers **chacun séparé**, éjection, projections acides |
| Ravager | Évolution d'un Praetorian ; lames, protection anti-munitions, récupération cataleptique | corps, lames, états effondrement/régénération, trace d'attaque |
| PredGun | Tourelle Predator mobile une fois repliée, immobile pour tirer ; plasma et éclats | mode replié / déployé, éclair et projectile plasma séparés |
| Killscreen Generator | Amélioration du Vanguard qui annihile les projectiles ennemis | FX d'interception ; **modèle visible non encore vérifié**, ne pas inventer un bouclier physique |

## Éléments à production différée

- **Capcom CPS2 1994** : [Chrysalis](https://www.spriters-resource.com/arcade/alienvspredator/asset/55354/), [Defender](https://www.spriters-resource.com/arcade/alienvspredator/asset/52866/), [Razor Claws](https://www.spriters-resource.com/arcade/alienvspredator/asset/102110/), [Smasher](https://www.spriters-resource.com/arcade/alienvspredator/asset/52835/) ont quatre pages de sprites tiers portant leurs noms. **Interdit de copier leur PNG** sans droits. Arachnoid doit être comparé au [boss filmé dans le jeu autour de 10:17](https://www.youtube.com/watch?v=NVyv_4CWA94) et à sa figurine NECA, **pas** au Kenner Arachnid.
- **Infectoid** : **hôte infecté**, pas caste xénomorphe ; deux variantes propres aux jeux Konami/Capcom à différencier.
- **Alien Beetle** : insecte de l'ouverture alternative *Alien Resurrection Special Edition*, **pas** un Xénomorphe miniature ; [témoignage de production](https://archive.thedigitalbits.com/articles/insidealien/part02.html).
- **Alien Chameleon** : forme argentée camouflée du [scénario *Alien III* Twohy d'octobre 1989, p.77](https://www.avpgalaxy.net/files/scripts/alien-3-twohy-1989-10.pdf). **Non filmée**, donc source *text-based concept only*.
- **Blue Moon Centipede** : animal de l'anthologie *Aliens: Bug Hunt*, nouvelle *Darkness Falls* de Heather Graham ; **animal hôte et Xénomorphe dérivé = sujets différents**, aucune vue de référence officielle trouvée lors de cette passe.
- **K-Series** : souche génétiquement modifiée de *Extinction* à subdiviser par classes/skins ; ne pas assimiler à tous les Drones jaunes.
- **M40-E Ridgeway** : [entrée Alien RPG sous licence](https://app.demiplane.com/nexus/alienrpg/gear/m40-e-ridgeway-heavy-tank), pas film. **Electroshock Missile Battery** et **M42C Scoped Rifle** restent sans désignation confirmée dans le manuel consulté.
- **Mantis**, **Bull**, **Red Xenomorph** : figurines/moules et peintures par édition, jamais caste biologique unique par défaut.
- **Fire-Eater** : *WildC.A.T.s/Aliens* (crossover 1998) ; **Irradiated** : [*Aliens: Aftermath* #1 Marvel](https://www.marvel.com/comics/issue/93626/aliens_aftermath_1_2021_1), rendu filmique absent. **Palatine** et Elite Guard exigent contrôle des éditions (comics/RPG).
- **Queen (Charon Base)** et **Queen (PCW9512)** sont des individus de comics distincts ; **Xenoborg** reste cyborg/technique, pas biologiquement une caste.

## Gameplay candidat vs gameplay codé

Les descriptions du registre servent à définir les **IDs stables, sprites atomiques, projectiles, collisions et télémétrie** avant intégration au prototype. Aucune valeur de vitesse/cadence ou compétence n'est ajoutée sans playtest. Le catalogue de gameplay existant est inchangé : **0 nouveau sprite, 0 boss jouable, 0 vue 1:1 homologuée, 0 caste de film créée**.

Exécuter `python3 scripts/validate_fandom_p1_v97.py` : compare les **26 IDs P1 originaux** à la copie Alien_base, les sources et états, les 4 mécaniques et 4 feuilles CPS2 indexées, sans télécharger de ressource tierce. Ce test n'est pas une validation des images ni des droits.
