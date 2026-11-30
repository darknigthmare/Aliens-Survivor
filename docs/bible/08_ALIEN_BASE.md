# 08 — Liaison bidirectionnelle avec ALIEN_BASE

**Version de bible : v0.2 (29/11/2026). État : SPÉCIFICATION.**

## Architecture de vérité

- [Alien_base](https://github.com/darknigthmare/alien_base) conserve les références communes, identités stables, variantes par œuvre, provenance et liens inter-jeux. Son dépôt est **privé**.
- Aliens: Survivor conserve les identifiants de sauvegarde, armes, compétences, timings, PV, spawn, variantes d'animation, campagnes, layout et fichiers d'assets **locaux**. Il reste public et doit fonctionner **hors ligne**.
- Le contrat local est [data/alien-base-links.v1.json](../../data/alien-base-links.v1.json), export minimal homologué par [la PR de synchronisation Alien_base](https://github.com/darknigthmare/alien_base/pull/32).
- Le fichier contient 19 correspondances d'identité **documentaires** et 30 sujets à revoir, sans valider les apparences. Ne pas en déduire 19 personnages/armes jouables.
- Le registre central du 29 novembre conserve **652 identités et 1 679 correspondances historiques** ; les nouvelles liaisons Survivor sont **un pont additionnel**, et non une écriture silencieuse dans les IDs existants.

## Règles d'identité

Une même espèce peut être partagée comme objet documentaire sans partager son modèle 2D. Conserver les morphologies propres à *Alien* (1979), *Aliens* (1986), *Alien 3*, *Covenant*, ainsi qu'aux jeux étendus.

| Fiche locale | Cible centralisée | Limite |
| --- | --- | --- |
| ellen_ripley | character.reference.ellen-ripley | source documentaire ; visage/tenue non vérifiés |
| weapon_m41a | item.m41a-pulse-rifle | objet ; munitions/équilibrage locaux |
| weapon_m56 | item.m56-smartgun | harnais et positions de tir spécifiques |
| weapon_m240 | item.m240-incinerator-unit | effets incendiaires propres au jeu |
| weapon_sentry | item.ua-571-c-sentry-gun | installation, angle et animation à auditer |
| weapon_motion_tracker | item.motion-tracker | le radar n'est pas une arme canonique de dégâts |
| xeno_warrior_1986 | bio.xenomorph.warrior | morphologie film 1986 distincte |
| xeno_drone_generic | bio.xenomorph.drone | ne remplace pas Big Chap film 1979 |
| xeno_runner_1992 | bio.xenomorph.runner | phenotype 1992 distinct |
| xeno_neomorph_2017 | bio.pathogen.neomorph | ne pas ranger sous xéno classique |
| boss_queen_lv426 | bio.xenomorph.queen | identité commune, comportement de boss local |
| nostromo_corridors | place.uscss-nostromo | vaisseau connu, plan des salles non vérifié |

La liste intégrale est le JSON, jamais ce tableau abrégé. Les personnages dont le registre ne possède qu'une **carte TCG** restent sans rapprochement canonique automatique. Les créations `ORI` restent créations de ce jeu. **Aucune reconnaissance approximative par nom.**

## Protocole de synchronisation

1. Prélever les dernières versions des projets sources et inspecter le fichier de référence (blob SHA, pas seulement branche).
2. Vérifier si l'ID existe dans Alien_base ; conserver le média, la tenue, l'outil, la caste, le statut documentaire et la variante.
3. Proposer dans Alien_base une correspondance ou une fiche avec provenance. Ne jamais importer les nombres de dégâts du TCG ou de Tantalus comme statistiques universelles.
4. Valider l'intégrité du pont, exporter un JSON **hors ligne** et l'intégrer en PR à Survivor. Ne jamais coder une requête runtime au dépôt privé.
5. Valider les identifiants locaux existants, puis les niveaux et le sprite visuel **séparément**. Le statut de référence ne prouve pas la conformité 1:1.
6. Lorsqu'un asset ou un gameplay Survivor découvre une erreur, remonter une **proposition traçable** dans Alien_base ; ne jamais modifier automatiquement la source depuis une sauvegarde de jeu.

## Résolution des conflits et droits

Priorité : scène/source primaire de l'œuvre concernée > source secondaire explicitement identifiée > documentation de projet > création originale > hypothèse. Une incertitude est inscrite dans la queue de revue. Si une adaptation est nécessaire pour une projection 3/4, conserver le statut « reconstruction contrôlée », et non « official 1:1 ».

Aucune copie de captures, extraits sonores, personnages commerciaux ni textures protégées depuis les autres dépôts sans droits appropriés. Les méta-données d'identité restent séparées de la propriété intellectuelle des représentations graphiques.


## Mise à niveau v0.78 : fédération des références

Le dépôt `alien_base` est désormais la référence des recherches films/jeux/figurines/concepts. **175 fichiers** de références de ce dépôt ont été importés et vérifiés par SHA dans `alien_base` ; voir le [chapitre 108](108_REFERENCE_FEDERATION_RETRO_GAMEPLAY.md) et le [manifeste public](../../data/franchise/alien-base-reference-federation.v78.json). Le jeu garde les 96 catalogues JSON locaux comme **mirs épinglés** pour la compatibilité, sans accéder aux fichiers privés en runtime. Les mises à jour futures partent d'Alien_base, sont exportées en snapshots et vérifiées par CI. Les statistiques et sprites locaux ne sont pas fusionnés au registre des identités.
