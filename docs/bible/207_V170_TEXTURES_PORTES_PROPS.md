# 207 — Textures, portes animées et props générés (v1.70)

Lot d'images **originales** produit le 21 décembre 2026 par l'API d'images d'OpenAI (`gpt-image-2`, qualité moyenne) à la demande du propriétaire. Registre : `data/art-v170.json`. Validateur : `scripts/validate_art_v170.py`. Import : `scripts/build_art_v170.py`. Statut : `GENERATED_REVIEW_PENDING` ; valeurs d'affichage PROVISOIRES.

## Fidélité

La demande portait sur des illustrations « 1:1 ». Ce lot ne reproduit **aucun** décor, créature, vaisseau ni visage des films, et n'utilise aucune image de référence en entrée, pas même les photos du dépôt `alien_base`. Chaque invite décrit une fonction de jeu (une porte coulissante, une caisse de soin, un sol de coursive) dans un style industriel de colonie. Classement : création originale (ORI). Les personnages et créatures restent au pipeline de Codex (chapitres 182 à 206).

## Contenu

| Type | Images | Usage en jeu |
| --- | --- | --- |
| Textures raccordables, 512 × 512 | sol et mur de quartier ; sol rocheux et paroi d'épave ; sol et mur de cargo ; sol et mur de fonderie | Survies en quartiers : bloc, extérieur, dédale, hall, roche ; secours pour les murs de coque. Nostromo (f79) et Fiorina (f92) : leurs textures pour bloc, dédale et hall. Secteurs de film de l'ancien plan. |
| Portes : cadre et battant | quartier, cargo, fonderie, épave | Portes de terrain des Survies (scellables), portes de campagne des quartiers de monde, sas de l'ancien plan des secteurs de film. |
| Props | caisse de soin, caisse de munitions, bouche acide, terminal, casier, cuve, grille de sol | caisses ramassables, bouches à souder, cuves inflammables, mobilier contre les murs (poste de travail, casier), cases de sas. |

Fond : le modèle ne fournit pas de transparence. Les sprites sont tirés sur un fond magenta uni, puis détourés localement (canal alpha, retrait de la teinte en bordure), recadrés et ramenés à 512 px au plus. L'ouverture de chaque cadre de porte est mesurée sur l'alpha et reprise par le code.

## Portes animées

Avant ce lot, aucune porte n'était animée : l'état basculait d'une image à l'autre. Désormais deux demi-battants glissent vers les montants en 0,35 s (`PORTE_ANIM.duree`, PROVISOIRE), avec un lissage. L'état de jeu ne change pas : le moteur garde son booléen, et seule la vue interpole (`prototype/portes-v170.mjs`). Aucune partie de référence ne bouge. Les sas de l'ancien plan sont sortis du cache de terrain pour pouvoir s'animer.

## Constat en navigateur (21 décembre 2026)

Vu sur captures : textures de Hadley, du Derelict, du Nostromo et de Fiorina ; terminaux et casiers ; bouches acides ; caisses ; porte de terrain ouverte, à mi-course puis scellée (Hadley, Nostromo, Fiorina) ; porte de campagne du Nostromo ouverte, à mi-course puis scellée.

Non vu ou absent :
- la porte de l'épave n'apparaît nulle part, le Derelict n'ayant pas de porte de terrain ;
- la cuve n'a pas été vue (quartier encore fermé) ;
- la grille des cases de sas n'a pas été vérifiée ;
- la tourelle de point d'appui a été **refusée deux fois par le filtre de sécurité du service** : elle reste procédurale, et l'invite n'a pas été contournée.

## Limites

- Le motif de la texture rocheuse se répète visiblement sur de grandes surfaces.
- Les montants des portes sont petits à l'échelle du jeu.
- La paroi d'épave est ribbée et organique ; elle n'est utilisée qu'en secours des murs de coque.
- Les secteurs de film de l'ancien plan ne sont joués qu'avec le plan d'avant les quartiers.
- Aucun réglage n'a été joué ; tout attend une revue artistique du propriétaire.

## Coût

25 appels à l'API : 23 images retenues, 2 refus du filtre pour la tourelle. Un appel avec fond transparent a aussi été refusé par le modèle, avant toute génération.
