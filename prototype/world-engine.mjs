import {liftWait,validRenaissanceSave} from "./world-renaissance.mjs";
import {advanceRomulusHugger,validRomulusHugger} from "./world-romulus-huggers.mjs";
import {advanceSwimmer,validSwim} from "./world-swimmer.mjs";
import {BREATH_SECONDS,breathe,hasAir} from "./world-auriga.mjs";
import {stormConditions,validSurveySave} from "./world-prometheus.mjs";
import {signalField} from "./field-cues.mjs";
import {restoreDropshipRamps,setDropshipRamp,dropshipRampIssue,nearbyDropshipRamp,bindDropshipRampTransfer,dropshipAccessPose} from "./world-dropship-ramp.mjs";
import {newDropshipTransfer,restoreDropshipTransfer,validDropshipTransferShape,transferIssue,cancelDropshipTransfer,dropshipTransferPlayer,transferProgress,placeDropshipTransferActors} from "./world-dropship-transfer.mjs";
import {advanceTracker,stowTracker} from "./world-tracker.mjs";
import {LOADER_LOAD, VEHICLE_TYPES, makeVehicle, stepVehicle, findExit, toggleFlight, boardingDistance, validVehicle, vehicleDistance} from "./world-vehicles.mjs";
import {newFreight,restoreFreight,heldCrate,carryFreight,freightAction,useFreight,stowedFreight,freightObstacles,freightBlocked} from "./world-freight.mjs";
import {damageVehicle,restoreMaintenance} from "./world-maintenance.mjs";
import {civilianVehicle,newCivilians,restoreCivilians,nearbyCivilian,interactCivilian,stepCivilians} from "./world-civilians.mjs";
import {careerReady,careerGoal,validCareer,extractionLabel} from "./world-career.mjs";
import {newBonds,restoreSpecialists,pilotEconomy} from "./world-specialists.mjs";
import {newDefense,restoreDefense,defenseBlocked,defenseShields,doorSealed,defenseAction,stepDefense} from "./world-defense.mjs";
import {newPack,restorePack,stepPack,packTarget,warnFrontier} from "./world-pack.mjs";
import {restoreBase,stepBase} from "./world-base.mjs";
import {newMorale,restoreMorale} from "./world-morale.mjs";
import {newRecovery,restoreRecovery,recoveryDrive,nearbyRecovery,recoveryAction,stepRecovery} from "./world-recovery.mjs";
import {validTrailer,nearbyTrailer,trailerAction,stepTrailer} from "./world-trailer.mjs";
import {newIncident,restoreIncident,nearbyIncident,interactIncident,incidentBlocked,stepIncident} from "./world-incident.mjs";
import {stepConvoy,validRelief} from "./world-relief.mjs";
import {newDriver,restoreDriver,driverInput,stepDriver,driverLeave} from "./world-driver.mjs";
import {newMedevac,restoreMedevac,nearbyMedevac,medevacAction,stepMedevac,medevacExitPlan} from "./world-medevac.mjs";
import {newConvoy,restoreConvoy,convoyInput,stepConvoyRoute} from "./world-convoy.mjs";
import {newColony,restoreColony,nearbyColony,colonyAction,colonyDoorClosed,stepColony} from "./world-colony.mjs";
import {newWorks,restoreWorks,worksLoad,worksAction,stepWorks,nearbyWorks,interruptWorks} from "./world-works.mjs";
import {nearbyFrontier,frontierAction,stepFrontier,validFrontier} from "./world-frontier.mjs";
import {newGrid,restoreGrid,stepGrid,nearbyGrid,gridAction,gridBlocked,gridReserves} from "./world-grid.mjs";
import {newStretcher,restoreStretcher,stepStretcher,stretcherActive,stretcherSpeed,nearbyStretcher,stretcherAction,crossWardGate,releaseCarriers} from "./world-stretcher.mjs";
import {wardActive} from "./world-ward.mjs";
import {newSquad,restoreSquad,squadVehicle,stepSquad,nearbySquad,commandSquad} from "./world-squad.mjs";
import {WARRIOR, WARRIOR_DIRECTIONS, TICK, initialWarriorMotion, warriorDirection} from "./core.mjs";
import {HORDE,hordeState,stepHorde,validHorde,migrateHorde,hordeChoosing,onHordePad} from "./world-horde.mjs";
import {nearbyChest,openChest,validChestContext} from "./world-rewards.mjs";
import {worldContacts,damageWorldContact} from "./world-contacts.mjs";

const RADIUS = 0.43;
export const WARRIOR_METRES_PER_PIXEL = .048;
export const WORLD_ACCESS_VERSION=133, LEGACY_WORLD_ACCESS_VERSION=132;
// This feature marker never grants access to a gated expedition.
const SOLO_VERSION=136;
const FIELD_VERSION=137;
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
export const getZone = (world,id) => world.zones.find(zone=>zone.id===id);
export const activeVehicle = state => state.vehicles[state.seat] ?? null;
export const actor = state => activeVehicle(state) ?? dropshipTransferPlayer(state) ?? state.player;

// Large exterior maps have hundreds of immutable rectangles. Index them once
// by the cells they overlap. Cache the union for short sight lines crossing
// cell boundaries. Every candidate still goes through the exact geometry test.
const wallGrids=new WeakMap(), CELL=32;
function localWalls(zone,left,top,right,bottom) {
  const walls=zone.walls;
  if (walls.length<64) return walls;
  const ix=Math.floor(left/CELL),iy=Math.floor(top/CELL);
  const dx=Math.floor(right/CELL)-ix,dy=Math.floor(bottom/CELL)-iy;
  if(!(dx>=0&&dx<=2&&dy>=0&&dy<=2))return walls;
  let grid=wallGrids.get(walls);
  if(!grid || grid.count!==walls.length) {
    const cells=new Map();
    for (const rect of walls) {
      const [x,y,w,h]=rect;
      for (let cx=Math.floor(x/CELL);cx<=Math.floor((x+w)/CELL);cx++) {
        for (let cy=Math.floor(y/CELL);cy<=Math.floor((y+h)/CELL);cy++) {
          const key=cx+cy*65536;
          if(!cells.has(key)) cells.set(key,[]);
          cells.get(key).push(rect);
        }
      }
    }
    grid={count:walls.length,cells,spans:new Map()};
    wallGrids.set(walls,grid);
  }
  const first=ix+iy*65536;
  if(!dx&&!dy)return grid.cells.get(first)??[];
  const key=first*9+3*dy+dx;
  let span=grid.spans.get(key);
  if(!span){
    const set=new Set();
    for(let i=0;i<=dx;i++)for(let j=0;j<=dy;j++){
      const cell=grid.cells.get(first+i+j*65536);
      if(cell)for(const wall of cell)set.add(wall);
    }
    span=[...set];
    if(grid.spans.size>=512)grid.spans.clear();
    grid.spans.set(key,span);
  }
  return span;
}

export function blocked(zone,x,y,r=RADIUS) {
  if (x-r<0 || y-r<0 || x+r>zone.w || y+r>zone.h) return true;
  return localWalls(zone,x-r,y-r,x+r,y+r).some(([left,top,w,h]) => {
    const dx=x-clamp(x,left,left+w), dy=y-clamp(y,top,top+h);
    return dx*dx+dy*dy < r*r;
  });
}

