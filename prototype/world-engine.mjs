import {VEHICLE_TYPES, makeVehicle, stepVehicle, findExit, toggleFlight} from "./world-vehicles.mjs";

const RADIUS = 0.43;
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
export const getZone = (world,id) => world.zones.find(zone=>zone.id===id);
export const activeVehicle = state => state.vehicles[state.seat] ?? null;
export const actor = state => activeVehicle(state) ?? state.player;

export function blocked(zone,x,y,r=RADIUS) {
  if (x-r<0 || y-r<0 || x+r>zone.w || y+r>zone.h) return true;
  return zone.walls.some(([left,top,w,h]) => {
    const dx=x-clamp(x,left,left+w), dy=y-clamp(y,top,top+h);
    return dx*dx+dy*dy < r*r;
  });
}

export function clearSight(zone,a,b) {
  // Intersect the segment against each solid rectangle. Thin interior partitions also block fire.
  return !zone.walls.some(([x,y,w,h])=>{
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

function slide(zone,body,dx,dy,radius) {
  if (!blocked(zone,body.x+dx,body.y,radius)) body.x+=dx;
  if (!blocked(zone,body.x,body.y+dy,radius)) body.y+=dy;
}

export function beginWorld(world) {
  const {x,y,zone}=world.start;
  return {version:1,worldId:world.id,zone,player:{x,y,heading:0,travelHeading:0,stride:0,moving:false},
    hp:100,seat:-1,time:0,tick:0,cooldown:0,hurt:0,shotAt:-100,vehicles:world.vehicles.map(makeVehicle),
    enemies:world.zones.flatMap(z=>(z.enemies||[]).map(e=>({...e,zone:z.id,hp:e.kind==="hugger"?15:45,heading:0,moving:false}))),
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
      !Array.isArray(s.vehicles) || s.vehicles.length!==world.vehicles.length ||
      !Number.isInteger(s.seat) || s.seat < -1 || s.seat>=s.vehicles.length ||
      !Array.isArray(s.enemies) || s.enemies.length!==world.zones.reduce((n,z)=>n+(z.enemies?.length||0),0)) return null;
  const inside=(p,z)=>point(p)&&p.x>=0&&p.y>=0&&p.x<=z.w&&p.y<=z.h;
  if (!inside(s.player,getZone(world,s.zone))) return null;
  if (!s.vehicles.every((v,i)=>v && v.kind===world.vehicles[i].kind && getZone(world,v.zone)?.exterior &&
      inside(v,getZone(world,v.zone)) && [v.speed,v.heading,v.cooldown,v.flash].every(num) && typeof v.airborne==="boolean") ||
      (activeVehicle(s) && activeVehicle(s).zone!==s.zone)) return null;
  const defs=world.zones.flatMap(z=>(z.enemies||[]).map(e=>[z,e.kind]));
  if (!s.enemies.every((e,i)=>e && e.zone===defs[i][0].id && e.kind===defs[i][1] && inside(e,defs[i][0]) &&
      num(e.hp)&&num(e.heading))) return null;
  s.shots=[]; s.impacts=[]; s.player.moving=false;
  return s;
}

export function encodeWorld(s) {
  return JSON.stringify({...s,shots:[],impacts:[]});
}

export function vehicleNear(s) {
  return s.vehicles.map((v,i)=>({v,i,d:distance(s.player,v)}))
    .filter(({v,d})=>v.zone===s.zone && !v.airborne && d<=VEHICLE_TYPES[v.kind].length/2+2)
    .sort((a,b)=>a.d-b.d)[0];
}

export function boardOrLeave(world,s) {
  if (s.result!=="playing") return "";
  const v=activeVehicle(s), zone=getZone(world,s.zone);
  if (v) {
    const exit=findExit(v,zone,(x,y,r)=>blocked(zone,x,y,r));
    if (!exit) return v.airborne?"Posez le dropship avant de descendre.":"Immobilisez le véhicule près d’un espace dégagé.";
    Object.assign(s.player,exit,{moving:false,heading:v.heading,travelHeading:v.heading});
    s.seat=-1;
    return "À pied.";
  }
  const near=vehicleNear(s);
  if (!near || !clearSight(zone,s.player,near.v)) return "Approchez-vous d’un véhicule.";
  s.seat=near.i;
  s.player.moving=false;
  return VEHICLE_TYPES[near.v.kind].label;
}

export function flight(world,s) {
  const v=activeVehicle(s);
  if (s.result!=="playing" || v?.kind!=="dropship") return "";
  const zone=getZone(world,s.zone);
  if (!toggleFlight(v,zone,(x,y,r)=>blocked(zone,x,y,r))) return "Ralentissez au-dessus d’une aire dégagée.";
  return v.airborne?"En vol.":"Dropship posé.";
}

export function nearbyAction(world,s) {
  const zone=getZone(world,s.zone), pos=actor(s);
  const choices=[];
  for (const [i,o] of world.objectives.entries()) if (o.zone===s.zone&&!s.checked.includes(i)) choices.push({type:"objective",i,...o});
  if (s.checked.length===world.objectives.length && world.extraction.zone===s.zone) choices.push({type:"extract",...world.extraction});
  for (const portal of zone.portals) choices.push({type:"portal",...portal});
  return choices.map(a=>({...a,d:distance(pos,a)})).filter(a=>a.d<=2.8 && clearSight(zone,pos,a)).sort((a,b)=>a.d-b.d)[0];
}

export function interact(world,s) {
  if (s.result!=="playing") return "";
  const action=nearbyAction(world,s);
  if (activeVehicle(s)) return "Descendez du véhicule pour interagir.";
  if (!action) return "Rejoignez un accès ou un objectif signalé sur la carte.";
  if (action.type==="portal") {
    const dest=getZone(world,action.to);
    if (!dest || blocked(dest,action.exitX,action.exitY)) return "Passage impraticable.";
    s.zone=dest.id;
    Object.assign(s.player,{x:action.exitX,y:action.exitY,moving:false});
    if (!s.visited.includes(s.zone)) s.visited.push(s.zone);
    s.shots=[]; s.impacts=[];
    return dest.name;
  }
  if (action.type==="objective") {
    s.checked.push(action.i);
    return action.label+" ✓";
  }
  s.result="complete";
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
  return world.objectives.find((o,i)=>!s.checked.includes(i)) || world.extraction;
}

function advanceShots(s,zone,dt) {
  const enemies=s.enemies.filter(e=>e.zone===zone.id && e.hp>0);
  for (const shot of s.shots) {
    const end={x:shot.x+shot.vx*dt,y:shot.y+shot.vy*dt};
    shot.life-=dt;
    if (!clearSight(zone,shot,end) || blocked(zone,end.x,end.y,0.02)) {shot.life=0;continue;}
    const dx=end.x-shot.x,dy=end.y-shot.y,length=dx*dx+dy*dy;
    let hit=null,first=2;
    for (const e of enemies) {
      if(e.hp<=0)continue;
      const t=clamp(((e.x-shot.x)*dx+(e.y-shot.y)*dy)/(length||1),0,1);
      if(t<first && Math.hypot(e.x-shot.x-dx*t,e.y-shot.y-dy*t)<0.9){hit=e;first=t;}
    }
    if(hit){
      hit.hp=Math.max(0,hit.hp-shot.damage);
      if(!hit.hp)s.kills++;
      s.impacts.push({x:hit.x,y:hit.y,life:.24});shot.life=0;
    }
    Object.assign(shot,end);
  }
  s.shots=s.shots.filter(b=>b.life>0);
  s.impacts=s.impacts.filter(f=>(f.life-=dt)>0);
}

export function stepWorld(world,s,input,dt) {
  if (s.result!=="playing" || !Number.isFinite(dt) || dt<=0) return;
  dt=Math.min(dt,.05);
  const zone=getZone(world,s.zone), v=activeVehicle(s), p=s.player;
  s.time+=dt;s.tick++;s.cooldown=Math.max(0,s.cooldown-dt);s.hurt=Math.max(0,s.hurt-dt);
  const nearby=s.enemies.filter(e=>e.zone===zone.id && e.hp>0 && distance(e,actor(s))<65);
  if (v) {
    const bullet=stepVehicle(v,{forward:input.forward||0,turn:input.turn||0,fire:!!input.fire},dt,zone,(x,y,r)=>blocked(zone,x,y,r));
    p.x=v.x;p.y=v.y;
    if (bullet) {s.shots.push(bullet);s.shotAt=s.time;}
  } else {
    const dx=input.x||0,dy=input.y||0,len=Math.max(1,Math.hypot(dx,dy));
    const oldX=p.x,oldY=p.y, speed=input.sprint?7:4.5;
    slide(zone,p,dx/len*speed*dt,dy/len*speed*dt,RADIUS);
    const travel=Math.hypot(p.x-oldX,p.y-oldY);
    p.moving=travel>0.0001;
    if(p.moving){p.travelHeading=Math.atan2(p.y-oldY,p.x-oldX);p.stride=(p.stride+travel*22)%40;p.heading=p.travelHeading;}
    if (Number.isFinite(input.aim)) p.heading=input.aim;
    else if(input.fire) {
      let target=null,range=42;
      for(const e of nearby){const d=distance(p,e);if(d<range && clearSight(zone,p,e)){target=e;range=d;}}
      if(target)p.heading=Math.atan2(target.y-p.y,target.x-p.x);
    }
    if(input.fire && !s.cooldown){
      const a=p.heading;s.cooldown=.15;s.shotAt=s.time;
      s.shots.push({x:p.x,y:p.y,vx:Math.cos(a)*65,vy:Math.sin(a)*65,life:.72,damage:15});
    }
  }
  advanceShots(s,zone,dt);
  for(const e of nearby){
    if(e.hp<=0)continue;
    const pos=actor(s), d=distance(e,pos);
    e.moving=false;
    if(d<45 && !v?.airborne && clearSight(zone,e,pos)){
      e.heading=Math.atan2(pos.y-e.y,pos.x-e.x);
      if(d>1){const k=(e.kind==="hugger"?3:2.1)*dt;slide(zone,e,Math.cos(e.heading)*k,Math.sin(e.heading)*k,.32);e.moving=true;}
      if(d<(v?2.8:1.2) && !s.hurt){s.hp=Math.max(0,s.hp-(v?3:9));s.hurt=.9;if(!s.hp)s.result="lost";}
    }
  }
}
