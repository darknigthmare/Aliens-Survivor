import {STATION, stationGoal, empRadius, batonStrikeTick} from "./seegson-contract.mjs";

export function loadStationSprites() {
  const bank = {};
  function load(id, url) {
    const image = new Image();
    image.src = url;
    bank[id] = image;
  }
  for (const id of ["deck_plate","service_grate","rubber","warning","workbench","locker","console","emp","transit_closed","transit_open","wall_light","wall_vent","wall_power","freight_cases","service_cart","air_handler","crew_idle","crew_walk_a","crew_walk_b","crew_windup","crew_strike","crew_place","crew_interact","crew_hit","joe_idle","joe_walk_a","joe_walk_b","joe_reach","joe_strike","joe_stunned"]) {
    load(id, new URL(`../assets/seegson/v118/${id}.png`, import.meta.url));
  }
  for (const action of ["crew_walk_a","crew_walk_b","crew_windup","crew_strike"]) {
    for (const heading of ["north","northeast","south","southeast","west","northwest","southwest"]) {
      load(action+"_"+heading, new URL(`../assets/seegson/v118/${action}_${heading}.png`, import.meta.url));
    }
  }
  for (const action of ["joe_walk_a","joe_walk_b","joe_reach","joe_strike"]) {
    for (const heading of ["north","northeast","south","southeast"]) {
      load(action+"_"+heading, new URL(`../assets/seegson/v118/${action}_${heading}.png`, import.meta.url));
    }
  }
  return bank;
}

const directions = ["east","southeast","south","southwest","west","northwest","north","northeast"];
const reflected = {west:"east", northwest:"northeast", southwest:"southeast"};
const ready = image => image?.complete && image.naturalWidth;
const direction = angle => directions[(Math.round(angle/(Math.PI/4))+8)%8];
const recent = (tick, start, duration) => Number.isFinite(start) && start >= 0 && tick-start < duration;

function actorFrame(actor, action, angle, turn = true) {
  const facing = direction(angle);
  if (!turn) return {id:actor+"_"+action, flip:Math.cos(angle)<-.15};
  const flip = actor==="joe" && Object.hasOwn(reflected, facing);
  const view = flip ? reflected[facing] : facing;
  return {id:actor+"_"+action+(view==="east"?"":"_"+view), flip};
}

export function technicianFrame(run) {
  const {station:st, p, tick} = run;
  if (run.state==="dead" || p.invuln>23) return actorFrame("crew","hit",p.marineTravelHeading,false);
  if (recent(tick,st.batonAt,27)) {
    return actorFrame("crew",tick-st.batonAt<batonStrikeTick?"windup":"strike",st.batonHeading);
  }
  if (recent(tick,st.deployAt,22)) return actorFrame("crew","place",p.marineTravelHeading,false);
  if (recent(tick,st.interactAt,24)) return actorFrame("crew","interact",p.marineTravelHeading,false);
  if (p.marineLastStep!==tick && direction(p.marineTravelHeading)==="east") return actorFrame("crew","idle",0);
  const step=p.marineLastStep===tick ? Math.floor(p.marineStride/10)%4 : 0;
  if (direction(p.marineTravelHeading)==="east" && step%2===0) return actorFrame("crew","idle",0);
  return actorFrame("crew",step===1 || step===2?"walk_b":"walk_a",p.marineTravelHeading);
}

export function workingJoeFrame(joe) {
  const {phase, heading, stride}=joe.motion;
  if (phase==="stunned") return actorFrame("joe","stunned",heading,false);
  if (phase==="reach" || phase==="strike") return actorFrame("joe",phase,heading);
  const step=phase==="walk" ? Math.floor(stride/10)%4 : 0;
  const facing=direction(heading);
  if ((facing==="east" || facing==="west") && step%2===0) return actorFrame("joe","idle",heading);
  return actorFrame("joe",step===1 || step===2?"walk_b":"walk_a",heading);
}

