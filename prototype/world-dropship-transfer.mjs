// ORI — one resumable transaction; ownership changes only at the inner threshold.
import {vehicleDistance} from './world-vehicles.mjs';
import {DROPSHIP_RAMP,dropshipAccessDistance,dropshipAccessPose} from './world-dropship-ramp.mjs';

export const DROPSHIP_TRANSFER=Object.freeze({version:152,maxDuration:18,maxRiders:16,sweepStep:.25,maxPath:96});
const point=p=>p&&Object.keys(p).length===3&&[p.x,p.y,p.heading].every(Number.isFinite);
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-6;
const rowActor=(s,r)=>(r.group==='squad'?s.squad?.members:s.civilians)?.find(p=>p.id===r.id);
export const transferActor=(s,person)=>!!s.dropshipTransfer?.riders.some(r=>r.id===person.id&&rowActor(s,r)===person);
export function cancelDropshipTransfer(s){
  const t=s.dropshipTransfer;if(!t)return '';
  delete s.dropshipTransfer;
  const detail=t.kind==='freight'?(t.enter?'Fret conservé aux pinces.':'Fret conservé en soute.'):
    t.kind==='medical'?(t.enter?'Brancard au sol.':'Brancard conservé à bord.'):
    t.enter?'À pied.':'Vous restez à bord.';
  return 'Transfert du Cheyenne annulé · '+detail;
}
export function dropshipTransferPlayer(s){
  const t=s.dropshipTransfer;
  if(!t?.enter||t.kind==='freight')return null;
  const pose=dropshipAccessPose({...s.vehicles[t.vehicle],...t.origin},t.ground,transferProgress(t),true);
  return {...s.player,x:pose.x,y:pose.y,heading:pose.heading,moving:t.elapsed>t.delay};
}
export function transferProgress(t){return Math.max(0,Math.min(1,(t.elapsed-t.delay)/(t.duration-t.delay)))}
export function transferPersonPose(s,person){
  const t=s.dropshipTransfer;
  if(!t||t.kind==='freight')return person;
  if(person===s.player)return dropshipTransferPlayer(s)??person;
  const v={...s.vehicles[t.vehicle],...t.origin},progress=transferProgress(t);
  if(t.litter&&(person===s.stretcher||person===s.stretcher?.sacha||person.id===t.litter.patient)){
    const p=dropshipAccessPose(v,t.litter,progress,t.enter),phase=t.enter?progress:1-progress;
    const fraction=Math.min(1,phase/.38),smooth=fraction*fraction*(3-2*fraction),target=Math.round(v.heading/(Math.PI/8))*Math.PI/8,turn=Math.atan2(Math.sin(target-t.litter.heading),Math.cos(target-t.litter.heading));
    return {...person,x:p.x,y:p.y,heading:t.litter.heading+turn*smooth};
  }
  const index=t.riders.findIndex(r=>rowActor(s,r)===person);
  if(index<0)return person;
  const row=t.riders[index],phase=Math.max(0,Math.min(1,(progress-.18/t.riders.length*index)/.8));
  const p=dropshipAccessPose(v,row,phase,t.enter);
  return {...person,x:p.x,y:p.y,heading:p.heading,moving:true};
}
export function placeDropshipTransferActors(s){
  const t=s.dropshipTransfer,restore=[];
  if(!t||t.kind==='freight')return ()=>{};
  const people=[...(t.enter?[s.player]:[]),...t.riders.map(r=>rowActor(s,r)),...(t.litter?[s.stretcher,s.stretcher.patient==='sacha'?s.stretcher.sacha:s.squad?.members.find(m=>m.id===t.litter.patient)]:[])];
  for(const person of new Set(people.filter(Boolean))){
    const pose=transferPersonPose(s,person),original={x:person.x,y:person.y};
    if(Object.hasOwn(person,'aboard')){original.aboard=person.aboard;person.aboard=false}
    restore.push([person,original,{x:pose.x,y:pose.y}]);person.x=pose.x;person.y=pose.y;
  }
  return ()=>{
    const changed=s.dropshipTransfer!==t,committed=s.seat!==t.seat;
    for(const [person,original,projected] of restore){
      if(!(changed&&person===s.player)&&person.x===projected.x&&person.y===projected.y){person.x=original.x;person.y=original.y}
      if(Object.hasOwn(original,'aboard')&&!committed&&person.aboard===false)person.aboard=original.aboard;
    }
  };
}
function durationFor(v,ground,riders,litter,delay){
  const distance=Math.max(...[ground,...riders,...(litter?[litter]:[])].map(p=>dropshipAccessDistance(v,p)));
  return delay+Math.max(2.5,Math.min(DROPSHIP_TRANSFER.maxDuration-delay,distance/(litter?2.8:4.5)+(DROPSHIP_RAMP.length+.85)/(litter?2.3:3.8)+.4));
}
export function newDropshipTransfer(s,v,options={}){
  const enter=options.enter!==false,ground=options.ground??s.player,litter=options.litter??null;
  const delay=v.rampOpen?0:DROPSHIP_RAMP.duration,riders=options.riders??[];
  const duration=durationFor(v,ground,riders,litter,delay);
  return {kind:options.kind??'boarding',enter,aborting:false,vehicle:s.vehicles.indexOf(v),seat:s.seat,
    elapsed:0,duration,delay,origin:{x:v.x,y:v.y,heading:v.heading},
    player:{x:s.player.x,y:s.player.y,heading:s.player.heading},ground:{x:ground.x,y:ground.y,heading:ground.heading??v.heading},
    riders:options.riders??[],litter,crate:options.crate??'',loader:options.loader??-1};
}
export function transferIssue(s,t,solid,vehicles=s.vehicles,sweep=true){
  const v=vehicles[t.vehicle];
  if(!v||v.kind!=='dropship'||v.zone!==s.zone||v.airborne||!t.aborting&&!v.rampOpen||Math.abs(v.speed)>.1||!near(v,t.origin)||Math.abs(v.heading-t.origin.heading)>1e-8)
    return 'Transfert interrompu · Cheyenne déplacé ou rampe fermée.';
  if(s.seat!==t.seat||!near(s.player,t.player))return 'Transfert interrompu · Commandes reprises.';
  if(t.kind==='freight'){
    const c=s.freight?.crates.concat(s.freight.blockers).find(c=>c.id===t.crate),loader=vehicles[t.loader];
    if(!c||!loader||loader.kind!=='loader'||s.seat!==t.loader||Math.abs(loader.speed)>.1||c.state!==(t.enter?'held':'dropship')||t.enter&&!near(c,t.ground))return 'Transfert du fret interrompu.';
  }
  if(t.kind==='medical'&&(!s.stretcher||s.stretcher.patient!==t.litter?.patient||s.stretcher.phase!==(t.enter?'carry':'aboard')))return 'Transfert médical interrompu.';
  for(const row of t.riders){
    const p=rowActor(s,row);
    if(!p||p.zone!==s.zone||p.aboard!==!t.enter||!t.aborting&&(p.hp<=0||p.state&&p.state!=='escorted')||t.enter&&!near(p,row))return 'Transfert interrompu · Passager indisponible.';
  }
  if(!sweep)return '';
  const paths=t.kind==='freight'?[t.ground]:[t.ground,...t.riders,...(t.litter?[t.litter]:[])];
  for(const from of paths){
    const medical=from===t.litter,r=medical ? .48 : t.kind==='freight' ? .75 : from===t.ground ? .43 : .34;
    const distance=dropshipAccessDistance(v,from);
    if(!Number.isFinite(distance)||distance>DROPSHIP_TRANSFER.maxPath)return 'Approche de la rampe hors de portée.';
    const count=Math.ceil((distance+DROPSHIP_RAMP.length+1)/DROPSHIP_TRANSFER.sweepStep);
    let previous=null;
    for(let i=0;i<=count;i++){
      const p=dropshipAccessPose(v,from,i/count,true),phase=i/count;
      const target=Math.round(v.heading/(Math.PI/8))*Math.PI/8,turn=Math.atan2(Math.sin(target-from.heading),Math.cos(target-from.heading));
      const fraction=Math.min(1,phase/.38),smooth=fraction*fraction*(3-2*fraction),heading=medical?from.heading+turn*smooth:target;
      const points=(medical?[-1.2,0,1.2]:[0]).map(along=>({x:p.x+along*Math.cos(heading),y:p.y+along*Math.sin(heading)}));
      for(const [index,point] of points.entries()){
        const before=previous?.[index]??point,steps=Math.max(1,Math.ceil(Math.hypot(point.x-before.x,point.y-before.y)/DROPSHIP_TRANSFER.sweepStep));
        for(let j=1;j<=steps;j++){
          const x=before.x+(point.x-before.x)*j/steps,y=before.y+(point.y-before.y)*j/steps;
          if(solid(x,y,r)||vehicles.some((other,index)=>index!==t.vehicle&&index!==t.loader&&other.zone===v.zone&&!other.airborne&&vehicleDistance(other,x,y)<r))return 'Dégagez le trajet jusqu’à la rampe du Cheyenne.';
        }
      }
      previous=points;
    }
  }
  return '';
}
export function validDropshipTransferShape(t){
  if(!t||Object.keys(t).length!==15||!['boarding','medical','freight'].includes(t.kind)||typeof t.enter!=='boolean'||typeof t.aborting!=='boolean'||
    !Number.isInteger(t.vehicle)||!Number.isInteger(t.seat)||!Number.isInteger(t.loader)||
    ![t.elapsed,t.duration,t.delay].every(Number.isFinite)||t.elapsed<0||t.elapsed>=t.duration||t.duration<2.5||t.duration>DROPSHIP_TRANSFER.maxDuration||t.delay<0||t.delay>DROPSHIP_RAMP.duration||
    !point(t.origin)||!point(t.player)||!point(t.ground)||!Array.isArray(t.riders)||t.riders.length>DROPSHIP_TRANSFER.maxRiders||
    typeof t.crate!=='string'||new Set(t.riders.map(r=>r?.group+':'+r?.id)).size!==t.riders.length||
    t.riders.some(r=>!r||Object.keys(r).length!==5||!['squad','civilian'].includes(r.group)||typeof r.id!=='string'||![r.x,r.y,r.heading].every(Number.isFinite))||
    (t.kind==='medical'?!t.litter||Object.keys(t.litter).length!==4||typeof t.litter.patient!=='string'||![t.litter.x,t.litter.y,t.litter.heading].every(Number.isFinite):t.litter!==null)||
    (t.kind==='freight'?(!t.crate||t.loader<0||t.riders.length):t.crate!==''||t.loader!==-1))return false;
  return true;
}
export function restoreDropshipTransfer(s,issue){
  if(!Object.hasOwn(s,'dropshipTransfer'))return true;
  const t=s.dropshipTransfer;
  if(!validDropshipTransferShape(t))return false;
  const v=s.vehicles[t.vehicle];
  if(!v||[t.player,t.ground,...t.riders,...(t.litter?[t.litter]:[])].some(p=>Math.hypot(p.x-v.x,p.y-v.y)>64)||!Number.isFinite(durationFor(v,t.ground,t.riders,t.litter,t.delay))||Math.abs(t.duration-durationFor(v,t.ground,t.riders,t.litter,t.delay))>1e-8||t.enter&&t.kind!=='freight'&&t.seat!==-1||!t.enter&&t.kind!=='freight'&&t.seat!==t.vehicle)return false;
  if(t.enter&&t.kind!=='freight'&&!near(t.ground,t.player))return false;
  if(t.kind==='medical'&&t.enter&&(!near(t.litter,s.stretcher)||t.litter.heading!==s.stretcher.heading))return false;
  return !issue(t,t.aborting);
}
