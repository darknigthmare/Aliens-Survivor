import {drawFieldMarine} from "./world-crew-art.mjs";
import {moraleState} from "./world-morale.mjs";
import {actor,clearSight} from "./world-engine.mjs";
import {memberLost} from "./world-squad.mjs";
import {civilianPoints} from "./world-civilians.mjs";
import {rescuePin} from "./world-civilian-art.mjs";
import {ventPin} from "./world-atmosphere-art.mjs";
import {defensePins} from "./world-defense-art.mjs";
import {recoveryPins} from "./world-recovery.mjs";
import {incidentPin} from "./world-incident-art.mjs";
import {convoyPoints} from "./world-relief.mjs";
import {gridPoints} from "./world-grid.mjs";
import {driverPoints} from "./world-driver.mjs";
import {frontierPoints} from "./world-frontier.mjs";
import {stretcherPoints} from "./world-stretcher.mjs";
import {colonyPoints} from "./world-colony.mjs";
import {worksPoints} from "./world-works.mjs";
import {convoyPoints as routePoints} from "./world-convoy.mjs";
import {crewShadow} from "./world-storm-art.mjs";

const TURN=2*Math.PI;
const INK="#061516", AMBER="#ffd276", RESCUE="#ff8c76";
const colours={marine:"#94d7ff",medic:"#92f2c5",scout:"#d8bcff",
  engineer:"#ffc465",synthetic:"#e7f5ff",pilot:"#5de0ec"};

function badge(ctx,role,down){
  const c=down?RESCUE:colours[role];
  ctx.beginPath();ctx.arc(0,0,6.6,0,TURN);ctx.fillStyle=INK;ctx.fill();
  ctx.fillStyle=ctx.strokeStyle=c;ctx.lineWidth=1.6;
  if(down||role==="medic"){
    ctx.fillRect(-4.3,-1.4,8.6,2.8);ctx.fillRect(-1.4,-4.3,2.8,8.6);
  }else if(role==="marine"){
    ctx.beginPath();
    for(const dy of [-1,2.5]){
      ctx.moveTo(-4,dy);ctx.lineTo(0,dy-2.6);ctx.lineTo(4,dy);
    }
    ctx.stroke();
  }else if(role==="engineer"){
    ctx.beginPath();
    for(let i=0;i<6;i++)ctx.lineTo(4.5*Math.cos(i*TURN/6),4.5*Math.sin(i*TURN/6));
    ctx.fill();
    ctx.beginPath();ctx.arc(0,0,1.9,0,TURN);ctx.fillStyle=INK;ctx.fill();
  }else if(role==="synthetic"){
    ctx.beginPath();ctx.moveTo(-3.9,0);ctx.lineTo(0,-4.8);ctx.lineTo(3.9,0);
    ctx.lineTo(0,4.8);ctx.closePath();ctx.stroke();
  }else if(role==="pilot"){
    ctx.beginPath();ctx.moveTo(-5,-2);ctx.lineTo(0,1.3);ctx.lineTo(5,-2);ctx.stroke();
    ctx.fillRect(-1.25,-2.5,2.5,6);
  }else{
    ctx.beginPath();ctx.arc(0,0,3.8,0,TURN);ctx.stroke();ctx.fillRect(-1,-1,2,2);
  }
}

// Équipement original sur le torse existant, orienté avec les épaules. Le sac
// de chantier dépasse dans le dos, la combinaison du pilote aux deux épaules.
function specialistGear(ctx,m,heading){
  if(m.role!=="engineer"&&m.role!=="synthetic"&&m.role!=="pilot")return;
  ctx.rotate(heading);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);
    if(m.role==="engineer"){
      ctx.fillStyle=INK;ctx.fillRect(-.57,0,.4,.5);
      ctx.fillStyle="#956134";ctx.fillRect(-.51,.03,.29,.4);
      ctx.fillStyle=colours.engineer;ctx.fillRect(-.51,.04,.16,.37);
      ctx.fillStyle="#392e20";ctx.fillRect(-.51,.2,.29,.08);
      ctx.fillStyle="#edbb68";ctx.fillRect(-.17,.37,.31,.11);
    }else if(m.role==="synthetic"){
      ctx.fillStyle="#183844";ctx.fillRect(-.31,.2,.48,.29);
      ctx.fillStyle=colours.synthetic;ctx.fillRect(-.24,.24,.31,.15);
      ctx.fillStyle="#8fb9c9";ctx.fillRect(-.31,0,.13,.22);
      ctx.fillStyle=colours.synthetic;ctx.fillRect(.08,.27,.12,.17);
    }else{
      ctx.beginPath();ctx.moveTo(-.39,.24);ctx.lineTo(-.24,.56);
      ctx.lineTo(.22,.45);ctx.lineTo(.15,.26);ctx.closePath();
      ctx.fillStyle="#185069";ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=.065;ctx.stroke();
      ctx.fillStyle=colours.pilot;ctx.fillRect(-.18,.33,.23,.09);
      ctx.fillStyle="#efb25c";ctx.fillRect(.24,0,.09,.16);
    }
    ctx.restore();
  }
}

