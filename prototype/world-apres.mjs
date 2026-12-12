// BL-LORE-16 / BL-LORE-23 — Carte semi-ouverte de la campagne « Après » (bible 175 §3, 176 §5).
// Quatre secteurs reliés : Hadley en ruine, l'épave du Derelict, le pont du hangar du Sulaco et,
// au bout de ce pont, sa baie d'hypersommeil (quatrième sortie, qui clôt la campagne).
// Classement : les LIEUX viennent du film Aliens (1986) et du jeu sous licence de 2013 ; le
// scénario, l'escouade et les objectifs sont des créations ORIGINALES du jeu (ORI).
// Chaque secteur est ADAPTED : plan NON FIDÈLE, dressé de mémoire, à vérifier sur l'œuvre.
// Visuel BLOCKOUT : rectangles simples tracés par le rendu générique, aucun décor reproduit.
// Unités : mètres. Les murs sont [gauche, haut, largeur, hauteur] ; les décors sont centrés.
// Les données de référence sont dans data/content-campagne-apres.v142.json (comparées par test).
// Seconde version (sauvegardes « version 2 ») : secteurs agrandis, quatre objectifs par sortie,
// un point à tenir et une élite par sortie. La carte de la première version reste dans
// world-apres-v1.mjs pour relire ses sauvegardes. La quatrième sortie s'ajoute sans changer le
// format : une sauvegarde de version 2 à trois sorties reste lisible telle quelle.
// Toutes les valeurs sont PROVISOIRES.
import {prop,mark,point,sector,link} from "./world-site-layout.mjs";

const ADAPTED=Object.freeze({classification:"ADAPTED",verification:"à vérifier sur l'œuvre",visual:"BLOCKOUT"});
// Un obstacle plein et son décor BLOCKOUT de même emprise.
const blocks=(kind,rects)=>rects.map(([x,y,w,h])=>prop(kind,x+w/2,y+h/2,w,h));

const RUINS=[[90,30,26,18],[130,20,18,30],[100,100,30,16],[150,110,20,24],[180,50,24,20],
  [70,130,18,14],[200,120,16,16],[118,70,6,6],[160,80,5,8],
  [250,36,26,18],[300,100,22,26],[236,170,30,16],[330,190,18,20],[60,196,22,14],[160,210,26,16],[380,130,14,22],[270,236,20,14]];
const ruins=Object.assign(sector("apres-hadley","Hadley en ruine · aire de pose","tundra",true,420,280,RUINS,
  [prop("landingPad",40,85,30,30),...blocks("blockout_ruine",RUINS)],
  [mark(40,70,"Aire de pose"),mark(125,58,"Balise de détresse"),mark(390,64,"Poste de contrôle effondré"),
   mark(360,244,"Citerne éventrée"),mark(110,239,"Relais radio"),mark(215,154,"Groupe de secours"),
   mark(406,54,"Piste de l’épave"),mark(250,262,"Navette de liaison")]),
  {...ADAPTED,source:"Aliens (1986) ; jeu sous licence de 2013"});

const PILLARS=[30,70,110,150,190].flatMap(x=>[25,65,105].map(y=>[x,y,5,5])).concat([[84,40,14,14]]);
const wreck=Object.assign(sector("apres-derelict","Épave du Derelict · soute","derelict",false,220,150,PILLARS,
  blocks("blockout_pilier",PILLARS),
  [mark(9,69,"Brèche de la coque"),mark(100,14,"Fond de soute"),mark(205,129,"Paroi déchirée"),
   mark(20,124,"Groupe de la brèche"),mark(130,39,"Point de relevé")]),
  {...ADAPTED,source:"Alien (1979) ; Aliens (1986) ; jeu sous licence de 2013"});

const CRATES=[[40,20,12,6],[40,54,12,6],[80,34,10,12],[120,18,14,6],[120,56,14,6],[150,36,8,8],
  [190,24,12,6],[190,70,12,6],[230,44,10,12],[60,82,14,6]];
