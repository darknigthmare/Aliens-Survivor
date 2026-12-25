# 215 — Dessins par code en volume (V1.78)

Statut : **INTEGRATED**, testé, vu sur planches et en jeu simulé, pas encore jugé par une personne. Aucun appel payant, aucune image générée.

Cette passe concerne les corps et les armes sans sprite peint, dans les deux caméras. Les sprites existants ne changent pas. Tous les tracés sont originaux (**ORI**) ; les traits d'espèce restent ceux du [chapitre 213](213_V176_FIDELITE_FRANCHISE.md).

| Sujet | Avant | Maintenant |
|---|---|---|
| Membres, queues, troncs | traits d'épaisseur fixe | fuseaux courbes, cinq tons, tendons, articulations |
| Dos et queue des xénomorphes | quelques points | vertèbres à épines, lame de queue à arête |
| Tête des xénomorphes | ovale et trait blanc | crâne galbé, conduit latéral, gueule ouverte, dents, tendon de joue |
| Boucliers et collerettes | éventail à plat | bord épais, creux sombres, nervures en relief |
| Humains et synthétiques | silhouettes simples | visage de profil, plis, bottes, ceinturon, plastron, épaulière, genouillère |
| Fusil porté | deux traits | crosse, boîtier, chargeur, garde-main, canon, viseur |
| 50 profils d'armes | aplats | arête éclairée, dessous sombre, veines du bois, rivets, bagues |

## Coût

Navigateur sans carte graphique, 63 espèces × 16 poses : 2,2 ms par pose neuve, contre 1,4 ms avant. Une pose n'est dessinée qu'une fois ; 1 500 corps déjà prêts prennent environ 3 ms. Trois poses neuves au plus par image affichée : au-delà, la pose voisine sert en attendant.

## Limites

- Une seule vue de profil par corps, retournée à gauche ou à droite : pas huit directions.
- Un dessin par code n'égale pas un sprite peint. Le [lot du chapitre 214](214_V177_M41A_99_LOT_SPRITES.md) reste la suite prévue pour 20 sujets.

Code : `prototype/silhouettes-v176.mjs` ; tests : `prototype/silhouettes-v176.test.mjs`.
