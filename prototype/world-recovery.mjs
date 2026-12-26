// Manutention et postes de bord ORI. Les affectations appartiennent au groupe,
// la motricité latérale à chaque engin, le treuil à la sortie en cours.
import {clearSight,getZone,vehicleNear} from "./world-engine.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {heldCrate,stowedFreight,freightObstacles} from "./world-freight.mjs";
import {vehicleDistance,winchStep} from "./world-vehicles.mjs";
import {signalField} from "./field-cues.mjs";
import {worksLoad} from "./world-works.mjs";
import {trailerActions,trailerAction,trailerHint} from "./world-trailer.mjs";
import {drawTrailer} from "./world-trailer-art.mjs";

export const LIV=Object.freeze({zone:"lv426",x:1027,y:451,label:"Secourir Liv",route:"rescue-liv"});
const DOCK={zone:"lv426",x:1019,y:451,label:"Soigner Liv au quai",route:"rescue-dock"};
const JOBS={
  navigation:["Navigation","Freinage +30 % · Virages +15 %"],
  mechanic:["Mécanique","Usure mécanique réduite de moitié"],
  medic:["Secours","Pilote · +3 PV toutes les 4 s"]
};
const TYPES={apc:"APC",loader:"Power Loader",dropship:"Cheyenne"};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ready=s=>!!s.recovery&&s.result==="playing"&&s.hp>0&&!hordeChoosing(s);
const riding=s=>s.vehicles[s.seat];
const loader=s=>s.vehicles.find(v=>v.kind==="loader");
const alive=(s,m)=>m.recruited&&m.hp>0&&!s.career?.roster[m.id]?.lost;
const link=(s,id)=>s.squad.members.find(m=>m.id===id&&alive(s,m));
const installed=(s,key)=>!!link(s,s.recovery.stations[key])?.aboard;
const includesLiv=s=>s.recovery&&(!s.career||s.career.stage===4);
export const recoveryReady=s=>s.recovery?.patient==="safe";

export function newRecovery(world){
  if((world.id!=="hadley"&&world.id!=="hadley-horde")||world.start?.zone!==LIV.zone||!world.freight)return;
  const sides=Object.fromEntries(world.vehicles.map(v=>[v.kind,{left:100,right:100}]));
  return {patient:"waiting",stations:{navigation:"",mechanic:"",medic:""},sides,careElapsed:0,tow:null};
}

export function restoreSides(s,points,v){
  if(!s.recovery||!Number.isFinite(points)||points<=0)return;
  for(const [kind,side] of Object.entries(s.recovery.sides)){
    if(v&&v.kind!==kind)continue;
    for(const key of ["left","right"])side[key]=Math.min(100,side[key]+points);
  }
}

export function inheritRecovery(world,s,next){
  if(!s.recovery||!next.recovery)return;
  const r=next.recovery;
  for(const [key,id] of Object.entries(s.recovery.stations))
    if(id&&!next.career.roster[id]?.lost)r.stations[key]=id;
  r.sides=structuredClone(s.recovery.sides);
  restoreSides(next,15*((next.base?.rooms.hangar??1)-1));
  if(recoveryReady(s)&&next.career.stage>4)r.patient="safe";
}

const exact=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export function restoreRecovery(world,s,legacy=false){
  const fresh=newRecovery(world);
  if(!fresh)return !Object.hasOwn(s,"recovery");
  if(legacy&&!Object.hasOwn(s,"recovery")){s.recovery=fresh;return true;}
  const r=s.recovery;
  if(!exact(r,Object.keys(fresh))||!s.squad||!s.freight||
    !["waiting","carried","safe"].includes(r.patient)||
    (r.patient==="carried"&&(!includesLiv(s)||heldCrate(s)))||
    (r.patient==="safe"&&s.career?.stage<4)||
    !exact(r.stations,Object.keys(JOBS))||!exact(r.sides,Object.keys(fresh.sides))||
    !Number.isFinite(r.careElapsed)||r.careElapsed<0||r.careElapsed>=4)return false;
  for(const side of Object.values(r.sides))
    if(!exact(side,["left","right"])||Object.values(side).some(n=>!Number.isFinite(n)||n<0||n>100))return false;
  const ids=Object.values(r.stations).filter(id=>id!=="");
  if(new Set(ids).size!==ids.length||ids.some(id=>!s.squad.members.some(m=>m.id===id)||s.career?.roster[id]?.lost))return false;
  return r.tow===null||(["loader","apc"].includes(r.tow)&&!!towVehicle(world,s,r.tow));
}