export function clearSight(zone,a,b) {
  // Intersect the segment against each solid rectangle. Thin interior partitions also block fire.
  const minX=Math.min(a.x,b.x),minY=Math.min(a.y,b.y),maxX=Math.max(a.x,b.x),maxY=Math.max(a.y,b.y);
  return !localWalls(zone,minX,minY,maxX,maxY).some(([x,y,w,h])=>{
    if(x>maxX || x+w<minX || y>maxY || y+h<minY) return false;
    let enter=0, leave=1;
    for (const [start,delta,low,high] of [[a.x,b.x-a.x,x,x+w],[a.y,b.y-a.y,y,y+h]]) {
      if (Math.abs(delta)<1e-9) {
        if (start<low || start>high) return false;
      } else {
        const first=(low-start)/delta, last=(high-start)/delta;
        enter=Math.max(enter,Math.min(first,last)); leave=Math.min(leave,Math.max(first,last));
        if (enter>leave) return false;
      }
    }
    return true;
  });
}

function slide(zone,body,dx,dy,radius,s) {
  const clear=(x,y)=>!blocked(zone,x,y,radius)&&(!s?.freight||!freightBlocked(s,zone,x,y,radius))&&
    (!s?.defense||body===s.player||!defenseBlocked(s,zone,x,y,radius))&&
    (!s?.incident||!incidentBlocked(s,zone,x,y,radius))&&(!s?.grid||!gridBlocked(s,zone,x,y,radius,body));
  if (clear(body.x+dx,body.y)) body.x+=dx;
  if (clear(body.x,body.y+dy)) body.y+=dy;
}

function operationsContacts(world) {
  if (!world.operations) return [];
  const zone=world.objectives[world.operations.objective].zone;
  return world.operations.vents.map(({x,y})=>({x,y,zone,kind:"warrior",hp:0,heading:0,moving:false,signalWave:true}));
}

export function beginWorld(world) {
  const {x,y,zone}=world.start;
  const squad=newSquad(world),freight=newFreight(world),civilians=newCivilians(world);
  const bonds=newBonds(world),defense=newDefense(world),pack=newPack(world);
  const morale=newMorale(world,{squad}),recovery=newRecovery(world),incident=newIncident(world);
  const driver=newDriver(world),grid=newGrid(world),stretcher=newStretcher(world);
  const medevac=newMedevac(world),convoy=newConvoy(world),works=newWorks(world),colony=newColony(world);
  return {version:1,accessVersion:WORLD_ACCESS_VERSION,worldId:world.id,zone,player:{x,y,heading:0,travelHeading:0,stride:0,moving:false},
    hp:100,seat:-1,trackerOn:false,time:0,tick:0,cooldown:0,hurt:0,shotAt:-100,vehicles:world.vehicles.map(makeVehicle),
    responseVersion:141,...(medevac?{medevac}:{}),...(convoy?{convoy}:{}),...(works?{works}:{}),...(colony?{colony}:{}),
    frontierVersion:140,...(driver?{driver}:{}),...(grid?{grid}:{}),...(stretcher?{stretcher}:{}),
    reliefVersion:139,...(morale?{morale}:{}),...(recovery?{recovery}:{}),...(incident?{incident}:{}),
    commandVersion:138,...(bonds?{bonds}:{}),...(defense?{defense}:{}),...(pack?{pack}:{}),
    fieldVersion:FIELD_VERSION,soloVersion:SOLO_VERSION,...(squad?{squad}:{}),...(freight?{freight}:{}),...(civilians?{civilians}:{}),
    enemies:world.zones.flatMap(z=>(z.enemies||[]).map(e=>({...e,zone:z.id,hp:["hugger","romulus_hugger"].includes(e.kind)?15:45,heading:0,moving:false}))).concat(operationsContacts(world)),
    ...(world.id==="auriga" ? {breath:BREATH_SECONDS} : {}),
    ...(world.id==="renaissance" ? {liftCalledAt:null,thermalSetAt:null} : {}),
    ...(world.survey ? {survey:{stormAt:null,scannedAt:-100,origin:null}} : {}),
    ...(world.operations ? {operations:{phase:"idle",elapsed:0}} : {}),
    ...(world.horde ? {horde:hordeState()} : {}),
    shots:[],impacts:[],checked:[],visited:[zone],result:"playing",kills:0};
}