function drawMember(ctx,m,s,marine,scale,reduced){
  const down=m.hp===0, hit=!reduced && m.hurt>0, c=down||hit?RESCUE:colours[m.role];
  const b=s.stretcher,porter=b?.carriers.includes(m.id)&&
    (b.phase==="stabilize"||b.phase==="carry"||b.phase==="handoff");
  const age=s.time-m.shotAt;
  const firing=!down&&!porter&&age>=0&&age<.08;
  const weaponId=down||porter?"unarmed":m.role==="marine"?"weapon_m41a":
    m.role==="scout" && age>.35?"weapon_motion_tracker":"weapon_pistol";
  ctx.save();ctx.translate(m.x,m.y);
  if(firing && !reduced){
    ctx.strokeStyle="#b6e4ffb0";ctx.lineWidth=1.1/scale;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(m.aimX-m.x,m.aimY-m.y);ctx.stroke();
  }
  ctx.beginPath();ctx.ellipse(.08,.14,.67,.47,m.heading,0,TURN);ctx.fillStyle="#040e1396";ctx.fill();
  if(!m.recruited||down||hit){
    const r=1+(reduced?0:.06*Math.sin(s.time*3));
    ctx.beginPath();
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+.24;
      ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
      ctx.arc(0,0,r,a,a+1.02);
    }
    ctx.lineWidth=3.5/scale;ctx.strokeStyle="#071316ae";ctx.stroke();
    ctx.lineWidth=1.5/scale;ctx.strokeStyle=c;ctx.stroke();
  }
  const heading=drawFieldMarine(ctx,m,s,marine,weaponId,0,reduced);
  if(porter)drawGrip(ctx,b,m,heading,reduced);
  if(!down)specialistGear(ctx,m,heading);
  ctx.restore();
}

// Épaules liées au torse et mains liées aux deux poignées du brancard.
// En marche arrière, les pieds inversent leur cycle, le porteur regarde le lit.
function drawGrip(ctx,b,m,heading,reduced){
  const u=Math.cos(b.heading),v=Math.sin(b.heading);
  const end=(m.x-b.x)*u+(m.y-b.y)*v>0?1:-1;
  const dx=b.x-m.x+1.16*end*u,dy=b.y-m.y+1.16*end*v;
  const c=Math.cos(heading),d=Math.sin(heading);
  const swing=m.moving&&!reduced?.038*Math.sin(m.stride*TURN/40):0;
  ctx.lineCap="round";
  for(const side of [-1,1]){
    const tx=dx+side*end*v*.34,ty=dy-side*end*u*.34;
    const x=-side*.32*d,y=side*.32*c;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.lineTo((x+tx)*.5-d*(side*.13+swing),(y+ty)*.5+c*(side*.13+swing));
    ctx.lineTo(tx,ty);ctx.strokeStyle="#121a16";ctx.lineWidth=.21;ctx.stroke();
    ctx.strokeStyle="#79795c";ctx.lineWidth=.13;ctx.stroke();
    ctx.fillStyle="#c8b083";ctx.beginPath();ctx.arc(tx,ty,.085,0,TURN);ctx.fill();
  }
}