export function recoveryPoints(world,s){
  if(!includesLiv(s)||recoveryReady(s))return [];
  return [s.recovery.patient==="carried"?DOCK:LIV];
}

export function recoveryGoal(world,s){
  const [target]=recoveryPoints(world,s);
  if(!target)return null;
  const v=loader(s);
  if(riding(s)!==v)return {...v,label:"Rejoindre le Power Loader"};
  if(heldCrate(s)||worksLoad(s))return {...DOCK,label:"Libérer les pinces du chargeur"};
  return target;
}

export function nearbyRecovery(world,s){
  if(s.trailer)return null;
  const v=riding(s);
  if(!ready(s)||v?.kind!=="loader"||!includesLiv(s)||recoveryReady(s)||heldCrate(s)||worksLoad(s))return null;
  const carrying=s.recovery.patient==="carried",at=carrying?DOCK:LIV,d=dist(at,v);
  const close=at.zone===s.zone&&d<=(carrying?3:3.3)&&clearSight(getZone(world,s.zone),at,v);
  if(!carrying&&!close&&s.career?.stage!==4)return null;
  const stopped=Math.abs(v.speed)<=.1;
  const id=!close?(carrying?"return":"approach"):!stopped?"brake":carrying?"admit":"rescue";
  const label={approach:"Rejoindre Liv",return:"Rejoindre le quai",brake:"Freiner pour le secours",admit:"Soigner Liv",rescue:"Secourir Liv"}[id];
  return {...at,type:"recovery",label,d,id};
}

export function recoveryHint(world,s){
  const v=riding(s);
  if(v?.kind!=="loader"||!includesLiv(s)||recoveryReady(s))return "";
  if(heldCrate(s))return s.career?.stage===4?"Libérer les pinces pour Liv":"";
  const a=nearbyRecovery(world,s);
  if(a?.id==="approach")return "Liv à "+Math.round(a.d)+" m";
  if(a?.id==="return")return "Liv à bord · Quai à "+Math.round(a.d)+" m";
  if(a)return a.label;
  return s.career?.stage===4||dist(v,LIV)<=5?"Liv à "+Math.round(dist(v,LIV))+" m":"";
}

function aid(world,s,id){
  const v=riding(s),action=nearbyRecovery(world,s);
  if(!action||action.id!==id)return "Approchez le Power Loader à vide et immobilisez-le.";
  if(id!=="admit"&&id!=="rescue")return recoveryHint(world,s);
  const lift=id==="rescue";
  s.recovery.patient=lift?"carried":"safe";
  v.speed=0;v.flash=.18;
  signalField(s,lift?"loaderGrip":"loaderLower",v.x,v.y,v.heading);
  if(lift)return "Liv installée dans la nacelle. Rejoignez le quai.";
  signalField(s,"power",DOCK.x,DOCK.y);
  return "Liv à l’abri · Relève médicale au quai.";
}