export function decodeWorld(text, world) {
  let s;
  try { s=JSON.parse(text); } catch { return null; }
  const num=Number.isFinite, point=p=>p && num(p.x) && num(p.y);
  if (!s || s.version!==1 || s.worldId!==world.id || !getZone(world,s.zone) || !point(s.player) ||
      ![s.player.heading,s.player.travelHeading,s.player.stride,s.hp,s.time,s.tick,s.cooldown,s.hurt,s.shotAt,s.kills].every(num) ||
      s.hp<0 || s.hp>100 || !["playing","lost","complete"].includes(s.result) ||
      !Array.isArray(s.checked) || !s.checked.every(i=>Number.isInteger(i)&&world.objectives[i]) ||
      new Set(s.checked).size!==s.checked.length || !Array.isArray(s.visited) || !s.visited.every(z=>getZone(world,z)) ||
      !Array.isArray(s.vehicles) || s.vehicles.length>world.vehicles.length ||
      !Number.isInteger(s.seat) || s.seat < -1 || s.seat>=s.vehicles.length ||
      !Array.isArray(s.enemies)) return null;
  const inside=(p,z)=>point(p)&&p.x>=0&&p.y>=0&&p.x<=z.w&&p.y<=z.h;
  if (!inside(s.player,getZone(world,s.zone))) return null;
  if(Object.hasOwn(s,'dropshipTransfer')&&(!validDropshipTransferShape(s.dropshipTransfer)||s.vehicles[s.dropshipTransfer.vehicle]?.kind!=='dropship'))return null;
  const legacy=!Object.hasOwn(s,"soloVersion"),pre137=!Object.hasOwn(s,"fieldVersion"),pre138=!Object.hasOwn(s,"commandVersion");
  if(pre138?["base","bonds","defense","pack"].some(k=>Object.hasOwn(s,k)):s.commandVersion!==138)return null;
  const pre139=!Object.hasOwn(s,"reliefVersion");
  const pre140=!Object.hasOwn(s,"frontierVersion");
  const pre141=!Object.hasOwn(s,"responseVersion");
  if(pre141?["medevac","convoy","works","colony"].some(k=>Object.hasOwn(s,k)):s.responseVersion!==141)return null;
  if(pre140?["driver","stretcher","grid","frontier"].some(k=>Object.hasOwn(s,k))||s.career?.stage>=5:s.frontierVersion!==140)return null;
  if(pre139?["morale","recovery","incident","relief"].some(k=>Object.hasOwn(s,k))||s.career?.stage>=3:s.reliefVersion!==139)return null;
  if ((pre137?Object.hasOwn(s,"career"):s.fieldVersion!==FIELD_VERSION) ||
      (!legacy && s.soloVersion!==SOLO_VERSION) || (legacy && Object.hasOwn(s,"squad")) ||
      !restoreMaintenance(s,pre137) || !restoreDropshipRamps(s.vehicles) ||
      !s.vehicles.every((v,i)=>v && validVehicle(v,world.vehicles[i],getZone(world,v.zone))) ||
      (activeVehicle(s) && activeVehicle(s).zone!==s.zone) ||
      !restoreFreight(world,s,legacy,pre137) || s.vehicles.length!==world.vehicles.length) return null;
  const defs=world.zones.flatMap(z=>(z.enemies||[]).map(e=>[z,e.kind]));
  if (world.operations) {
    const {objective,duration}=world.operations;
    const done=s.checked.includes(objective);
    const contacts=operationsContacts(world);
    // v1.14 recorded the copied plan as the same objective index and had no vent contacts.
    if (!Object.hasOwn(s,"operations") && s.enemies.length===defs.length) {
      s.operations={phase:done?"complete":"idle",elapsed:done?duration:0};
      s.enemies.push(...contacts);
    }
    const op=s.operations;
    if (!op || !["idle","powered","transferring","complete"].includes(op.phase) ||
        !num(op.elapsed) || op.elapsed<0 || op.elapsed>duration || done!==(op.phase==="complete") ||
        (done && op.elapsed!==duration) || (!done && op.elapsed>=duration) ||
        (["idle","powered"].includes(op.phase) && op.elapsed!==0)) return null;
    for (const [i,c] of contacts.entries()) {
      const saved=s.enemies[defs.length];
      if (!saved?.signalWave || (op.elapsed<world.operations.vents[i].at && saved.hp!==0)) return null;
      defs.push([getZone(world,c.zone),c.kind]);
    }
  }
  if (s.enemies.length!==defs.length) return null;
  if (!s.enemies.every((e,i)=>e && e.zone===defs[i][0].id && e.kind===defs[i][1] && inside(e,defs[i][0]) &&
      num(e.hp)&&num(e.heading))) return null;
  for (const enemy of s.enemies) {
    if (!validSwim(enemy) || !validRomulusHugger(enemy,s)) return null;
    if (!Object.hasOwn(enemy,"motion")) continue;
    const m=enemy.motion;
    if (!m || enemy.kind!=="warrior" || !WARRIOR_DIRECTIONS.includes(m.facing) ||
        !["prowl","windup","recover"].includes(m.phase) || !num(m.heading) ||
        !num(m.stride) || m.stride<0 || m.stride>=WARRIOR.strideLength ||
        !num(m.remaining) || m.remaining<0 || m.remaining>Math.max(WARRIOR.recoverTicks,WARRIOR.windupTicks)) return null;
  }
  if (world.id==="auriga" && (!num(s.breath) || s.breath<0 || s.breath>BREATH_SECONDS || s.checked.some((index,i)=>index!==i))) return null;
  if (world.orderedObjectives && (s.checked.some((index,i)=>index!==i) ||
      (s.result==="complete" && (s.checked.length!==world.objectives.length || s.zone!==world.extraction.zone)))) return null;
  if (world.id==="renaissance" && !validRenaissanceSave(s)) return null;
  if (world.survey && !validSurveySave(world,s)) return null;
  if (world.horde) {
    migrateHorde(s);
    const h=s.horde, zone=getZone(world,s.zone);
    if (!validHorde(h,world.zones.map(z=>z.id),s.result) || (s.result==="lost")!==(s.hp===0)) return null;
    if (h.rewards.chests.some(c=>blocked(getZone(world,c.zone),c.x,c.y,.01)) ||
        !validChestContext(s,c=>clearSight(zone,s.player,c))) return null;
    if (h.hold && !onHordePad(world,s)) return null;
    if (s.result==="complete") {
      // Old terminal saves are viewable, including the former vehicle extraction.
      if (h.receipt===0) {
        if (h.hold || h.elapsed<HORDE.duration || s.zone!==world.extraction.zone ||
            distance(actor(s),world.extraction)>=HORDE.extractRadius) return null;
      } else if (h.hold!==HORDE.holdDuration) return null;
    } else if (h.hold===HORDE.holdDuration) return null;
  } else if (Object.hasOwn(s,"horde")) return null;
  if (s.trackerOn===undefined) s.trackerOn=false;
  if (typeof s.trackerOn!=="boolean" || (s.trackerOn && (s.seat!==-1 || world.survey || world.unarmed))) return null;
  // Access-policy provenance is assigned only after the complete world save has
  // passed its existing validation. A legacy continuation never becomes a new
  // post-gate run merely by being saved again.
  if (!Object.hasOwn(s,"accessVersion")) s.accessVersion=LEGACY_WORLD_ACCESS_VERSION;
  else if (s.accessVersion!==LEGACY_WORLD_ACCESS_VERSION && s.accessVersion!==WORLD_ACCESS_VERSION) return null;
  if(!restoreSquad(world,s,legacy)||!restoreCivilians(world,s,pre137)||!restoreSpecialists(world,s,pre138)||
     !validCareer(world,s)||!restoreMorale(world,s,pre139)||!restoreRecovery(world,s,pre139)||!restoreIncident(world,s,pre139)||
     !validRelief(s)||!restoreDefense(world,s,pre138)||!restorePack(world,s,pre138)||!restoreBase(world,s,pre138))return null;
  if(!restoreDriver(world,s,pre140)||!restoreGrid(world,s,pre140)||!restoreStretcher(world,s,pre140)||
     !validFrontier(s,gridReserves(s)))return null;
  if(!restoreWorks(world,s,pre141)||!restoreColony(world,s,pre141)||!restoreMedevac(world,s,pre141)||
     !restoreConvoy(world,s,pre141)||!validTrailer(world,s)||
     !restoreDropshipTransfer(s,(t,skipSweep)=>dropshipTransferSaveIssue(world,s,t,skipSweep)))return null;
  bindDropshipRampTransfer(s);
  s.responseVersion=141;
  s.frontierVersion=140;
  s.reliefVersion=139;
  s.commandVersion=138;
  s.fieldVersion=FIELD_VERSION;
  s.soloVersion=SOLO_VERSION;
  s.shots=[]; s.impacts=[]; delete s.tracers; s.player.moving=false;
  return s;
}

export function encodeWorld(s) {
  return JSON.stringify({...s,shots:[],impacts:[],tracers:undefined});
}

export function vehicleNear(s) {
  return s.vehicles.map((v,i)=>({v,i,d:boardingDistance(v,s.player)}))
    .filter(({v,d})=>v.zone===s.zone && Number.isFinite(d))
    .sort((a,b)=>a.d-b.d || distance(s.player,a.v)-distance(s.player,b.v))[0];
}

function groundBlocked(zone,s,v,walking=false){
  // Keep the carried crate clear even if the operator has parked the loader
  // to board another vehicle. Ground crates never obstruct a walking route.
  const load=v.kind==="loader"?null:heldCrate(s)??worksLoad(s);
  const test=(x,y,r)=>blocked(zone,x,y,r)||freightBlocked(s,zone,x,y,r)||
    (walking&&(incidentBlocked(s,zone,x,y,r)||gridBlocked(s,zone,x,y,r)))||
    !!(load && Math.hypot(load.x-x,load.y-y)<r+LOADER_LOAD.radius);
  if(s.freight)test.obstacles=freightObstacles(s,zone);
  if(load)test.cargo=load;
  return test;
}

