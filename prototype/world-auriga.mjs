import {inside,link,mark,point,prop} from "./world-site-layout.mjs";

const lab=inside("auriga-lab","Laboratoire de clonage","medical",49,34,[
  [2,12,10,10],[10,14,32,6],[16,4,21,12],[16,19,18,11],[40,9,7,18]
],[
  prop("auriga_vat",19,8,3.8,5.7),prop("auriga_vat",30,8,3.8,5.7),
  prop("auriga_interlock",23,23,1.6,2.1),prop("auriga_gate",43,11,5,2.1)
],[mark(23,25,"Registre des cuves"),mark(6,16,"Vestiaire")],[],[[18,7,2,2],[29,7,2,2]]);
lab.surface="auriga_bronze";lab.scenicWalls=new Set(lab.walls.slice(-2));
const ward=inside("auriga-ward","Couloir de détention","ship",55,34,[
  [2,13,11,8],[12,14,37,6],[15,5,10,10],[28,4,10,11],[16,19,10,11],[34,19,10,11],[47,10,6,14]
],[
  prop("auriga_gate",20,11,7,2.8),prop("auriga_gate",33,10,7,2.8),
  prop("auriga_gate",21,24,7,2.8),prop("auriga_interlock",40,27,2,2.5)
],[mark(39,25,"Commande de quarantaine"),mark(20,7,"Cellules d’observation")]);
ward.surface="auriga_grate";
const galley=inside("auriga-galley","Cuisines inondées","ship",59,34,[
  [2,12,9,9],[9,7,32,21],[40,14,9,5],[47,9,10,16]
],[
  prop("auriga_island",17,12,3.9,4.2),prop("auriga_island",28,12,3.9,4.2),
  prop("auriga_island",17,23,3.9,4.2),prop("auriga_island",33,23,3.9,4.2),
  prop("auriga_well",6,16,4,4),prop("auriga_well",29,19,4,4),prop("auriga_well",51,15,4,4),
  prop("auriga_interlock",53,21,1.7,2.2)
],[mark(29,19,"Poche d’air de service"),mark(51,14,"Puits de l’ascenseur")],
  [{kind:"swimmer",x:11,y:24}],[[16,11,2,2],[27,11,2,2],[16,22,2,2],[32,22,2,2]]);
galley.scenicWalls=new Set(galley.walls.slice(-4));
galley.surface="auriga_flood";galley.airWells=galley.props.filter(p=>p.kind==="auriga_well");
const dock=inside("auriga-dock","Passerelle d’évacuation","industrial",48,36,[
  [2,13,12,10],[10,15,30,6],[19,5,12,12],[32,7,12,22],[18,19,10,13]
],[
  prop("auriga_gate",36,11,7,3),prop("auriga_interlock",25,8,2,2.6),
  prop("auriga_gate",40,23,5,2.3)
],[mark(25,10,"Verrou de la passerelle"),mark(40,19,"Embarquement sur la Betty")]);
dock.surface="auriga_dock";
// The collision silhouettes follow the photographed-style backdrops: open central
// gangway in the hold and a narrow aisle between the two flight stations.
const cargo=inside("betty-cargo","Betty · Soute de fret","industrial",24,16,[
  [1,6,4,4],[4,4.5,17,7],[20,6,3,4]
],[],[mark(20,5.5,"Treuil des attaches"),mark(2,8,"Rampe du quai")]);
cargo.backdrop="cargo";
const cockpit=inside("betty-cockpit","Betty · Poste de pilotage","ship",15,10,[
  [.7,4,3,2],[2.5,3,6.4,5],[8.6,4.35,4.3,1.4]
],[],[mark(12,5,"Console de séparation"),mark(9,4,"Fauteuil du pilote")]);
cockpit.backdrop="cockpit";
link(lab,[43,17,-3,0],ward,[5,17,3,0]);
link(ward,[50,17,-3,0],galley,[5,16,2,0]);
link(galley,[52,12,-2,2],dock,[5,17,3,0]);
link(dock,[39,20,-3,0],cargo,[2,8,2,0],"Monter dans la soute de la Betty","Regagner la passerelle");
link(cargo,[22,8,-2,0],cockpit,[1.5,5,2,0],"Entrer au poste de pilotage","Retour à la soute");
dock.portals.find(p=>p.to===cargo.id).requires=3;
cargo.portals.find(p=>p.to===cockpit.id).requires=4;
lab.portals[0].requires=0;
ward.portals.find(p=>p.to===galley.id).requires=1;
galley.portals.find(p=>p.to===dock.id).requires=2;

export const auriga={
  id:"auriga",name:"USM Auriga",description:"Un technicien de l’Auriga tente de regagner la Betty. Les cuisines sont sous l’eau. Reprenez votre souffle dans les poches d’air de maintenance.",
  start:point(lab,7,17),zones:[lab,ward,galley,dock,cargo,cockpit],vehicles:[],unarmed:true,
  objectives:[point(lab,23,25,"Récupérer le registre des cuves"),point(ward,40,26,"Lever le verrou de quarantaine"),
    point(galley,53,20,"Déverrouiller la gaine de l’ascenseur"),point(dock,25,10,"Libérer la passerelle d’embarquement"),
    point(cargo,20,5.5,"Rétracter les attaches au treuil de la soute")],
  extraction:point(cockpit,12,5,"Larguer les amarres depuis le cockpit")
};

// Trace only the visible face of the welded hull. Adjacent collision
// rectangles form a single wall and have no painted seams between them.
for(const zone of auriga.zones) {
  const hull=zone.walls.filter(rect=>!zone.scenicWalls?.has(rect));
  const solid=(x,y)=>hull.some(([left,top,w,h])=>x>=left && x<left+w && y>=top && y<top+h);
  zone.hullEdges=[];
  for(let y=0;y<zone.h;y++)for(let x=0;x<zone.w;x++) {
    if(solid(x,y))continue;
    if(solid(x,y-1))zone.hullEdges.push([x,y,x+1,y]);
    if(solid(x,y+1))zone.hullEdges.push([x,y+1,x+1,y+1]);
    if(solid(x-1,y))zone.hullEdges.push([x,y,x,y+1]);
    if(solid(x+1,y))zone.hullEdges.push([x+1,y,x+1,y+1]);
  }
}

export const BREATH_SECONDS=16;
export function hasAir(zone,p) {
  return !zone.airWells || zone.airWells.some(well=>Math.hypot(p.x-well.x,p.y-well.y)<=2.5);
}
export function breathe(zone,s,dt) {
  if(hasAir(zone,s.player)) {
    s.breath=Math.min(BREATH_SECONDS,s.breath+dt*4);
  } else {
    s.breath=Math.max(0,s.breath-dt);
    if(!s.breath && !s.hurt) {
      s.hp=Math.max(0,s.hp-8);s.hurt=1;
      if(!s.hp)s.result="lost";
    }
  }
}
