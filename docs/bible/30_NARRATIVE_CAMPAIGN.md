# 30 — Campagne, narration et événements

## Le dossier de Hadley

La campagne de Hadley est un scénario original **ORI** dans le cadre F86. Le [guide des missions](170_V137_CAMPAGNE_SECOURS.md) décrit les trois premières sorties, le risque de perte définitive et la reprise après une défaite. Le [guide de commandement](171_V138_BASE_ET_DEFENSE.md) décrit les décisions à la plateforme.

**Signaux de détresse** demande de confirmer l’évacuation d’au moins un civil. **La voie de service** demande de dégager les trois bobines du passage et de laisser une charge en soute. **Dernière transmission** demande de rétablir le courant de secours puis de protéger la liaison d’Opérations pendant 18 secondes de transfert effectif. Il faut regagner la plateforme à pied à chaque sortie.

### Prolongation volontaire

Le bilan de **Dernière transmission** reste une fin de campagne. **Accepter la relève** propose de prendre en charge [deux sorties supplémentaires](172_V139_RELEVE_ET_CONVOI.md) avec le dossier actuel. La confirmation remplace le bilan dans la sauvegarde. Une sauvegarde antérieure compatible qui se termine à la troisième victoire peut aussi ouvrir cette suite.

| Sortie | Condition de retour | Conséquence |
| --- | --- | --- |
| 4 · Sous pression | Maîtriser les dangers, ouvrir la cabine et confirmer l’évacuation des occupants à l’abri | Une à trois personnes rejoignent le prochain convoi. Chaque personne apporte à la relève 1 unité de stock, 5 de moral et une réduction de 10 de stress, dans les limites des jauges |
| 5 · Le dernier convoi | Secourir Liv, puis effectuer le chargement et le transfert au poste médical Est | Le bilan indique le nombre de patients, le transport et la stabilité à l’arrivée |

Les personnes issues de la cabine et Liv ont leurs propres compteurs. Les gains de soins et d’expérience liés aux évacuations de Mina et Ivo restent séparés. Les pertes et blessures de l’équipe conservent leurs effets si une mission doit être retentée.

### La relève

À l’extraction, le [bilan de campagne](../../prototype/world-career.mjs) distingue les équipiers revenus en vue à 7 m au maximum, les retardataires et les personnes à terre. Un blessé peut être traité. Une perte dure jusqu’à la fin de cette campagne. Après un échec, la mission reste à reprendre. Le bilan conserve les six derniers comptes rendus.

| Ressource | Provenance | Usage |
| --- | --- | --- |
| Expérience personnelle | 60 XP par équipier évacué, plus 10 par nouveau civil évacué et 5 par caisse livrée | Une spécialité définitive à partir de 60 XP |
| Soins du dossier | Une réserve par nouveau civil évacué et par soin du quai inutilisé à la victoire, jusqu’à 6 | Traiter un équipier blessé |
| Stock de la base | 12 unités au départ. Lors d’une relève après victoire, 6 unités plus 2 par nouveau civil évacué, 1 par caisse livrée et le bonus d’Opérations, jusqu’à 30 | Améliorer les salles, soigner le groupe, réviser les engins, prendre un repos ou préparer un soutien |
| Matériaux | 10 au départ de la sortie, avec un éventuel complément de Fortification | Poser, entretenir ou recycler les [défenses](27_VEHICLES_DEPLOYABLES.md) |
| Liens | Proximité, entraide et repos | Former des [binômes](26_SQUADS_COMPANIONS.md) et profiter de leurs bonus à proximité |

La base partage la sauvegarde de la campagne. Les niveaux de salle, les liens, le moral, la posture, les postes à bord, l’état des engins, les évacuations et les dossiers des recrues passent à la sortie suivante. Les engins reviennent au départ, soutes vides. Les défenses et les soutiens sont propres à la sortie. Les cinq missions conservent leurs objectifs si le joueur décline les spécialistes.

## Radio et continuité

Les messages de [radio](../../prototype/world-atmosphere.mjs) sont écrits pour le jeu. Les alertes de conduit priment sur les annonces de la navette, les appels de secours et les messages courants. La voix française locale est optionnelle et dépend de l’appareil. Les sous-titres indiquent l’émetteur. Une reprise conserve les événements de la partie sans rejouer les annonces antérieures.

Pour les futures campagnes, séparer les continuités et distinguer les scènes documentées des missions alternatives. Les dialogues doivent rester originaux. Les Archives distinguent films, jeux, romans et contenus coupés. Les conséquences restent limitées au chapitre, sauf scénario original explicite.

## Cibles de conception à suivre

- Relier briefing, insertion, exploration, crise, objectif décisif et extraction à des choix de secours ou de repli. Donner aux objectifs secondaires des conséquences lisibles dans le journal.
- Étudier l’historique des transmissions, les interruptions et la reprise des dialogues. Pour les cinématiques, vérifier que les ignorer conduit au même état final.
- Maintenir les quatre actes originaux de KESTREL-9 dans leur propre continuité, de la découverte au confinement, puis à la rupture et à l’évacuation. [Périmètre du protocole](13_EXTENSION_ORIGINALE.md)
- Vérifier l’ordre des objectifs et la cohérence des survivants après défaite, reprise et changement de chapitre.