export function boardOrLeave(world,s) {
  if (s.result!=="playing" || hordeChoosing(s)) return "";
  if(s.dropshipTransfer)return cancelWorldDropshipTransfer(world,s);
  if(stretcherActive(s))return medevacAction(world,s,s.seat<0?"load":"unload");
  return transferVehicle(world,s);
}

export function cancelWorldDropshipTransfer(world,s){
  const t=s.dropshipTransfer;
  if(!t)return '';
  if(t.enter&&t.kind!=='freight'){
    const zone=getZone(world,s.zone),v=s.vehicles[t.vehicle],anchor={...v,...t.origin};
    const solid=(p,standing=false)=>p.x<RADIUS||p.y<RADIUS||p.x>zone.w-RADIUS||p.y>zone.h-RADIUS||
      blocked(zone,p.x,p.y,RADIUS)||freightBlocked(s,zone,p.x,p.y,RADIUS)||incidentBlocked(s,zone,p.x,p.y,RADIUS)||gridBlocked(s,zone,p.x,p.y,RADIUS)||
      s.vehicles.some(other=>(standing||other!==v)&&other.zone===s.zone&&!other.airborne&&vehicleDistance(other,p.x,p.y)<RADIUS);
    const progress=transferProgress(t),count=Math.max(1,Math.ceil((progress*18+18)/.12));
    let previous=dropshipAccessPose(anchor,t.ground,progress,true),fallback=null,reached=true;
    for(let i=1;i<=count;i++){
      const p=dropshipAccessPose(anchor,t.ground,progress*(1-i/count),true),length=distance(previous,p),steps=Math.max(1,Math.ceil(length/.12));
      let clear=true;
      for(let j=1;j<=steps;j++)if(solid({x:previous.x+(p.x-previous.x)*j/steps,y:previous.y+(p.y-previous.y)*j/steps})){clear=false;break}
      if(!clear){reached=false;break}
      if(!solid(p,true)&&!fallback)fallback=p;
      previous=p;
    }
    const at=reached&&!solid(t.player,true)?t.player:fallback;
    if(!at){t.aborting=true;return 'Repli du Cheyenne bloqué · Dégagez la rampe pour revenir à pied.'}
    Object.assign(s.player,{x:at.x,y:at.y,moving:false});
    // Keep an undelivered litter with its original patient and handles. Its
    // separate swept path is validated again before another loading attempt.
    const answer=cancelDropshipTransfer(s);
    return answer+(reached?'':' · Repli à pied sur le sol libre le plus proche.');
  }
  return cancelDropshipTransfer(s);
}
export function dropshipTransferIssue(world,s,t=s.dropshipTransfer,skipSweep=false){
  if(!t)return '';
  const zone=getZone(world,s.zone);
  return transferIssue(s,t,(x,y,r)=>x<r||y<r||x>zone.w-r||y>zone.h-r||blocked(zone,x,y,r)||
    freightBlocked(s,zone,x,y,r)||incidentBlocked(s,zone,x,y,r)||gridBlocked(s,zone,x,y,r),s.vehicles,!skipSweep);
}
function planDropshipRiders(world,s,v,enter,ground){
  const plan=structuredClone(s);delete plan.dropshipTransfer;
  plan.seat=enter?s.vehicles.indexOf(v):-1;
  Object.assign(plan.player,enter?{x:v.x,y:v.y}:ground);
  squadVehicle(world,plan);civilianVehicle(world,plan);
  const riders=[];
  for(const [group,original,planned] of [['squad',s.squad?.members,plan.squad?.members],['civilian',s.civilians,plan.civilians]]){
    for(const person of original??[]){
      const target=planned.find(p=>p.id===person.id);
      if(target.aboard!==person.aboard){const at=enter?person:target;riders.push({group,id:person.id,x:at.x,y:at.y,heading:at.heading})}
    }
  }
  return riders;
}
function dropshipTransferSaveIssue(world,s,t,skipSweep){
  const issue=dropshipTransferIssue(world,s,t,skipSweep);if(issue)return issue;
  const v=s.vehicles[t.vehicle],same=(a,b)=>a&&b&&distance(a,b)<1e-6;
  if(t.kind==='freight'){
    const loader=s.vehicles[t.loader];
    const ground=t.enter?s.freight.crates.concat(s.freight.blockers).find(c=>c.id===t.crate):
      {x:loader.x+Math.cos(loader.heading)*LOADER_LOAD.offset,y:loader.y+Math.sin(loader.heading)*LOADER_LOAD.offset};
    return same(ground,t.ground)?'':'Position de fret incohérente.';
  }
  if(!t.enter){
    const exit=findExit(v,getZone(world,s.zone),groundBlocked(getZone(world,s.zone),s,v,true),s.vehicles);
    if(!same(exit,t.ground))return 'Sortie du Cheyenne incohérente.';
    if(t.kind==='medical'){
      const plan=medevacExitPlan(world,s,exit);
      if(!same(plan,t.litter)||plan.heading!==t.litter.heading)return 'Dépose médicale incohérente.';
    }
  }
  if(!t.aborting){
    const riders=planDropshipRiders(world,s,v,t.enter,t.ground);
    if(!t.enter&&riders.length!==t.riders.length||t.riders.some(saved=>!riders.some(r=>['group','id','x','y'].every(k=>r[k]===saved[k]))))return 'Passagers du Cheyenne incohérents.';
  }
  return '';
}
function startDropshipBoarding(world,s,v,enter,ground,payload){
  const riders=planDropshipRiders(world,s,v,enter,ground);
  const t=newDropshipTransfer(s,v,{enter,ground,riders,...payload});
  setDropshipRamp(v,true,s.time);
  const issue=dropshipTransferIssue(world,s,t);if(issue)return issue;
  s.dropshipTransfer=t;stowTracker(s);interruptWorks(s);
  signalField(s,'door',v.x,v.y);
  return enter?'Embarquement du Cheyenne · Approche puis chargement · V/E pour annuler.':'Débarquement du Cheyenne · V/E pour annuler.';
}
function transferPassengers(world,s,reserved){
  const members=s.squad?.members,civilians=s.civilians;
  try{
    if(reserved){
      if(members)s.squad.members=members.filter(m=>reserved.some(r=>r.group==='squad'&&r.id===m.id));
      if(civilians)s.civilians=civilians.filter(c=>reserved.some(r=>r.group==='civilian'&&r.id===c.id));
    }
    squadVehicle(world,s);civilianVehicle(world,s);
  }finally{
    if(members)s.squad.members=members;
    if(civilians)s.civilians=civilians;
  }
}
export function transferVehicle(world,s,acceptExit=null,immediate=false,payload=null){
  if(s.result!=="playing"||hordeChoosing(s))return "";
  if(s.dropshipTransfer&&!immediate)return cancelWorldDropshipTransfer(world,s);
  if(s.trailer)return "Dételer l’APC dans les secours avant de descendre.";
  const v=activeVehicle(s), zone=getZone(world,s.zone);
  if (v) {
    const emergency=v.kind==="dropship"&&!!dropshipRampClearance(world,s,v);
    const exit=findExit(v,zone,groundBlocked(zone,s,v,true),s.vehicles);
    if (!exit) return v.airborne?"Posez le dropship avant de descendre.":"Immobilisez le véhicule près d’un espace dégagé.";
    if(acceptExit&&!acceptExit(exit))return "Espace insuffisant pour déposer la civière. Déplacez le véhicule.";
    if(v.kind==="dropship"&&!emergency&&!immediate)return startDropshipBoarding(world,s,v,false,{...exit,heading:v.heading},payload);
    // A blocked cargo ramp must not trap a grounded pilot at zero fuel. Keep
    // the existing validated manual exit as an emergency route; no ramp or
    // passenger animation is invented for that separate escape.
    if(v.kind==="dropship")setDropshipRamp(v,!emergency,s.time);
    interruptWorks(s);
    Object.assign(s.player,exit,{moving:false,heading:v.heading,travelHeading:v.heading});
    s.seat=-1;v.flash=0;
    if(s.driver)driverLeave(s);
    if(s.recovery)s.recovery.tow=null;
    if(s.relief)s.relief.elapsed=0;
    transferPassengers(world,s,payload?.reservedRiders);
    signalField(s,"door",v.x,v.y);
    return emergency?"Sortie de secours · À pied.":"À pied.";
  }
  const near=vehicleNear(s);
  if (!near) return "Approchez-vous d’un véhicule.";
  if(near.v.kind==="dropship"){
    const issue=dropshipRampClearance(world,s,near.v);if(issue)return issue;
  }
  if(!clearSight(zone,s.player,near.v))return "Approchez-vous d’un véhicule.";
  if(near.v.kind==="dropship"&&!immediate)return startDropshipBoarding(world,s,near.v,true,s.player,payload);
  if(near.v.kind==="dropship")setDropshipRamp(near.v,true,s.time);
  interruptWorks(s);
  s.seat=near.i;
  if (world.horde) s.horde.hold=0;
  stowTracker(s);
  Object.assign(s.player,{x:near.v.x,y:near.v.y,moving:false});
  transferPassengers(world,s,payload?.reservedRiders);
  signalField(s,"door",near.v.x,near.v.y);
  return VEHICLE_TYPES[near.v.kind].label;
}

