// Contrôle par les commandes du jeu de l’aller-retour sur la carte de Hadley.
// Au moins un équipier recruté près de l’APC. Retour à pied sans extraction.
import assert from "node:assert/strict";
import {boardOrLeave,stepWorld,encodeWorld,decodeWorld} from "../prototype/world-engine.mjs";
import {convoyAction} from "../prototype/world-convoy.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rounded=n=>Number(n.toFixed(3));
export function runConvoy(world,s,hz){
  assert.ok(hz===30||hz===60);
  const start=s.time,apc=s.vehicles.find(v=>v.kind==="apc"),q=s.convoy,e=q.escort;
  assert.equal(q.mode,"idle");
  assert.equal(s.zone,"lv426");
  if(s.seat<0)boardOrLeave(world,s);
  assert.equal(apc,s.vehicles[s.seat]);
  const pilot=s.squad.members.find(m=>m.aboard&&m.hp>0);
  assert.ok(pilot,"Il faut un équipier dans l’APC");
  const action=(id,arg)=>convoyAction(world,s,id,arg);
  let metres=0,flight=0,peak=0,checks=0;
  function verify(){
    const restored=decodeWorld(encodeWorld(s),world);
    assert.ok(restored,"Reprise du convoi à "+s.time);
    assert.deepEqual(restored.convoy,q);checks++;
  }
  function tick(input={}){
    if(s.horde?.offers.length)assert.ok(chooseHorde(s,0));
    const car={x:apc.x,y:apc.y},air={x:e.x,y:e.y};
    stepWorld(world,s,input,1/hz);
    assert.equal(s.result,"playing");
    const ground=dist(car,apc),above=dist(air,e);
    assert.ok(ground<=33/hz+1e-6&&above<=42/hz+1e-6);
    metres+=ground;flight+=above;peak=Math.max(peak,Math.abs(apc.speed));
    assert.notEqual(q.mode,"blocked","Étape "+(q.index+1)+" bloquée");
  }
  for(const [x,y] of [[1040,420],[1017,540],[1005,445]])action("add",{x,y,zone:s.zone});
  assert.equal(q.points.length,3);
  action("formation","left");action("speed","cruise");action("start",pilot.id);
  assert.equal(q.mode,"auto");
  for(let n=0;n<6*hz&&apc.speed<7;n++)tick();
  assert.ok(apc.speed>=7);verify();
  action("stop");
  for(let n=0;n<3*hz&&q.mode==="stopping";n++)tick();
  assert.equal(q.mode,"paused");verify();
  action("formation","file");action("start",pilot.id);
  let index=0;
  for(let n=0;n<hz*100&&q.mode==="auto";n++){
    tick();
    if(q.index!==index){
      index=q.index;
      assert.ok(dist(apc,q.points[index-1])<1.4);
      verify();
    }
  }
  assert.equal(q.mode,"arrived");assert.equal(q.index,3);
  assert.ok(q.detours>0&&flight>200&&metres>200);
  assert.equal(boardOrLeave(world,s),"À pied.");
  for(let n=0;n<7*hz;n++){
    const dx=world.extraction.x-s.player.x,dy=world.extraction.y-s.player.y;
    if(Math.hypot(dx,dy)<.15)break;
    tick({x:dx,y:dy,sprint:true});
  }
  assert.ok(dist(s.player,world.extraction)<.2);
  for(let i=0;i<8*hz&&e.state!=="docked";i++)tick();
  assert.equal(e.state,"docked");verify();
  return {pilot:pilot.id,stops:index,detours:q.detours,metres:rounded(metres),flight:rounded(flight),
    peakSpeed:rounded(peak),seconds:rounded(s.time-start),checks};
}
