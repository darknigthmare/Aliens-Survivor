// ORI — défenses de proximité de Hadley. Les installations ne modifient jamais
// les plans partagés. Une porte n’a qu’une seule intégrité pour ses deux faces.
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {vehicleDistance} from "./world-vehicles.mjs";
import {signalField} from "./field-cues.mjs";
import {packNoise} from "./world-pack.mjs";
import {specialistActive} from "./world-specialists.mjs";

const TYPES={
  barricade:{name:"Barricade",radius:1.5,hp:120,cost:3},
  generator:{name:"Générateur",radius:.7,hp:80,cost:4},
  seal:{name:"Verrou",radius:.95,hp:90,cost:2}
};
const LIMIT=6, POWER_RANGE=18;
const stock=n=>n+(n>1?" matériaux":" matériau");
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const zoneId=z=>typeof z==="string"?z:z.id;

export function newDefense(world){
  if((world.id==="hadley"||world.id==="hadley-horde")&&world.start?.zone==="lv426")
    return {materials:10,items:[]};
}

function inZone(item,id){
  if(item.zone===id)return item;
  if(item.kind==="seal"&&item.to===id)return {...item,zone:id,x:item.exitX,y:item.exitY,
    to:item.zone,exitX:item.x,exitY:item.y};
}

export function defenseObstacles(s,zone){
  const result=[],id=zoneId(zone);
  for(const item of s.defense?.items??[]){
    const face=inZone(item,id);
    if(face)result.push(face);
  }
  return result;
}

export function doorSealed(s,zone,portal){
  if(!s.defense?.items.length)return false;
  const id=zoneId(zone);
  return s.defense.items.some(item=>{
    if(item.kind!=="seal")return false;
    const f=inZone(item,id);
    return !!f&&f.x===portal.x&&f.y===portal.y&&f.to===portal.to;
  });
}

// Only used for hostile movement. Friendly actors can vault the low panels.
export function defenseBlocked(s,zone,x,y,r=.32){
  if(!s.defense?.items.length)return false;
  const id=zoneId(zone);
  for(const item of s.defense.items){
    const f=inZone(item,id);
    if(!f)continue;
    const dx=f.x-x,dy=f.y-y,sum=r+f.radius;
    if(dx*dx+dy*dy<sum*sum)return true;
  }
  return false;
}

export function defenseShields(s,zone,a,b){
  if(!s.defense?.items.length)return false;
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
  if(!len)return false;
  const id=zoneId(zone);
  for(const item of s.defense.items){
    const f=inZone(item,id);
    if(!f)continue;
    const t=((f.x-a.x)*dx+(f.y-a.y)*dy)/len;
    if(t>0&&t<1&&Math.hypot(f.x-a.x-t*dx,f.y-a.y-t*dy)<=f.radius)return true;
  }
  return false;
}

export function damageDefense(s,id,amount){
  if(!Number.isFinite(amount)||amount<=0||!s.defense)return false;
  const items=s.defense.items,index=items.findIndex(i=>i.id===id);
  if(index<0)return false;
  const item=items[index];
  item.hp=Math.max(0,item.hp-amount);
  item.flash=.3;
  if(!item.hp)items.splice(index,1);
  return true;
}

const own=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const itemKeys=["id","kind","zone","x","y","radius","heading","hp","flash","cost"];
const sealKeys=[...itemKeys,"to","exitX","exitY"];
function matchesPortal(p,i){
  return p.x===i.x&&p.y===i.y&&p.to===i.to&&p.exitX===i.exitX&&p.exitY===i.exitY;
}

function openSite(world,z,at){
  const {x,y,radius:r}=at;
  if(blocked(z,x,y,r)||z.portals.some(p=>dist(p,at)<r+1.1))return false;
  for(const p of [world.extraction,world.freight?.dock,world.operations?.breaker,...world.objectives])
    if(p?.zone===z.id&&dist(p,at)<r+1)return false;
  return z.id!==world.objectives[world.operations?.objective]?.zone||
    !world.operations.vents.some(v=>dist(v,at)<r+.5);
}

