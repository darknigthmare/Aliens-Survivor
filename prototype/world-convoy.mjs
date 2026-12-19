// ORI — itinéraire libre de l’APC et accompagnement par une navette de fret
// autonome. La navette occupe un niveau aérien distinct du Cheyenne pilotable.
import {blocked,getZone} from "./world-engine.mjs";
import {vehicleDistance,vehicleFits,VEHICLE_TYPES,LOADER_LOAD} from "./world-vehicles.mjs";
import {driveFactor} from "./world-maintenance.mjs";
import {freightObstacles,heldCrate} from "./world-freight.mjs";
import {worksLoad} from "./world-works.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {signalField} from "./field-cues.mjs";

const ZONE="lv426",LIMIT=8,ARRIVAL=1.4;
export const SKYPORT=Object.freeze({x:991,y:426,zone:ZONE});
const SPEED={slow:7,cruise:13,fast:20};
const FORM={file:"En file",left:"Gauche",right:"Droite"};
const pace={slow:"Prudente",cruise:"Croisière",fast:"Rapide"};
const modes={idle:"Itinéraire libre",auto:"En route",stopping:"Freinage",paused:"En attente",blocked:"Voie bloquée",arrived:"Arrivée"};
const labels=o=>Object.entries(o).map(([id,label])=>({id,label}));
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const range=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const has=(o,k)=>typeof k==="string"&&Object.hasOwn(o,k);
const cab=s=>s.vehicles[s.seat]?.kind==="apc"?s.vehicles[s.seat]:null;
const crew=s=>s.squad.members.filter(m=>m.recruited&&m.aboard&&m.hp>0&&!s.career?.roster[m.id]?.lost);
const driver=(s,id)=>crew(s).find(m=>m.id===id);
const playing=s=>!!s.convoy&&s.result==="playing"&&s.hp>0&&!hordeChoosing(s);
const locked=s=>!!s.recovery?.tow||["convoy","delivered"].includes(s.driver?.phase);
const active=q=>q.mode==="auto"||q.mode==="stopping";
const quiet=v=>Math.abs(v.speed)<=.1;
const point=(x,y)=>({zone:ZONE,x,y});

export function newConvoy(world){
  if(!["hadley","hadley-horde"].includes(world.id)||world.start.zone!==ZONE||!world.freight||
    !world.vehicles.some(v=>v.kind==="apc"&&v.zone===ZONE))return;
  return {mode:"idle",points:[],index:0,path:[],memberId:"",speed:"cruise",formation:"file",
    elapsed:0,detours:0,escort:{...SKYPORT,vx:0,vy:0,heading:0,state:"docked"}};
}

const shape=(o,f)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===Object.keys(f).length&&
  Object.keys(f).every(k=>Object.hasOwn(o,k));
const validPoint=(z,p)=>shape(p,SKYPORT)&&p.zone===ZONE&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&!blocked(z,p.x,p.y,5);
export function restoreConvoy(world,s,legacy=false){
  const fresh=newConvoy(world);
  if(!fresh)return !Object.hasOwn(s,"convoy");
  if(legacy&&!Object.hasOwn(s,"convoy")){s.convoy=fresh;return true;}
  const q=s.convoy,z=getZone(world,ZONE);
  if(!s.squad||!s.driver||!shape(q,fresh)||!has(modes,q.mode)||!has(SPEED,q.speed)||!has(FORM,q.formation)||
    !Number.isInteger(q.detours)||q.detours<0||q.detours>1e6||!Number.isFinite(q.elapsed)||q.elapsed<0||q.elapsed>=.45||
    !Array.isArray(q.points)||q.points.length>LIMIT||!q.points.every(p=>validPoint(z,p))||
    !Number.isInteger(q.index)||q.index<0||q.index>q.points.length||
    !Array.isArray(q.path)||q.path.length>128||!q.path.every(p=>validPoint(z,p)))return false;
  const e=q.escort;
  if(!shape(e,fresh.escort)||e.zone!==ZONE||![e.x,e.y,e.vx,e.vy,e.heading].every(Number.isFinite)||
    e.x<0||e.y<0||e.x>z.w||e.y>z.h||Math.hypot(e.vx,e.vy)>42.000001||Math.abs(e.heading)>Math.PI||
    !["docked","return","joining","close"].includes(e.state))return false;
  if(e.state==="docked"&&(range(e,SKYPORT)>0||e.vx||e.vy))return false;
  if(q.mode==="idle")return !q.index&&q.memberId===""&&!q.elapsed&&!q.path.length&&["return","docked"].includes(e.state);
  if(!q.points.length||(q.mode==="arrived")!==(q.index===q.points.length)||
    (q.memberId!==""&&!s.squad.members.some(m=>m.id===q.memberId&&m.recruited)))return false;
  if(active(q)&&(!cab(s)||!driver(s,q.memberId)||s.driver.mode!=="manual"))return false;
  if(q.mode==="auto")return ["joining","close"].includes(e.state)&&q.path.length>0&&range(q.path.at(-1),q.points[q.index])<.001;
  return !q.path.length&&!q.elapsed;
}