export function drawStationTile(ctx,grid,cols,x,y,bank) {
  const px=x*32, py=y*32, i=y*cols+x;
  if (!grid[i]) {
    ctx.fillStyle="#0a1014";ctx.fillRect(px,py,32,32);
    if (grid[i+cols]) {
      const panel=Math.floor(x/2)%8;
      const surface=panel===1 || panel===5 ? bank.wall_vent : panel===3 ? bank.wall_power : bank.wall_light;
      if (ready(surface)) {
        // The visible front of a wall occupies the blocked cell above the floor.
        const half=surface.naturalWidth/2;
        ctx.drawImage(surface,(x%2)*half,0,half,surface.naturalHeight,px,py-11,32,43);
      } else {
        ctx.fillStyle="#484840";ctx.fillRect(px,py+18,32,14);
      }
    }
    return;
  }
  let material="deck_plate", span=3;
  if (x>=46 || (x>=24 && x<36 && y>=26)) material="rubber";
  else if ((y>=20 && y<=22 && x>=15 && x<32) || (x>=18 && x<=28 && y<=16)) material="service_grate";
  if (x>=45 && x<=47 && y>=18 && y<=20) {material="warning";span=2;}
  const tile=bank[material];
  ctx.fillStyle="#263030";ctx.fillRect(px,py,32,32);
  if (ready(tile)) {
    const side=tile.naturalWidth/span;
    ctx.drawImage(tile,(x%span)*side,(y%span)*side,side,side,px,py,32,32);
    ctx.fillStyle=material==="warning" ? "#09182072" : "#101a2092";
    ctx.fillRect(px,py,32,32);
  }
}

function shadow(ctx,x,y,w) {
  ctx.beginPath();ctx.ellipse(x,y,w,w*.31,0,0,Math.PI*2);
  ctx.fillStyle="#0207088c";ctx.fill();
}
function grounded(ctx,image,point,height) {
  if (!ready(image)) return;
  const width=height*image.naturalWidth/image.naturalHeight;
  shadow(ctx,point.x,point.y+4,width*.4);
  ctx.drawImage(image,point.x-width*.5,point.y+4-height*.92,width,height);
}
function actor(ctx,point,frame,bank,height,ghost=false) {
  const image=bank[frame.id];
  shadow(ctx,point.x,point.y+4,13);
  if (!ready(image)) {
    ctx.beginPath();ctx.arc(point.x,point.y,9,0,Math.PI*2);ctx.fillStyle=frame.id.startsWith("joe")?"#bd825a":"#b5c9cb";ctx.fill();
    return;
  }
  ctx.save();ctx.translate(point.x,point.y+5);
  if (frame.flip) ctx.scale(-1,1);
  if (ghost) ctx.globalAlpha=.64;
  ctx.drawImage(image,-height*.6,-height*.95,height*1.2,height);
  ctx.restore();
}
function lamp(ctx,p,r,enabled) {
  ctx.fillStyle=enabled?"#8cdcb7":"#f1a666";
  ctx.beginPath();ctx.arc(p.x+13,p.y-6,r,0,Math.PI*2);ctx.fill();
}
function printLabel(ctx,p,text,offset,done=false) {
  ctx.save();ctx.font="bold 11px monospace";ctx.textAlign="center";
  const width=ctx.measureText(text).width+8;
  ctx.fillStyle="#101b20e6";ctx.fillRect(p.x-width/2,p.y-offset-11,width,15);
  ctx.fillStyle=done?"#a2cdb4":"#f2ce8e";ctx.fillText(text,p.x,p.y-offset);ctx.restore();
}
function glow(ctx,point,color) {
  const r=67, light=ctx.createRadialGradient(point.x,point.y,0,point.x,point.y,r);
  light.addColorStop(0,color);light.addColorStop(1,"transparent");
  ctx.fillStyle=light;ctx.fillRect(point.x-r,point.y-r,r*2,r*2);
}
function traceTarget(ctx,point) {
  ctx.save();ctx.strokeStyle="#f5ce89";ctx.lineWidth=1.5;ctx.setLineDash([7,6]);
  ctx.beginPath();ctx.ellipse(point.x,point.y+4,28,13,0,0,Math.PI*2);ctx.stroke();ctx.restore();
}

export function drawStationSite(ctx,run,bank) {
  const {station:st,terminal}=run;
  glow(ctx,STATION.bench,"#d6ab6238");glow(ctx,STATION.terminal,st.unlocked?"#8cd4aa47":"#ce995338");
  glow(ctx,STATION.exit,terminal.activated?"#8cd4aa47":"#b7926130");
  for (const locker of STATION.lockers) glow(ctx,locker,"#cb974530");
  if (!terminal.activated) {
    const {x,y}=STATION.gate;
    ctx.fillStyle="#45473f";ctx.fillRect(x-12,y-48,24,96);
    ctx.strokeStyle="#aaa88a";ctx.lineWidth=2;
    for(let py=y-46;py<y+48;py+=8) {
      ctx.beginPath();ctx.moveTo(x-12,py);ctx.lineTo(x+12,py);ctx.stroke();
    }
    ctx.lineWidth=1;
  }
  for (const [tx,ty] of [[7,16.4],[12,16.4],[23,9.4],[31,26.4],[37,13.4],[43,13.4],[51,15.4]]) {
    glow(ctx,{x:tx*32,y:ty*32},"#eec48532");
  }
  if (run.state==="run") traceTarget(ctx,stationGoal(run).point);
  for (const joe of run.enemies) {
    if (joe.motion.phase!=="reach") continue;
    ctx.save();ctx.translate(joe.x,joe.y);ctx.rotate(joe.motion.heading);
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,48+run.p.r,-.88,.88);ctx.closePath();
    ctx.fillStyle="#ec965331";ctx.fill();ctx.strokeStyle="#efac73";ctx.stroke();ctx.restore();
  }
  if (st.gadget && (st.device==="placed" || st.device==="armed")) {
    const g=st.gadget;
    ctx.save();ctx.strokeStyle=st.device==="armed"?"#9be7ef":"#e4c27d";ctx.setLineDash([4,9]);
    ctx.beginPath();ctx.arc(g.x,g.y,empRadius(run),0,Math.PI*2);ctx.stroke();ctx.restore();
  }
}