export function flight(world,s) {
  if(s.dropshipTransfer)return cancelWorldDropshipTransfer(world,s);
  const v=activeVehicle(s);
  if (s.result!=="playing" || hordeChoosing(s) || v?.kind!=="dropship") return "";
  if(s.recovery?.tow)return "Libérez d’abord le treuil.";
  if(!v.airborne&&v.maintenance?.fuel===0)return "Ravitaillez le Cheyenne à pied avant le décollage.";
  const zone=getZone(world,s.zone);
  if (!toggleFlight(v,zone,groundBlocked(zone,s,v),s.vehicles)) return "Ralentissez au-dessus d’une aire dégagée.";
  if(v.airborne)setDropshipRamp(v,false,s.time);
  if(s.medevac)s.medevac.elapsed=0;
  if(s.relief)s.relief.elapsed=0;
  signalField(s,v.airborne?"jetLift":"jetSettle",v.x,v.y);
  return v.airborne?"En vol.":"Dropship posé.";
}

export function dropshipRampClearance(world,s,v,ignore=null){
  const zone=getZone(world,v.zone);
  const solid=(x,y,r)=>blocked(zone,x,y,r)||freightBlocked(s,zone,x,y,r)||incidentBlocked(s,zone,x,y,r)||gridBlocked(s,zone,x,y,r);
  return dropshipRampIssue(v,zone,solid,s.vehicles,ignore);
}
function toggleDropshipRamp(world,s,v){
  if(v.rampOpen){setDropshipRamp(v,false,s.time);signalField(s,"door",v.x,v.y);return "Rampe du Cheyenne refermée."}
  const issue=dropshipRampClearance(world,s,v);if(issue)return issue;
  setDropshipRamp(v,true,s.time);signalField(s,"door",v.x,v.y);return "Rampe du Cheyenne ouverte · Accès à la soute.";
}

export function nearbyAction(world,s) {
  const zone=getZone(world,s.zone), pos=actor(s);
  if(s.result!=="playing" || hordeChoosing(s))return;
  if(s.dropshipTransfer)return {type:'dropshipTransfer',zone:s.zone,x:pos.x,y:pos.y,d:0,
    label:'Annuler le transfert du Cheyenne · '+Math.round(100*s.dropshipTransfer.elapsed/s.dropshipTransfer.duration)+' %'};
  if(s.trailer)return nearbyTrailer(s);
  const evac=s.medevac&&nearbyMedevac(world,s);
  if(evac)return evac;
  if(activeVehicle(s)?.kind==="loader")return nearbyWorks(world,s)??nearbyRecovery(world,s)??freightAction(world,s);
  const choices=[];
  if(s.seat<0){
    const ramp=nearbyDropshipRamp(s);if(ramp)choices.push(ramp);
    const care=s.stretcher&&nearbyStretcher(world,s);
    if(care)choices.push(care);
    const cell=s.grid&&nearbyGrid(world,s);
    if(cell)choices.push(cell);
    const bay=s.works&&nearbyWorks(world,s);
    if(bay)choices.push(bay);
    const building=s.colony&&nearbyColony(world,s);
    if(building)choices.push(building);
  }
  if(activeVehicle(s)?.kind==="dropship")return nearbyDropshipRamp(s);
  if(s.frontier&&s.seat<0){
    const radio=nearbyFrontier(s);
    if(radio)choices.push(radio);
  }
  if(s.incident&&s.seat<0){
    const event=nearbyIncident(world,s);
    if(event)choices.push(event);
  }
  const civilian=nearbyCivilian(world,s);
  if(civilian)choices.push(civilian);
  if (world.horde) {
    if (!s.horde.hold && onHordePad(world,s)) return {...world.extraction,type:"hordeExtract",
      d:distance(pos,world.extraction),label:"Appeler le dropship · tenir 30 s"};
    const chest=nearbyChest(s,c=>clearSight(zone,pos,c));
    if (chest) choices.push({...chest,type:"hordeChest",label:"Ouvrir le coffre d’élite"});
  }
  for (const [i] of (world.horde ? [] : world.objectives).entries()) {
    if(s.career&&(s.career.stage!==2||i!==world.operations.objective))continue;
    if ((world.survey || world.id==="auriga" || world.orderedObjectives) && i!==s.checked.length) continue;
    if (s.checked.includes(i) || (world.operations?.objective===i && s.operations.phase==="transferring")) continue;
    const o=objectivePoint(world,s,i);
    if (o.zone===s.zone) choices.push({type:"objective",i,...o});
  }
  if (!world.horde && (s.career?careerReady(s):s.checked.length===world.objectives.length) && world.extraction.zone===s.zone) {
    const wait=world.id==="renaissance" ? liftWait(s) : 0;
    choices.push(wait ? {...world.extraction,type:"locked",label:"Cabine en approche · "+Math.ceil(wait)+" s"} :
      {type:"extract",...world.extraction,...(s.career?{label:extractionLabel(world,s)}:{})});
  }
  for (const portal of zone.portals) {
    if(s.defense&&doorSealed(s,zone,portal)){
      choices.push({...portal,type:"unseal",label:"Décondamner le passage"});
      continue;
    }
    if(s.colony&&colonyDoorClosed(s,zone,portal))continue;
    const locked=portal.requires!==undefined && !s.checked.includes(portal.requires);
    choices.push(locked ? {...portal,type:"locked",label:"Passage verrouillé · "+world.objectives[portal.requires].label} : {type:"portal",...portal});
  }
  return choices.map(a=>({...a,d:distance(pos,a)})).filter(a=>a.d<=2.8 && clearSight(zone,pos,a))
    .sort((a,b)=>a.d-b.d || Number(a.type==="hordeChest")-Number(b.type==="hordeChest"))[0]
    ?? freightAction(world,s) ?? nearbySquad(world,s) ?? undefined;
}