const SIDES=[[0,-1],[0,1],[-1,0],[1,0],[-.71,.71],[.71,.71],[-.71,-.71],[.71,-.71]];
function memberBadge(ctx,m,scale,team,observer,placed,s){
  const down=!m.hp,offset=.9+7/scale;
  let x,y,best=-1;
  for(const [dx,dy] of SIDES){
    const ax=m.x+dx*offset,ay=m.y+dy*offset;
    let d=Math.hypot(observer.x-ax,observer.y-ay);
    for(const other of team)if(other!==m)d=Math.min(d,Math.hypot(other.x-ax,other.y-ay));
    for(const mark of placed)d=Math.min(d,Math.hypot(mark.x-ax,mark.y-ay));
    if(d>best){best=d;x=ax;y=ay;}
    if(d>=offset+.16)break;
  }
  placed.push({x,y});
  ctx.save();ctx.translate(x,y);ctx.scale(1/scale,1/scale);
  badge(ctx,m.role,down);
  const morale=!down&&m.recruited&&moraleState(s,m);
  if(morale==="strained"||morale==="inspired"){
    const side=x>m.x?1:-1;
    ctx.fillStyle=INK;ctx.fillRect(side*9-3.5,-5,7,10);
    if(morale==="strained"){
      ctx.fillStyle="#ff986a";ctx.fillRect(side*9-1,-4,2,4.4);ctx.fillRect(side*9-1,2,2,2);
    }else{
      ctx.strokeStyle="#b7f19c";ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(side*9-2.5,1.8);ctx.lineTo(side*9,-2);ctx.lineTo(side*9+2.5,1.8);ctx.stroke();
    }
  }
  if(m.hp<m.maxHp){
    const top=y>m.y?7:-10;
    ctx.fillStyle=INK;ctx.fillRect(-10,top,20,4);
    ctx.fillStyle=m.hp<=m.maxHp*.35?RESCUE:colours[m.role];
    ctx.fillRect(-9,top+1,18*m.hp/m.maxHp,2);
  }
  ctx.restore();
}

function assignment(ctx,m,x,y,unit){
  const guard=m.task.order==="guard";
  ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);
  ctx.beginPath();
  if(guard)ctx.rect(-8,-8,16,16);
  else{ctx.moveTo(-8,-4);ctx.lineTo(0,5);ctx.lineTo(8,-4);}
  ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle=colours[m.role];ctx.stroke();
  ctx.restore();
}

export function drawSquad(ctx,s,zone,camera,marine,reduced,transition,light,paintActor){
  const observer=actor(s),team=[],placed=[];
  for(const m of s.squad.members){
    if(memberLost(s,m)||s.stretcher?.patient===m.id)continue;
    const task=m.task;
    if(task?.zone===s.zone && task.x>=camera.x && task.x<=camera.x+camera.w &&
      task.y>=camera.y && task.y<=camera.y+camera.h && clearSight(zone,observer,task))
      assignment(ctx,m,task.x,task.y,1/camera.scale);
    if(m.aboard||transition?.riders.has(m)||m.zone!==s.zone||m.x<camera.x-3||m.x>camera.x+camera.w+3||
       m.y<camera.y-3||m.y>camera.y+camera.h+3||!clearSight(zone,observer,m))continue;
    team.push(m);
    if(light)crewShadow(ctx,m,light);
  }
  if(paintActor)for(const m of team)paintActor(m.y,()=>{drawMember(ctx,m,s,marine,camera.scale,reduced);memberBadge(ctx,m,camera.scale,team,observer,placed,s);});
  else {
    for(const m of team)drawMember(ctx,m,s,marine,camera.scale,reduced);
    for(const m of team)memberBadge(ctx,m,camera.scale,team,observer,placed,s);
  }
  const rescue=s.morale?.rescue;
  if(rescue){
    const target=team.find(m=>m.id===rescue.target),helper=team.find(m=>m.id===rescue.helper);
    if(!target||!helper)return;
    const draw=()=>{ctx.save();ctx.strokeStyle="#98f1cf";ctx.lineWidth=1.8/camera.scale;
      ctx.beginPath();ctx.arc(target.x,target.y,1.21,-Math.PI/2,TURN*(rescue.elapsed/1.5-.25));ctx.stroke();ctx.restore();};
    if(paintActor)paintActor(target.y,draw);else draw();
  }
}

export function drawLeader(ctx,heading,scale){
  ctx.save();ctx.rotate(heading);ctx.translate(1.34,0);ctx.scale(1/scale,1/scale);
  ctx.beginPath();ctx.moveTo(-2,-5);ctx.lineTo(5,0);ctx.lineTo(-2,5);ctx.lineTo(0,0);ctx.closePath();
  ctx.strokeStyle=INK;ctx.lineWidth=2.2;ctx.stroke();
  ctx.fillStyle="#d7ffae";ctx.fill();
  ctx.restore();
}

// Plan et clics emploient exactement la même projection. À faible zoom les objets
// de la plateforme occuperaient un unique pixel. Décaler l'icône, jamais la destination.
const SLOTS=[[0,0],[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1],
  [0,-2],[2,0],[0,2],[-2,0],[1,-2],[2,1],[-1,2],[-2,-1],[-1,-2],[2,-1],[1,2],[-2,1],
  [-2,-2],[2,-2],[-2,2],[2,2]];
for(let r=3;r<=4;r++)for(let d=-r;d<r;d++)SLOTS.push([d,-r],[r,d],[-d,r],[-r,-d]);

