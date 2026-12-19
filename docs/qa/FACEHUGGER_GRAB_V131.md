# Prise du Facehugger — BL-COH-52

La prise est une adaptation de gameplay du contact du parasite d’*Aliens* (1986), limitée aux contrats utilisant le moteur `core.mjs`. Elle conserve l’avertissement de 30 ticks et le bond de 14 ticks. Le contact inflige les dégâts ordinaires une fois, puis immobilise pendant au plus 60 ticks. Sang-froid réduit cette durée de 10 % par rang, jusqu’à 30 ticks ; la durée est échantillonnée au contact.

Un seul Facehugger peut être en préparation, en vol ou agrippé. Un impact réel ou une capacité effectivement disponible interrompt la prise. Le tir automatique reste utilisable et donne la priorité au parasite agrippé, même face à un ancien verrou F44AA. L’IEM conserve sa cible synthétique et la mallette ordinaire n’est pas un antiparasitaire. À l’issue du délai, le parasite se décroche et entre en récupération avec un délai de réattaque.

Les dégâts sont ceux d’un coup normal, pas une exécution ou une implantation simulée. La prise n’ajoute aucun dégât périodique. Une défaite peut toujours survenir si les PV sont déjà faibles ou si d’autres ennemis frappent ; la prise est libérée avant l’état terminal. La pause et le choix de niveau suspendent son chronomètre. L’extraction et le relevé nettoient également l’état de combat.

L’état tient dans le mouvement existant de l’ennemi (`attached`, `remaining`, `readyAt`). Les anciennes sauvegardes sans mouvement de Facehugger reprennent comme avant ; les compteurs impossibles, décalages de position, doubles prises/bonds et prises en état terminal sont refusés. La validation emploie le plafond absolu de 60 ticks, afin qu’une carte de Sang-froid acquise pendant une prise ne rende pas la sauvegarde invalide.

Aucun PNG n’est ajouté ou modifié. Le rendu de travail réemploie le sprite de bond existant, au-dessus du Marine, avec un repère temporel « AGRIPPÉ ». **La véritable pose de prise reste manquante** : cet emprunt n’établit ni anatomie de l’enroulement, ni fidélité artistique 1:1. Les fiches [v1.07](../../data/facehugger-motion.v107.json) et [v1.08](../../data/facehugger-recovery.v108.json) conservent leurs références et limites. Le [manifeste](../../data/facehugger-grab.v131.json) distingue identité, règles ORI et état de l’art.

## Intégration du rendu par le parent

- Importer `attachedHugger` et `huggerGrabNotice` de `prototype/hugger-grab.mjs`.
- Ignorer la phase `attached` dans la passe normale des ennemis, puis appeler `drawHuggerGrab(ctx,run,facehuggerSprites)` **après** `drawMarine` pour que le parasite reste lisible.
- Afficher `huggerGrabNotice(run)` dans l’instruction de terrain pendant la prise.
- Avant une victoire de la nouvelle extraction temporisée, conserver l’appel `releaseHuggerGrab(run)` exporté par le cœur.

## Contrôles effectués

Dix nouveaux tests couvrent la séquence réelle, les dégâts uniques, le déplacement, les interruptions par trois armes et par capacité, le délai de capacité, les soins/IEM, les états terminaux, les réservations, la reprise, les sauvegardes falsifiées et le rendu séparé sans mutation. Avec les régressions du cœur, des œufs, des capacités et des parasites de l’Exploration libre, **122 tests passent**. Les deux validations de bible et d’expansion passent. Les anciens tests changent seulement là où l’ancien ralentissement est remplacé par la vraie prise.

La vue complète, les contrôles sous horde et les mesures de performance seront vérifiés dans le build consolidé du parent. Aucun FPS, playtest humain ou contrôle artistique homologué n’est revendiqué par ce lot isolé.