const deck=Object.assign(sector("apres-sulaco","Sulaco · pont du hangar","ship",false,280,100,CRATES,
  blocks("blockout_caisse",CRATES),
  [mark(11,44,"Sas de la navette"),mark(140,4,"Tableau d’alimentation"),mark(270,82,"Poste de quart"),
   mark(100,84,"Soute à munitions"),mark(255,16,"Poste de transmission"),mark(210,44,"Verrou de cloison"),
   mark(270,44,"Cloison de la baie")]),
  {...ADAPTED,source:"Aliens (1986) ; jeu sous licence de 2013"});

// Baie d'hypersommeil : deux rangées de capsules (blocs pleins), allée centrale dégagée.
const CAPSULES=[40,70,100,130,160].flatMap(x=>[30,82].map(y=>[x,y,10,6]));
const bay=Object.assign(sector("apres-cryo","Sulaco · baie d’hypersommeil","ship",false,200,120,CAPSULES,
  blocks("blockout_capsule",CAPSULES),
  [mark(9,54,"Cloison du hangar"),mark(185,14,"Registre des capsules"),mark(185,98,"Mémoire de bord"),
   mark(110,54,"Poste de veille"),mark(30,98,"Tableau de la baie")]),
  {...ADAPTED,source:"Aliens (1986) ; jeu sous licence de 2013"});

link(ruins,[412,60,-3,0],wreck,[6,75,3,0],"Piste vers l’épave du Derelict","Retour vers Hadley en ruine");
link(ruins,[250,268,0,-3],deck,[8,50,3,0],"Navette de liaison · pont du Sulaco","Navette de liaison · Hadley en ruine");
link(deck,[274,50,-3,0],bay,[6,60,3,0],"Cloison vers la baie d’hypersommeil","Cloison vers le pont du hangar");