const stopped=v=>v&&!v.airborne&&Math.abs(v.speed)<=.1;
function towVehicle(world,s,kind){
  const cab=riding(s),v=s.vehicles.find(o=>o.kind===kind);
  if(!stopped(cab)||cab.kind==="loader"||!stopped(v)||v===cab||v.kind==="dropship"||
    v.zone!==cab.zone||v.zone!==s.zone||stowedFreight(s,v)||
    (s.relief?.phase==="transit"&&s.relief.carrier===v.kind)||
    v.kind==="loader"&&(heldCrate(s)||worksLoad(s)||s.recovery.patient==="carried"))return;
  const z=getZone(world,s.zone);
  if(vehicleDistance(cab,v.x,v.y)>18||!clearSight(z,cab,v))return;
  return v;
}

function stationList(s){
  return Object.entries(JOBS).map(([id,[label,hint]])=>({id,label,hint,memberId:s.recovery.stations[id],
    active:installed(s,id)}));
}

function candidate(world,s){
  const tug=riding(s);
  const candidates=["loader","apc"].map(k=>towVehicle(world,s,k)).filter(Boolean);
  const disabled=v=>Object.values(v.maintenance).some(x=>x<35);
  return candidates.sort((v,w)=>Number(disabled(w))-Number(disabled(v))||
    vehicleDistance(tug,v.x,v.y)-vehicleDistance(tug,w.x,w.y))[0];
}

function serviceSite(world,s){
  const v=riding(s)??vehicleNear(s)?.v;
  if(stopped(v)&&clearSight(getZone(world,s.zone),s.player,v))return v;
}
const sideText=side=>side==="left"?"gauche":"droit";
export function recoveryStatus(world,s){
  if(!s.recovery)return null;
  const r=s.recovery,site=serviceSite(world,s),v=riding(s)??site,side=v&&r.sides[v.kind];
  const stations=stationList(s),members=s.squad.members.filter(m=>alive(s,m)).map(({id,name})=>({id,name}));
  const actions=[];
  function offer(id,label,hint,enabled){
    actions.push({id,label,hint,enabled:!!enabled&&ready(s)});
  }
  const tug=candidate(world,s);
  if(v?.kind==="loader"&&s.seat>=0&&world.id==="hadley"&&!s.career)trailerActions(world,s,offer);
  else if(r.tow)offer("release","Libérer le treuil",TYPES[r.tow]+" en remorquage",true);
  else offer("tow","Remorquer",tug?TYPES[tug.kind]+" · Tirer et dépanner":"À l’arrêt dans un transport, près d’un engin vide",tug);
  if(side){
    const key=side.left<=side.right?"left":"right";
    offer("repair","Réparer un flanc",!site?"Immobilisez l’engin au sol.":side[key]<100?
      "Flanc "+sideText(key)+" · "+Math.ceil(side[key])+" %":"Deux flancs intacts",site&&side[key]<100&&!r.tow);
  }
  const contact=nearbyRecovery(world,s);
  if(includesLiv(s)&&!recoveryReady(s)){
    const carried=r.patient==="carried",id=carried?"admit":"rescue";
    offer(id,carried?"Soigner Liv":"Secourir Liv",recoveryHint(world,s)||"Power Loader à vide, à 3,3 m de Liv",contact?.id===id);
  }
  const text=side?TYPES[v.kind]+" · Gauche "+Math.ceil(side.left)+" % · Droite "+Math.ceil(side.right)+" %":"Équipage des transports";
  const hint=s.trailer?trailerHint(s):r.tow?"Treuil actif · "+TYPES[r.tow]:recoveryHint(world,s)||
    "Les postes s’activent lorsque les équipiers montent dans l’APC ou le Cheyenne.";
  return {summary:text,hint,actions,stations,members};
}

