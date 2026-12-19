# Simulation intégrée v1.32

8 contrôles réussis, 0 échecs. Sources modifiées pendant les contrôles : 0.

Les trois builds sont des fixtures structurelles : équipement et évolutions accordés, ennemis durables et PV du héros restaurés à chaque tick. Les parties ne prouvent aucun équilibrage humain.

Deux seeds sont rejouées par build : référence à 60 Hz, rendu à 30 Hz avec pause/reprise et rendu à 60 Hz avec pause/reprise. La simulation reste à 60 ticks/s. Les hashes de sauvegarde sont comparés ; le rendu ne modifie aucun état de jeu. Aucun FPS navigateur n’est mesuré.

- 13201 / ballistic-counter : 15 s ; hashes identiques ; pics {"effects":0,"bullets":16,"sentries":0,"mines":0,"strikes":0,"empLinks":0,"shieldTicks":0,"counterQueue":1}.
- 13201 / utility-chain : 15 s ; hashes identiques ; pics {"effects":6,"bullets":12,"sentries":0,"mines":0,"strikes":0,"empLinks":4,"shieldTicks":120,"counterQueue":0}.
- 13201 / deployment-network : 15 s ; hashes identiques ; pics {"effects":2,"bullets":3,"sentries":3,"mines":5,"strikes":3,"empLinks":0,"shieldTicks":0,"counterQueue":0}.
- 13202 / ballistic-counter : 15 s ; hashes identiques ; pics {"effects":0,"bullets":16,"sentries":0,"mines":0,"strikes":0,"empLinks":0,"shieldTicks":0,"counterQueue":1}.
- 13202 / utility-chain : 15 s ; hashes identiques ; pics {"effects":6,"bullets":12,"sentries":0,"mines":0,"strikes":0,"empLinks":4,"shieldTicks":120,"counterQueue":0}.
- 13202 / deployment-network : 15 s ; hashes identiques ; pics {"effects":2,"bullets":3,"sentries":3,"mines":5,"strikes":3,"empLinks":0,"shieldTicks":0,"counterQueue":0}.