export const convoyPoints=s=>s.convoy?.points.map((p,i)=>({...p,label:"Étape "+(i+1),route:"convoy-"+(i+1)}))??[];
export function convoyGoal(world,s){
  const q=s.convoy;
  if(!q||!q.points[q.index])return null;
  if(!cab(s))return {...s.vehicles.find(v=>v.kind==="apc"),label:"Embarquer dans l’APC"};
  const p=convoyPoints(s)[q.index];
  return {...p,label:q.mode==="blocked"?"Voie bloquée · Recalculer":p.label+" / "+q.points.length};
}

// Rayon de braquage conservateur autour de la coque. Les obstacles mobiles
// sont relus à chaque ordre et lors du recalcul d’un tronçon.
function clearance(world,s,v){
  const z=getZone(world,ZONE),rest=s.vehicles.filter(a=>a!==v&&a.zone===ZONE&&!a.airborne);
  const loads=freightObstacles(s,z),cargo=heldCrate(s)??worksLoad(s);
  if(cargo)loads.push(cargo);
  const free=(x,y)=>!blocked(z,x,y,5.8)&&!rest.some(o=>vehicleDistance(o,x,y)<4.96)&&
    !loads.some(o=>Math.hypot(x-o.x,y-o.y)<5.9);
  function line(a,b){
    const n=Math.ceil(range(a,b)/2);
    for(let i=1;i<=n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
    return true;
  }
  return {z,rest,loads,free,line};
}

// A* local sur maille de 8 m. La file de priorité contient les cellules à
// visiter. Lisser les segments visibles évite de suivre des marches d’escalier.
function plan(space,start,goal){
  if(!space.free(goal.x,goal.y))return [];
  if(space.line(start,goal))return [goal];
  const queue=[],seen=new Map(),cell=8;
  function add(x,y,g,parent){
    const key=x+y*8192;
    if((seen.get(key)??Infinity)<=g)return;
    const p=point(start.x+x*cell,start.y+y*cell);
    if(parent&&!space.line(parent.p,p))return;
    seen.set(key,g);
    const h=range(p,goal),entry={x,y,p,g,h,cost:g+h*1.1,key,parent};
    let i=queue.length;
    while(i&&queue[(i-1)>>1].cost>entry.cost){
      queue[i]=queue[(i-1)>>1];i=(i-1)>>1;
    }
    queue[i]=entry;
  }
  function take(){
    const node=queue[0],last=queue.pop();
    if(queue.length){
      let i=0;
      while(2*i+1<queue.length){
        let next=2*i+1;
        if(queue[next+1]?.cost<queue[next].cost)next++;
        if(last.cost<=queue[next].cost)break;
        queue[i]=queue[next];i=next;
      }
      queue[i]=last;
    }
    return node;
  }
  add(0,0,0,null);
  for(let n=0;queue.length&&n<12000;n++){
    const a=take();
    if(a.g!==seen.get(a.key))continue;
    if((a.h<28||n%12===1)&&space.line(a.p,goal)){
      const trail=[goal],path=[];
      for(let node=a;node.parent;node=node.parent)trail.push(node.p);
      let origin=start;
      while(trail.length&&path.length<128){
        const i=trail.findIndex(p=>space.line(origin,p));
        if(i<0)return [];
        origin=trail[i];path.push(origin);trail.length=i;
      }
      return trail.length?[]:path;
    }
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(x||y)add(a.x+x,a.y+y,a.g+cell*(x&&y?Math.SQRT2:1),a);
  }
  return [];
}

function route(world,s){
  const q=s.convoy,v=cab(s);
  q.path=plan(clearance(world,s,v),v,q.points[q.index]);
  q.elapsed=0;
  if(!q.path.length){q.mode="blocked";return false;}
  if(q.path.length>1)q.detours=Math.min(1e6,q.detours+1);
  return true;
}

function pause(q,mode="paused"){
  q.path=[];q.mode=mode;q.elapsed=0;
}
export function convoyLeave(s){
  const q=s.convoy;
  if(!q)return;
  if(active(q))pause(q);
  if(q.escort.state!=="docked")q.escort.state="return";
}

export function convoyStatus(world,s){
  const q=s.convoy;
  if(!q)return null;
  const v=cab(s),members=v?crew(s).map(({id,name})=>({id,name})):[],go=playing(s),count=q.points.length;
  const current=members.find(m=>m.id===q.memberId);
  const actions=[];
  const offer=(id,label,hint,enabled)=>actions.push({id,label,hint,enabled:go&&!!enabled});
  offer("start",q.mode==="blocked"?"Recalculer":q.mode==="paused"?"Reprendre":"Départ","APC et escorte",v&&members.length&&!locked(s)&&!active(q)&&q.index<count);
  offer("stop","Arrêt","Freiner l’APC",q.mode==="auto");
  offer("manual","Reprendre le volant","Garder les étapes",active(q));
  offer("undo","Retirer la dernière","Corriger le trajet",count&&!active(q));
  offer("clear","Effacer le trajet","Retirer les étapes",count&&!active(q));
  offer("cancel","Annuler le convoi","Rappeler l’escorte",count||q.escort.state==="close");
  const summary=modes[q.mode]+" · "+Math.min(count,q.index+1)+" / "+count+(current?" · "+current.name:"");
  const hint=locked(s)?"Terminez le convoi sur rail ou libérez le treuil.":!count?"Ajoutez jusqu’à huit étapes sur la carte de Hadley.":
    q.mode==="arrived"?"Itinéraire terminé. L’escorte reste en formation.":
    q.mode==="blocked"?"Déplacez l’APC ou modifiez le trajet puis recalculez.":!v?"Montez dans l’APC.":!members.length?"Embarquez avec un équipier.":
    q.mode==="auto"?(q.escort.state==="joining"?"L’escorte rejoint l’APC.":Math.round(range(v,q.points[q.index]))+" m · "+FORM[q.formation]+" · "+SPEED[q.speed]+" m/s"):
    "Choisissez le conducteur, la formation et la vitesse.";
  return {summary,hint,members,memberId:q.memberId,actions,formations:labels(FORM),speeds:labels(pace).map(x=>({...x,label:x.label+" · "+SPEED[x.id]+" m/s"})),
    formation:q.formation,speed:q.speed,points:q.points,index:q.index,mode:q.mode};
}

export function convoyAction(world,s,id,value){
  if(!playing(s))return "Ordre indisponible.";
  const q=s.convoy,v=cab(s);
  if(id==="formation"&&has(FORM,value)){q.formation=value;return "Formation · "+FORM[value];}
  if(id==="speed"&&has(SPEED,value)){q.speed=value;return "Vitesse · "+SPEED[value]+" m/s";}
  if(id==="manual"&&active(q)){pause(q);return "Vous avez le volant.";}
  if(id==="stop"&&q.mode==="auto"){pause(q,"stopping");return "Freinage en cours.";}
  if(id==="cancel"||id==="clear"&&!active(q)){
    convoyLeave(s);pause(q,"idle");q.points=[];q.index=0;q.detours=0;q.memberId="";
    return "Trajet effacé · Rappel de l’escorte.";
  }
  if(active(q))return "Arrêtez le convoi avant de modifier le trajet.";
  if(id==="undo"&&q.points.length){
    if(q.points.length===1)return convoyAction(world,s,"clear");
    q.points.pop();
    q.index=Math.min(q.index,q.points.length);
    if(q.index===q.points.length)q.mode="arrived";
    return "Dernière étape retirée.";
  }
  if(id==="add"){
    if(q.points.length>=LIMIT)return "Huit étapes au maximum.";
    const z=getZone(world,ZONE);
    if(!value||value.zone!==ZONE||!Number.isFinite(value.x)||!Number.isFinite(value.y))return "Choisissez l’extérieur de Hadley.";
    const p=point(value.x,value.y);
    if(blocked(z,p.x,p.y,5.8))return "Laissez six mètres autour de l’étape.";
    if(q.points.length&&range(q.points.at(-1),p)<6)return "Éloignez les étapes de six mètres.";
    if(q.mode==="arrived")q.mode="paused";
    q.points.push(p);
    return "Étape "+q.points.length+" ajoutée.";
  }
  if(id!=="start")return "Ordre indisponible.";
  if(!v)return "Montez dans l’APC.";
  if(locked(s))return "Terminez le convoi sur rail ou libérez le treuil.";
  const m=driver(s,value);
  if(!m)return "Choisissez un équipier à bord.";
  if(!q.points[q.index])return "Ajoutez une étape sur la carte.";
  if(!route(world,s))return "Trajet impraticable. Modifiez l’étape.";
  Object.assign(s.driver,{mode:"manual",route:"",memberId:""});
  q.memberId=m.id;q.mode="auto";q.escort.state="joining";
  signalField(s,"radio",v.x,v.y);
  return m.name+" au volant · Escorte en approche.";
}

const brake=input=>({...input,forward:0,turn:0,brake:true});
function safeAhead(space,v,dir,span){
  const probe={...v},n=Math.ceil(span/.8);
  for(let i=1;i<=n;i++){
    const d=dir*span*i/n;
    probe.x=v.x+d*Math.cos(v.heading);probe.y=v.y+d*Math.sin(v.heading);
    if(!vehicleFits(probe,space.z,space.rest)||space.loads.some(p=>vehicleDistance(probe,p.x,p.y)<LOADER_LOAD.radius))return false;
  }
  return true;
}

export function convoyInput(world,s,input,dt){
  const q=s.convoy;
  if(!q||!active(q)||!playing(s))return input;
  const v=cab(s);
  if(!v||locked(s)||!driver(s,q.memberId)||s.driver.mode!=="manual"||
    input.brake||Math.abs(input.forward)>.12||Math.abs(input.turn)>.12){
    pause(q);return input;
  }
  if(q.mode==="stopping"||q.escort.state==="joining")return brake(input);
  while(q.path.length>1&&range(v,q.path[0])<2)q.path.shift();
  const target=q.path[0],d=range(v,target);
  if(d<ARRIVAL)return brake(input);
  const space=clearance(world,s,v);
  // Revoir le couloir avant d’être au pied d’un nouvel obstacle. Le contrôle
  // de l’emprise réelle ci-dessous reste actif à chaque pas de simulation.
  if(q.path.length===1&&s.tick%8===0){
    const far=Math.min(1,(24+Math.abs(v.speed))/d);
    if(!space.line(v,point(v.x+(target.x-v.x)*far,v.y+(target.y-v.y)*far))){
      route(world,s);
      return brake(input);
    }
  }
  const delta=wrap(Math.atan2(target.y-v.y,target.x-v.x)-v.heading);
  const dir=Math.abs(delta)>Math.PI/2?-1:1,turn=wrap(delta-(dir<0?Math.PI:0));
  const k=VEHICLE_TYPES.apc,look=Math.min(d,1.4+Math.abs(v.speed)*dt+v.speed*v.speed/(2*k.brake));
  if(!safeAhead(space,v,dir,look)||Math.abs(turn)>1.1&&d<3){
    if(quiet(v)){
      const prior=q.path[0];
      if(!route(world,s)||range(prior,q.path[0])<.1)pause(q,"blocked");
    }
    return brake(input);
  }
  const capacity=(dir<0?k.reverse:k.forward)*driveFactor(v.maintenance);
  const speed=Math.min(capacity,SPEED[q.speed],Math.sqrt(1.25*k.brake*d),d*2.7,Math.abs(turn)>.24?3.5:Math.abs(turn)>.08?8:Infinity);
  return {...input,forward:dir*speed/capacity,turn:dir*clamp(turn*2.5,-1,1),brake:false};
}

export function escortTarget(v,formation){
  const along=formation==="file"?-11:-5,side=formation==="left"?-9:formation==="right"?9:0;
  const c=Math.cos(v.heading),t=Math.sin(v.heading);
  return point(v.x+along*c-side*t,v.y+along*t+side*c);
}
function fly(world,s,dt){
  const q=s.convoy,e=q.escort,v=cab(s);
  if(e.state==="docked")return;
  if(!v)e.state="return";
  const home=e.state==="return",z=getZone(world,ZONE);
  const p=home?SKYPORT:escortTarget(v,q.formation);
  const dx=clamp(p.x,2,z.w-2)-e.x,dy=clamp(p.y,2,z.h-2)-e.y;
  const dist=Math.hypot(dx,dy),speed=Math.hypot(e.vx,e.vy);
  if(home&&dist<.08&&speed<.3){
    Object.assign(e,{...SKYPORT,vx:0,vy:0,state:"docked"});return;
  }
  if(!home){
    if(dist<2.5)e.state="close";
    if(dist>34)e.state="joining";
  }
  const cap=Math.min(42,Math.sqrt(23*dist),dist*2.5)/(dist||1);
  const lead=home?0:v.speed;
  const tx=dx*cap+Math.cos(v?.heading??0)*lead,ty=dy*cap+Math.sin(v?.heading??0)*lead;
  const ratio=Math.min(1,42/(Math.hypot(tx,ty)||1));
  const ax=tx*ratio-e.vx,ay=ty*ratio-e.vy,k=Math.min(1,18*dt/(Math.hypot(ax,ay)||1));
  e.vx+=ax*k;e.vy+=ay*k;
  e.x=clamp(e.x+dt*e.vx,0,z.w);e.y=clamp(e.y+dt*e.vy,0,z.h);
  const angle=speed>.3?Math.atan2(e.vy,e.vx):v?.heading??0;
  e.heading=wrap(e.heading+clamp(wrap(angle-e.heading),-2.8*dt,2.8*dt));
}
export function stepConvoyRoute(world,s,dt){
  if(!playing(s)||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(.05,dt);
  const q=s.convoy,v=cab(s);
  fly(world,s,dt);
  if(!active(q))return;
  if(!v||!driver(s,q.memberId)){convoyLeave(s);return;}
  if(q.mode==="stopping"){if(quiet(v))pause(q);return;}
  if(!quiet(v)||q.escort.state!=="close"||range(v,q.points[q.index])>=ARRIVAL){q.elapsed=0;return;}
  q.elapsed+=dt;
  if(q.elapsed+1e-8<.45)return;
  q.index++;q.elapsed=0;
  signalField(s,"confirm",v.x,v.y);
  if(q.index===q.points.length)pause(q,"arrived");
  else route(world,s);
}
