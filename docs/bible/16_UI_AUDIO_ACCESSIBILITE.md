# 16 — Interface, son, atmosphère et accessibilité

## HUD en jeu

Zones fixes : santé/armure en haut gauche ; XP et build au bas de l'écran ; chrono, chapitre, objectif et extraction en haut ; tracker radar dans un bloc discret, déplaçable et redimensionnable. Aucune fenêtre ne doit masquer une zone acide ni une issue lorsqu'une horde arrive.

Le détecteur de mouvements donne des **signaux incertains mais justes** : portée et angle documentés, ping d'ennemi lié à un agent réel ou une source de bruit réelle, avec incertitude de localisation si source hors vue. Un faux signal est un événement scénario explicitement identifiable, pas un tirage aléatoire fatal.

## Parcours utilisateur

Menu → Continuer/Archives → Choix héros et chapitre → Affichage équipements / niveau de menace → Briefing → Déploiement → Level up → Événement de mission → Extraction → Rapport de pertes → Déblocages/Codex. La sélection de héros inclut poses d'entrée/sortie, portrait/équipement et silhouette verrouillée pour l'inconnu ; pas de noms de personnages non déverrouillés affichés par défaut.

Le rapport de fin affiche `durée, objectifs, sauvetages, dégâts, armes, XP, verrouillages, score, chapitres, déblocages`, avec écran distinct en cas de mort. Aucun résultat affiché avant écriture confirmée de sauvegarde.

## Priorités sonores

1. danger immédiat et signal de prise Facehugger ;
2. extraction / verrouillage de sas / compte à rebours ;
3. tracker et direction de menace ;
4. rechargements, tirs, pas, rugissements et environnement ;
5. musique originale modulée par phase.

Canaux audio séparés, limite d'empilement des cris, ducking non destructif, mixages casque et mono. Les effets doivent être **originaux ou licites** ; aucune bande-son ou réplique d'acteur copiée des œuvres.

## Accessibilité obligatoire

- Sous-titres de toutes les alertes importantes ; code iconographique et direction spatiale en complément du son.
- Modes daltonisme, réduction clignotements, pas d'alarme rouge comme seule information.
- Réduction de mouvement caméra/VFX, contrôle intensité gore, lisibilité des projectiles.
- Réglage du contraste, taille HUD, daltonisme, motion tracker sans flash, remapping complet clavier/manette et commandes tactiles.
- Aucune pénalité arbitraire pour une difficulté assistée ; classement informatif du réglage.
- Test du HUD sur PC 1080p et mobile 720p (cibles), 100/500 ennemis en affichage et zoom variable.

## QA audio/visuel

Cas d'essai : boss + extraction + radar + 100 projectiles en même temps ; aucune notification critique noyée, aucun impact sans son de secours/feedback visuel, aucune fenêtre de niveau-up qui laisse le monde infliger des dégâts en arrière-plan sans contrôle.

