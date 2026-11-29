# 17 — Combat, builds et sensations
Statut : spécification v0.3, valeurs expérimentales.
## Contrôles
Déplacement analogique normalisé, auto-tir par défaut, visée manuelle facultative, interaction contextuelle, compétence active et esquive optionnelle. Pause réelle en solo lors du choix de niveau. Aucun rechargement manuel obligatoire en mode standard ; mode tactique avec active reload facultatif et bonus plafonné. Les armes de soutien non offensives occupent un slot utilitaire configurable, sans rendre Bishop incapable de progresser.
## Pipeline de combat
Tick fixe : lire input → déplacement et collision → perception → choix cible → déclenchement → projectile → impact → statuts → mort → XP → événements. Les dégâts simultanés sont agrégés avant résolution ; les identifiants d'événements empêchent les doubles récompenses. Cible par menace, distance, ligne de vue et hystérésis de 250 ms (hypothèse). Tir interdit à travers mur opaque. Le recul est visuel sauf arme explicitement lourde.
## Familles de builds
Suppression (cadence, pénétration), incendiaire (zones, durée), fortification (sentinelles, réparation), éclaireur (radar, mobilité), secouriste (soins, extraction), anti-élite (précision, vulnérabilité), démolition (zone, charges), récupération (XP, économie). Chaque famille doit avoir deux chemins viables et une faiblesse. Aucun objet obligatoire pour finir.
## Progression
6 armes + 6 passifs + capacité signature + objet tactique. Niveau 1–8 et 1–5 ; choix de trois offres filtrées par chapitre et slots. Au moins une offre utilisable ; si tout est maximal, conversion en soin/réquisition. Coffres élites déclenchent les évolutions admissibles ; si plusieurs, choix explicite. Pas de loot payant. Éviter les boucles infinies de cadence/XP.
## Feedback
Impact par matériau, flash local, recul, son, réaction de silhouette ; hitstop uniquement local et optionnel, jamais arrêt de simulation des hordes. Indicateurs de dégâts facultatifs agrégés. Acide distinct du sang humain et fluide synthétique. Tests : 30/60/120 Hz rendu, 3 builds minimum par difficulté, tirs sur mur, décès simultanés, sauvegarde pendant recharge et évolution.
