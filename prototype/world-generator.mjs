// BL-LORE-25 — générateur principal de la base de Hadley (bible 177 §3 et §5).
// Création du jeu (ORI). Un seul objet, à position fixe près de la plateforme,
// distinct des générateurs posés de world-defense.mjs et du groupe du chantier
// de world-works.mjs. Ses points de vie suivent la campagne d'une sortie à
// l'autre. Détruit, il ne revient pas : la condition « base » du terminal de
// fin (world-ending.mjs) devient vraie.
// Module pur : aucun tirage, aucune horloge, aucun accès à l'affichage.
import {clearSight,getZone} from "./world-engine.mjs";
import {signalField} from "./field-cues.mjs";

// Valeurs PROVISOIRES, à régler au playtest.
export const GENERATOR=Object.freeze({
  zone:"lv426",x:991,y:455,   // ouest de la plateforme, hors des voies de départ
  radius:1.2,                 // emprise au sol, en mètres
  maxHp:600,
  reach:1,                    // un contact frappe à moins de radius+reach du centre
  // BL-LORE-28 : un contact de horde sur `every`, à moins de `radius` mètres du générateur, le prend
  // pour cible au lieu du Marine.
  lure:Object.freeze({every:4,radius:40}),
  // Dégâts par seconde et par contact à portée, selon son gabarit.
  harm:Object.freeze({warrior:2,hugger:1,elite:6}),
  // Réparation : une interaction à pied, payée sur le stock de la base.
  repair:Object.freeze({cost:2,points:150}),
  low:.35,                    // part de points de vie sous laquelle l'état est « critique »
  // BL-LORE-32 : un véhicule au sol qui le percute s'arrête et l'abîme, selon sa vitesse au choc.
  ram:Object.freeze({minSpeed:1,perSpeed:8})
});

const own=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));

export const newGenerator=()=>({version:1,hp:GENERATOR.maxHp});
// Lecture sans écriture : une campagne dont l'état n'est pas encore créé a un
// générateur intact. Hors campagne, il n'y a pas de générateur principal.
export const generatorState=s=>s?.career?s.generator??newGenerator():null;
export const generatorDestroyed=s=>generatorState(s)?.hp===0;
export const generatorShare=s=>{
  const g=generatorState(s);
  return g?g.hp/GENERATOR.maxHp:0;
};

// Appelé par decodeWorld. Une sauvegarde de campagne antérieure se charge avec
// un générateur intact. Hors campagne, le champ n'est pas admis.
export function restoreGenerator(world,s){
  if(!s.career)return !Object.hasOwn(s,"generator");
  if(!Object.hasOwn(s,"generator"))s.generator=newGenerator();
  const g=s.generator;
  if(!own(g,["version","hp"])||g.version!==1||!Number.isFinite(g.hp)||g.hp<0||g.hp>GENERATOR.maxHp||
     !getZone(world,GENERATOR.zone))return false;
  // Un terminal débloqué ou déclenché par la chute de la base exige un générateur détruit.
  const e=s.ending;
  return g.hp===0||(e?.unlocked!=="base"&&e?.closed?.cause!=="base");
}

// Report d'une sortie à la suivante : les points de vie ne remontent pas seuls.
export function inheritGenerator(s,next){
  next.generator={...generatorState(s)};
}

// BL-LORE-28 : le générateur est un obstacle solide, debout ou détruit. Un corps déjà engagé dans
// son emprise (ancienne sauvegarde) peut toujours s'en éloigner : seul un pas qui rapproche est refusé.
export function generatorBlocked(s,zone,x,y,r=.32,body=null){
  if(!s?.career||zone.id!==GENERATOR.zone)return false;
  const d=Math.hypot(x-GENERATOR.x,y-GENERATOR.y);
  if(d>=GENERATOR.radius+r)return false;
  return !body||Math.hypot(body.x-GENERATOR.x,body.y-GENERATOR.y)>d;
}
// BL-LORE-32 : obstacle pour un véhicule au sol. Seul un véhicule qui s'en approche est arrêté, pour
// qu'un engin garé contre lui puisse toujours repartir. `hit` reçoit la vitesse du choc.
export function generatorRam(s,zone,v,terrain,hit){
  if(!s.career||zone.id!==GENERATOR.zone||v.airborne)return terrain;
  // Même forme que le test de terrain des véhicules : (x,y,r), avec ses propriétés annexes.
  const test=(x,y,r)=>{
    if(terrain(x,y,r))return true;
    const toward=(GENERATOR.x-v.x)*Math.cos(v.heading)+(GENERATOR.y-v.y)*Math.sin(v.heading);
    if(toward*v.speed<=0||!generatorBlocked(s,zone,x,y,r))return false;
    hit.speed=Math.max(hit.speed,Math.abs(v.speed));
    return true;
  };
  return Object.assign(test,terrain);
}
export function generatorImpact(s,speed){
  const g=s.generator??=newGenerator(),{minSpeed,perSpeed}=GENERATOR.ram;
  if(!g.hp||!(speed>=minSpeed))return 0;
  const before=g.hp,floor=GENERATOR.maxHp*GENERATOR.low;
  g.hp=Math.max(0,g.hp-perSpeed*speed);
  if(!g.hp||(before>floor&&g.hp<=floor))signalField(s,"alarm",GENERATOR.x,GENERATOR.y);
  return before-g.hp;
}