export function interact(world,s) {
  if (s.result!=="playing" || hordeChoosing(s)) return "";
  const action=nearbyAction(world,s);
  if(action?.type==="dropshipTransfer")return cancelWorldDropshipTransfer(world,s);
  if(s.trailer)return trailerAction(world,s,action?.id);
  if(action?.type==="medevac")return medevacAction(world,s,action.id);
  if(action?.type==="dropshipRamp")return toggleDropshipRamp(world,s,action.vehicle);
  if(action?.type==="works")return worksAction(world,s,action.id);
  if(action?.type==="colony")return colonyAction(world,s,action.id);
  if(action?.type==="stretcher")return stretcherAction(world,s,action.id,action.memberId);
  if(action?.type==="grid")return gridAction(world,s,action.id);
  if(stretcherActive(s)&&["portal","extract","hordeExtract"].includes(action?.type)&&
     !(action.type==="portal"&&wardActive(s)))return "Terminez ou interrompez le portage.";
  if(action?.type==="frontier")return frontierAction(s);
  if(action?.type==="recovery")return recoveryAction(world,s,action.id);
  if(action?.type==="incident")return interactIncident(world,s);
  if(activeVehicle(s)?.kind==="loader"||action?.type==="supply")return useFreight(world,s);
  if (activeVehicle(s)) return "Descendez du véhicule pour interagir.";
  if (!action) return "Rejoignez un accès ou un objectif signalé sur la carte.";
  if(action.type==="civilian")return interactCivilian(world,s);
  if(action.type==="recruit" || action.type==="rescue")return commandSquad(world,s,action.type);
  if (action.type==="locked") return action.label;
  if (action.type==="unseal") return defenseAction(world,s,"open");
  if (action.type==="hordeExtract") {
    // Reserve zero for inactive. No simulation step is credited by the input itself.
    s.horde.hold=Number.EPSILON;
    signalField(s,"alarm",s.player.x,s.player.y);
    return "Signal envoyé. Restez dans le cercle pendant 30 s.";
  }
  if (action.type==="hordeChest") {
    if (!openChest(s,c=>clearSight(getZone(world,s.zone),s.player,c))) return "PV au maximum. Le coffre reste disponible.";
    signalField(s,"radio",action.x,action.y);
    return "Coffre d’élite récupéré. Choisissez une amélioration.";
  }
  if (action.type==="portal") {
    const dest=getZone(world,action.to);
    if (!dest || blocked(dest,action.exitX,action.exitY)||freightBlocked(s,dest,action.exitX,action.exitY,RADIUS)) return "Passage impraticable.";
    const exit=wardActive(s)?crossWardGate(world,s,action):{x:action.exitX,y:action.exitY};
    if(typeof exit==="string")return exit;
    s.zone=dest.id;
    if(world.horde) s.horde.hold=0;
    Object.assign(s.player,{...exit,moving:false});
    if (!s.visited.includes(s.zone)) s.visited.push(s.zone);
    s.shots=[]; s.impacts=[];
    signalField(s,"door",s.player.x,s.player.y);
    return dest.name;
  }
  if (action.type==="objective") {
    if (action.i===world.operations?.objective) {
      if (s.operations.phase==="idle") {
        s.operations.phase="powered";
        signalField(s,"power",action.x,action.y);
        return "Courant rétabli. Rejoignez la console d’Opérations.";
      }
      s.operations.phase="transferring";
      signalField(s,"alarm",action.x,action.y);
      return "Transfert lancé. Restez à portée de la console.";
    }
    s.checked.push(action.i);
    if (world.id==="renaissance") {
      if (action.i===0) {
        signalField(s,"alarm",action.x,action.y);
        return "Cryocarburant récupéré. Les cadres dégèlent. Rejoignez le sas !";
      }
      if (action.i===1) {
        s.thermalSetAt=s.time;
        signalField(s,"power",action.x,action.y);
        return "Andy a réglé la température. Avancez sans bruit entre les facehuggers.";
      }
      if (action.i===2) {
        s.liftCalledAt=s.time;
        signalField(s,"power",action.x,action.y);
        return "Rappel confirmé. Embarquez à l’allumage du voyant vert.";
      }
    }
    if (world.survey && s.checked.length===world.objectives.length) {
      s.survey.stormAt=s.time;
      signalField(s,"alarm",action.x,action.y);
      return "Relevé archivé. Front de silice en approche. Repliez-vous vers le sas.";
    }
    signalField(s,"radio",action.x,action.y);
    return action.label+" ✓";
  }
  if (world.horde) return "";
  s.result="complete";
  signalField(s,"extract",s.player.x,s.player.y);
  return "Extraction réussie.";
}

export function routePortal(world,from,to) {
  if (from===to) return null;
  const queue=[[from,null]],seen=new Set([from]);
  for (let i=0;i<queue.length;i++) {
    const [id,first]=queue[i];
    for (const p of getZone(world,id).portals) {
      if (p.to===to) return first || p;
      if (!seen.has(p.to)) { seen.add(p.to); queue.push([p.to,first||p]); }
    }
  }
  return null;
}

export function nextGoal(world,s) {
  if(s.career)return careerGoal(world,s)??objectivePoint(world,s,world.operations.objective);
  if (world.horde) return world.extraction;
  const i=world.objectives.findIndex((o,i)=>!s.checked.includes(i));
  return i===-1 ? world.extraction : objectivePoint(world,s,i);
}

export function objectivePoint(world,s,i) {
  const o=world.objectives[i];
  if (world.operations?.objective!==i) return o;
  if (s.operations.phase==="idle") return world.operations.breaker;
  if (s.operations.phase==="transferring") return {...o,label:"Protéger la liaison d’Opérations"};
  return o;
}

export function operationsLinked(world,s) {
  if (!world.operations || s.operations?.phase!=="transferring") return false;
  const op=world.operations, target=world.objectives[op.objective];
  return s.zone===target.zone && !activeVehicle(s) && distance(s.player,target)<=op.range &&
    clearSight(getZone(world,s.zone),s.player,target);
}

