// Escouade ORI de Hadley. Les renforts sont facultatifs. Les liens ne
// donnent aucun bonus de profil et n’empruntent pas l’XP de la campagne.
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {vehicleDistance} from "./world-vehicles.mjs";
import {freightBlocked} from "./world-freight.mjs";
import {signalField} from "./field-cues.mjs";
import {expandMorale,moraleAid} from "./world-morale.mjs";
import {equipSquad} from "./world-ammo.mjs";

export const roles=[
  {role:"marine",name:"Neri",label:"Marine",maxHp:100,range:15,damage:8,cooldown:.86,aid:0},
  {role:"medic",name:"Ilyas",label:"Médecin",maxHp:75,range:10,damage:4,cooldown:1.2,aid:18},
  {role:"scout",name:"Voss",label:"Éclaireur",maxHp:80,range:21,damage:6,cooldown:1,aid:0},
  {role:"engineer",name:"Paz",label:"Ingénieure",maxHp:85,range:12,damage:5,cooldown:1.15,aid:12},
  {role:"synthetic",name:"Orin",label:"Synthétique",maxHp:115,range:9,damage:4,cooldown:1.4,aid:36},
  {role:"pilot",name:"Vale",label:"Pilote",maxHp:80,range:14,damage:5,cooldown:1,aid:0}
];
const traits={
  marine:{label:"Protecteur",effect:"Intercepte les menaces proches du joueur."},
  medic:{label:"Attentif",effect:"Après le joueur, soigne le blessé le plus fragile."},
  scout:{label:"Vigilant",effect:"Repère les facehuggers en priorité."},
  engineer:{label:"Méthodique",effect:"Répare en priorité la pièce la plus abîmée."},
  synthetic:{label:"Dévoué",effect:"Relève un équipier à terre, son binôme en priorité."},
  pilot:{label:"Réactive",effect:"Rattrape le groupe plus vite et économise le carburant à bord."}
};
export const personality=m=>traits[m.role];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const veteran=(s,m)=>s.career?.roster[m.id]?.specialty==="veteran";
const available=(s,m)=>m.recruited&&!s.career?.roster[m.id]?.lost;
const present=(s,m)=>available(s,m)&&m.hp>0&&!m.aboard&&m.zone===s.zone;
export const supportsSpecialists=w=>(w.id==="hadley"||w.id==="hadley-horde")&&w.start?.zone==="lv426"&&
  !w.unarmed&&!w.survey&&w.vehicles.some(v=>v.zone===w.start.zone&&v.kind==="apc");
const zones=new WeakMap();

// Les trois premiers gardent leurs points d’arrivée et leurs IDs v1.36.
// Les nouveaux sont un peu plus loin pour conserver la priorité d’Interagir.
export function squadMembers(world,count=3){
  const origin=world.start,side=origin.zone==="lv426"?1:-1;
  return [[-2.2,.3],[-1.6,1.8],[.6,2.52],[-2.64,-.55],[-.75,2.61],[2.16,1.69]].slice(0,count).map(([dx,dy],i)=>{
    const {role,name,maxHp}=roles[i], x=origin.x+dx,y=origin.y+side*dy;
    return {id:role,role,name,zone:origin.zone,x,y,heading:0,moving:false,stride:0,
      hp:maxHp,maxHp,recruited:false,aboard:false,hurt:0,cooldown:0,aid:0,
      shotAt:-100,aimX:x,aimY:y,via:null,repath:0};
  });
}

export function newBonds(world){
  if(!supportsSpecialists(world))return;
  const bonds={elapsed:0,scores:[0,0,0]};
  zones.set(bonds,world);
  return bonds;
}

export function restoreSpecialists(world,s,legacy=false){
  if(!supportsSpecialists(world)||!s.squad)return !Object.hasOwn(s,"bonds");
  const count=s.squad.members.length;
  if(count!==3&&count!==6)return false;
  if(!Object.hasOwn(s,"bonds")&&legacy&&count===3)s.bonds=newBonds(world);
  const b=s.bonds;
  if(!b||Object.keys(b).length!==2||!Number.isFinite(b.elapsed)||b.elapsed<0||b.elapsed>=1||
    !Array.isArray(b.scores)||b.scores.length!==count*(count-1)/2||
    !b.scores.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100))return false;
  zones.set(b,world);
  return true;
}

