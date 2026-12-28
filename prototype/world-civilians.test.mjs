import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,getZone,nearbyAction,interact,stepWorld,boardOrLeave,flight,
  decodeWorld,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {civilianPoints,civilianSummary,civilianTarget,nearbyCivilian,
  restoreCivilians,stepCivilians} from "./world-civilians.mjs";
import {drawCivilians} from "./world-civilian-art.mjs";
import {cameraFor} from "./world-render.mjs";

const resume=(w,s)=>decodeWorld(encodeWorld(s),w);
const target=(w,s)=>civilianTarget(w,s);
test("Un civil escorté subit aussi les contacts des conduits après une reprise",()=>{
  const s=beginWorld(hadley),zone="operations";
  s.zone=zone;s.visited.push(zone);
  Object.assign(s.player,{x:54,y:78});
  Object.assign(s.civilians[0],{zone,x:54.5,y:78,state:"escorted"});
  s.pack.enemies.push({zone,x:54.5,y:78,heading:0,moving:false,kind:"warrior",hp:45});
  const next=resume(hadley,s);
  assert.ok(next);
  stepCivilians(hadley,next,1/60);
  assert.equal(next.civilians[0].hp,36);
  stepCivilians(hadley,next,1/60);
  assert.equal(next.civilians[0].hp,36);
});
function approach(w,s,to,hz){
  for(let i=0;i<hz*15;i++){
    const dx=to.x-s.player.x,dy=to.y-s.player.y;
    if(Math.hypot(dx,dy)<.1)return;
    stepWorld(w,s,{x:dx*30,y:dy*30},1/hz);
  }
  assert.fail("destination non atteinte "+to.label);
}
function rescue(w,s){
  for(const state of ["missing","located"]){
    const p=target(w,s);
    assert.equal(p.state,state);
    Object.assign(s.player,{x:p.x,y:p.y});
    assert.equal(nearbyAction(w,s)?.type,"civilian");
    interact(w,s);
  }
  assert.equal(target(w,s).route,"shelter");
}

test("Hadley à 30 et 60 Hz, balise, escorte et confirmation à pied sans crédit anticipé",()=>{
  for(const w of [hadley,hadleyHorde])for(const hz of [30,60]){
    let s=beginWorld(w);
    if(s.horde)s.horde.nextSpawn=100;
    assert.equal(civilianSummary(s).total,2);
    assert.equal(target(w,s).x,1016);
    assert.ok(!civilianPoints(w,s).some(p=>p.x===1031),"l’indice ne donne pas les coordonnées du civil");
    for(const state of ["located","escorted","evacuated"]){
      approach(w,s,target(w,s),hz);
      assert.equal(civilianSummary(s).evacuated,0);
      assert.equal(nearbyAction(w,s)?.type,"civilian");
      interact(w,s);
      assert.equal(s.civilians[0].state,state);
      s=resume(w,s);assert.ok(s);
    }
    assert.equal(civilianSummary(s).evacuated,1);
    assert.equal(nearbyCivilian(w,s),undefined);
    assert.equal(target(w,s).route,"civilian-ivo");
    assert.equal(s.result,"playing");assert.deepEqual(s.checked,[]);
  }
});

test("Ivo attend dans la tour puis rallie la porte avant de rejoindre la surface",()=>{
  const s=beginWorld(hadley),c=s.civilians[1];
  const clue=civilianPoints(hadley,s).find(p=>p.route==="civilian-ivo");
  Object.assign(s.player,{x:clue.x,y:clue.y});interact(hadley,s);
  assert.equal(target(hadley,s).zone,"traffic");
  const portal=()=>getZone(hadley,s.zone).portals.find(p=>p.to===(s.zone==="traffic"?"lv426":"traffic"));
  const enter=()=>{const p=portal();Object.assign(s.player,{x:p.x,y:p.y});interact(hadley,s);};
  enter();
  Object.assign(s.player,{x:c.x,y:c.y});interact(hadley,s);
  assert.equal(c.state,"escorted");enter();
  assert.equal(s.zone,"lv426");assert.equal(c.zone,"traffic");
  for(let t=0;t<200;t++)stepWorld(hadley,s,{},1/60);
  assert.equal(c.zone,s.zone);
  assert.ok(resume(hadley,s));
});

test("transports des quatre terrains, passagers synchronisés, aucune soute humaine du chargeur",()=>{
  for(const w of [hadley,hadleyHorde,...otherWorlds]){
    const s=beginWorld(w);
    if(!["hadley","hadley-horde","fury161","planet4"].includes(w.id)){
      assert.equal(s.civilians,undefined);assert.equal(target(w,s),null);continue;
    }
    rescue(w,s);
    for(const [i,v] of s.vehicles.entries()){
      const c=s.civilians[0];
      for(const body of [c,s.player])Object.assign(body,{x:v.x,y:v.y});
      boardOrLeave(w,s);
      for(let n=0;n<1200&&s.dropshipTransfer;n++)stepWorld(w,s,{},1/60);
      assert.equal(s.seat,i);
      assert.equal(c.aboard,v.kind!=="loader");
      if(v.kind==="dropship")flight(w,s);
      stepWorld(w,s,{},1/60);
      assert.ok(resume(w,s));assert.equal(nearbyCivilian(w,s),undefined);
      if(v.kind==="dropship")flight(w,s);
      boardOrLeave(w,s);
      for(let n=0;n<1200&&s.dropshipTransfer;n++)stepWorld(w,s,{},1/60);
      assert.equal(c.aboard,false);assert.equal(c.zone,s.zone);assert.equal(c.state,"escorted");
    }
  }
});