export function recoveryAction(world,s,id,memberId=""){
  if(!ready(s)||typeof id!=="string")return "Intervention indisponible.";
  if(id.startsWith("trailer-"))return trailerAction(world,s,id);
  const r=s.recovery;
  if(Object.hasOwn(JOBS,id)){
    const m=link(s,memberId);
    if(memberId!==""&&!m)return "Équipier indisponible.";
    for(const key of Object.keys(JOBS))if(r.stations[key]===memberId)r.stations[key]="";
    r.stations[id]=memberId;
    return JOBS[id][0]+" · "+(m?m.name:"Poste libre");
  }
  if(id==="tow"&&!r.tow){
    const v=candidate(world,s);
    if(!v)return "Arrêtez l’APC ou le Cheyenne à moins de 18 m d’un engin sans charge.";
    r.tow=v.kind;
    if(s.relief)s.relief.elapsed=0;
    v.speed=riding(s).speed=0;
    signalField(s,"loaderGrip",v.x,v.y,v.heading);
    return "Treuil engagé · "+TYPES[v.kind];
  }
  if(id==="release"&&r.tow){r.tow=null;return "Treuil libéré.";}
  if(id==="repair"&&!r.tow){
    const v=serviceSite(world,s);
    if(!v)return "Approchez un véhicule posé à l’arrêt.";
    const part=r.sides[v.kind],key=part.left<=part.right?"left":"right";
    if(part[key]>=100)return "Flancs intacts.";
    part[key]=100;
    signalField(s,"power",v.x,v.y);
    return "Flanc "+sideText(key)+" rétabli.";
  }
  if(["rescue","admit","brake","return","approach"].includes(id))return aid(world,s,id);
  return "Intervention indisponible.";
}

export function recoveryDrive(s){
  const v=riding(s);
  if(!s.recovery||!v)return {};
  return {sides:s.recovery.sides[v.kind],navigation:installed(s,"navigation"),mechanic:installed(s,"mechanic"),
    rescuing:v.kind==="loader"&&s.recovery.patient==="carried",...(s.recovery.tow?{brake:true}:{})};
}

