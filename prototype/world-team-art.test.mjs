import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,getZone,interact,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {drawVehicle,LOADER_LOAD} from "./world-vehicles.mjs";
import {cameraFor,mapProjection} from "./world-render.mjs";
import {drawAssignments,drawSquad,expeditionPins} from "./world-team-art.mjs";
import {drawFreight} from "./world-freight-art.mjs";
import {teamTransitionFrame,clearTeamTransitions} from "./world-team-transitions.mjs";

const sprite=id=>({id,complete:true,naturalWidth:512});
const pilot=sprite("unarmed"),freightCase=sprite("freightCase");
const marine={legs:{idle:sprite("idle")},torso:{unarmed:pilot,m41a:sprite("m41a"),
  tracker_read:sprite("tracker_read"),service_pistol:sprite("service_pistol")}};
function paint(render){
  const calls=[];
  let depth=0;
  const ramp=()=>({addColorStop(){}});
  const ctx=new Proxy({measureText:t=>({width:t.length*7}),createRadialGradient:ramp,createLinearGradient:ramp},{
    get(target,key){
      return target[key]??((...args)=>{
        if(key==="save")depth++;
        if(key==="restore")assert.ok(--depth>=0);
        for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);
        calls.push([key,...args]);
      });
    }
  });
  render(ctx);assert.equal(depth,0);
  return calls;
}
const images=calls=>calls.filter(([op])=>op==="drawImage").map(([,frame])=>frame.id);

test("chargeur vide ou piloté, pinces, position de la charge, huit caps et mouvements réduits",()=>{
  const s=beginWorld(hadley),v=s.vehicles.find(v=>v.kind==="loader");
  const render=options=>paint(ctx=>drawVehicle(ctx,v,{}, {pilot,freightCase,...options}));
  assert.deepEqual(images(render()),[]);
  assert.deepEqual(images(render({occupied:true})),["unarmed"]);
  const clamped=render({occupied:true,clamp:true});
  assert.deepEqual(images(clamped),["unarmed"]);
  assert.notDeepEqual(clamped,render({occupied:true}));
  const carried={occupied:true,held:true};
  for(let i=0;i<8;i++){
    v.heading=i*Math.PI/4;
    const before=encodeWorld(s),calls=render(carried);
    assert.deepEqual(images(calls),["freightCase","unarmed"]);
    assert.equal(calls.find(([op])=>op==="rotate")[1],v.heading);
    assert.ok(calls.some(([op,x,y])=>op==="translate"&&x===LOADER_LOAD.offset*100&&y===0));
    assert.equal(encodeWorld(s),before);
  }
  const base=render(carried),reduced={...carried,reduced:true};
  v.stride=Math.PI/2;
  assert.notDeepEqual(render(carried),base);
  assert.deepEqual(render(reduced),base);
  v.stride=0;v.flash=.18;
  assert.notDeepEqual(render(carried),base);
  assert.deepEqual(render(reduced),base);
});

test("rôles, blessure et secours respectent les murs, la caméra, le secteur et l’embarquement",()=>{
  const s=beginWorld(hadley),zone=getZone(hadley,s.zone),camera=cameraFor(zone,s,640,380);
  const render=(z=zone,c=camera)=>paint(ctx=>drawSquad(ctx,s,z,c,marine,true));
  const before=encodeWorld(s),start=render();
  assert.deepEqual(images(start),["idle","m41a","idle","service_pistol","idle","tracker_read"]);
  assert.equal(encodeWorld(s),before);
  s.time++;
  assert.deepEqual(render(),start);
  assert.deepEqual(render(zone,{...camera,x:camera.x+1000}),[]);
  const [m,medic,scout]=s.squad.members;
  medic.aboard=true;scout.zone="ailleurs";m.recruited=true;
  const wall={walls:[[s.player.x-1.2,s.player.y-1,.1,2]]};
  assert.deepEqual(render(wall),[]);
  const healthy=render();
  m.hp=22;assert.notDeepEqual(render(),healthy);
  m.hp=0;assert.deepEqual(images(render()),["idle","unarmed"]);
});

test("plan et mini-carte séparent les repères sans déplacer les points, le quai reflète la livraison",()=>{
  const s=beginWorld(hadley),zone=getZone(hadley,s.zone);
  const pins=(w,h,view)=>expeditionPins(hadley,s,zone,w,h,mapProjection(zone,w,h,view));
  for(const list of [pins(820,460),pins(164,140,{x:s.player.x,y:s.player.y,zoom:10})]){
    assert.equal(list.length,19);
    assert.equal(list.filter(p=>p.kind==="works").length,1);
    assert.equal(list.filter(p=>p.kind==="colony").length,1);
    assert.equal(list.filter(p=>p.kind==="grid").length,1);
    assert.equal(list.filter(p=>p.kind==="stretcher-patient").length,1);
    assert.deepEqual(list.filter(p=>p.kind==="civilian").map(p=>p.point.route),["civilian-mina","civilian-ivo"]);
    assert.deepEqual(list.filter(p=>p.kind==="blocker").map(p=>p.point.id),["1","2","3"]);
    assert.equal(list.filter(p=>p.kind==="shelter").length,1);
    for(const [index,p] of list.entries()){
      assert.ok(list.slice(0,index).every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=14));
      if(p.kind==="loader")assert.equal(p.point,s.vehicles.at(-1));
    }
  }
  s.seat=s.vehicles.length-1;
  const camera=cameraFor(zone,s,800,400);
  assert.equal(camera.scale,22);
  const labels=()=>paint(ctx=>drawFreight(ctx,hadley,s,camera,freightCase))
    .filter(([op,text])=>op==="fillText"&&/^(QUAI |[AB]$)/.test(text)).map(([,text])=>text);
  assert.deepEqual(labels(),["QUAI · 0 SOIN","A","B"]);
  interact(hadley,s);
  assert.deepEqual(pins(820,460).filter(p=>p.kind==="crate").map(p=>p.point.id),["B"]);
  assert.deepEqual(labels(),["QUAI · 0 SOIN","B"]);
  s.vehicles[s.seat].x=hadley.freight.dock.x-2;
  interact(hadley,s);
  assert.deepEqual(labels(),["QUAI · 1 SOIN","B"]);
});