test("un contact en vue peut blesser et mettre à terre, le secours rend 24 PV et les cartes gèlent l’escorte",()=>{
  const s=beginWorld(hadleyHorde);rescue(hadleyHorde,s);
  const c=s.civilians[0];
  s.horde.enemies.push({id:1,hp:30,kind:"warrior",zone:c.zone,x:c.x+.5,y:c.y});
  const wall={...hadleyHorde,zones:[{...getZone(hadleyHorde,s.zone),walls:[[c.x+.2,c.y-2,.1,4]]}]};
  stepCivilians(wall,s,1/60);assert.equal(c.hp,48);
  stepCivilians(hadleyHorde,s,1/60);assert.equal(c.hp,36);
  s.horde.offers=["armor"];const before=structuredClone(c);
  for(let i=0;i<120;i++)stepCivilians(hadleyHorde,s,1/60);
  assert.deepEqual(c,before);s.horde.offers=[];
  for(let i=0;i<200;i++){
    // Garder le contact à portée alors que Mina rejoint son couloir de marche.
    Object.assign(s.horde.enemies[0],{x:c.x+.5,y:c.y});
    stepCivilians(hadleyHorde,s,1/60);
  }
  assert.equal(c.state,"down");assert.equal(c.hp,0);
  assert.equal(target(hadleyHorde,s).state,"down");
  assert.match(nearbyAction(hadleyHorde,s).label,/Relever/);
  interact(hadleyHorde,s);assert.equal(c.hp,24);assert.equal(c.state,"escorted");
  assert.equal(s.kills,0);assert.equal(s.horde.enemies[0].hp,30);
});

test("l’escorte rejoint le groupe sans traverser les trois bobines du passage sud",()=>{
  const s=beginWorld(hadley);rescue(hadley,s);
  const c=s.civilians[0];
  Object.assign(c,{x:1006.5,y:459});
  Object.assign(s.player,{x:1006.5,y:470,travelHeading:Math.PI/2});
  const marine=s.squad.members[0];marine.recruited=true;
  for(let t=0;t<270;t++){
    const {x,y}=c;
    stepWorld(hadley,s,{},1/60);
    assert.ok(Math.hypot(c.x-x,c.y-y)<=7.3/60+1e-8);
    for(const reel of s.freight.blockers)assert.ok(Math.hypot(c.x-reel.x,c.y-reel.y)>=1.04);
  }
  assert.ok(c.y>467);
  assert.ok(Math.hypot(c.x-marine.x,c.y-marine.y)>1.5);
  assert.ok(resume(hadley,s));
});

test("l’abri exige le civil en vue, sans passager à distance ni sauvegarde incohérente",()=>{
  const s=beginWorld(hadley);rescue(hadley,s);
  const {x,y}=target(hadley,s),c=s.civilians[0];
  Object.assign(s.player,{x,y});assert.equal(nearbyCivilian(hadley,s),undefined);
  Object.assign(c,{x:x+2,y});
  const wall={...hadley,zones:[{...getZone(hadley,s.zone),walls:[[x+1,y-2,.1,4]]}]};
  assert.equal(nearbyCivilian(wall,s),undefined);
  for(const patch of [{state:"evacuated"},{state:"down"},{aboard:true},{hp:49},{via:{}},{state:"broken"},{name:"?"}]){
    const copy=structuredClone(s);Object.assign(copy.civilians[0],patch);
    assert.equal(resume(hadley,copy),null);
  }
  delete s.civilians;assert.equal(resume(hadley,s),null);
  assert.equal(restoreCivilians(hadley,s,true),true);
  assert.deepEqual(s.civilians,beginWorld(hadley).civilians);
});

test("rendu hors champ, masquage, effet réduit et balise sans écriture sur les acteurs",()=>{
  const s=beginWorld(hadley),z=getZone(hadley,s.zone),camera=cameraFor(z,s,900,520);
  const paint=(reduced,view=camera)=>{
    const calls=[];
    const ctx=new Proxy({}, {get:(target,key)=>target[key]??((...args)=>{
      for(const v of args)if(typeof v==="number")assert.ok(Number.isFinite(v));
      calls.push([key,...args]);
    })});
    drawCivilians(ctx,hadley,s,z,view,reduced);
    return calls;
  };
  const before=encodeWorld(s),still=paint(true),normal=paint(false);
  assert.equal(encodeWorld(s),before);
  assert.ok(still.some(([op,text])=>op==="fillText"&&text==="?"));
  s.time=.5;assert.deepEqual(paint(true),still);assert.notDeepEqual(paint(false),normal);
  assert.deepEqual(paint(false,{...camera,x:2000}),[]);
  rescue(hadley,s);const foot=paint(true);
  s.civilians[0].aboard=true;assert.notDeepEqual(paint(true),foot);
});