function advanceHadleyWarrior(zone,s,enemy,d,dt) {
  const p=actor(s);
  const m=enemy.motion ??= initialWarriorMotion(enemy,p);
  if (m.phase!=="prowl") {
    m.remaining=Math.max(0,m.remaining-dt*TICK);
    if (m.remaining>0) return;
    if (m.phase==="recover") {
      m.phase="prowl";
      return;
    }
    const projection=(p.x-enemy.x)*Math.cos(m.heading)+(p.y-enemy.y)*Math.sin(m.heading);
    if (d<=WARRIOR.reach*WARRIOR_METRES_PER_PIXEL && projection>=d*Math.cos(WARRIOR.halfAngle)-1e-8 &&
        !s.hurt && clearSight(zone,enemy,p) && !defenseShields(s,zone,enemy,p)) {
      s.hp=Math.max(0,s.hp-9);s.hurt=.9;
      if (!s.hp) s.result="lost";
    }
    m.phase="recover";m.remaining=WARRIOR.recoverTicks;
    return;
  }
  const target=packTarget(zone,s,enemy,d);
  if(!target)return;
  const close=d<=WARRIOR.triggerDistance*WARRIOR_METRES_PER_PIXEL&&clearSight(zone,enemy,p)&&!defenseShields(s,zone,enemy,p);
  const facing=close?p:target;
  enemy.heading=Math.atan2(facing.y-enemy.y,facing.x-enemy.x);
  m.heading=enemy.heading;
  m.facing=warriorDirection(m.heading);
  if (close) {
    m.phase="windup";m.remaining=WARRIOR.windupTicks;
    signalField(s,"warrior",enemy.x,enemy.y);
    return;
  }
  const x=enemy.x,y=enemy.y;
  slide(zone,enemy,Math.cos(m.heading)*2.1*dt,Math.sin(m.heading)*2.1*dt,.32,s);
  const travel=Math.hypot(enemy.x-x,enemy.y-y);
  enemy.moving=travel>0.0001;
  m.stride=(m.stride+travel/WARRIOR_METRES_PER_PIXEL)%WARRIOR.strideLength;
}

function advanceOperations(world,s,dt) {
  if (!operationsLinked(world,s)) return;
  const {vents,duration,objective}=world.operations;
  const before=s.operations.elapsed;
  s.operations.elapsed=Math.min(duration,before+dt);
  for (const [i,vent] of vents.entries()) {
    if (before<vent.at && s.operations.elapsed>=vent.at) {
      s.enemies[s.enemies.length-vents.length+i].hp=45;
      signalField(s,"vent",vent.x,vent.y);
    }
  }
  if (s.operations.elapsed===duration) {
    s.operations.phase="complete";
    const terminal=world.objectives[objective];
    signalField(s,"radio",terminal.x,terminal.y);
    s.checked.push(objective);
  }
}

function advanceShots(s,zone,dt) {
  if(!s.shots.length){
    if(s.impacts.length)s.impacts=s.impacts.filter(f=>(f.life-=dt)>0);
    return;
  }
  const enemies=[...worldContacts(s)].filter(({enemy:e})=>e.zone===zone.id && e.hp>0);
  for (const shot of s.shots) {
    const end={x:shot.x+shot.vx*dt,y:shot.y+shot.vy*dt};
    shot.life-=dt;
    if (!clearSight(zone,shot,end) || blocked(zone,end.x,end.y,0.02)) {
      signalField(s,"metal",shot.x,shot.y,Math.atan2(shot.vy,shot.vx));shot.life=0;continue;
    }
    const dx=end.x-shot.x,dy=end.y-shot.y,length=dx*dx+dy*dy;
    let hit=null,first=2;
    for (const contact of enemies) {
      const e=contact.enemy;
      if(e.hp<=0)continue;
      const t=clamp(((e.x-shot.x)*dx+(e.y-shot.y)*dy)/(length||1),0,1);
      if(t<first && Math.hypot(e.x-shot.x-dx*t,e.y-shot.y-dy*t)<0.9){hit=contact;first=t;}
    }
    if(hit){
      const e=hit.enemy;
      signalField(s,"acid",e.x,e.y,Math.atan2(shot.vy,shot.vx));
      damageWorldContact(s,hit,shot.damage,{from:{x:e.x-shot.vx,y:e.y-shot.vy},weapon:s.seat<0?"weapon_m41a":"weapon_apc_support"});
      s.impacts.push({x:e.x,y:e.y,life:.24});shot.life=0;
    }
    Object.assign(shot,end);
  }
  s.shots=s.shots.filter(b=>b.life>0);
  s.impacts=s.impacts.filter(f=>(f.life-=dt)>0);
}