test("le plan conserve la destination d’un ordre et masque un équipier perdu de la carrière",()=>{
  const s=beginWorld(hadley),zone=getZone(hadley,s.zone),camera=cameraFor(zone,s,640,380);
  const projection=mapProjection(zone,640,380),m=s.squad.members[0];
  m.recruited=true;m.task={order:"guard",zone:s.zone,x:1011,y:441};
  const marks=()=>paint(ctx=>drawAssignments(ctx,s,zone,projection));
  assert.ok(marks().some(([op,x,y])=>op==="translate"&&x===projection.ox+m.task.x*projection.scale&&
    y===projection.oy+m.task.y*projection.scale));
  assert.ok(marks().some(([op])=>op==="rect"));
  m.task.order="move";assert.ok(marks().some(([op])=>op==="lineTo"));
  s.career={roster:{marine:{lost:true}}};m.recruited=false;
  assert.deepEqual(marks(),[]);
  assert.equal(expeditionPins(hadley,s,zone,640,380,projection).some(pin=>pin.kind==="marine"),false);
  assert.deepEqual(images(paint(ctx=>drawSquad(ctx,s,zone,camera,marine,true))),
    ["idle","service_pistol","idle","tracker_read"]);
});

test("les quatre mains suivent les poignées, le patient ne double pas son portrait",()=>{
  const s=beginWorld(hadley),zone=getZone(hadley,s.zone),camera=cameraFor(zone,s,640,380);
  const [a,b,patient]=s.squad.members;
  for(const m of [a,b,patient])m.recruited=true;
  patient.hp=0;
  const bed=Object.assign(s.stretcher,{phase:"carry",x:s.player.x,y:s.player.y,patient:patient.id,carriers:[a.id,b.id]});
  const render=()=>paint(ctx=>drawSquad(ctx,s,zone,camera,marine,true));
  for(let i=0;i<8;i++){
    bed.heading=i*Math.PI/4;
    for(const [m,end] of [[a,1],[b,-1]]){
      m.x=bed.x+end*1.47*Math.cos(bed.heading);
      m.y=bed.y+end*1.47*Math.sin(bed.heading);
      m.heading=bed.heading+(end===1?Math.PI:0);
    }
    const calls=render();
    assert.deepEqual(images(calls),["idle","m41a","idle","service_pistol"]);
    assert.equal(calls.filter(([op])=>op==="ellipse").length,6); // two shadows and four rig palms
    assert.equal(calls.filter(([op,x,y,r])=>op==="arc"&&r===.085).length,0); // no duplicate grip overlay
    for(const m of [a,b]){
      clearTeamTransitions();const f=teamTransitionFrame(m,s,true);
      const end=m===a?1:-1,u=Math.cos(bed.heading),v=Math.sin(bed.heading);
      for(const [index,hand] of [f.holding.hand,f.working.hand].entries()){
        const x=(hand[0]-256)*2.912/512+f.offset[0],y=(hand[1]-256)*2.912/512+f.offset[1],side=index?1:-1;
        const actual=[m.x+x*Math.cos(f.heading)-y*Math.sin(f.heading),m.y+x*Math.sin(f.heading)+y*Math.cos(f.heading)];
        const target=[bed.x+end*1.13*u+side*end*v*.34,bed.y+end*1.13*v-side*end*u*.34-.18];
        assert.ok(Math.hypot(actual[0]-target[0],actual[1]-target[1])<1e-8);
      }
    }
  }
  bed.phase="approach";
  assert.deepEqual(images(render()),["idle","m41a","idle","service_pistol"]);
});

test("les destinations de l’APC et des deux appels conservent leurs coordonnées de navigation",()=>{
  const s=beginWorld(hadley),zone=getZone(hadley,s.zone),projection=mapProjection(zone,600,420);
  const pins=()=>expeditionPins(hadley,s,zone,600,420,projection);
  s.career={stage:6,roster:{}};
  assert.equal(pins().find(p=>p.kind==="driver-home").point.route,"driver-home");
  s.driver.phase="convoy";
  assert.equal(pins().find(p=>p.kind==="driver-east").point.x,1108);
  s.driver.phase="idle";s.career.stage=8;s.frontier={phase:"choose"};
  const routes=pins().filter(p=>p.kind.startsWith("frontier-"));
  assert.deepEqual(routes.map(p=>p.point.route),["frontier-shelter","frontier-tower"]);
  for(const p of routes)assert.equal(p.px,projection.ox+p.point.x*projection.scale);
  assert.ok(Math.hypot(routes[0].x-routes[1].x,routes[0].y-routes[1].y)>=14);
});
