# 208 — Matières de campagne, props animés et marche procédurale (v1.71)

Suite du chapitre 207, à la demande du propriétaire (21 décembre 2026). Il a choisi quatre suites : props animés, marche fluide des sprites, nouveau lot d'images, puis retour au gameplay. Les trois premières sont dans ce chapitre.

Registre du lot : `data/art-v171.json`. Validateur : `scripts/validate_art_v170.py`, qui couvre désormais les lots v1.70 et v1.71. Import : `scripts/build_art_v170.py <lot> 171`. Statut : `GENERATED_REVIEW_PENDING`. Valeurs d'affichage PROVISOIRES.

## Manques constatés avant le lot

- En campagne, les intérieurs du Nostromo, de Fiorina 161 et de Sévastopol avaient tous le même sol de pont générique et des murs en aplat.
- Dans les Survies, la grammaire « ruche » des quartiers restait entièrement procédurale.
- Sévastopol et l'Auriga n'ont aucune porte de campagne (plans sans accès verrouillé). Le lot ne contient donc **aucune porte** : il n'y aurait eu nulle part où l'afficher.
- Bogue corrigé : les portes de campagne de Fiorina prenaient le style commun. Le code cherchait des zones « fiorina- » alors qu'elles s'appellent « fury- ».

## Lot v1.71 (17 appels, aucun refus)

Le lot compte 16 images. Le 17e appel a régénéré le sol du hall de Sévastopol : sa bande de guidage ne se raccordait pas. Un fondu local doublait la grille et a été écarté.

| Type | Images | Usage |
| --- | --- | --- |
| Textures raccordables, 512 × 512 | sols de Sévastopol (hall de transit, soins, usine) et mur de station ; murs de Hadley et de l'Auriga ; sol et mur de ruche ; faisceau de tuyaux | Campagne : sol et mur selon le monde et le thème de zone (`prototype/monde-textures-v171.mjs`). Le Nostromo et Fiorina réutilisent leurs textures v1.70. Les murs de toutes les ruches passent en résine. Les props « tuyau » et « rail » utilisent le faisceau. Survies : la grammaire ruche reçoit son sol et son mur. |
| Props | console, lit, cuve de fluide, banc d'attente et caisse de Sévastopol ; flaque et excroissance de résine | Variantes de Sévastopol pour les props génériques (console, lit, cuve, table, caisse), avec les proportions conservées et un quart de tour si besoin. Décor rare des cases de ruche : l'excroissance contre un mur, la flaque au sol. Ce décor n'a aucune collision. |

Fidélité : création originale (ORI). Aucune image de référence en entrée. Les invites décrivent une fonction (sol de clinique, console rétro-futuriste, résine organique) sans nommer la franchise. Il n'y a ni os, ni crâne, ni visage dans la ruche.

## Props animés (sans image)

Module `prototype/anim-props-v171.mjs`, dessin seul. Les horloges viennent de l'état (`tick`) dans les Survies et de la page en campagne.

- **Bouche d'acide :** quatre bulles qui gonflent puis crèvent, tant que la bouche n'est pas soudée.
- **Voyants de porte :** aux deux montants. Vert fixe quand la porte est ouverte, ambre pendant le mouvement, rouge clignotant à 2 Hz quand elle est fermée ou scellée. Ils s'appliquent aux Survies et aux portes de campagne.
- **Cuve intacte :** une bouffée de soupape toutes les 3 s environ.
- **Console de campagne :** la lueur d'écran scintille.

Non fait :
- La fuite d'une cuve touchée n'existe pas : une cuve n'a pas d'état « touchée », elle explose d'un coup.
- Les terminaux des Survies ne scintillent pas : ils sont peints dans le cache de terrain, donc figés.

## Marche procédurale

Module `prototype/marche-v171.mjs`, utilisé par les sprites à pose unique : héros individuels et créatures dessinées par le registre individuel.

- La phase de pas avance avec la distance parcourue (foulée : 0,4 × largeur du héros ; 1,6 × rayon d'une créature).
- L'amplitude monte en marche et retombe à l'arrêt.
- Un saut de position (téléportation, changement de carte) ne compte pas comme un pas.
- Effet en vue de dessus : léger balancement latéral et pulsation de foulée. En vue oblique : petit rebond et balancement.

Les cycles déjà animés (sprites réutilisés, images de film) ne changent pas. Aucun état de partie n'est touché : l'état est conservé dans un `WeakMap` de la vue.

## Constat en navigateur (21 décembre 2026)

Vu sur captures :
- campagne de Sévastopol : sols du hall, des soins et de l'usine ; murs de station ; lit et banc ; cuves de l'usine ;
- Hadley : bloc A avec ses murs, ruche éteinte avec ses murs de résine ;
- Auriga : murs ;
- Fiorina : sol, mur et porte scellée au style de fonderie, voyants rouges ;
- Survie Hadley : bulles d'une bouche d'acide, voyants verts des portes ouvertes et rouges de la porte scellée.

Non vu :
- le sol de ruche éclairé (la ruche est toujours éteinte) ;
- la flaque et l'excroissance en Survie ;
- la lueur des consoles en mouvement ;
- la marche en mouvement. Une capture fixe ne la montre pas ; la logique est testée (`prototype/anim-props-v171.test.mjs`).

Limites :
- le mur de station de Sévastopol est chargé en motifs ;
- la console de Sévastopol n'apparaît que là où le plan pose un prop « console ».

## Poses intermédiaires calculées (suite du 21 décembre)

Demande du propriétaire : rendre les animations plus fluides que leurs 4 poses. Choix retenus :
- interpolation gratuite plutôt que de nouvelles images payantes ;
- pour les créatures de la franchise, interpolation seulement. Leurs images restent la seule source, aucune image nouvelle ne les reproduit.

Principe : dans un cycle de marche, la pose suivante se fond par-dessus la pose courante. Sa part suit l'avancée du pas, lissée, sans palier : l'œil voit une infinité d'étapes entre deux poses au lieu de 4 images. Le moteur ne change pas, seule la vue lit la fraction du pas.

| Sujets | Cycle d'origine | Ajout |
| --- | --- | --- |
| Guerrier (Survie d'entraînement) | 4 appuis sur 3 images, 8 directions | fondu vers l'appui suivant |
| Créatures de film à cycle (coureur, protomorphe, troisième cycle à 4 pas) | 4 pas sur 2 ou 3 images | fondu vers la pose suivante (`prototype/poses-v171.mjs`, appelé par `franchise-art.mjs`). `film-creatures.mjs` reste intact : son empreinte est figée par les registres v1.45 et v1.69. |
| Cracheur de Fireteam, nuée de facehuggers | 4 pas | fondu vers le pas suivant |
| 20 créatures originales Kestrel-9 | 1 pose de déplacement par direction | balancement et rebond de marche (`marche-v171.mjs`) |

Les marines gardent leurs 8 poses de jambes, sans changement.

Tests mis à jour, car le comportement change à dessein :
- le rendu du cracheur et de la nuée admet un second dessin, à condition qu'il s'agisse du fondu vers une autre pose de marche, jamais la pose statique ;
- le compte de dessins du guerrier inclut les fondus.

Vu en navigateur : coureurs de Fiorina en meute, silhouette nette, sans dédoublement visible à la taille de jeu.

Non vu : le guerrier, le protomorphe et les créatures Kestrel-9 en mouvement.

Limite : un fondu reste un fondu. De près, ou ralenti, deux poses très différentes se superposent un court instant.