export function stepWorld(world,s,input,dt) {
  if (s.result!=="playing" || !Number.isFinite(dt) || dt<=0) return;
  // Expédition de survie : le monde attend le choix d'une carte de niveau.
  if (hordeChoosing(s)) return;
  dt=Math.min(dt,.05);
  if(s.dropshipTransfer){
    const t=s.dropshipTransfer;
    if(t.aborting||input.x||input.y||input.forward||input.turn||input.fire||input.brake||dropshipTransferIssue(world,s,t))cancelWorldDropshipTransfer(world,s);
    else t.elapsed=Math.min(t.duration,t.elapsed+dt);
  }
  if(s.dropshipTransfer?.aborting)input={};
  const zone=getZone(world,s.zone), v=activeVehicle(s), p=s.player;
  const awaitingCabin=world.id==="renaissance" && liftWait(s)>0;
  s.time+=dt;s.tick++;s.cooldown=Math.max(0,s.cooldown-dt);s.hurt=Math.max(0,s.hurt-dt);
  if(awaitingCabin && !liftWait(s) && s.zone===world.extraction.zone)
    signalField(s,"door",world.extraction.x,world.extraction.y);
  const contacts=s.pack?.enemies.length?s.enemies.concat(s.pack.enemies):s.enemies;
  const nearby=contacts.filter(e=>e.zone===zone.id && e.hp>0 && distance(e,actor(s))<65);
  if (v) {
    if(s.convoy)input=convoyInput(world,s,input,dt);
    if(s.driver)input=driverInput(world,s,input,dt);
    if(s.works?.phase==="secure"&&(input.turn||input.forward&&!input.brake))interruptWorks(s);
    const load=v.kind==="loader" && heldCrate(s);
    const stride=v.stride, speed=Math.abs(v.speed),fuelBefore=v.maintenance.fuel;
    const drive={forward:input.forward||0,turn:input.turn||0,fire:!!input.fire,
      brake:!!input.brake,loaded:!!load||v.kind==="loader"&&!!worksLoad(s),...recoveryDrive(s)};
    const ground=groundBlocked(zone,s,v);
    const bullet=s.trailer?stepTrailer(s,drive,dt,zone,ground):stepVehicle(v,drive,dt,zone,ground,s.vehicles);
    pilotEconomy(s,v,fuelBefore);
    carryFreight(v,load||stowedFreight(s,v));
    if(v.kind==="loader" && Math.floor(stride/Math.PI)!==Math.floor(v.stride/Math.PI))
      signalField(s,"loaderStep",v.x,v.y);
    if(v.kind==="apc" && input.brake && speed>.65 && Math.abs(v.speed)<=.65)
      signalField(s,"wheelBrake",v.x,v.y);
    p.x=v.x;p.y=v.y;
    if (bullet) {s.shots.push(bullet);s.shotAt=s.time;signalField(s,"cannon",bullet.x,bullet.y,v.heading);}
  } else {
    if (s.trackerOn && input.fire) stowTracker(s);
    const dx=input.x||0,dy=input.y||0,len=Math.max(1,Math.hypot(dx,dy));
    // BL-COH-05 (v1.23): « Pas feutrés » is a one-sector modifier (zone.quietSector), never a whole-mode rule.
    const quiet=!!zone.quietSector && !!input.quiet;
    const oldX=p.x,oldY=p.y,speed=Math.min(stretcherSpeed(s),quiet?1.9:zone.airWells?(input.sprint?3.8:3.05):input.sprint?7:4.5);
    slide(zone,p,dx/len*speed*dt,dy/len*speed*dt,RADIUS,s);
    const travel=Math.hypot(p.x-oldX,p.y-oldY);
    p.moving=travel>0.0001;
    if(zone.airWells && p.moving) {
      const air=hasAir(zone,p);
      if(air!==hasAir(zone,{x:oldX,y:oldY}))signalField(s,air?"aurigaAir":"aurigaDive",p.x,p.y);
    }
    if(p.moving){p.travelHeading=Math.atan2(p.y-oldY,p.x-oldX);p.stride=(p.stride+travel*22)%40;p.heading=p.travelHeading;}
    if (!quiet && !zone.airWells && p.moving && p.stride < travel*22) signalField(s,zone.exterior?"gravel":"step",p.x,p.y);
    if (Number.isFinite(input.aim)) p.heading=input.aim;
    else if(input.fire) {
      let target=null,range=42;
      for(const e of nearby){const d=distance(p,e);if(d<range && clearSight(zone,p,e)){target=e;range=d;}}
      if(target)p.heading=Math.atan2(target.y-p.y,target.x-p.x);
    }
    if(world.survey && input.fire && !s.cooldown){
      s.cooldown=2.8;s.survey.scannedAt=s.time;
      s.survey.origin={x:p.x,y:p.y,zone:s.zone,heading:p.heading};
      signalField(s,"probe",p.x,p.y);
    } else if(!world.horde && !world.unarmed && !world.survey && input.fire && !s.cooldown){
      const a=p.heading;s.cooldown=.15;s.shotAt=s.time;
      signalField(s,"pulse",p.x,p.y,a);
      s.shots.push({x:p.x,y:p.y,vx:Math.cos(a)*65,vy:Math.sin(a)*65,life:.72,damage:15});
    }
  }
  if(world.id==="auriga") breathe(zone,s,dt);
  if(world.survey && stormConditions(world,s)==="exposed" && !s.hurt){
    s.hp=Math.max(0,s.hp-4);s.hurt=1.5;
    if(!s.hp)s.result="lost";
  }
  const restoreTransferPositions=placeDropshipTransferActors(s);
  try{
  if(s.pack && s.result==="playing")stepPack(world,s,input,dt);
  if(s.squad && s.result==="playing")stepSquad(world,s,dt);
  if(s.stretcher&&s.result==="playing")stepStretcher(world,s,dt);
  if(s.medevac&&s.result==="playing")stepMedevac(world,s,dt);
  if(s.works&&s.result==="playing")stepWorks(world,s,dt);
  if(s.civilians && s.result==="playing")stepCivilians(world,s,dt);
  advanceShots(s,zone,dt);
  for(const e of nearby){
    if(e.hp<=0)continue;
    const pos=actor(s), d=distance(e,pos);
    e.moving=false;
    if (e.kind==="romulus_hugger") {
      advanceRomulusHugger(zone,s,e,dt,(x,y,r)=>blocked(zone,x,y,r),(a,b)=>clearSight(zone,a,b),!!zone.quietSector && !!input.quiet);
      continue;
    }
    if (e.kind==="swimmer" && zone.airWells) {
      advanceSwimmer(zone,s,e,dt,(x,y,r)=>blocked(zone,x,y,r),(a,b)=>clearSight(zone,a,b));
      continue;
    }
    if ((world.site??world.id)==="hadley" && e.kind==="warrior" && !v) {
      advanceHadleyWarrior(zone,s,e,d,dt);
      continue;
    }
    if (v && e.motion) {e.motion.phase="prowl";e.motion.remaining=0;}
    if(d<45 && !v?.airborne && clearSight(zone,e,pos)){
      e.heading=Math.atan2(pos.y-e.y,pos.x-e.x);
      if(d>1){
        const k=(e.kind==="hugger"?3:2.1)*dt,oldX=e.x,oldY=e.y;
        slide(zone,e,Math.cos(e.heading)*k,Math.sin(e.heading)*k,.32,s);
        e.moving=Math.hypot(e.x-oldX,e.y-oldY)>.0001;
      }
      if(d<(v?2.8:1.2) && !s.hurt && !defenseShields(s,zone,e,pos)){
        if(v)damageVehicle(v,e,3,s);
        s.hp=Math.max(0,s.hp-(v?3:9));s.hurt=.9;if(!s.hp)s.result="lost";
      }
    }
  }
  if (world.horde && s.result==="playing") {
    const occupied=s.freight?(z,x,y,r=RADIUS)=>blocked(z,x,y,r)||freightBlocked(s,z,x,y,r):blocked;
    s.tracers=stepHorde(world,s,dt,{blocked:occupied,clearSight});
  }
  if(s.defense&&s.result==="playing")stepDefense(world,s,dt);
  if(s.incident&&s.result==="playing")stepIncident(world,s,dt);
  if(s.grid&&s.result==="playing")stepGrid(world,s,dt);
  if(s.colony&&s.result==="playing")stepColony(world,s,dt);
  if(s.recovery&&s.result==="playing"&&!(s.dropshipTransfer&&!s.dropshipTransfer.enter&&s.recovery.tow))stepRecovery(world,s,dt);
  if(s.driver&&s.result==="playing")stepDriver(world,s,dt);
  if(s.frontier&&s.result==="playing")stepFrontier(world,s,dt,warnFrontier);
  if(s.convoy&&s.result==="playing")stepConvoyRoute(world,s,dt);
  if(s.relief&&!s.medevac?.carrier&&s.result==="playing")stepConvoy(s,dt);
  if(s.result==="lost"&&s.dropshipTransfer)cancelDropshipTransfer(s);
  if(world.horde&&s.result==="lost")s.horde.hold=0;
  if(s.base&&s.result==="playing")stepBase(world,s);
  if (s.result==="playing") advanceOperations(world,s,dt);
  if (s.result==="playing") advanceTracker(s,dt);
  }finally{restoreTransferPositions()}
  const medical=s.dropshipTransfer?.kind==='medical'&&s.dropshipTransfer.enter;
  if(medical){
    const b=s.stretcher,crew=b.carriers.map(id=>s.squad.members.find(m=>m.id===id));
    if(s.hurt>0||crew.some(m=>m.hurt>0))b.stability=Math.max(0,b.stability-18*dt);
    if(b.stability<=20||crew.some(m=>m.hp<=0))s.dropshipTransfer.aborting=true;
    if(crew.some(m=>m.hp<=0))releaseCarriers(s,b);
  }
  if(s.dropshipTransfer&&(s.dropshipTransfer.aborting||dropshipTransferIssue(world,s,s.dropshipTransfer,true)))cancelWorldDropshipTransfer(world,s);
  if(medical&&!s.dropshipTransfer&&s.stretcher.stability<=20){s.stretcher.phase='stabilize';s.stretcher.elapsed=0;}
  const completed=s.dropshipTransfer;
  if(completed?.aborting)completed.elapsed=Math.min(completed.elapsed,completed.duration-1e-8);
  else if(completed&&completed.elapsed>=completed.duration-1e-8&&s.result==='playing'&&s.hp>0){
    delete s.dropshipTransfer;
    if(completed.kind==='medical')medevacAction(world,s,completed.enter?'load':'unload',true,completed.riders);
    else if(completed.kind==='freight')useFreight(world,s,true);
    else transferVehicle(world,s,null,true,{reservedRiders:completed.riders});
  }
}