export function drawAssignments(ctx,s,z,{scale,ox,oy}){
  for(const m of s.squad?.members??[]){
    if(memberLost(s,m)||m.task?.zone!==z.id)continue;
    const {x,y}=m.task;
    assignment(ctx,m,ox+x*scale,oy+y*scale,1);
  }
}
export function expeditionPins(world,s,z,w,h,projection){
  const {scale,ox,oy}=projection,pins=[],occupied=[];
  const vent=ventPin(s,z,projection);
  const incident=s.incident&&incidentPin(s,z,projection);
  if(incident)occupied.push(incident);
  for(const p of routePoints(s))if(p.zone===z.id)
    occupied.push({x:ox+p.x*scale,y:oy+p.y*scale,gap:17});
  if(s.recovery)occupied.push(...recoveryPins(s,z,projection));
  if(s.defense?.items.length)occupied.push(...defensePins(s,z,projection));
  if(s.zone===z.id){
    const p=actor(s);occupied.push({x:ox+p.x*scale,y:oy+p.y*scale});
  }
  for(const chest of s.horde?.rewards.chests??[])if(chest.zone===z.id)
    occupied.push({x:ox+chest.x*scale,y:oy+chest.y*scale-10});
  function add(kind,point){
    if(point.zone!==z.id)return;
    const px=ox+point.x*scale,py=oy+point.y*scale;
    if(px<0||py<0||px>w||py>h)return;
    let x=px,y=py;
    for(const [dx,dy] of SLOTS){
      const ax=px+dx*16,ay=py+dy*16;
      if(ax<7||ax>w-7||ay<7||ay>h-7||(ay>h-27&&ax<100))continue;
      if(vent&&Math.hypot(vent.x-ax,vent.y-ay)<20)continue;
      if(occupied.some(o=>Math.abs(o.x-ax)<(o.gap??14)&&Math.abs(o.y-ay)<(o.gap??14)))continue;
      x=ax;y=ay;break;
    }
    const pin={kind,point,x,y,px,py};
    pins.push(pin);occupied.push(pin);
  }
  if(s.relief)for(const p of convoyPoints(s))add(p.route,p);
  if(s.frontier)for(const p of frontierPoints(s))add(p.route,p);
  if(s.colony)for(const p of colonyPoints(s))add(p.route,p);
  if(s.works)for(const p of worksPoints(s))add(p.route,p);
  if(s.grid)for(const p of gridPoints(s))add(p.route,p);
  if(s.driver)for(const p of driverPoints(s))add(p.route,p);
  if(s.stretcher)for(const p of stretcherPoints(s))add(p.route,p);
  for(const m of s.squad?.members??[])if(!m.aboard&&!memberLost(s,m)&&s.stretcher?.patient!==m.id)add(m.role,m);
  if(s.freight){
    add("dock",world.freight.dock);
    for(const box of s.freight.crates)if(box.state==="waiting")add("crate",box);
    for(const reel of s.freight.blockers??[])if(reel.state==="waiting")add("blocker",{...reel,route:"blocker-"+reel.id});
  }
  for(const v of s.vehicles)add(v.kind,v);
  for(const p of civilianPoints(world,s))add(p.route==="shelter"?"shelter":"civilian",p);
  return pins;
}

