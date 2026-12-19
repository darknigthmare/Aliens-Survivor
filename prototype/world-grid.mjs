// ORI — réseau de service de Hadley. L’unité de simulation est la seconde.
// Les sas interrompent l’air et le courant entre deux cellules. La galerie
// au sud reste praticable, même après la perte des trois circuits.
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {freightBlocked} from "./world-freight.mjs";
import {signalField} from "./field-cues.mjs";
import {packNoise} from "./world-pack.mjs";

const ZONE="lv426",REACH=2.8;
const point=(x,y)=>Object.freeze({zone:ZONE,x,y});
export const GRID=Object.freeze({
  main:point(1054,431),
  cells:Object.freeze([1056,1072,1088].map((x,n)=>Object.freeze({
    name:["A","B","C"][n],x,core:point(x,416),valve:point(x,423),debris:point(x,418.3),relay:point(x,409)
  }))),
  locks:Object.freeze([point(1064,423),point(1080,423)])
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const eligible=w=>(w.id==="hadley"||w.id==="hadley-horde")&&w.start?.zone===ZONE;
const enabled=s=>!!s.grid&&(!s.career||s.career.stage===7);
const live=s=>enabled(s)&&s.result==="playing"&&!s.horde?.offers.length&&!s.horde?.rewards.pending;
const cell=()=>({heat:0,pressure:100,circuit:100,breach:"sound",isolated:false,repaired:false});
export function newGrid(world){
  if(eligible(world))return {phase:"idle",cells:[cell(),cell(),cell()],locks:[false,false],elapsed:0,paused:false};
}
export const gridReady=s=>s.grid?.phase==="stable";
export const gridReserves=s=>s.grid?.cells.filter(c=>c.circuit>0).length??0;
export function gridSummary(s){
  if(!s.grid||s.grid.phase==="idle")return "";
  return (gridReady(s)?"Réseau stable":"Panne")+" · "+gridReserves(s)+"/3 réserves";
}
export function inheritGrid(world,s,next){
  if(!eligible(world)||!s.grid||!(next.career?.stage>=7))return;
  next.grid=structuredClone(s.grid);
  // Les interverrouillages maintiennent la situation jusqu’au retour sur site.
  next.grid.paused=next.grid.phase==="fault";
}

const exact=(o,shape)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&
  Object.keys(o).length===Object.keys(shape).length&&Object.keys(shape).every(k=>Object.hasOwn(o,k));
const percent=n=>Number.isSafeInteger(n)&&n>=0&&n<=100;
const isolated=(g,n)=>(n===2||g.locks[0])&&(n===0||g.locks[1]);
const leaking=c=>!c.isolated&&(c.breach==="jammed"||c.breach==="open");
const unstable=c=>c.heat>=40||leaking(c)||c.pressure<40;
export function restoreGrid(world,s,legacy){
  if(!eligible(world))return !Object.hasOwn(s,"grid");
  if(legacy){
    if(Object.hasOwn(s,"grid")||s.career?.stage>=7)return false;
    s.grid=newGrid(world);
  }
  const g=s.grid;
  if(!exact(g,newGrid(world))||!["idle","fault","stable"].includes(g.phase)||
     !Array.isArray(g.locks)||g.locks.length!==2||!g.locks.every(b=>typeof b==="boolean")||
     !Array.isArray(g.cells)||g.cells.length!==3||!Number.isFinite(g.elapsed)||g.elapsed<0||g.elapsed>=1||
     typeof g.paused!=="boolean"||(g.paused&&(s.career?.stage!==7||g.phase!=="fault")))return false;
  if(s.career?.stage>=8&&!gridReady(s))return false;
  if(g.phase==="idle"){
    const pristine=cell();
    return !g.elapsed&&!g.locks.some(Boolean)&&g.cells.every(c=>exact(c,pristine)&&
      Object.keys(pristine).every(k=>c[k]===pristine[k]));
  }
  if(!enabled(s)&&!(s.career?.stage>=8&&gridReady(s)))return false;
  if(gridReady(s)&&(g.elapsed||!g.locks.every(Boolean)))return false;
  return g.cells.every((c,n)=>{
    if(!exact(c,cell())||![c.heat,c.pressure,c.circuit].every(percent)||
       !["sound","jammed","open","patched"].includes(c.breach)||
       typeof c.isolated!=="boolean"||typeof c.repaired!=="boolean")return false;
    if(c.breach==="sound"&&(!c.circuit||n===2))return false;
    if(n!==2&&c.circuit&&c.breach!=="sound")return false;
    if((c.breach==="open"||c.breach==="patched")&&!c.isolated)return false;
    if(gridReady(s)&&!c.repaired)return false;
    return !c.repaired||(isolated(g,n)&&!c.heat&&c.pressure===100&&["sound","patched"].includes(c.breach));
  });
}

// Les séparations amovibles s’élèvent au diagnostic puis s’escamotent au
// redémarrage. Le même ensemble alimente dessin, collisions et cheminement.
const rails=[[1047.7,403.7,48.6,.6],[1047.7,404,.6,22],[1095.7,404,.6,22]];
for(const {x} of GRID.cells)rails.push([x-8,425.7,5,.6],[x+3,425.7,5,.6]);
for(const {x} of GRID.locks)rails.push([x-.3,404,.6,10],[x-.3,418,.6,3]);
const shutters=GRID.locks.map(p=>[p.x-.3,414,.6,4]);
const debris=GRID.cells.map(p=>[p.x-1,415,2,2]);
const configurations=new Map();
export function gridWalls(s){
  if(s.grid?.phase!=="fault")return [];
  const g=s.grid;
  const mask=g.cells.reduce((m,c)=>m*2+Number(c.breach==="jammed"),g.locks[0]*2+Number(g.locks[1]));
  if(!configurations.has(mask))configurations.set(mask,Object.freeze([
    ...rails,...shutters.filter((_,n)=>g.locks[n]),...debris.filter((_,n)=>g.cells[n].breach==="jammed")
  ].map(Object.freeze)));
  return configurations.get(mask);
}
const inside=(p,r,[x,y,w,h])=>p.x>x-r&&p.x<x+w+r&&p.y>y-r&&p.y<y+h+r;
const onSite=(s,z)=>s.grid?.phase==="fault"&&(z?.id??z)===ZONE;
export function gridBlocked(s,z,x,y,r=.43,from){
  if(!onSite(s,z)||x<1047-r||x>1097+r||y<403-r||y>427+r)return false;
  // Ne pas enfermer un piéton sous les débris d’une rupture soudaine.
  return gridWalls(s).some(w=>inside({x,y},r,w)&&!(from&&inside(from,r,w)));
}
export function gridCrosses(s,z,a,b,r=.34){
  if(!onSite(s,z)||Math.max(a.x,b.x)<1047-r||Math.min(a.x,b.x)>1097+r||
      Math.max(a.y,b.y)<403-r||Math.min(a.y,b.y)>427+r)return false;
  return gridWalls(s).some(w=>{
    // Un équipier peut déjà marcher sur une plaque lorsqu’elle est levée.
    if(inside(a,r,w))return false;
    let start=0,end=1;
    for(let n=0;n<2;n++){
      const axis=n?"y":"x",d=b[axis]-a[axis],lo=w[n]-r-a[axis],hi=lo+w[n+2]+2*r;
      if(!d){if(lo>=0||hi<=0)return false;continue;}
      start=Math.max(start,Math.min(lo/d,hi/d));
      end=Math.min(end,Math.max(lo/d,hi/d));
      if(start>=end)return false;
    }
    return true;
  });
}

function actions(g){
  const list=[];
  const add=(at,id,label,n)=>list.push({...at,route:"grid",id:id+(n??""),label});
  if(g.phase==="idle")add(GRID.main,"start","Diagnostiquer le réseau");
  if(g.phase!=="fault")return list;
  const valve=n=>{
    const c=g.cells[n],room=GRID.cells[n];
    if(unstable(c))add(room.valve,"valve",c.heat>=40?"Éteindre "+room.name:"Isoler la fuite "+room.name,n);
  };
  valve(0);
  for(const [n,p] of GRID.locks.entries()){
    if(!g.locks[n])add(p,"lock","Fermer le sas "+(n?"B–C":"A–B"),n);
  }
  for(const n of [2,1,0]){
    const c=g.cells[n],room=GRID.cells[n];
    if(n)valve(n);
    if(c.repaired||unstable(c))continue;
    if(c.breach==="jammed")add(room.debris,"break","Dégager la brèche "+room.name,n);
    else if(c.breach==="open")add(room.debris,"patch","Colmater la brèche "+room.name,n);
    else if(isolated(g,n))add(room.relay,"fix","Réparer le relais "+room.name,n);
  }
  if(g.cells.every(c=>c.repaired))add(GRID.main,"restart","Relancer le réseau");
  return list;
}
export function gridPoints(s){
  return enabled(s)&&!gridReady(s)?actions(s.grid).slice(0,1):[];
}
export function gridGoal(world,s){
  return gridPoints(s)[0]??null;
}
export function nearbyGrid(world,s){
  if(!live(s)||s.zone!==ZONE||s.seat>=0||gridReady(s))return null;
  const z=getZone(world,ZONE);
  for(const item of actions(s.grid)){
    const d=distance(s.player,item);
    if(d<=REACH&&clearSight(z,s.player,item)&&!gridCrosses(s,z,s.player,item,0))
      return {...item,d,type:"grid"};
  }
  return null;
}
export function gridStatus(s){
  if(!enabled(s)||s.zone!==ZONE)return null;
  const g=s.grid;
  if(g.phase==="idle"&&!s.career&&distance(s.player,GRID.main)>REACH)return null;
  if(gridReady(s))return distance(s.player,GRID.main)<9?
    {title:"Réseau stable",hint:gridReserves(s)+"/3 circuits préservés",danger:false}:null;
  const next=gridPoints(s)[0],danger=g.cells.some(unstable);
  return {title:g.phase==="idle"?"Réseau nord":g.paused?"Réseau en attente":"Circuits · "+gridReserves(s)+"/3",
    hint:next.label,danger};
}

export function gridAction(world,s,id){
  const action=nearbyGrid(world,s);
  if(!action||action.id!==id)return "";
  const g=s.grid;
  g.paused=false;
  let cue="confirm",message;
  if(id==="start"){
    g.phase="fault";
    g.cells[0].heat=64;
    Object.assign(g.cells[2],{pressure:45,breach:"jammed"});
    cue="gridAlarm";message="Incendie en A · Brèche en C · Isolez les sas.";
  }else if(id==="restart"){
    g.phase="stable";g.elapsed=0;cue="gridReady";message=gridSummary(s);
  }else{
    const n=Number(id.at(-1)),c=g.cells[n],room=GRID.cells[n].name;
    switch(id.slice(0,-1)){
      case "lock":
        g.locks[n]=true;cue="door";message="Sas isolé · Passage par la galerie sud.";break;
      case "valve":
        c.isolated=true;c.heat=0;c.pressure=100;cue="door";message="Cellule "+room+" sécurisée.";break;
      case "break":
        c.breach="open";cue="metal";message="Tôle arrachée · Colmatez la brèche.";break;
      case "patch":
        c.breach="patched";cue="door";message="Cellule "+room+" étanche.";break;
      case "fix":
        c.repaired=true;c.heat=0;c.pressure=100;cue="power";
        message="Relais "+room+(c.circuit?" rétabli.":" en dérivation · Réserve perdue.");break;
    }
  }
  signalField(s,cue,action.x,action.y);
  packNoise(s,action,cue==="metal"?76:40);
  return message;
}

// À chaque seconde entière, les trois cellules lisent l’état du même instant.
// Un court-circuit atteint au maximum la pièce voisine pendant ce pas.
function propagate(s){
  const g=s.grid;
  const prior=g.cells.map(c=>({...c}));
  for(const [n,c] of g.cells.entries()){
    if(c.repaired)continue;
    let heat=c.heat>=40?c.heat+6:Math.max(0,c.heat-4);
    let pressure=leaking(c)?c.pressure-6:c.pressure+3;
    let short=0;
    for(const k of [n-1,n+1]){
      const neighbor=prior[k];
      if(!neighbor||g.locks[Math.min(n,k)])continue;
      if(neighbor.heat>=40)heat+=14;
      if(neighbor.pressure<60&&neighbor.pressure<c.pressure)pressure-=14;
      if(neighbor.circuit<85)short+=neighbor.circuit?1:4;
    }
    c.heat=Math.min(100,heat);c.pressure=Math.max(0,Math.min(100,pressure));
    const damage=short+(unstable(c)?3:0);
    if(c.circuit>0&&damage>=c.circuit){
      c.breach="jammed";c.isolated=false;
      c.heat=Math.max(c.heat,60);c.pressure=Math.min(c.pressure,45);
      const at=GRID.cells[n].core;
      signalField(s,"gridBreach",at.x,at.y);
    }
    c.circuit=Math.max(0,c.circuit-damage);
  }
}

export const gridFireRadius=c=>c.heat>=40?1.7+c.heat*.028:0;
export const gridLeakRadius=c=>leaking(c)||c.pressure<40?3.5+(100-c.pressure)*.025:0;
function harm(world,s,dt){
  if(s.zone!==ZONE||s.seat>=0)return;
  const p=s.player;
  if(p.x<1048||p.x>1096||p.y<404||p.y>426)return;
  for(const [n,c] of s.grid.cells.entries()){
    const at=GRID.cells[n].core,d=distance(p,at);
    const fire=d<gridFireRadius(c),air=d<gridLeakRadius(c);
    if(!fire&&!air)continue;
    if(air&&d>.01){
      const f=Math.min(1,1.8*dt/d),x=p.x+(at.x-p.x)*f,y=p.y+(at.y-p.y)*f;
      const z=getZone(world,s.zone);
      if(!blocked(z,x,y)&&!freightBlocked(s,z,x,y,.43)&&!gridBlocked(s,z,x,y)){
        p.x=x;p.y=y;
      }
    }
    if(!s.hurt){
      s.hp=Math.max(0,s.hp-(fire?8:4));s.hurt=.8;
      signalField(s,"alarm",p.x,p.y);
      if(!s.hp){s.result="lost";if(s.horde)s.horde.hold=0;}
    }
  }
}
export function stepGrid(world,s,dt){
  if(!live(s)||s.grid.phase!=="fault"||!Number.isFinite(dt)||dt<=0)return;
  const g=s.grid;
  if(g.paused){
    if(s.zone!==ZONE||s.seat>=0||s.player.x<1046||s.player.x>1098||s.player.y<402||s.player.y>434)return;
    g.paused=false;
  }
  // stepWorld limite les pas à 50 ms. Les simulations directes peuvent
  // avancer plusieurs secondes à la fois, sans boucle non bornée.
  dt=Math.min(120,dt);
  g.elapsed+=dt;
  while(g.elapsed>=1-1e-8){
    g.elapsed=g.elapsed<=1+1e-8?0:g.elapsed-1;
    propagate(s);
  }
  harm(world,s,dt);
}
