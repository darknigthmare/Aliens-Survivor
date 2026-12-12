import {RUN_MISSIONS} from "./survival.mjs";

// ORI mechanical interpretation of bible 01 §11 / BL-COH-53: one uninterrupted
// four-second breach, independent of attacker count, with a final-second warning.
export const DOOR_PRESSURE=Object.freeze({ticks:240,warnAt:180,reach:16,tile:32,cols:64});
export const usesDoorPressure=missionId=>RUN_MISSIONS.has(missionId)&&missionId!=="mission_hunt_lv426";
export const newDoorPressure=defs=>Object.fromEntries(defs.map(d=>[d.id,0]));
export const validDoorPressure=(s,defs)=>s.doorPressure!==null&&typeof s.doorPressure==="object"&&!Array.isArray(s.doorPressure)&&
  Object.keys(s.doorPressure).length===defs.length&&defs.every(d=>Number.isSafeInteger(s.doorPressure[d.id])&&
    s.doorPressure[d.id]>=0&&s.doorPressure[d.id]<DOOR_PRESSURE.ticks&&(!s.doors[d.id]||s.doorPressure[d.id]===0));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const canBreach=(s,e)=>e.type==="warrior"&&!e.dead&&e.hp>0&&!(e.stunUntil>s.tick);

export function pressingDoor(s,e,defs,visible){
  if(!usesDoorPressure(s.missionId)||!canBreach(s,e))return null;
  const {tile,reach}=DOOR_PRESSURE;
  for(const d of defs){
    if(s.doors[d.id])continue;
    const left=d.x*tile,right=(d.x+d.w)*tile,top=d.y*tile,bottom=(d.y+d.h)*tile;
    const distance=Math.hypot(e.x-clamp(e.x,left,right),e.y-clamp(e.y,top,bottom));
    if(distance>e.r+reach)continue;
    // Test the near face, not the closed tile itself. Adjacent walls cannot transmit pressure.
    const face=d.h>d.w?{x:e.x<(left+right)/2?left-1:right+1,y:clamp(e.y,top+1,bottom-1)}:
      {x:clamp(e.x,left+1,right-1),y:e.y<(top+bottom)/2?top-1:bottom+1};
    if(visible(e,face))return d;
  }
  return null;
}

const NO_EVENTS=Object.freeze([]);
export function stepDoorPressure(s,defs,visible){
  if(!usesDoorPressure(s.missionId)||s.state!=="run"||s.paused)return NO_EVENTS;
  if(defs.every(d=>s.doors[d.id]))return NO_EVENTS;
  const pressed=new Set();
  for(const e of s.enemies){const d=pressingDoor(s,e,defs,visible);if(d)pressed.add(d.id);}
  let events=null;
  for(const d of defs){
    const ticks=!s.doors[d.id]&&pressed.has(d.id)?s.doorPressure[d.id]+1:0;
    s.doorPressure[d.id]=ticks;
    if(ticks===DOOR_PRESSURE.warnAt)(events??=[]).push({kind:"warning",door:d});
    if(ticks===DOOR_PRESSURE.ticks){
      s.doors[d.id]=true;s.doorPressure[d.id]=0;
      (events??=[]).push({kind:"opened",door:d});
    }
  }
  return events??NO_EVENTS;
}

export function doorPressureStatus(s,def){
  const ticks=s.doorPressure?.[def.id]??0;
  return {active:ticks>0,warning:ticks>=DOOR_PRESSURE.warnAt,
    progress:ticks/DOOR_PRESSURE.ticks,secondsRemaining:Math.ceil((DOOR_PRESSURE.ticks-ticks)/60)};
}

// Only disconnected Warriors need an alternate goal. They approach the near face
// through the real closed grid, breach it there, then resume the usual player field.
// Derived fields never enter saves and disappear when their run is collected.
const approachCache=new WeakMap();
export function doorApproachField(s,e,defs,buildField){
  if(!usesDoorPressure(s.missionId)||!canBreach(s,e))return null;
  const {cols,tile}=DOOR_PRESSURE,index=(x,y)=>y*cols+x;
  let cache=approachCache.get(s);
  if(!cache||cache.grid!==s.grid||cache.origin!==s.navOrigin){
    const open=s.grid.slice(),closed=defs.filter(d=>!s.doors[d.id]);
    for(const d of closed)for(let y=d.y;y<d.y+d.h;y++)for(let x=d.x;x<d.x+d.w;x++)open[index(x,y)]=1;
    const openNav=buildField(open,s.navOrigin),goals=[];
    for(const d of closed){
      const faces=[];
      if(d.h>d.w)for(let y=d.y;y<d.y+d.h;y++)faces.push([d.x-1,y],[d.x+d.w,y]);
      else for(let x=d.x;x<d.x+d.w;x++)faces.push([x,d.y-1],[x,d.y+d.h]);
      const cells=faces.map(([x,y])=>index(x,y)).filter(i=>s.grid[i]&&openNav[i]>=0);
      // The more distant face is the approach side of this door on an open path.
      const far=cells.filter(i=>s.nav[i]<0).sort((a,b)=>openNav[a]-openNav[b]);
      if(far.length)goals.push({nav:buildField(s.grid,far[0]),remaining:openNav[far[0]]});
    }
    cache={grid:s.grid,origin:s.navOrigin,goals};approachCache.set(s,cache);
  }
  const i=index(Math.floor(e.x/tile),Math.floor(e.y/tile));
  let best=null,score=Infinity;
  for(const goal of cache.goals)if(goal.nav[i]>=0&&goal.nav[i]+goal.remaining<score){best=goal.nav;score=goal.nav[i]+goal.remaining;}
  return best;
}
