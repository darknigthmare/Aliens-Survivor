# 177 — La boîte noire

Ces cinq ajouts au prototype de Hadley sont des créations de jeu originales (ORI). Le dessin, les gestes et les commandes prolongent le travail du dépôt. Aucune correspondance artistique 1:1 n’a été certifiée.

## Les chargeurs de l’escouade

Dans **Solo · Escouade — Exploration libre**, recrutez des équipiers avec **E** puis ouvrez **Escouade** avec **R**. Activez **Chargeurs limités** pour les équipiers. Les anciennes parties démarrent avec le fonctionnement classique. Désactiver puis réactiver l’option en cours de sortie conserve le stock. La campagne garde la consigne et renouvelle les chargeurs au départ de la sortie suivante.

Chaque équipier dispose d’un chargeur engagé et de trois en réserve. Neri tire six salves et met 2,2 secondes à recharger. Les autres tirent cinq salves et rechargent en 1,8 seconde. Gardez deux tireurs en vue l’un de l’autre à moins de 8 m. Le second couvre la recharge et garde sa dernière salve en réserve, sauf menace immédiate. Un brancardier a les mains prises.

Choisissez **Ravitailler** au départ à pied ou près de l’APC immobilisé. Comptez deux secondes. Restez sur place avec les équipiers à ravitailler. Vérifiez le stock après une interruption.

## Deux itinéraires depuis le Medlab

En exploration libre, ouvrez **Secours** avec **L**, puis **Brancard → Guider · Noa**. Rejoignez son lit à pied. Utilisez **E** pour la prise en charge. Donnez l’ordre **Suivre** à deux équipiers ou portez seul. Choisissez la passerelle du casino au nord ou l’ascenseur du bloc E au sud.

Alignez le brancard sur chaque sas avant d’appuyer sur **E** ou de toucher **Franchir**. Un sas scellé ou une sortie encombrée empêchent le transfert. Il est possible de déposer puis de reprendre la civière. Restez trois secondes au poste extérieur pour terminer. Cette évacuation se fait entièrement à pied.

## Remorquer l’APC

En exploration libre, libérez les pinces du Power Loader et la soute de l’APC. Interrompez le convoi ou le transport médical en cours. Immobilisez les deux véhicules à une distance de 1,6 à 6 m de la coque et dégagez le passage du bras. Depuis le Loader, ouvrez **Secours** avec **L**. Choisissez **Exercice de remorquage** ou **Atteler l’APC** si une jauge est sous 35 %.

Déplacez l’APC d’au moins 6 m par rapport au point d’attelage. Le bras et la coque comptent dans les collisions. Si un obstacle bloque la remorque, reculez ou dételez depuis Secours. Freinez avec **Maj** et démarrez le dépannage avec **E**. Une manœuvre interrompt les travaux. Après trois secondes à l’arrêt, les jauges sous 45 % reviennent à ce seuil. Dételez avec **E** avant de quitter le Loader.

## Sortie 11 — La boîte noire

Au **Bilan de campagne** après la dixième sortie, choisissez **Récupérer la boîte noire**. Vous pouvez encore annuler. La confirmation poursuit cette campagne dans le même emplacement de sauvegarde avec ses pertes et ses réserves.

| Liaison conservée | Premier objectif |
| --- | --- |
| Abri | Réamorcer le guidage à la tour à l’est |
| Tour | Réamorcer les pompes au nord |
| Les deux | Lancer directement le drone au relais 06 |

Pour réamorcer un poste, restez à pied dans un rayon de 4 m. Les réserves réduisent la durée du couplage. Au relais, utilisez **E** pour le décollage. Suivez le drone à pied dans son cercle de 6 m. Il attend si vous sortez du cercle. Deux équipiers proches peuvent accélérer l’escorte. La mission reste possible en solitaire.

À la balise, utilisez **E** pour charger le registre. Suivez les pointillés jusqu’au quai, surveillez les trois alertes d’embuscade et regroupez les survivants sur la plateforme. L’état d’avancement est conservé pendant les deux trajets.

## Ajustement automatique

Ouvrez **Pause → Fluidité de l’appareil → Ajustement automatique**. Ce choix optionnel préserve votre réglage manuel. Le pilotage agit sur le rendu du terrain et s’arrête en pause. Il ne modifie ni les cadences de tir ni la vitesse du monde.

Deux périodes consécutives de deux secondes à moins de 32 images/s ou avec au moins 12 % d’intervalles supérieurs à 50 ms déclenchent le rendu allégé. Le retour en standard demande six périodes stables à au moins 52 images/s avec moins de 2,5 % d’intervalles longs. Le délai s’allonge si le retour au rendu standard provoque une nouvelle baisse rapide.

### Mesures sur ordinateur avec profils tactiles simulés

Chaque passage de 30 secondes dessine une trajectoire avec 100 contacts sur le terrain. Les valeurs sont des moyennes en images par seconde. La dernière colonne compte les changements de qualité en automatique.

| Moteur et profil | Scène | Standard | Allégé | Automatique | Changements |
| --- | --- | ---: | ---: | ---: | ---: |
| Chromium · Pixel 7 | Convoi | 37,1 | 58,2 | 42,1 | 0 |
| Chromium · Pixel 7 | Extraction | 29,9 | 58,4 | 49,9 | 1 |
| WebKit · iPhone 13 | Convoi | 24,5 | 20,9 | 14,1 | 1 |
| WebKit · iPhone 13 | Extraction | 20,4 | 36,7 | 33,1 | 1 |

La machine était partagée avec d’autres essais. La charge a varié entre passages, particulièrement pendant le convoi WebKit. Ces relevés servent à observer les bascules. Ils ne permettent de déduire ni un gain constant ni les performances de téléphones physiques. Les mesures de début et de fin sont dans le [registre v1.44](../../data/prototype-v144.json). La température et l’autonomie restent à mesurer sur Android et iOS.

## Reproduire les essais

Depuis la racine du dépôt, avec Node 24, Playwright, Chromium et le navigateur WebKit de Playwright installés, exécutez les commandes suivantes. Pour les essais navigateur, servez le répertoire `dist` construit par le projet sur `127.0.0.1:8765`. Ajustez le chemin du navigateur à votre installation.

```sh
node --test --test-isolation=none prototype/*.test.mjs
node scripts/sim_recorder_v144.mjs
DURATION=30 node scripts/bench_mobile_v144.cjs
for scenario in ammo ward tow recorder
do
  node "scripts/test_${scenario}_v144.cjs" http://127.0.0.1:8765 /usr/bin/chromium
  node "scripts/test_${scenario}_v144.cjs" http://127.0.0.1:8765 /usr/bin/chromium --offline
done
node scripts/test_recorder_v144.cjs http://127.0.0.1:8765 /usr/bin/chromium --webkit 390
```

La simulation de l’escorte croise les trois états des liaisons, deux tailles d’équipe (zéro ou six) et deux fréquences (30 ou 60 Hz). Les douze parcours se terminent avec trois alertes chacun. Chaque parcours recharge la partie dix ou treize fois. Les essais navigateur utilisent des points de reprise préparés pour isoler les commandes de tir, les sas, le dépannage et les transitions de campagne. Ils ne remplacent pas une campagne intégrale jouée par une personne.

Les validateurs historiques v1.40 et v1.41 comparent les titres des dix sorties de leur périmètre. Les tests de `world-recorder` couvrent l’accès à la onzième, ses transitions et la reprise de partie. Le suivi des cinq sujets figure dans le [backlog](14_BACKLOG_EXECUTION.md) sous BL-COH-169 à BL-COH-173.
