# Protocoles de terrain — cinq évolutions v1.31

Le [registre du lot](../../data/weapon-evolutions.v131.json) décrit cinq interprétations de gameplay **originales** de la bible 07. Les armes conservent leurs silhouettes et leurs images existantes. Aucun PNG n’est produit ou modifié, aucune fidélité visuelle 1:1 n’est certifiée.

- **M41A** : éventail de trois balles, chacune traversant un second corps distinct. L’historique de pénétration évite de toucher deux fois le même corps avec une balle.
- **M56** : une seule arme, un seul canon, une balle par cadence. Le canon alterne les trois contacts visibles les plus proches ; son dernier contact reste propre à cette arme et se conserve en sauvegarde. Aucun triple point de tir n’est inventé.
- **M240** : le cône avant reste présent ; trois nappes de feu persistent derrière la dernière direction de déplacement récente, ou derrière la visée si le Marine était immobile. Au plus 12 nappes, les plus anciennes remplacées. Une même cible ne prend qu’une impulsion par période de 30 ticks quand plusieurs nappes se recouvrent.
- **Grenades** : trois projectiles parents indépendants ; chaque impact libère trois éclats balistiques, sans explosion secondaire récursive. Les éclats n’avancent qu’au tick suivant leur création. Une explosion et ses éclats sont des munitions distinctes pouvant toucher une cible encore vivante ; aucune munition ne produit une seconde explosion ou un dégât de contact répété. Les éliminations par éclat comptent comme explosives.
- **Fusées** : trois sources séparées tournent autour du Marine ; leurs positions appartiennent à la simulation, et non au rendu. Une source qui passerait dans un mur ou serait occultée devient inactive pour les dégâts et l’éclairage. Le halo précédent doit expirer avant une nouvelle salve.

Les projectiles des armes et sentinelles partagent un budget de 1 500. Une arme attend la place nécessaire pour sa salve entière sans consommer une demi-salve. Les éclats supplémentaires peuvent être supprimés à saturation. Les zones restent plafonnées à 300, avec trois fusées orbitales au plus. Les valeurs sont des réglages de prototype.

Les sources `fire`, `flare` et `flare_orbit` exposent `x/y`, `lightRadius`, `until` et, pour l’orbite, `active`. Le module de perception doit vérifier leur activité et leur ligne de vue. Les anciennes zones sans type restent lisibles. Les nouvelles propriétés optionnelles sont validées lors de la reprise.

Les effets sont séparés des images d’armes. `drawEvolutionZone` dessine les nappes de feu originales ou réutilise le sprite de fusée existant ; `drawEvolutionProjectile` dessine les éclats. Ces fonctions retournent un booléen pour permettre au rendu principal de conserver son chemin historique pour les autres objets. Elles respectent les effets réduits et ne modifient pas l’état de jeu.

Contrôles ciblés : **16 tests réussis**, portant sur la pénétration, les trois contacts alternés, les armes secondaires, les appuis de feu, les murs, les éclats bornés et non récursifs, leurs éliminations, le halo, la pause, la reprise, les sauvegardes incohérentes et les budgets communs. Le contrôle de navigateur et l’intégration des deux fonctions de rendu dans `view.mjs` reviennent au lot principal ; ils ne sont pas déclarés faits dans ce travail isolé.