export function inheritSpecialists(world,prior,next){
  if(!prior.bonds||!next.squad)return;
  if(prior.squad.members.length===6)next.squad.members=squadMembers(world,6);
  if(prior.squad.ammo?.active)equipSquad(next.squad);
  next.bonds={elapsed:0,scores:[...prior.bonds.scores]};
  zones.set(next.bonds,world);
}

export function canMobilize(world,s){
  if(!supportsSpecialists(world)||!s.squad||!s.bonds||s.seat!==-1||s.zone!==world.start.zone||
    s.result!=="playing"||s.hp<=0||hordeChoosing(s))return false;
  const zone=getZone(world,s.zone);
  if(![world.start,world.extraction].some(p=>dist(p,s.player)<=8&&clearSight(zone,s.player,p)))return false;
  if(s.squad.members.length===6)return s.squad.members.slice(3).some(m=>!m.recruited&&!s.career?.roster[m.id]?.lost);
  return s.squad.members.length===3&&squadMembers(world,6).slice(3).every(m=>
    !blocked(zone,m.x,m.y,.34)&&!freightBlocked(s,zone,m.x,m.y,.34));
}

export function mobilize(world,s){
  if(!canMobilize(world,s))return "Renforts indisponibles. Rejoignez à pied la plateforme de Hadley.";
  const team=s.squad.members;
  if(team.length===3){
    team.push(...squadMembers(world,6).slice(3));
    if(s.squad.ammo)equipSquad(s.squad);
    s.bonds.scores.push(...Array(12).fill(0));
    expandMorale(s);
    if(s.career)for(const m of team.slice(3))
      s.career.roster[m.id]={xp:0,injured:false,lost:false,specialty:""};
  }
  const names=[];
  for(const m of team.slice(3)){
    const r=s.career?.roster[m.id];
    if(m.recruited||r?.lost)continue;
    m.recruited=true;
    if(r?.injured)m.hp=Math.round(m.maxHp*.6);
    names.push(m.name);
  }
  signalField(s,"radio",s.player.x,s.player.y);
  return "Renforts en ligne · "+names.join(", ")+".";
}

// Les formations défensives bénéficient du spécialiste à pied, à portée et en vue.
export function specialistActive(s,role){
  const m=s.squad?.members.find(a=>a.role===role),world=zones.get(s.bonds);
  return !!(world&&m&&present(s,m)&&dist(m,s.player)<=8&&clearSight(getZone(world,s.zone),m,s.player));
}

// La remise ne s’applique qu’au carburant consommé pendant ce pas de véhicule.
export function pilotEconomy(s,v,before){
  const pilot=s.squad?.members[5];
  if(!pilot?.aboard||!pilot.hp||!available(s,pilot)||v!==s.vehicles[s.seat]||
    (v.kind!=="apc"&&v.kind!=="dropship")||!Number.isFinite(before))return;
  // L’usure est écrêtée à zéro par le véhicule. Ne pas recréer une petite
  // réserve après une panne sèche à chaque nouvelle tentative de déplacement.
  const cost=before-v.maintenance.fuel;
  if(cost>0&&v.maintenance.fuel>0)v.maintenance.fuel=Math.min(100,v.maintenance.fuel+cost*(veteran(s,pilot)?.3:.2));
}

// Indices triangulaires stables, même lorsque le groupe passe de 3 à 6.
const pair=(a,b)=>Math.max(a,b)*(Math.max(a,b)-1)/2+Math.min(a,b);
function reinforce(s,i,j,amount){
  if(!s.bonds||i===j||i<0||j<0)return;
  const k=pair(i,j),scores=s.bonds.scores;
  scores[k]=Math.min(100,scores[k]+amount);
}
export function helped(s,helper,ally){
  const team=s.squad.members;
  reinforce(s,team.indexOf(helper),team.indexOf(ally),8);
  moraleAid(s,helper,ally);
}

