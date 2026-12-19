// Création ORI, expéditions de Hadley. Pas de temps en secondes de jeu.
// Aucun tirage aléatoire ni bonus de profil. Une seule fiche par équipier.
import {clearSight} from "./world-engine.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {bondStatus,supportsSpecialists} from "./world-specialists.mjs";

export const STANCES=Object.freeze({balanced:"Équilibre",quiet:"Discrétion",support:"Entraide"});
const labels={steady:"Stable",strained:"Sous pression",inspired:"Confiant"};
const clamp=x=>Math.max(0,Math.min(100,x));
const point=n=>Number.isSafeInteger(n)&&n>=0&&n<=100;
const exact=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const active=(s,m)=>m.recruited&&!s.career?.roster?.[m.id]?.lost;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const start=()=>({stress:0,morale:70});
const team=s=>Object.fromEntries(s.squad.members.map(m=>[m.id,start()]));

export function newMorale(world,s){
  if(!s?.squad||!supportsSpecialists(world))return;
  return {stance:"balanced",elapsed:0,crew:team(s),saved:[],rescue:null};
}

export function expandMorale(s){
  if(!s.morale)return;
  for(const m of s.squad.members)s.morale.crew[m.id]??=start();
}

export function restoreMorale(world,s,legacy=false){
  if(!s.squad||!supportsSpecialists(world))return !Object.hasOwn(s,"morale");
  if(legacy&&!Object.hasOwn(s,"morale"))s.morale=newMorale(world,s);
  const a=s.morale,members=s.squad.members;
  if(!exact(a,["stance","elapsed","crew","saved","rescue"])||typeof a.stance!=="string"||
    !Object.hasOwn(STANCES,a.stance)||!Number.isFinite(a.elapsed)||a.elapsed<0||a.elapsed>=1||
    !exact(a.crew,members.map(m=>m.id)))return false;
  for(const f of Object.values(a.crew))
    if(!exact(f,["stress","morale"])||!point(f.stress)||!point(f.morale))return false;
  const recruited=id=>members.some(m=>m.id===id&&active(s,m));
  if(!Array.isArray(a.saved)||a.saved.length>members.length||!a.saved.every(recruited)||
    new Set(a.saved).size!==a.saved.length)return false;
  const r=a.rescue;
  if(r===null)return true;
  if(!exact(r,["helper","target","elapsed"])||!recruited(r.helper)||!recruited(r.target)||
    a.saved.includes(r.target)||!Number.isFinite(r.elapsed)||r.elapsed<0||r.elapsed>=1.5)return false;
  const helper=members.find(m=>m.id===r.helper),target=members.find(m=>m.id===r.target);
  return helper.hp>0&&!helper.aboard&&target.hp===0&&helper.zone===target.zone&&
    (!r.elapsed||distance(helper,target)<=1.4);
}

export function setStance(s,id){
  if(!s.morale||s.result!=="playing"||hordeChoosing(s)||typeof id!=="string"||!Object.hasOwn(STANCES,id))
    return "Posture indisponible.";
  s.morale.stance=id;
  return "Posture · "+STANCES[id]+".";
}

export function moraleState(s,m){
  const f=s.morale?.crew[m.id];
  if(!f||s.career?.roster?.[m.id]?.lost)return null;
  if(f.stress>=70||f.morale<=35)return "strained";
  return f.stress<=25&&f.morale>=85?"inspired":"steady";
}

export function moraleStatus(s,m){
  const state=moraleState(s,m);
  if(!state)return null;
  const synergy=state==="inspired"&&bondStatus(s,m).active;
  const grief=!!s.career?.history?.at(-1)?.lost&&!s.base?.rested;
  return {...s.morale.crew[m.id],state,label:labels[state],grief,synergy};
}

function change(s,m,stress,morale){
  const f=s.morale?.crew[m.id];
  if(!f||s.career?.roster?.[m.id]?.lost)return;
  f.stress=clamp(f.stress+stress);
  f.morale=clamp(f.morale+morale);
}

// L’entretien des chambres ne relance pas le repos à la reprise de partie.
export function restMorale(s,level){
  if(!s.morale||![1,2,3].includes(level))return;
  for(const m of s.squad.members)if(m.hp)change(s,m,-10*level,5*level);
}

// La relève ne réapplique jamais le deuil des sorties antérieures. Le lien
// avant inscription de la perte permet de distinguer le partenaire touché.
export function inheritMorale(prior,next){
  if(!prior.morale||!next.morale)return;
  const a=next.morale,log=next.career.history.at(-1);
  a.stance=prior.morale.stance;
  a.crew=team(next);
  for(const m of prior.squad.members){
    if(next.career.roster[m.id].lost)continue;
    a.crew[m.id]={...prior.morale.crew[m.id]};
    const pair=bondStatus(prior,m);
    const bereaved=pair.score>=20&&pair.partner&&next.career.roster[pair.partner.id].lost;
    const loss=Math.min(3,log.lost)+(bereaved?1:0);
    change(next,m,12*loss-8,log.won?5-12*loss:-5-12*loss);
  }
}

export function moraleHit(s,zone,m){
  if(!s.morale)return;
  change(s,m,12,-4);
  if(m.hp)return;
  for(const a of s.squad.members)
    if(active(s,a)&&a.hp&&!a.aboard&&a.zone===zone.id&&distance(m,a)<=10&&clearSight(zone,m,a))
      change(s,a,14,-7);
}

export function moraleAid(s,helper,ally){
  if(helper&&helper!==ally)change(s,helper,-6,4);
  if(ally)change(s,ally,-12,6);
}

// Les jauges évoluent une fois par seconde de simulation, y compris à 30 Hz.
// Un contact derrière un mur n’entretient pas le stress. Les réservistes ne
// subissent ni le danger ni les effets de proximité.
export function stepMorale(s,zone,contacts,dt){
  const a=s.morale;
  if(!a)return;
  a.elapsed+=dt;
  if(a.elapsed<1-1e-9)return;
  a.elapsed=Math.max(0,a.elapsed-1);
  for(const m of s.squad.members){
    if(!active(s,m)||!m.hp||m.zone!==s.zone)continue;
    if(m.aboard){change(s,m,-4,0);continue;}
    const link=bondStatus(s,m).active;
    let threats=0;
    for(const {enemy:e} of contacts){
      if(e.hp<=0||distance(m,e)>8||!clearSight(zone,m,e))continue;
      if(++threats===3)break;
    }
    const isolated=!link&&(distance(m,s.player)>10||!clearSight(zone,m,s.player));
    const pressure=threats*3+(isolated?2:0)+(m.hp*3<m.maxHp?1:0);
    const calm=threats?0:3;
    const stress=pressure-calm-(link?2:0);
    const f=a.crew[m.id];
    const spirit=threats>=2&&!link?-1:!threats&&!isolated&&f.morale<(link?85:70)?1:0;
    change(s,m,stress,spirit);
  }
}