// BL-LORE-28 : part de la horde qui se détourne vers le générateur tant qu'il tient. Le choix
// dépend du seul numéro du contact : aucun tirage, aucun champ sauvegardé.
export function generatorLure(s,zone,e){
  if(!s.career||zone.id!==GENERATOR.zone||!(generatorState(s).hp>0)||e.id%GENERATOR.lure.every)return null;
  if(Math.hypot(e.x-GENERATOR.x,e.y-GENERATOR.y)>GENERATOR.lure.radius)return null;
  return {x:GENERATOR.x,y:GENERATOR.y,radius:GENERATOR.radius};
}

// Un pas de simulation. Chaque contact vivant du secteur, à portée et en vue du
// générateur, lui retire des points de vie. Une part de la horde le prend pour
// cible (generatorLure) ; les autres contacts ne le frappent que s'ils passent à portée.
export function stepGenerator(world,s,dt){
  if(!s.career||!Number.isFinite(dt)||dt<=0)return;
  const g=s.generator??=newGenerator();
  if(!g.hp||s.zone!==GENERATOR.zone)return;
  const zone=getZone(world,s.zone),limit=GENERATOR.radius+GENERATOR.reach;
  let harm=0;
  const strike=e=>{
    if(e.hp>0&&e.zone===zone.id&&Math.abs(e.x-GENERATOR.x)<=limit&&Math.abs(e.y-GENERATOR.y)<=limit&&
       Math.hypot(e.x-GENERATOR.x,e.y-GENERATOR.y)<=limit&&clearSight(zone,e,GENERATOR))
      harm+=GENERATOR.harm[e.kind]??GENERATOR.harm.warrior;
  };
  s.enemies.forEach(strike);
  s.pack?.enemies.forEach(strike);
  s.horde?.enemies.forEach(strike);
  if(!harm)return;
  const before=g.hp,floor=GENERATOR.maxHp*GENERATOR.low;
  g.hp=Math.max(0,g.hp-harm*Math.min(dt,.05));
  // Deux signaux seulement : le passage à l'état critique, puis la destruction.
  if(!g.hp||(before>floor&&g.hp<=floor))signalField(s,"alarm",GENERATOR.x,GENERATOR.y);
}

// Interaction proposée à pied, quand le générateur est endommagé et debout.
export function nearbyGenerator(world,s){
  const g=generatorState(s);
  if(!g||!s.base||s.seat>=0||s.zone!==GENERATOR.zone||!g.hp||g.hp>=GENERATOR.maxHp)return null;
  return {type:"generator",zone:GENERATOR.zone,x:GENERATOR.x,y:GENERATOR.y,
    label:"Réparer le générateur principal · −"+GENERATOR.repair.cost+" stock"};
}

export function generatorAction(world,s){
  if(s.result!=="playing"||!nearbyGenerator(world,s))return "";
  const g=s.generator??=newGenerator(),{cost,points}=GENERATOR.repair;
  if(s.base.stock<cost)return "Stock de la base insuffisant pour réparer le générateur.";
  s.base.stock-=cost;
  g.hp=Math.min(GENERATOR.maxHp,g.hp+points);
  signalField(s,"power",GENERATOR.x,GENERATOR.y);
  return "Générateur principal · "+generatorPercent(s)+" % · Stock "+s.base.stock;
}

// Textes de l'interface, sans accès au DOM. Un générateur blessé n'affiche
// jamais 0 % : seul un générateur détruit le fait.
export function generatorPercent(s){
  const share=generatorShare(s);
  return share>0?Math.max(1,Math.floor(share*100)):0;
}
export function generatorStatus(s){
  const g=generatorState(s);
  if(!g)return "";
  if(!g.hp)return "Détruit · irréparable";
  const share=g.hp/GENERATOR.maxHp;
  return generatorPercent(s)+" % · "+(share>=1?"Intact":share>GENERATOR.low?"Endommagé":"Critique");
}
// Ligne du HUD : rien tant que le générateur est intact.
export function generatorReadout(s){
  const g=generatorState(s);
  if(!g||g.hp>=GENERATOR.maxHp)return "";
  return "Générateur principal · "+generatorStatus(s);
}
