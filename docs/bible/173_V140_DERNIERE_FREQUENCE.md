# 173 — Dernière fréquence · Les sorties 6 à 10 de Hadley

**Prototype v1.40 · 12 décembre 2026** · [Backlog BL-COH-139 à 148](14_BACKLOG_EXECUTION.md#suivi-v140--12-décembre-2026)

Après le [convoi médical](172_V139_RELEVE_ET_CONVOI.md), ouvrez **Bilan de campagne → Répondre à Sacha**. Vous pouvez encore annuler. La confirmation remplace le bilan du convoi dans la sauvegarde et ouvre cinq nouvelles sorties avec la même équipe.

Les [trois premières missions](170_V137_CAMPAGNE_SECOURS.md) et les deux prolongations restent accessibles par étapes. Une ancienne campagne compatible terminée à la cinquième sortie peut recevoir l’appel. **Chaque sortie se termine à pied sur la plateforme. Une recrue encore à terre à la fin de la sortie est perdue pour la suite, même après un échec.**

| Sortie | Objectif avant le retour | Ce qui compte pour la suite |
| --- | --- | --- |
| 6 · À bout de bras | Amener Sacha au poste de soins | Stabilité au transfert |
| 7 · Le rail nord | Escorter le fret et confirmer le débarquement | Distance parcourue avec un conducteur et équipiers débarqués |
| 8 · Les trois cellules | Rétablir le réseau | Nombre de circuits préservés |
| 9 · Deux appels | Répondre à l’abri ou à la tour, puis tenter l’autre liaison | Postes restés en ligne |
| 10 · Dernière fréquence | Défendre la transmission et rejoindre la plateforme | Une des quatre fins selon les décisions et le bilan de l’équipe |

### Commandes utiles

| Action | Clavier | Manette standard | Écran tactile |
| --- | --- | --- | --- |
| Interagir à pied | E | A / Croix | Bouton d’action |
| Ordres et destinations | R | LB / L1 | Escouade |
| Ouvrir Brancard ou Conduite | L puis choisir le panneau | Appui sur le stick gauche, L3, puis choisir le panneau | Escouade → Secours |
| Monter dans l’APC | V | X / Carré | Monter |
| Freiner | Maintenir Maj | Maintenir RB / R1 | Maintenir Frein |

En Exploration libre et en Expédition de survie à Hadley, le secours de Sacha, l’escorte du fret et le réseau sont des activités facultatives. Les choix radio et les fins appartiennent à la campagne. Les [postes de bord](27_VEHICLES_DEPLOYABLES.md), les [postures](26_SQUADS_COMPANIONS.md) et les [services de la base de campagne](171_V138_BASE_ET_DEFENSE.md) restent disponibles.

## 6 · À bout de bras

Rejoignez Sacha à pied au sud de la piste, à 2,8 m au maximum. Choisissez **Secourir Sacha**. Deux volontaires disponibles en ordre **Suivre** rejoignent les poignées du brancard. Attendez la stabilisation à proximité pendant 2 secondes. Sans deux volontaires, le joueur tire le brancard à la main après 4 secondes de stabilisation.

Marchez vers le poste de soins au nord-ouest de Sacha. Gardez un passage assez large pour les deux extrémités de la civière. Si elle reste bloquée, revenez vers elle et contournez l’obstacle. Vous pouvez prendre le relais à la main ou interrompre le portage dans **Secours → Brancard**. Le blessé reste sur place.

Le trajet et les chocs réduisent la stabilité. À 80 % ou moins, approchez-vous de la civière et choisissez **Stabiliser** pour reprendre les soins. À 20 % ou moins, l’arrêt pour stabilisation est automatique. À l’arrivée, le joueur et le brancard doivent être à 2,8 m au maximum du poste. **Restez immobile 3 secondes** pour confirmer le transfert.

Le même panneau permet de choisir une recrue à terre en extérieur. La [prise en charge sur brancard](../../prototype/world-stretcher.mjs) offre une alternative au secours immédiat de proximité. Les soins apportés ensuite à une recrue conservent le résultat de Sacha.

## 7 · Le rail nord

Montez dans l’APC au dépôt. Laissez les équipiers monter, libérez le treuil et immobilisez le véhicule. Dans **Secours → Conduite**, choisissez **Former le convoi**.

1. Sélectionnez un équipier à bord puis **Poste Est**, ou conduisez vous-même sur la piste est. Le fret avance sur un rail de 103 m parallèle à la piste.
2. Pour reprendre le volant, freinez ou donnez une direction. Si la voie est bloquée, dégagez-la puis redonnez la destination.
3. Stationnez à 7 m au maximum du poste Est. Une fois la navette arrivée, gardez l’APC immobile pendant 2,5 secondes.
4. Attendez la confirmation de livraison puis choisissez **Conduite → Débarquer** au poste Est. L’équipe termine le trajet de retour à pied ou retrouve l’APC avant de regagner la plateforme.

La conduite manuelle permet de finir même sans recrue. Le bilan **Convoi · Équipage** demande au moins 55 m de progression du fret sous conduite déléguée vers l’est et au moins un équipier débarqué au poste. [Règles de conduite et de livraison](../../prototype/world-driver.mjs)

## 8 · Les trois cellules

Au nord de la piste, choisissez **Diagnostiquer le réseau**. Le diagnostic révèle un incendie dans la cellule A, à l’ouest, et une brèche dans la cellule C, à l’est. La chaleur, la baisse de pression et les défaillances électriques peuvent atteindre les cellules voisines.

Une route possible consiste à éteindre le foyer en A, fermer les sas A–B puis B–C et isoler la fuite en C. Dégagez la brèche puis colmatez-la. Rejoignez les relais au nord de chaque cellule pour les réparer. Si un autre foyer ou une nouvelle brèche apparaît, traitez d’abord la zone concernée.

La galerie sud permet de contourner les sas fermés. Une fois les trois relais réparés, revenez au diagnostic et choisissez **Relancer le réseau**. Un circuit tombé à zéro peut fonctionner en dérivation. Il ne fournit plus de réserve pour la radio. Après un échec, les [cellules](../../prototype/world-grid.mjs) conservent leur état. L’évolution de la panne attend votre retour dans le secteur.

## 9 · Deux appels

Écoutez les appels au relais. **Les pompes de l’abri sont au nord, la tour de guidage à l’est.** Choisissez votre priorité en vous rendant au premier poste et en interagissant à pied. Restez dans le rayon de 4 m pendant 4 secondes de liaison.

À la première confirmation, le compte à rebours commence. Vous disposez de **6 secondes**, plus 1,5 seconde par circuit préservé et 2 secondes pour un bilan **Convoi · Équipage**. Avec trois circuits et un convoi mené par un équipier, vous disposez de 12,5 secondes.

Il faut **activer le deuxième poste avant la coupure**. Vous pouvez ensuite achever les 3 secondes de la seconde liaison. Sortir du cercle suspend une liaison en cours. Si le temps expire avant la seconde activation, le premier poste reste en ligne et vous pouvez rentrer.

## 10 · Dernière fréquence

Activez la balise au sud-est et défendez la liaison à pied dans un rayon de 6 m. La transmission dure 22 secondes, moins 2 secondes par circuit préservé et 3 secondes si la tour répond. Avec les trois circuits et la tour, il faut tenir 13 secondes. Quitter la zone suspend la transmission.

Surveillez les alertes d’arrivée, rappelez les gardes et attendez la confirmation avant de rejoindre la plateforme. Vérifiez les blessés avant d’extraire. Le bilan final et le **Journal radio** restent consultables après la victoire.

<details>
<summary>Voir les conditions des quatre fins</summary>

| Fin | Conditions à la dernière extraction |
| --- | --- |
| À l’abri | Seule la liaison de l’abri a abouti |
| Couloir ouvert | Seule la liaison de la tour a abouti |
| À la première lumière | Les deux liaisons ont abouti et toutes les conditions ci-dessous sont réunies |
| Deux voix dans la nuit | Les deux liaisons ont abouti et il manque au moins une des conditions ci-dessous |

Pour **À la première lumière**, le convoi médical de la cinquième sortie doit avoir transféré quatre personnes avec une stabilité de 80 % ou plus au bilan. Le résultat de Sacha doit atteindre 80 % ou plus. Il faut aussi un bilan **Convoi · Équipage**, trois circuits préservés et aucune perte définitive dans l’équipe, y compris à la dernière extraction.

</details>

## Origine et limites

Le site et les véhicules relèvent du cadre d’*Aliens* (F86). Les [références cartographiques](../art/HADLEY_WORLD.md) et le [registre des transports](../../data/expedition-vehicles.v114.json) distinguent les sources et les adaptations. Sacha, le rail, les trois cellules, les appels et les dénouements sont des créations originales **ORI**. [Politique de provenance](06_CANON.md)

Les [règles du récit](../../prototype/world-frontier.mjs) et les [dossiers de campagne](../../prototype/world-career.mjs) déterminent le bilan. Les dessins Canvas du [brancard](../../prototype/world-stretcher-art.mjs), du [rail](../../prototype/world-driver-art.mjs), des [cellules](../../prototype/world-grid-art.mjs) et des [postes radio](../../prototype/world-frontier-art.mjs) utilisent les coordonnées du jeu.

La conduite déléguée reste limitée à la piste de l’APC. Le portage se fait à pied en extérieur. Le mode reste solo. Les essais humains doivent encore évaluer la lisibilité des deux appels, les manœuvres au brancard, les alertes sous la pluie et les choix à la manette ou au toucher. La revue artistique des gestes et des proportions reste distincte des contrôles du moteur.

## Vérification

### Parcours par commandes

Les [simulations de la campagne](../../data/frontier-simulation.v140.json) partent deux fois de la sortie 1, à 30 et 60 pas par seconde. Après chaque cinquième bilan, le pilote rejoue les sorties 6 à 10 avec quatre combinaisons d’équipage et d’appels. Il connaît les positions. Il se déplace avec les commandes du jeu, sans préparation de la santé, des objectifs ou des victoires.

| Parcours depuis le cinquième bilan | Premier appel | Deuxième ligne | Résultat aux deux cadences |
| --- | --- | --- | --- |
| Six recrues, conduite déléguée | Abri | Rétablie | À la première lumière |
| Seul, brancard et APC manuels | Tour | Rétablie | Deux voix dans la nuit |
| Trois recrues | Abri | Délai écoulé | À l’abri |
| Six recrues, conduite déléguée | Tour | Délai écoulé | Couloir ouvert |

Les 40 sorties de la prolongation aboutissent sans perte. Les deux départs et les huit branches cumulent 240 relectures de sauvegarde. Sur ce trajet, Sacha arrive à 95 % avec deux porteurs et 89 % en solo. Ces mesures dépendent de la route suivie.

Un [essai supplémentaire](../../prototype/world-frontier.test.mjs) repart du huitième déploiement. Le pilote attend la destruction des trois circuits, perd la sortie dans une cellule puis recommence. Les dégâts restent figés pendant dix secondes à la base. Il contourne les trois pannes, sauve la ligne de l’abri et termine seul après 22 secondes de transmission. Les tests de limites utilisent aussi des positions et des champs modifiés volontairement pour contrôler la seconde d’expiration, les reprises et le rejet de sauvegardes incohérentes.

Les [406 essais de migration](../../data/frontier-migrations.v140.json) couvrent quatorze révisions de la v1.26 à la v1.39. Les bilans initiaux des anciennes versions sont préparés dans leur moteur. Les deux missions de la relève sont rejouées dans la v1.39. Après migration, les bilans 3 et 5 permettent chacun d’accepter leur suite.

### Survie et dessin

La [simulation de survie](../../data/frontier-horde.v140.json) reproduit les 42 résultats de la v1.39 avec 199 reprises intermédiaires. Le pilote réussit 3 extractions sur 6 seul, 17 sur 18 avec trois recrues et 18 sur 18 avec six. Lors d’une des victoires à six, un équipier manque à l’appel. Les semences et le trajet sont imposés.

Le [coût du moteur](../../data/frontier-cost.v140.json) exclut le dessin. La [comparaison du rendu](../../data/frontier-render.v140.json) mesure séparément le temps de dessin de 110 contacts mobiles, six équipiers et deux défenses. Le décor est chargé avant les mesures. Chaque valeur porte sur 160 images dans Chromium avec rendu logiciel.

| Écran émulé | Médiane v1.39 | Médiane v1.40 | 95ᵉ percentile v1.40 |
| --- | --- | --- | --- |
| 390 × 844, densité ×2 | 38,6 ms | 32,7 ms | 40,4 ms |
| 844 × 390, densité ×2, effets réduits | 40,5 ms | 27,5 ms | 34,4 ms |
| 1 440 × 900, densité ×1 | 25,9 ms | 21,7 ms | 27,3 ms |

Ces mesures sur machine partagée ne prédisent pas la cadence sur téléphone. Elles excluent la simulation, les commandes, les panneaux et le mixage. La lisibilité des gestes et des effets sous la pluie reste à évaluer en partie humaine.

### Commandes et écrans

Les essais [web](../../data/frontier-browser.v140.json) et [autonomes](../../data/frontier-offline.v140.json) chargent le cinquième bilan au format v1.39. Chaque essai vérifie l’annulation de la prolongation puis la confirme. Le navigateur joue les cinq nouvelles missions et les cinq retours, sans injection de position ni d’objectif validé. Le pilote lit les distances et l’état du réseau. Les appareils tactiles et la manette sont émulés.

- Les deux versions atteignent **À la première lumière** sur 1 440 × 900, 390 × 844 et 844 × 390. Les deux ordres d’appel sont couverts. Chaque parcours recharge la partie avec le brancard, en conduite déléguée, pendant la panne et à la balise. Il vérifie ensuite les douze messages du journal après réouverture du bilan final.
- Les captures montrent le quai et le poste de soins séparés, les porteurs de chaque côté de la civière et les pompes au nord. Sur écran étroit, le panneau de transmission peut recouvrir un libellé de terrain éloigné. L’objectif indique la direction et les deux postes restent localisables sur le plan.
- En paysage web, le premier essai s’est arrêté devant la vanne B. La pression était remontée pendant le trajet et le bouton avait disparu. Le pilote vérifie maintenant si le relais est devenu prioritaire. Le rapport conserve la première tentative et le parcours rejoué.
- Chaque ouverture autonome récupère un seul HTML en HTTP local avant déconnexion. Les 168 captures couvrent 28 étapes par format et par version. Le ZIP complet comporte les cinq HTML et le lanceur Python qui permet de conserver un profil commun. L’ouverture directe en `file://` reste hors du périmètre.

### Reproduire les essais

Depuis la racine du dépôt, avec Node 22 récent ou supérieur et Python 3, exécutez les commandes suivantes. Le contrôle des migrations nécessite l’historique Git local.

```sh
python3 scripts/validate_frontier_v140.py
node --test --test-isolation=none prototype/*.test.mjs
python3 scripts/check_command_migrations_v138.py --frontier
node scripts/sim_frontier_v140.mjs
node scripts/sim_solo_v136.mjs --frontier
node scripts/bench_relief_v139.mjs --frontier
```

Pour les essais dans Chromium, installez Playwright et adaptez le chemin de l’exécutable. Préparez les pages puis démarrez le serveur local.

```sh
python3 scripts/build_web.py
python3 scripts/build_standalone.py dist/offline/Aliens-Survivor-Expeditions.html --entry expedition.html
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Dans un autre terminal, lancez le navigateur automatisé.

```sh
node scripts/test_frontier_v140.cjs http://127.0.0.1:8765 /usr/bin/chromium
node scripts/test_frontier_v140.cjs http://127.0.0.1:8765 /usr/bin/chromium --offline
CHROMIUM_PATH=/usr/bin/chromium node scripts/bench_frontier_render_v140.cjs
```

Voir aussi le [registre des règles](../../data/prototype-v140.json) et la [synthèse des contrôles](../../data/qa.v140.json).