function together(s,zone,a,b,reach){
  return present(s,a)&&present(s,b)&&dist(a,b)<=reach&&clearSight(zone,a,b);
}

// Attribution réciproque, en commençant par le lien le plus fort. À égalité
// l’ordre de la liste de départ départage, indépendamment du taux d’images.
function partners(s){
  const team=s.squad.members,pairs=Array(team.length).fill(-1);
  while(true){
    let best=0,a,b;
    for(let i=0;i<team.length;i++)for(let j=i+1;j<team.length;j++){
      if(pairs[i]>=0||pairs[j]>=0||s.career?.roster[team[i].id]?.lost||s.career?.roster[team[j].id]?.lost)continue;
      const score=s.bonds.scores[pair(i,j)];
      if(score>best){a=i;b=j;best=score;}
    }
    if(!best)return pairs;
    pairs[a]=b;pairs[b]=a;
  }
}

export function bondStatus(s,m){
  const world=zones.get(s.bonds), team=s.squad?.members;
  const i=team?.indexOf(m),j=world&&i>=0?partners(s)[i]:-1;
  const partner=j>=0?team[j]:null,score=partner?s.bonds.scores[pair(i,j)]:0;
  const active=!!(partner&&score>=20&&together(s,getZone(world,s.zone),m,partner,6));
  return {partner,score,level:score>=60?"Binôme":score>=20?"Confiance":"Aucun",active};
}

// Une seconde passée à proximité du camarade le plus proche resserre le
// lien. La séparation suspend le bonus sans effacer l’histoire commune.
export function advanceBonds(s,zone,dt){
  if(!s.bonds)return;
  s.bonds.elapsed+=dt;
  if(s.bonds.elapsed<1-1e-9)return;
  s.bonds.elapsed=Math.max(0,s.bonds.elapsed-1);
  const team=s.squad.members, candidates=[];
  for(let i=0;i<team.length;i++)for(let j=i+1;j<team.length;j++){
    if(together(s,zone,team[i],team[j],4))candidates.push({i,j,d:dist(team[i],team[j])});
  }
  const used=new Set();
  for(const {i,j} of candidates.sort((a,b)=>a.d-b.d)){
    if(used.has(i)||used.has(j))continue;
    used.add(i);used.add(j);
    reinforce(s,i,j,2);
  }
}

// Paz intervient sur les engins immobiles au sol. Orin réanime un camarade
// proche, sans annuler les pertes enregistrées par une précédente sortie.
export function specialistAid(s,zone){
  const team=s.squad.members,engineer=team[3],synthetic=team[4];
  if(engineer&&present(s,engineer)&&!engineer.aid&&!s.stretcher?.carriers.includes(engineer.id)){
    let lowest=100,job;
    for(const v of s.vehicles){
      if(v.zone!==engineer.zone||v.airborne||Math.abs(v.speed)>.65||
        vehicleDistance(v,engineer.x,engineer.y)>3||!clearSight(zone,engineer,v))continue;
      for(const key of ["drive","steering"])if(v.maintenance[key]<lowest){
        lowest=v.maintenance[key];job={v,key};
      }
    }
    if(job){
      job.v.maintenance[job.key]=Math.min(100,lowest+(veteran(s,engineer)?16:10));
      engineer.aid=roles[3].aid;
      signalField(s,"power",engineer.x,engineer.y);
    }
  }
  if(!synthetic||!present(s,synthetic)||synthetic.aid||s.stretcher?.carriers.includes(synthetic.id))return;
  const fallen=team.filter(m=>available(s,m)&&m.id!==s.stretcher?.patient&&!m.hp&&!m.aboard&&m.zone===s.zone&&
    dist(m,synthetic)<=4&&clearSight(zone,synthetic,m));
  if(!fallen.length)return;
  const partner=bondStatus(s,synthetic).partner;
  const ally=fallen.includes(partner)?partner:fallen.sort((a,b)=>dist(a,synthetic)-dist(b,synthetic))[0];
  ally.hp=veteran(s,synthetic)?40:25;
  ally.hurt=2;
  synthetic.aid=roles[4].aid;
  helped(s,synthetic,ally);
  signalField(s,"radio",ally.x,ally.y);
}
