// BL-LORE-16 — Carte de la PREMIÈRE version de la campagne « Après » (sauvegardes « version 1 »).
// Copie figée, jamais jouée : elle ne sert qu'à valider une ancienne sauvegarde avant sa migration
// (campagne-apres-v142.mjs, migrateV1). Ne pas la modifier : la carte jouée est world-apres.mjs.
// Trois secteurs reliés : Hadley en ruine, l'épave du Derelict, un pont du Sulaco.
// Classement : les LIEUX viennent du film Aliens (1986) et du jeu sous licence de 2013 ; le
// scénario, l'escouade et les objectifs sont des créations ORIGINALES du jeu (ORI).
// Chaque secteur est ADAPTED : plan NON FIDÈLE, dressé de mémoire, à vérifier sur l'œuvre.
// Visuel BLOCKOUT : rectangles simples tracés par le rendu générique, aucun décor reproduit.
// Unités : mètres. Les murs sont [gauche, haut, largeur, hauteur] ; les décors sont centrés.
// Les données de référence sont dans data/content-campagne-apres.v142.json (comparées par test).
import {prop,mark,point,sector,link} from "./world-site-layout.mjs";

const ADAPTED=Object.freeze({classification:"ADAPTED",verification:"à vérifier sur l'œuvre",visual:"BLOCKOUT"});
// Un obstacle plein et son décor BLOCKOUT de même emprise.
const blocks=(kind,rects)=>rects.map(([x,y,w,h])=>prop(kind,x+w/2,y+h/2,w,h));

const RUINS=[[90,30,26,18],[130,20,18,30],[100,100,30,16],[150,110,20,24],[180,50,24,20],
  [70,130,18,14],[200,120,16,16],[118,70,6,6],[160,80,5,8]];
const ruins=Object.assign(sector("apres-hadley","Hadley en ruine · aire de pose","tundra",true,240,170,RUINS,
  [prop("landingPad",40,85,30,30),...blocks("blockout_ruine",RUINS)],
  [mark(40,70,"Aire de pose"),mark(125,58,"Balise de détresse"),mark(192,80,"Poste de contrôle effondré"),
   mark(226,36,"Piste de l’épave"),mark(20,80,"Navette de liaison")]),
  {...ADAPTED,source:"Aliens (1986) ; jeu sous licence de 2013"});

const PILLARS=[30,60,90,120].flatMap(x=>[25,55,85].map(y=>[x,y,5,5])).concat([[68,45,14,14]]);
const wreck=Object.assign(sector("apres-derelict","Épave du Derelict · soute","derelict",false,150,110,PILLARS,
  blocks("blockout_pilier",PILLARS),
  [mark(9,50,"Brèche de la coque"),mark(75,33,"Fond de soute"),mark(138,92,"Paroi déchirée")]),
  {...ADAPTED,source:"Alien (1979) ; Aliens (1986) ; jeu sous licence de 2013"});

const CRATES=[[40,20,12,6],[40,54,12,6],[80,34,10,12],[120,18,14,6],[120,56,14,6],[150,36,8,8]];
const deck=Object.assign(sector("apres-sulaco","Sulaco · pont du hangar","ship",false,180,80,CRATES,
  blocks("blockout_caisse",CRATES),
  [mark(11,36,"Sas de la navette"),mark(95,9,"Tableau d’alimentation"),mark(168,64,"Poste de quart")]),
  {...ADAPTED,source:"Aliens (1986) ; jeu sous licence de 2013"});

link(ruins,[232,40,-3,0],wreck,[6,55,3,0],"Piste vers l’épave du Derelict","Retour vers Hadley en ruine");
link(ruins,[20,85,3,0],deck,[8,40,3,0],"Navette de liaison · pont du Sulaco","Navette de liaison · Hadley en ruine");

const ZONES_V1=Object.freeze([ruins,wreck,deck]);
// Escouade ORIGINALE du cadre « Après » : noms inventés, aucun personnage des œuvres.
const SQUAD_V1=Object.freeze(["Sorel","Adjoa","Lindqvist"]);
// Palier de horde de chaque sortie, sur l'échelle 0–9 de la campagne de Hadley (world-progression.mjs).
const PALIERS_V1=Object.freeze([0,4,8]);
const SORTIES_V1=Object.freeze([
  {id:"sortie_apres_1",title:"Ce qui reste",secteur:"apres-hadley",
   brief:"Fouillez Hadley en ruine : relevez la balise de détresse et récupérez l’enregistreur du poste de contrôle, puis regagnez l’aire de pose.",
   objectives:[point(ruins,125,62,"Relever la balise de détresse"),point(ruins,192,84,"Récupérer l’enregistreur du poste de contrôle")]},
  {id:"sortie_apres_2",title:"La soute",secteur:"apres-derelict",
   brief:"Suivez la piste jusqu’à l’épave du Derelict. Posez la sonde au fond de la soute, prélevez un fragment de coque, puis revenez à l’aire de pose.",
   objectives:[point(wreck,75,36,"Poser la sonde au fond de la soute"),point(wreck,138,96,"Prélever un fragment de coque")]},
  {id:"sortie_apres_3",title:"Pont du hangar",secteur:"apres-sulaco",
   brief:"Prenez la navette de liaison jusqu’au Sulaco. Rétablissez l’alimentation du pont, copiez le journal de quart, puis redescendez à l’aire de pose.",
   objectives:[point(deck,95,12,"Rétablir l’alimentation du pont"),point(deck,168,68,"Copier le journal de quart")]}
].map(Object.freeze));

// Une définition de monde par sortie : même carte, mêmes accès, objectifs propres. Le moteur
// d'expédition les traite comme tout monde sans règle « world.horde » : objectifs, puis extraction.
export const APRES_WORLDS_V1=Object.freeze(SORTIES_V1.map((sortie,i)=>Object.freeze({
  id:"apres-"+(i+1),site:"apres",name:"Après · "+sortie.title,description:sortie.brief,
  apres:Object.freeze({sortie:i,palier:PALIERS_V1[i],version:1}),squadNames:SQUAD_V1,
  start:{zone:ruins.id,x:44,y:96},zones:ZONES_V1,
  vehicles:[{kind:"dropship",zone:ruins.id,x:40,y:80,heading:0}],
  objectives:sortie.objectives,
  extraction:point(ruins,44,100,"Rejoindre l’aire de pose")
})));