export function restoreDefense(world,s,legacy=false){
  const fresh=newDefense(world);
  if(!fresh)return !Object.hasOwn(s,"defense");
  if(legacy&&!Object.hasOwn(s,"defense")){s.defense=fresh;return true;}
  const d=s.defense;
  if(!own(d,["materials","items"])||!Number.isInteger(d.materials)||d.materials<0||d.materials>30||
    !Array.isArray(d.items)||d.items.length>LIMIT)return false;
  const checked=[];
  for(const f of d.items){
    const seal=f?.kind==="seal";
    if(!own(f,seal?sealKeys:itemKeys)||typeof f.kind!=="string"||!Object.hasOwn(TYPES,f.kind))return false;
    const z=getZone(world,f.zone),t=TYPES[f.kind];
    if(!z||!Number.isInteger(f.id)||f.id<1||f.id>LIMIT||checked.some(i=>i.id===f.id)||
      ![f.x,f.y,f.hp,f.heading,f.flash].every(Number.isFinite)||Math.abs(f.heading)>Math.PI||
      f.hp<=0||f.hp>t.hp||f.flash<0||f.flash>.3||f.radius!==t.radius||
      ![t.cost,t.cost-1].includes(f.cost))return false;
    if(seal){
      if(!z.portals.some(p=>matchesPortal(p,f))||!getZone(world,f.to)?.portals.some(p=>matchesPortal(p,inZone(f,f.to))))return false;
    }else if(!openSite(world,z,f))return false;
    for(const i of checked){
      const face=inZone(i,f.zone);
      if(face&&dist(face,f)<face.radius+f.radius)return false;
    }
    checked.push(f);
  }
  return true;
}

const backup=s=>specialistActive(s,"synthetic");

export function poweredDefense(s,face){
  if(face.kind==="generator")return false;
  if(backup(s)&&face.zone===s.zone&&dist(face,s.player)<=8)return true;
  return s.defense.items.some(g=>g.kind==="generator"&&(
    g.zone===face.zone&&dist(g,face)<=POWER_RANGE ||
    face.kind==="seal"&&g.zone===face.to&&Math.hypot(g.x-face.exitX,g.y-face.exitY)<=POWER_RANGE));
}
export const defenseIntegrity=f=>f.hp/TYPES[f.kind].hp;

const ready=s=>!!s.defense&&s.result==="playing"&&s.hp>0&&!hordeChoosing(s);
const cardinal=["est","sud-est","sud","sud-ouest","ouest","nord-ouest","nord","nord-est"];
function placement(world,s,z,kind,faces){
  // The starting APC is right against the pilot. Try nearby orientations
  // first and announce the selected bearing before the player spends supplies.
  const t=TYPES[kind],p=s.player;
  for(const offset of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6]){
    const a=p.heading+offset*Math.PI/6;
    const at={zone:z.id,x:p.x+2.9*Math.cos(a),y:p.y+2.9*Math.sin(a),heading:Math.atan2(Math.sin(a),Math.cos(a)),radius:t.radius};
    if(!openSite(world,z,at)||!clearSight(z,p,at)||faces.some(i=>dist(i,at)<i.radius+t.radius))continue;
    if(s.vehicles.some(v=>v.zone===z.id&&!v.airborne&&vehicleDistance(v,at.x,at.y)<t.radius))continue;
    const busy=(o,r)=>o.zone===z.id&&dist(at,o)<t.radius+r;
    if(s.freight?.blockers.some(c=>c.state==="waiting"&&busy(c,.7))||
      s.freight?.crates.some(c=>c.state==="waiting"&&busy(c,.7))||
      s.enemies.some(e=>e.hp&&busy(e,.4))||s.horde?.enemies.some(e=>busy(e,.8))||
      s.pack?.enemies.some(e=>e.hp&&busy(e,.4))||
      s.civilians?.some(c=>c.state!=="evacuated"&&busy(c,.34))||
      s.squad?.members.some(m=>!s.career?.roster?.[m.id]?.lost&&busy(m,.34)))continue;
    return at;
  }
}

function choices(world,s){
  const d=s.defense,z=getZone(world,s.zone),p=s.player,faces=defenseObstacles(s,z);
  const engineerActive=specialistActive(s,"engineer");
  const nearest=(a,b)=>dist(p,a)-dist(p,b);
  const near=faces.filter(i=>dist(i,p)<=(i.kind==="seal"?2.8:3)&&clearSight(z,p,i)).sort(nearest);
  const door=z.portals.filter(t=>dist(t,p)<=2.8&&clearSight(z,p,t)&&!doorSealed(s,z,t)&&
    (t.requires===undefined||s.checked.includes(t.requires))).sort(nearest)[0];
  const actions=[];
  function offer(id,label,issue,hint,at,cost=0){
    if(!ready(s))issue="Action indisponible.";
    else if(s.seat!==-1)issue="Descendez du véhicule.";
    else if(!issue&&cost>d.materials)issue="Matériaux insuffisants.";
    actions.push({id,label,hint:issue||hint,enabled:!issue,at,cost});
  }
  for(const kind of ["barricade","generator","seal"]){
    const t=TYPES[kind],cost=t.cost-Number(engineerActive),seal=kind==="seal";
    let at;
    if(seal&&door)at={zone:z.id,x:door.x,y:door.y,to:door.to,exitX:door.exitX,exitY:door.exitY,heading:0,radius:t.radius};
    if(!seal)at=placement(world,s,z,kind,faces);
    const issue=d.items.length>=LIMIT?"Six installations déjà posées.":at?"":seal?
      "Approchez une porte libre à 2,8 m.":"Dégagez les abords ou déplacez-vous.";
    const where=seal?door?.label:at&&cardinal[(Math.round(at.heading*4/Math.PI)+8)%8];
    const label=seal?"Condamner":t.name;
    offer(kind,label+" · "+cost,issue,seal?where:"À 2,9 m · "+where,at,cost);
  }
  const locked=near.find(i=>i.kind==="seal"),hurt=near.find(i=>defenseIntegrity(i)<1);
  const panel=near.find(i=>i.kind!=="seal");
  offer("open","Décondamner",!locked&&"Approchez un verrou à 2,8 m.","Ouverture gratuite",locked);
  offer("repair","Réparer · 1",!hurt&&"Approchez une installation endommagée.",
    hurt&&TYPES[hurt.kind].name+" · "+Math.ceil(hurt.hp)+" PV",hurt,1);
  offer("recycle","Recycler",!panel&&"Approchez un panneau ou un générateur.",
    panel&&TYPES[panel.kind].name+" · +"+Math.floor(panel.cost/2),panel);
  return {actions,near,engineerActive};
}