export function drawStationPeopleAndProps(ctx,run,bank) {
  const st=run.station;
  const items=[];
  function fixture(point,id,height,label,offset,done) {
    items.push({y:point.y,paint() {
      grounded(ctx,bank[id],point,height);
      lamp(ctx,point,2.5,done);
      if(label) printLabel(ctx,point,label,offset,done);
    }});
  }
  // Back the props against solid cells, leaving all traversable routes clear.
  for (const [id,tx,ty,height] of [
    ["freight_cases",4.65,16,37],["service_cart",14.4,16,39],["air_handler",8.5,16,40],
    ["air_handler",20.5,9,46],["freight_cases",27.2,9,37],["service_cart",28,26,39],
    ["freight_cases",34.8,26,41],["air_handler",32.7,13,45],["air_handler",44.9,13,45],
    ["freight_cases",35.5,18.8,34],["service_cart",40.5,24.8,36],["air_handler",54.7,15,46]
  ]) {
    const point={x:tx*32,y:ty*32};
    items.push({y:point.y,paint(){grounded(ctx,bank[id],point,height);}});
  }
  fixture(STATION.bench,"workbench",57,"ÉTABLI",61,st.device==="held");
  for(const [i,point] of STATION.lockers.entries()) {
    const claimed=st.parts.includes(point.id);
    fixture(point,"locker",58,claimed?"VIDE":i===0?"RELAIS":"CELLULE",62,claimed);
  }
  fixture(STATION.terminal,"console",48,"PUPITRE",51,st.unlocked);
  fixture(STATION.exit,run.terminal.activated?"transit_open":"transit_closed",82,"TRANSIT",82,run.terminal.activated);
  if(st.gadget) {
    const device=st.gadget;
    items.push({y:device.y,paint() {
      ctx.save();if(st.device==="spent") ctx.globalAlpha=.65;
      grounded(ctx,bank.emp,device,22);ctx.restore();
    }});
  }
  for(const joe of run.enemies) {
    items.push({y:joe.y, paint() {
      actor(ctx,joe,workingJoeFrame(joe),bank,72);
      if(joe.motion.phase==="stunned") {
        ctx.strokeStyle="#8dd7e6";ctx.beginPath();ctx.ellipse(joe.x,joe.y+4,15,5,0,0,Math.PI*2);ctx.stroke();
      }
    }});
  }
  items.push({y:run.p.y,paint() {
    actor(ctx,run.p,technicianFrame(run),bank,68,run.p.invuln>0 && run.tick%8<3);
  }});
  items.sort((a,b)=>a.y-b.y);
  for(const item of items) item.paint();
}

export function drawStationGuide(ctx,run,ox,oy,width,height,verticalScale=1) {
  if(run.state!=="run" || run.paused) return;
  const point=stationGoal(run).point, x=point.x-ox, y=(point.y-oy)*verticalScale;
  if(x>=28 && x<=width-28 && y>=25 && y<=height-25) return;
  const dx=x-width/2, dy=y-height/2;
  const ratio=Math.min((width/2-25)/Math.max(1,Math.abs(dx)),(height/2-25)/Math.max(1,Math.abs(dy)));
  ctx.save();ctx.translate(width/2+dx*ratio,height/2+dy*ratio);ctx.rotate(Math.atan2(dy,dx));
  ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-6,-6);ctx.lineTo(-3,0);ctx.lineTo(-6,6);ctx.closePath();
  ctx.strokeStyle="#141c1d";ctx.lineWidth=3;ctx.stroke();ctx.fillStyle="#ffce7d";ctx.fill();ctx.restore();
}