export function stepRecovery(world,s,dt){
  if(!ready(s)||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(.05,dt);
  const r=s.recovery;
  if(installed(s,"medic")&&s.hp<100){
    r.careElapsed+=dt;
    if(r.careElapsed>=4-1e-8){
      s.hp=Math.min(100,s.hp+3);r.careElapsed=0;
      signalField(s,"power",s.player.x,s.player.y);
    }
  }else r.careElapsed=0;
  if(!r.tow)return;
  const v=towVehicle(world,s,r.tow),cab=riding(s);
  if(!v){r.tow=null;return;}
  const z=getZone(world,s.zone),d=dist(cab,v),step=dt*2;
  const obstacles=freightObstacles(s,z),cargo=heldCrate(s)??worksLoad(s);
  if(cargo)obstacles.push(cargo);
  const state=d>step?winchStep(v,v.x+(cab.x-v.x)*step/d,v.y+(cab.y-v.y)*step/d,z,s.vehicles,obstacles,cab):"blocked";
  if(state==="moving")return;
  // Release even when an obstacle prevents the final approach.
  r.tow=null;
  signalField(s,"wheelBrake",v.x,v.y);
  if(state==="hitched"){
    for(const parts of [v.maintenance,r.sides[v.kind]])
      for(const key of Object.keys(parts))parts[key]=Math.max(35,parts[key]);
    signalField(s,"power",v.x,v.y);
  }
}

export function recoveryPins(s,z,{ox,oy,scale}){
  return recoveryPoints(null,s).filter(p=>p.zone===z.id).map(point=>({x:ox+point.x*scale,
    y:oy+point.y*scale+(scale<4?14:0),point}));
}

const INK="#101a1c", HELP="#ff9d67", CARE="#85efc9";
function line(ctx,colour,width,x,y,u,v){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
  ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.stroke();
}
function circle(ctx,colour,x,y,r){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=colour;ctx.fill();
}
function cross(ctx,tint,size){
  circle(ctx,INK,0,0,size);
  ctx.fillStyle=tint;
  ctx.fillRect(-size*.65,-size*.18,size*1.3,size*.36);
  ctx.fillRect(-size*.18,-size*.65,size*.36,size*1.3);
}

function cradle(ctx,carried){
  // Rescue pod and work clothes drawn locally. The pod folds over the
  // loader's deck and stays within the unloaded chassis footprint.
  ctx.fillStyle=INK;ctx.fillRect(-.92,-.42,1.84,.84);
  ctx.fillStyle=carried?"#482f21":"#31484c";ctx.fillRect(-.8,-.35,1.6,.7);
  for(const sign of [-1,1]){
    line(ctx,"#c7ab69",.085,-.84,.36*sign,.84,.36*sign);
    line(ctx,"#738486",.14,-.22,.13*sign,-.67,.17*sign);
    line(ctx,"#e48442",.12,.42,.18*sign,.02,.23*sign);
  }
  ctx.fillStyle="#ce6436";ctx.fillRect(-.24,-.19,.7,.38);
  ctx.fillStyle="#faac57";ctx.fillRect(.12,-.17,.23,.34);
  circle(ctx,"#432d27",.57,0,.2);circle(ctx,"#bd8562",.55,0,.145);
  if(carried)for(const x of [-.32,.08])line(ctx,CARE,.07,x,-.32,x,.32);
  else for(const sign of [-1,1])line(ctx,"#929594",.13,-.72,.47*sign,-.27,-.45*sign);
}

export function drawRecovery(ctx,world,s,zone,c,reduced=false){
  if(!s.recovery||zone.id!==LIV.zone)return;
  if(s.trailer)drawTrailer(ctx,s,c,reduced);
  const cab=riding(s),v=loader(s);
  if(s.recovery.tow&&cab){
    const target=s.vehicles.find(a=>a.kind===s.recovery.tow);
    if(target){
      ctx.save();
      line(ctx,INK,.18,cab.x,cab.y,target.x,target.y);
      ctx.setLineDash([.32,.22]);
      if(!reduced)ctx.lineDashOffset=s.time*2;
      line(ctx,"#efc477",.095,cab.x,cab.y,target.x,target.y);
      ctx.restore();
    }
  }
  for(const vehicle of s.vehicles){
    if(vehicle.zone!==s.zone)continue;
    const sides=s.recovery.sides[vehicle.kind];
    if(sides.left>=100&&sides.right>=100)continue;
    const offset={apc:1.75,loader:.9,dropship:4.7}[vehicle.kind];
    ctx.save();ctx.translate(vehicle.x,vehicle.y);ctx.rotate(vehicle.heading);
    for(const [sign,hp] of [[-1,sides.left],[1,sides.right]])if(hp<100){
      const y=sign*offset;
      line(ctx,INK,.26,-.53,y,.53,y);
      line(ctx,hp<50?"#ff795c":"#ffd279",.13,-.43,y,.43,y);
      if(hp<50)line(ctx,"#ffe4be",.09,0,y-.2,0,y+.2);
    }
    ctx.restore();
  }
  if(!includesLiv(s)||recoveryReady(s))return;
  const carried=s.recovery.patient==="carried",p=carried?v:LIV;
  if(p.x<c.x-3||p.x>c.x+c.w+3||p.y<c.y-3||p.y>c.y+c.h+3)return;
  ctx.save();ctx.translate(p.x,p.y);
  if(carried){ctx.rotate(v.heading);ctx.translate(.72,0);ctx.rotate(Math.PI/2);ctx.scale(.8,.8);}
  cradle(ctx,carried);ctx.restore();
  ctx.save();ctx.translate(p.x,p.y-1.42);
  const pulse=reduced?0:.035*Math.sin(s.time*3);
  cross(ctx,carried?CARE:HELP,Math.max(6/c.scale,.38)+pulse);
  ctx.restore();
}

export function drawRecoveryMap(ctx,world,s,z,projection){
  for(const {x,y,point} of recoveryPins(s,z,projection)){
    ctx.save();
    line(ctx,CARE,1,x,y,x,projection.oy+point.y*projection.scale);
    ctx.translate(x,y);
    cross(ctx,point===LIV?HELP:CARE,7);
    ctx.restore();
  }
}
