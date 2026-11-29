# 01 — Boucle de jeu, combat et progression

## Boucle minute par minute
1. **Déploiement** : choisir personnage, mode, secteur, arme de départ, passif de classe et risque/mutateur.
2. **Survie 0–3 min** : 1 ou 2 types d'ennemis, contrôle du déplacement, premier orbe XP, choix d'une arme/passif, premiers angles morts du motion tracker.
3. **Pression 3–10 min** : augmentation graduelle des voies d'arrivée, ennemis aériens/conduits, caisses, portes et générateurs, élites et risques d'acide.
4. **Crise 10–18 min** : pannes, couloirs infectés, nids, mini-boss, ressources plus rares, décisions de défendre ou traverser.
5. **Climax 18–25 min** : émergence de garde/nid/reine selon mode, phase de lockdown, appel puis fenêtre d'extraction ; déluge de foule mais encore lisible.
6. **Débrief** : score, survie, précision indirecte, dégâts, civiles sauvés, matériel, bonus de mission, déverrouillages permanents.

Les durées sont des cibles de design à mesurer en playtest; pas des chronomètres déjà codés.

## Contrôles et cible
- Déplacement 8 directions au stick/WASD, direction d'arme automatique au plus proche ennemi éligible avec priorité de danger ; aim assist pour ennemis mobiles ; tir manuel **optionnel** en mode vétéran.
- Le personnage peut s'arrêter sans être pénalisé : armes automatiques et sentinelles restent autonomes.
- Interaction contextuelle : ramasser, activer terminal, fermer porte, déclencher extraction, sauver PNJ; bouton secondaire pour capacité de classe à cooldown.
- Priorité de visée : facehugger au contact > cible projetant acide > ennemi le plus proche > élite prioritaire > objectif de défense.
- Mode accessibilité : verrouillage de visée et évitement automatique configurable ; jamais de progression pay-to-win.

## Combat : identités uniques
- **Armes à feu** : salves, dispersion, angle, pénétration, cadence, chargeur comme micro-tempo ; réarmement automatique par défaut pour ne pas casser la fluidité. Arme évoluée = nouveau patron de tirs, pas juste +20 %.
- **Feu** : zone persistante, synergie immobilisation, éclairage temporaire, effet plus faible sur boss protégés.
- **Acide xénomorphe** : projection et flaques au décès de certains ennemis; corrosion du décor fragile, obstacle temporaire; télégraphie et fenêtre d'esquive. L'acide ne vise pas arbitrairement à travers une paroi.
- **Mécanique d'angoisse** : signal radar imparfait, audio positionnel, apparition dans conduits. Pas de jumpscare bloquant le contrôle.
- **Nid** : œufs en zones contrôlées, facehuggers rapides et fragiles, risque d'immobilisation temporaire/contamination traitable; aucune défaite instantanée injuste.
- **Systèmes environnements** : sas, portes, tourelles en position, ventilation, bassins/produits corrosifs, nappe de vapeur, panne de courant, explosifs contextualisés.

## Modèle de progression
- XP obtenue des ennemis et objectifs. Level-up : 3 choix, rafraîchissement limité, pondération par synergie sans garantie de build.
- Slots initiaux P0 : 6 armes + 6 passifs; 1 compétence de classe active indépendante. Affiner après tests.
- Armes de niveaux 1 à 8; passifs de 1 à 5; armes évoluées après seuils et événement d'approvisionnement de rareté adéquate.
- Ressources de run : XP, caisses, soins, munitions tactiques et récupération; méta : dossiers, crédits de réquisition et déverrouillages, sans gacha.
- Défaite conserve uniquement les déblocages méta prévus; pas d'évolution d'armes permanent qui annule le risque des premières minutes.

## Modèles de calcul — première hypothèse (à calibrer)

- dégâts_effectifs = base × (1 + puissance_bonus) × multiplicateur_cible × multiplicateur_distance × multiplicateur_critique.
- cadence_effective = cadence_base × (1 + bonus_cadence) bornée par plafond de simulation / FX.
- délai de contact : une collision a un cooldown par paire attaquant/cible pour empêcher 30 hits en une frame.
- menace_cible = facteur proximité + risque de prise + dommage cible + objectif; plafond de changement de cible pour éviter le tremblement.
- directeur de vagues : budget = niveau_base(temps, difficulté) × multiplicateur_joueurs × facteur_zone; consommer par coût d'ennemi et densité maximum. Cap de simulation ajusté selon benchmark et pas comme difficulté cachée.
- Évolution = arme niveau 8 + passif compatible niveau ≥ 3 ou 5 + coffre élite / réquisition selon recette. Les recettes sont listées dans 07_ABILITIES.md.
- Les valeurs numériques et plafonds restent **TBD**, non des statistiques validées.

## Ennemi et télégraphie
| Archétype | Intention | Réponse possible |
| --- | --- | --- |
| Drone rampant | déborde latéralement | arc de tir, contrôle de foule |
| Warrior | avance et protège les autres | perforant, piège, recul |
| Facehugger | surgit de nid et saute | fusil rapproché, feu, dash de classe |
| Praetorian (étendu) | brise la ligne de front | focus de DPS, contournement |
| Spitter (étendu) | contrôle de zone | tir longue portée, esquive flaques |
| Synthetique hostile (chapitre dédié) | projectiles, protection | couverture, EMP uniquement si justifié |
| Reine | phases longues, contrôle des lanes | déplacement, objectifs, esquive, kit spécialisé |

*Praetorian, Spitter et certains rôles relèvent de sources hors film Aliens ; vérifier exact titre et apparence avant admission au canon de base.*

## Boss : Reine — rencontre type
- **Phase 1 — Gardienne du nid** : attaques de mêlée, œufs et drones; le joueur retire 2–3 points de contrôle.
- **Phase 2 — Rupture** : Reine mobile, ruées télégraphiées, destruction de passages de fuite ; pas de déplacement instantané hors champ.
- **Phase 3 — Fuite incendie** : objectifs de sas et poursuite; les attaques de zone ont un signal audio/visuel distinct.
- **Phase 4 — Extraction** : sortie explicite, fenêtre limitée, boss peut être esquivé ou vaincu selon le mode.
- **Fidélité** : l'animation de la Reine ne doit pas la réduire à un gros drone; crête, bras, membres et démarche nécessitent feuilles de références distinctes.

## Économie de difficulté
- 4 modes : Recrue / Colonial Marine / Vétéran / Cauchemar.
- Ajuster prioritairement densité, composition, pression sur objectifs et fréquence des élites, pas seulement × PV ennemis.
- Anti-softlock : sortie accessible, collisions non bloquantes, objectifs réalisables sans build obligatoire; la difficulté ne doit pas rendre une partie mathématiquement impossible.
- Co-op futur : cap densité, XP partagée paramétrable, soin et score d'équipe, lisibilité joueurs, validation d'équité distincte.

## HUD et contrôles d'état
- HP/armure/stress, armes avec niveaux et recharges, capacité active, radar minimal, XP et timer, objectif/extraction et alertes d'acide.
- État critique différencié en animation et son; ne jamais masquer une cible derrière une interface trop opaque.
- Sauvegarde d'un run via seed + RNG state + niveaux + HP + zones + ennemis pertinents + objectifs ; reprise testée ou feature retirée du P0.

## Definition of Done gameplay
Une fonctionnalité n'est *intégrée* que si spécifiée, codée, chargée dans une mission, contrôlable, testée, documentée, performantielle et associée à une capture/vidéo de test et à une régression. Une ligne de bible, sprite généré ou prototype isolé = **non intégré**.
