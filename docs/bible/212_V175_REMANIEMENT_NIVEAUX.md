# 212 — Remaniement du level design V1.75

Prolonge le [chapitre 181](181_LEVEL_DESIGN_QUARTIERS.md). Statut : **codé, testé, vu en captures fixes ; jamais joué**. Formes ORIGINALES (ORI), valeurs PROVISOIRES, visuel BLOCKOUT. Aucune image générée, aucun appel payant.

## Méthode

Les douze plans en quartiers ont été mesurés avant d'être changés : Hadley, Derelict, quatre cartes fermées, six Survies de film (dont les cartes sans fin). Une « poche » est une surface que l'on ne peut quitter que par un seul passage : dans un jeu de horde, c'est là qu'une partie se perd sans que le joueur ait eu de choix.

| Mesure (50 graines par plan, tous sas ouverts) | V1.74 | V1.75 |
|---|---:|---:|
| Blocs de vie : part du sol en poche, moyenne | 16,3 % | 0,2 % |
| Blocs de vie : pire cas | 39 % | 5 % |
| Dédales : pire cas | 29 % | 0 % |
| Extérieurs : sol à plus de six cases d'un obstacle | 5,6 % | 1,4 % |
| Hadley, opérations : sol où l'on peut tourner (sept cases de large) | 2,0 % | 4,7 % |
| Sulaco, coursives : même mesure | 0,6 % | 4,6 % |

La salle du pilote est exclue : son passage unique est voulu (chapitre 181 §7).

## Ce qui change

Une seule passe, après la génération, commune aux quatre familles de plans (`prototype/remaniement-v175.mjs`).

| Étape | Effet | Où |
|---|---|---|
| Sas | second passage vers l'habitation, avec sa commande ; avant, un seul sas pendant six minutes | Hadley |
| Places | une à deux pièces par bloc s'ouvrent en grand sur le couloir ; les poteaux d'angle restent | tous les blocs de vie |
| Issues | seconde sortie, avec porte à sceller quand c'est possible ; les très petits locaux gardent leur porte unique et restent des refuges | blocs, dédales, ruche |
| Abris | un point d'appui à deux entrées et un socle ; il déplace les épaves qui le gênent | chaque extérieur qui n'en avait pas |
| Bords | contreforts et angles coupés : un extérieur n'est plus un rectangle | extérieurs |
| Couverts | rangées, équerres, chicanes, piliers, massifs et crêtes selon le lieu ; piliers dans les très grandes salles | extérieurs, grandes salles |
| Nid | chambre élargie au plus loin des sas, colonnes, huit œufs au plus posés à l'ouverture, les deux casiers du quartier au centre : le butin se paie | ruche de Hadley |
| Lignes peintes | une ligne par sas et une vers l'extraction, à la couleur du quartier d'arrivée | installations humaines seulement |

Le départ et l'extraction restent des arènes nues dans un rayon de sept cases.

**Cohérence.** Pas de ligne peinte sur la roche, dans l'épave, dans la ruche ni chez les Ingénieurs. Le Derelict garde un seul point d'appui et un passage unique au pilote : son validateur les impose, et les étapes contraires ont été retirées. Les œufs du nid sont le type du moteur, chiffres inchangés.

## Campagne

Sept lieux nommés de plus deviennent points d'appui, avec les mêmes règles et les mêmes chiffres : Hadley (réfectoire du bloc D, passerelle inférieure du processeur), Fiorina (moule à plomb), Nostromo (puits du train), Sévastopol (usine de fluide), Auriga (cellules d'observation), « Après » (poste de veille). **Pas de point d'appui** sur LV-223, sur Planète 4 ni sur Renaissance : ni bloc ni dédale hors du noyau sur la première, pas de sentinelle humaine chez les Ingénieurs sur la deuxième, pièces trop petites pour les règles d'écart sur la troisième.

## Garanties

- Chaque étape est validée par le validateur du plan ; après quatre tirages refusés, elle est retirée seule. Sur 1 200 plans, une seule étape a été retirée (un nid).
- Révision 2 de l'état `quartiers`. Une sauvegarde en révision 1 garde son plan ; les parties de référence et le défi du jour aussi.
- `&plan=v144` montre les plans d'avant, `&plan=ancien` l'avant-poste d'origine.
- Coût au lancement, dans Node : 56 ms en moyenne à Hadley, moins de 20 ms ailleurs. Rien par image : les lignes sont peintes dans le cache du terrain.
- Simulation de cinq minutes sur les douze plans, une graine, joueur immobile et soigné : aucun ennemi mobile bloqué, éliminations équivalentes (213 contre 207 à Hadley).

## Défaut corrigé au passage

Le cœur d'un mur de trois cases ou plus prenait le décor « bloc de vie » : les rochers montraient un trou de tôle. Il prend maintenant le décor de son quartier (`quartiers-art-v144.mjs`).

## Vu, non vu

- **Vu en captures fixes :** place, sas et lignes, couverts et nid de Hadley ; enclos et place du Sulaco ; réfectoire de Fiorina ; abords du Derelict ; et, pour la première fois, les Survies LV-223, Planète 4, Renaissance et Auriga. Joueur déplacé et quartiers ouverts à la main.
- **Non vu :** une partie en continu, les nouveaux points d'appui de campagne, la Survie du Nostromo et celle de Fiorina.

## Reste à faire

- Juger en jeu : plus d'issues, c'est aussi plus d'entrées pour la horde.
- La ruche n'a de nid qu'à Hadley ; aucune règle de résine.
- Le geste de terrain reste au clavier seul.
- Les plans des mondes de campagne (en mètres) n'ont pas été remaniés, sauf les points d'appui.