export const APRES_ZONES=Object.freeze([ruins,wreck,deck,bay]);
// Escouade ORIGINALE du cadre « Après » : noms inventés, aucun personnage des œuvres.
export const APRES_SQUAD=Object.freeze(["Sorel","Adjoa","Lindqvist"]);
// Palier de horde de chaque sortie, sur l'échelle 0–9 de la campagne de Hadley (world-progression.mjs).
export const APRES_PALIERS=Object.freeze([0,4,8,9]);
// Point à tenir (un par sortie) : rester à « range » mètres et en vue pendant « duration » secondes.
// Il réutilise la règle « operations » du moteur (mise sous tension, puis tenue, contacts de brèche).
// Élite : première élite de la sortie à « APRES_ELITE_AT » secondes, puis au rythme de la horde.
// Valeurs PROVISOIRES : aucune n'a été réglée en jeu.
export const APRES_HOLD=Object.freeze({range:12,durations:Object.freeze([95,100,110,120])});
export const APRES_ELITE_AT=Object.freeze([120,110,100,90]);
// Chaque sortie : quatre objectifs dans l'ordre du guidage. « hold » est celui à tenir ; « power »
// est la mise sous tension qui le précède ; « breaches » sont les contacts qui surgissent pendant
// la tenue ([x, y, fraction de la durée]).
export const APRES_SORTIES=Object.freeze([
  {id:"sortie_apres_1",title:"Ce qui reste",secteur:"apres-hadley",
   brief:"Fouillez Hadley en ruine : récupérez l’enregistreur du poste de contrôle, relevez la balise de détresse, inspectez la citerne, puis mettez le relais radio sous tension et tenez-le le temps de l’émission. Une élite rôde. Regagnez ensuite l’aire de pose.",
   objectives:[point(ruins,390,70,"Récupérer l’enregistreur du poste de contrôle"),point(ruins,125,62,"Relever la balise de détresse"),
     point(ruins,360,250,"Inspecter la citerne éventrée"),point(ruins,110,245,"Tenir le relais radio pendant l’émission")],
   hold:3,power:point(ruins,215,160,"Démarrer le groupe de secours du relais"),breaches:[[90,268,.3],[135,270,.65]]},
  {id:"sortie_apres_2",title:"La soute",secteur:"apres-derelict",
   brief:"Relevez le jalon de la piste, puis entrez dans l’épave du Derelict. Posez la sonde au fond de la soute, prélevez un fragment de coque, branchez le groupe de la brèche et tenez le point de relevé jusqu’à la fin de la mesure. Une élite rôde. Revenez à l’aire de pose.",
   objectives:[point(ruins,320,160,"Relever le jalon de la piste"),point(wreck,100,20,"Poser la sonde au fond de la soute"),
     point(wreck,205,135,"Prélever un fragment de coque"),point(wreck,130,45,"Tenir le point de relevé pendant la mesure")],
   hold:3,power:point(wreck,20,130,"Brancher le groupe de la brèche"),breaches:[[130,12,.3],[170,48,.65]]},
  {id:"sortie_apres_3",title:"Pont du hangar",secteur:"apres-sulaco",
   brief:"Prenez une cellule d’alimentation dans les ruines, puis la navette de liaison jusqu’au Sulaco. Copiez le journal de quart, scellez la soute à munitions, rétablissez l’alimentation du pont et tenez le poste de transmission pendant l’envoi. Une élite rôde. Redescendez à l’aire de pose.",
   objectives:[point(ruins,150,160,"Prendre une cellule d’alimentation dans les ruines"),point(deck,270,88,"Copier le journal de quart"),
     point(deck,100,90,"Sceller la soute à munitions"),point(deck,255,22,"Tenir le poste de transmission pendant l’envoi")],
   hold:3,power:point(deck,140,8,"Rétablir l’alimentation du pont"),breaches:[[272,8,.3],[236,10,.65]]},
  {id:"sortie_apres_4",title:"Dernier relevé",secteur:"apres-cryo",
   brief:"Reprenez la navette de liaison jusqu’au Sulaco et déverrouillez la cloison au bout du pont du hangar. Dans la baie d’hypersommeil, relevez le registre des capsules, récupérez la mémoire de bord, réarmez le tableau de la baie et tenez le poste de veille pendant le transfert. Une élite rôde. Redescendez à l’aire de pose : c’est la dernière sortie.",
   objectives:[point(deck,210,50,"Déverrouiller la cloison de la baie"),point(bay,185,20,"Relever le registre des capsules"),
     point(bay,185,104,"Récupérer la mémoire de bord"),point(bay,110,60,"Tenir le poste de veille pendant le transfert")],
   hold:3,power:point(bay,30,104,"Réarmer le tableau de la baie"),breaches:[[110,10,.3],[110,112,.65]]}
].map(Object.freeze));

// Une définition de monde par sortie : même carte, mêmes accès, objectifs propres. Le moteur
// d'expédition les traite comme tout monde sans règle « world.horde » : objectifs, puis extraction.
export const APRES_WORLDS=Object.freeze(APRES_SORTIES.map((sortie,i)=>Object.freeze({
  id:"apres-"+(i+1),site:"apres",name:"Après · "+sortie.title,description:sortie.brief,
  apres:Object.freeze({sortie:i,palier:APRES_PALIERS[i],version:2,eliteAt:APRES_ELITE_AT[i]}),squadNames:APRES_SQUAD,
  start:{zone:ruins.id,x:44,y:96},zones:APRES_ZONES,
  vehicles:[{kind:"dropship",zone:ruins.id,x:40,y:80,heading:0}],
  objectives:sortie.objectives,
  operations:Object.freeze({objective:sortie.hold,duration:APRES_HOLD.durations[i],range:APRES_HOLD.range,breaker:sortie.power,
    vents:sortie.breaches.map(([x,y,k])=>Object.freeze({x,y,at:Math.round(APRES_HOLD.durations[i]*k)}))}),
  extraction:point(ruins,44,100,"Rejoindre l’aire de pose")
})));
export const isApresWorld=id=>typeof id==="string"&&APRES_WORLDS.some(w=>w.id===id);
