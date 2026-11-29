# 95 — Contrats de récupération et comparaison des adaptations rétro (v0.65)

**Base vérifiée** : fusion de la PR #65 (v0.64) sur main, `a704f39eefca159b91031c8467d769bf13112802`. Date : 29 novembre 2026. Deux chantiers distincts : simulation testable et preuves de fidélité.

## Prototype : second contrat original
- `mission_extract` : règles v0.64 inchangées (relai, élite final, horloge, sortie).
- `mission_salvage` : récupérer deux des trois caisses d'archives dans les pièces infirmerie, atelier et local technique. Interaction locale `E` (< 48 unités avec ligne de vue); une caisse est consommée une fois.
- Chaque récupération rapporte **6 XP de test** et lance **600 ticks = 10 s** d'alarme. L'alarme raccourcit l'intervalle des apparitions, favorise les Facehuggers sans dépasser `ENEMY_CAP`. Aucun nouvel être présenté comme canon.
- La sortie n'est accessible qu'avec le relais, l'élite finale, le délai de six minutes, et le quota d'archives du contrat choisi. Aucun contournement par coffre ou par la touche de sas.
- Le sélecteur de contrat est accessible dans `prototype/index.html`; la HUD distingue caisse, contrat et alarme. Sauvegarde **v5** avec migration v1–v4, validation des coordonnées d'archives et rejets des payloads incohérents.
- Les parties restent déterministes à graine identique. Tests automatiques ajoutés sur interactions, sauvegardes et extraction, mais **pas de playtest navigateur ni de certification d'équilibrage**.

## Comparaison des sources rétro et multijoueur
[Passerelle des quinze obligations](../../data/franchise/references/retro-mp-crosswalk-v65.json), distincte du catalogue d'identités. Sources repérées :
- *Aliens* Konami (arcade 1990) : écrans coop et boss sur MobyGames [coop](https://www.mobygames.com/game/63151/aliens/screenshots/arcade/1078585/), [boss](https://www.mobygames.com/game/63151/aliens/screenshots/arcade/858763/).
- *Alien³: The Gun* Sega (1993) : [fiche MobyGames](https://www.mobygames.com/game/63213/alien3-the-gun/) et [arcade cabinet](https://www.arcade-history.com/game/58/). Le parcours arcade mélange des évènements qui ne sont pas ceux du film.
- *Alien vs Predator* Capcom (arcade 1994) : [flyer EU d'époque](https://flyers.arcade-museum.com/videogames/show/5025), [sélection](https://www.mobygames.com/game/63136/alien-vs-predator/screenshots/arcade/653358/), [combat Schaefer](https://www.mobygames.com/game/63136/alien-vs-predator/screenshots/arcade/654611/); éviter la fusion avec la version Jaguar.
- *Alien vs Predator* Atari Jaguar (1994) : [fiche](https://www.mobygames.com/game/6690/alien-vs-predator/), [acide](https://www.mobygames.com/game/6690/alien-vs-predator/screenshots/jaguar/28550/), [ventilation](https://www.mobygames.com/game/6690/alien-vs-predator/screenshots/jaguar/28551/); ce jeu est une adaptation distincte.
- *Aliens versus Predator Classic 2000* (Rebellion) : [fiche éditeur Steam](https://store.steampowered.com/app/3730/Aliens_versus_Predator_Classic_2000/) décrivant trois campagnes et le mode escarmouche; noter les différences du jeu original 1999 et de Gold 2000.
- *Aliens: Colonial Marines* multijoueur : [bande-annonce officielle SEGA](https://www.youtube.com/watch?v=NUjbIaymHPE) confirmant les trois classes **Soldier / Lurker / Spitter**, le choix des armes et la personnalisation. Elle **ne certifie pas chaque skin**, et les combinaisons restent à relever.

## QA des images / règle 1:1
Une capture légendée n'est ni un turnaround, ni une preuve que le sprite d'une autre édition est le même. Avant toute validation : (1) support et région, (2) scène/cadre dans le jeu, (3) sous-type exact et cosmétique, (4) vue avant, latérale, arrière si applicable, (5) animation, taille et proportions, (6) droits. Une observation manquante garde le statut `needs_direct_multi_view_matching`. Un contenu dit « coupé » doit avoir une preuve datée d'abandon ou de retrait : les variantes commerciales et les palettes MP n'y suffisent pas.

## Non-livré / lots suivants
Sprites atomiques finaux et leurs vues opposées, export PNG avec transparence, arènes définitives, profils NPC, benchmark 500/1500, audit manuel de parcours complet, navigateur/mobile, équilibrage, son, gestion de droits, exhaustivité des anciens médias et adaptation complète des compétences des autres dépôts. Les quinze lignes nouvelles sont des obligations de **preuve**, pas quinze personnages ni quinze assets jouables. Tout ce qui est dans la bible sans preuve de runtime reste `planned`.
