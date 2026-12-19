# Simulation intégrée v1.33

16 contrôles réussis, 0 échecs. Sources modifiées pendant les contrôles : 0.

Les trois builds sont des fixtures structurelles : équipement et évolutions accordés, ennemis durables et PV du héros restaurés à chaque tick. Les parties ne prouvent aucun équilibrage humain.

Deux seeds sont rejouées par build : référence à 60 Hz, rendu à 30 Hz avec pause/reprise et rendu à 60 Hz avec pause/reprise. La simulation reste à 60 ticks/s. Les hashes de sauvegarde sont comparés ; le rendu ne modifie aucun état de jeu. Aucun FPS navigateur n’est mesuré.

- 13301 / ballistic-counter : 30 s ; hashes identiques ; pics {"effects":1,"bullets":6,"sentries":0,"mines":0,"strikes":0,"empLinks":0,"shieldTicks":0,"counterQueue":1,"burnedEggs":20,"sasBestTicks":0}.
- 13301 / utility-chain : 30 s ; hashes identiques ; pics {"effects":7,"bullets":2,"sentries":0,"mines":0,"strikes":0,"empLinks":4,"shieldTicks":120,"counterQueue":0,"burnedEggs":20,"sasBestTicks":0}.
- 13301 / deployment-network : 30 s ; hashes identiques ; pics {"effects":2,"bullets":6,"sentries":3,"mines":7,"strikes":3,"empLinks":0,"shieldTicks":0,"counterQueue":0,"burnedEggs":20,"sasBestTicks":0}.
- 13302 / ballistic-counter : 30 s ; hashes identiques ; pics {"effects":1,"bullets":6,"sentries":0,"mines":0,"strikes":0,"empLinks":0,"shieldTicks":0,"counterQueue":1,"burnedEggs":20,"sasBestTicks":0}.
- 13302 / utility-chain : 30 s ; hashes identiques ; pics {"effects":7,"bullets":2,"sentries":0,"mines":0,"strikes":0,"empLinks":4,"shieldTicks":120,"counterQueue":0,"burnedEggs":20,"sasBestTicks":0}.
- 13302 / deployment-network : 30 s ; hashes identiques ; pics {"effects":2,"bullets":5,"sentries":3,"mines":7,"strikes":3,"empLinks":0,"shieldTicks":0,"counterQueue":0,"burnedEggs":20,"sasBestTicks":0}.

Les dix contrôles structurels complètent les six groupes de replays. Chaque résultat JSON indique ses interventions ; les pauses de choix et les compteurs économiques injectés ne sont pas des parties naturellement gagnées. Les quatre objectifs bruyants des replays sont réellement activés via step après téléportation aux coordonnées écrites dans le scénario. Les vingt œufs sont ajoutés par addEnemy et brûlés par les armes réelles. Le maintien du sas exécute réellement ses 3 600 ticks avec un Spitter mobile, une invulnérabilité accordée, une pause et une reprise.

- **PASS** — profiles v1/v2/v3 migrate and v4 persists without fabricated progress.
- **PASS** — missing profile permits only the exact historical saved kit and preserves old Hunt/Endless gates.
- **PASS** — repeated relay/cache interactions checkpoint credits once without retroactive scoring or signatures.
- **PASS** — alert freezes wounded enemy resistance and old XP while only new sources receive higher risk.
- **PASS** — thirty actual burned eggs unlock M240 once and preserve attribution across save.
- **PASS** — actual sas60s survives alert, pause, choice and save, then records success after real death.
- **PASS** — chest opening reconciles sas and expires sources without creating a second noisy event.
- **PASS** — adversarial ledger, birth and profile fields are rejected while no-progress modes remain sterile.
- **PASS** — counterfire source defeats a closer decoy and resumes the pending target.
- **PASS** — utility immunity expires on an interaction tick and has no stale timer.

Rapport complet : [gameplay-simulation.v133.json](../../data/gameplay-simulation.v133.json). Source de validation : `6b8e3438358ebde1687cf4c0398dc5394c85e13c` ; Node `v24.22.3`. Les empreintes de chaque module de production avant/après sont conservées dans le JSON ; aucune source n’a changé pendant les replays, ni entre les tests Node finaux et ce rapport. Les versions 1 à 3 du profil sont des formes historiques reconstruites explicitement, la version 4 reste neuve sans droits hérités, et les anciennes parties marquées 132 ne conservent que leur propre reprise.