function stationPin(ctx,id){
  ctx.fillStyle=INK;ctx.fillRect(-7,-7,14,14);
  ctx.lineWidth=1.6;ctx.lineJoin="round";ctx.lineCap="round";
  if(id==="works"){
    ctx.strokeStyle="#ffcc72";ctx.beginPath();
    ctx.moveTo(-4,-5);ctx.lineTo(-4,1);ctx.lineTo(-2,3);
    ctx.moveTo(4,-5);ctx.lineTo(4,1);ctx.lineTo(2,3);
    ctx.moveTo(-4,-3);ctx.lineTo(4,-3);ctx.stroke();
    ctx.fillStyle="#ffcc72";ctx.fillRect(-1.6,-1.2,3.2,3.2);
  }else if(id==="colony"){
    ctx.strokeStyle="#91f1cd";ctx.beginPath();
    ctx.moveTo(-5,-1);ctx.lineTo(0,-5);ctx.lineTo(5,-1);
    ctx.moveTo(-4,0);ctx.lineTo(-4,4);ctx.lineTo(4,4);ctx.lineTo(4,0);
    ctx.moveTo(0,4);ctx.lineTo(0,1);ctx.stroke();
  }else if(id==="grid"){
    ctx.strokeStyle="#ffd56c";ctx.beginPath();ctx.moveTo(1,-5);ctx.lineTo(-3,0);
    ctx.lineTo(3,0);ctx.lineTo(-1,5);ctx.stroke();
  }else if(id.startsWith("stretcher-")){
    ctx.fillStyle=id==="stretcher-post"?"#9cefce":"#ff9b72";
    if(id==="stretcher-post"){
      ctx.fillRect(-5,-1.3,10,2.6);ctx.fillRect(-1.3,-5,2.6,10);
    }else{
      ctx.fillRect(-5,-3,10,1.3);ctx.fillRect(-5,2,10,1.3);ctx.fillRect(-3,-2,6,4);
    }
  }else if(id.startsWith("driver-")){
    ctx.strokeStyle="#aad3ff";ctx.beginPath();ctx.arc(0,0,4.5,0,TURN);
    ctx.moveTo(-4,-1);ctx.lineTo(4,-1);ctx.moveTo(0,-1);ctx.lineTo(0,4);ctx.stroke();
  }else{
    ctx.strokeStyle="#83eddd";ctx.beginPath();ctx.moveTo(-3,4);ctx.lineTo(3,4);
    ctx.moveTo(0,4);ctx.lineTo(0,-3);ctx.arc(0,-2,1,-Math.PI/2,1.5*Math.PI);
    for(const a of [0,Math.PI]){ctx.moveTo(5*Math.cos(a-.62),-2+5*Math.sin(a-.62));ctx.arc(0,-2,5,a-.62,a+.62);}
    ctx.stroke();
  }
}

export function drawExpeditionPins(ctx,pins,placed){
  ctx.save();
  ctx.beginPath();
  for(const {x,y,px,py} of pins)if(x!==px||y!==py){
    ctx.moveTo(px,py);ctx.lineTo(x,y);
  }
  ctx.lineWidth=1;ctx.strokeStyle="#afc7c28c";ctx.stroke();
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 10px monospace";
  for(const {kind,point,x,y} of pins){
    ctx.save();ctx.translate(x,y);
    if(colours[kind])badge(ctx,kind,point.hp===0);
    else if(kind==="works"||kind==="colony"||kind==="grid"||kind.startsWith("stretcher-")||kind.startsWith("driver-")||kind.startsWith("frontier-"))
      stationPin(ctx,kind);
    else if(kind==="relief-load"||kind==="relief-drop"){
      ctx.fillStyle=INK;ctx.fillRect(-7,-7,14,14);
      ctx.fillStyle=ctx.strokeStyle="#94ead4";ctx.lineWidth=1.6;
      if(kind==="relief-drop"){
        ctx.fillRect(-4.5,-1.3,9,2.6);ctx.fillRect(-1.3,-4.5,2.6,9);
      }else{
        ctx.beginPath();
        for(const n of [-1,0,1]){
          ctx.moveTo(n*3.5-1,-3.6);ctx.lineTo(n*3.5+1,0);ctx.lineTo(n*3.5-1,3.6);
        }
        ctx.stroke();
      }
    }
    else if(kind==="civilian"||kind==="shelter")rescuePin(ctx,point);
    else if(kind==="blocker"){
      ctx.beginPath();ctx.arc(0,0,6,0,TURN);ctx.fillStyle="#ff9963";ctx.fill();
      ctx.strokeStyle=INK;ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle=INK;ctx.fillText(point.id,0,.7);
    }
    else if(kind==="apc"||kind==="dropship"){
      ctx.rotate(Math.PI/4);ctx.fillStyle=INK;ctx.fillRect(-4,-4,8,8);
      ctx.fillStyle="#a4b9ee";ctx.fillRect(-3,-3,6,6);
    }else{
      ctx.fillStyle=INK;ctx.fillRect(-6,-6,12,12);
      ctx.fillStyle=ctx.strokeStyle=AMBER;ctx.lineWidth=1.5;
      if(kind==="crate"){
        ctx.fillRect(-5,-5,10,10);ctx.fillStyle=INK;ctx.fillText(point.id,0,.7);
      }else if(kind==="dock"){
        ctx.strokeRect(-4.5,-4.5,9,9);ctx.fillRect(-3,-1,6,2);ctx.fillRect(-1,-3,2,6);
      }else{
        ctx.fillRect(-5,-4,2,8);ctx.fillRect(3,-4,2,8);ctx.fillRect(-3,2,6,2);
        ctx.fillRect(-1,-4,2,4);
      }
    }
    ctx.restore();placed.push({x:x-8,y:y+4,len:16});
  }
  ctx.restore();
}