export function defenseStatus(world,s){
  if(!s.defense)return null;
  const {actions,near,engineerActive}=choices(world,s),d=s.defense;
  const summary=stock(d.materials)+" · "+d.items.length+"/"+LIMIT+" installations";
  const hint=[near.map(i=>TYPES[i.kind].name+" "+Math.ceil(defenseIntegrity(i)*100)+" %"+
    (poweredDefense(s,i)?" · sous tension":"")).join(" / "),engineerActive&&"Paz · coût réduit",backup(s)&&"Orin · secours 8 m"]
    .filter(Boolean).join(" · ")||"Générateur · dégâts réduits de moitié dans un rayon de 18 m.";
  return {summary,hint,actions:actions.map(({id,label,hint,enabled})=>({id,label,hint,enabled}))};
}

export function defenseAction(world,s,id){
  if(!s.defense)return "Défenses indisponibles.";
  const action=choices(world,s).actions.find(a=>a.id===id);
  if(!action?.enabled)return action?.hint??"Action indisponible.";
  const d=s.defense,{at,cost}=action;
  d.materials-=cost;
  let message;
  if(id==="repair"){
    const item=d.items.find(i=>i.id===at.id);
    item.hp=TYPES[item.kind].hp;item.flash=0;
    message=TYPES[item.kind].name+" · état rétabli";
  }else if(id==="open"||id==="recycle"){
    d.items.splice(d.items.findIndex(i=>i.id===at.id),1);
    const gain=Math.floor(at.cost/2);
    d.materials=Math.min(30,d.materials+gain);
    message=(id==="open"?"Porte rouverte":"Recyclage effectué")+" · +"+gain;
  }else{
    let serial=1;
    while(d.items.some(i=>i.id===serial))serial++;
    d.items.push({...at,kind:id,id:serial,hp:TYPES[id].hp,cost,flash:0});
    message=id==="seal"?"Porte condamnée des deux côtés":TYPES[id].name+" en place";
  }
  signalField(s,"power",at.x,at.y);
  packNoise(s,at,id==="repair"?35:60);
  return message+" · "+stock(d.materials);
}

export function stepDefense(world,s,dt){
  if(!s.defense?.items.length||!ready(s)||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(.05,dt);
  for(const i of s.defense.items)i.flash=Math.max(0,i.flash-dt);
  const z=getZone(world,s.zone),faces=defenseObstacles(s,z);
  if(!faces.length)return;
  const pressure=[];
  function attack(e){
    if(e.hp<=0||e.zone!==z.id)return;
    const reach=e.kind==="elite"?1:e.kind==="hugger"?.54:.68;
    let target,nearest=reach;
    for(const i of faces){
      if(Math.abs(e.x-i.x)>i.radius+reach||Math.abs(e.y-i.y)>i.radius+reach)continue;
      const d=dist(i,e)-i.radius;
      if(d<nearest&&clearSight(z,e,i)){nearest=d;target=i;}
    }
    if(target)pressure[target.id]=(pressure[target.id]??0)+(e.kind==="elite"?30:e.kind==="hugger"?12:18);
  }
  s.enemies.forEach(attack);
  s.pack?.enemies.forEach(attack);
  s.horde?.enemies.forEach(attack);
  for(const i of faces){
    if(!pressure[i.id])continue;
    const harm=pressure[i.id]*dt*(poweredDefense(s,i)?.5:1);
    if(harm>=i.hp)signalField(s,"alarm",i.x,i.y);
    else if(!i.flash)signalField(s,"radio",i.x,i.y);
    damageDefense(s,i.id,harm);
  }
}
