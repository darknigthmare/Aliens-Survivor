import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde,HORDE,chooseHorde} from "./world-horde.mjs";
import {beginWorld,clearSight,blocked,getZone,decodeWorld,encodeWorld,interact,stepWorld} from "./world-engine.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
import {worldContacts} from "./world-contacts.mjs";
import {defenseAction} from "./world-defense.mjs";
import {packNoise,packReadout} from "./world-pack.mjs";

const resume=(s,w=hadley)=>decodeWorld(encodeWorld(s),w);
const rates=[30,60];
function run(s,seconds,hz,input={}){
  const world=s.horde?hadleyHorde:hadley;
  for(let i=0;i<Math.round(hz*seconds);i++)stepWorld(world,s,input,1/hz);
}
function room(point=hadley.operations.breaker){
  const s=beginWorld(hadley);
  s.zone=point.zone;s.visited.push(point.zone);
  Object.assign(s.player,{x:point.x,y:point.y});
  return s;
}
function horde(){
  const s=beginWorld(hadleyHorde);
  Object.assign(s.player,{x:1060,y:420});
  s.horde.nextSpawn=s.horde.cooldown=1e5;
  return s;
}
const warrior=(zone,x,y)=>({zone,x,y,kind:"warrior",hp:45,heading:0,moving:false});
function pursuer(s,x,y){
  const e={...warrior(s.zone,x,y),id:s.horde.nextId++,elite:false};
  s.horde.enemies.push(e);return e;
}

test("Hadley, bruit de la marche, de la course, des moteurs et des travaux, départ protégé",()=>{
  for(const hz of rates){
    const s=beginWorld(hadley);
    run(s,.5,hz,{x:1});
    assert.equal(s.pack.noise,10);assert.equal(s.pack.trail,null);
    run(s,.5,hz,{x:1,sprint:true});
    assert.equal(s.pack.noise,48);
    const clue={...s.pack.trail};
    run(s,1,hz,{x:-1});
    assert.equal(s.pack.trail.x,clue.x,"le pas calme ne déplace pas la dernière piste");
    run(s,6,hz);
    assert.equal(s.pack.noise,0);assert.equal(s.pack.trail,null);
    s.seat=0;
    run(s,4,hz,{forward:1});
    assert.equal(s.pack.noise,70);assert.equal(s.pack.warning,null);
    assert.equal(s.pack.enemies.length,0);
    const at=horde();
    defenseAction(hadleyHorde,at,"barricade");
    assert.equal(at.pack.noise,60);
    assert.equal(at.pack.trail.x,at.defense.items[0].x);
  }
});

test("Bloc E, le silence évite l’embuscade et l’avertissement persiste 2,5 s sans double signal",()=>{
  for(const hz of rates){
    const quiet=room(),s=room();
    interact(hadley,quiet);run(quiet,10,hz);
    assert.equal(quiet.pack.warning,null);assert.equal(quiet.hp,100);
    assert.equal(quiet.pack.enemies.length,0);
    interact(hadley,s);observeField(s);
    run(s,2.2,hz,{fire:true});run(s,.8,hz);
    const {warning:w}=s.pack;
    assert.equal(w.kind,"ambush");assert.equal(w.zone,"operations");
    assert.ok(Math.abs(w.remaining-1.5)<1e-6);
    assert.match(packReadout(s),/Conduit/);
    assert.equal(consumeField(s).filter(c=>c.id==="packWarning").length,1);
    const loaded=resume(s);
    observeField(loaded);
    for(const state of [s,loaded]){
      run(state,1.5-1/hz,hz);
      assert.equal(state.pack.enemies.length,0);
      run(state,1/hz,hz);
      const e=state.pack.enemies[0];
      assert.equal(e.x,w.x);assert.equal(e.y,w.y);
      assert.equal(state.pack.warning,null);
      assert.ok([...worldContacts(state)].some(c=>c.enemy===e&&c.key==="pack:0"));
      run(state,5.5,hz);
      assert.equal(state.hp,91);
      assert.ok(resume(state));
    }
    assert.equal(consumeField(loaded).filter(c=>c.id==="packWarning").length,0);
    assert.equal(encodeWorld(loaded),encodeWorld(s));
  }
});

test("Quitter le secteur ou atteindre la bouche pendant le préavis empêche le renfort",()=>{
  const s=room();
  run(s,2.2,60,{fire:true});
  const {x,y}=s.pack.warning;
  const out=resume(s);
  Object.assign(s.player,{x,y});run(s,3,60);
  assert.equal(s.pack.enemies.length,0);
  const portal=getZone(hadley,out.zone).portals.find(p=>p.to==="block-e");
  Object.assign(out.player,{x:portal.x,y:portal.y});
  interact(hadley,out);
  const other=resume(out);
  assert.equal(other.zone,"block-e");
  run(other,3,60);
  assert.equal(other.pack.warning,null);
  assert.equal(other.pack.enemies.length,0);
});

test("Opérations conserve les deux ouvertures à 3 et 10 s et suspend leur préavis hors liaison",()=>{
  for(const hz of rates){
    const s=room();
    interact(hadley,s);Object.assign(s.player,{x:21,y:74});interact(hadley,s);
    observeField(s);
    run(s,1,hz);
    assert.equal(s.pack.warning.kind,"operations");
    const left=s.pack.warning.remaining;
    Object.assign(s.player,{x:51,y:58});run(s,1,hz);
    assert.equal(s.pack.warning.remaining,left);
    Object.assign(s.player,{x:21,y:74});
    const cues=[];
    for(let i=0;i<10*hz;i++){
      stepWorld(hadley,s,{fire:true},1/hz);
      cues.push(...consumeField(s).filter(c=>["vent","packWarning"].includes(c.id)));
    }
    assert.deepEqual(cues.map(c=>[c.id,c.x,c.y]),[
      ["packWarning",29,85],["vent",29,85],["packWarning",7,86],["vent",7,86]]);
    // The first notice includes the extra second spent outside the link.
    for(const i of [1,3])assert.ok(Math.abs(cues[i].tick-cues[i-1].tick-(i===1?3.5:2.5)*hz)<=1);
    assert.ok(resume(s));
  }
});

test("Un bruit attire un guerrier derrière une cloison, puis son gabarit franchit l’ouverture",()=>{
  for(const hz of rates){
    const s=room({zone:"operations",x:44,y:60}),z=getZone(hadley,s.zone);
    const e=warrior(s.zone,35,64);
    s.pack.enemies.push(e);
    assert.ok(!clearSight(z,e,s.player));
    run(s,2,hz);
    assert.equal(e.x,35);assert.equal(e.y,64);
    packNoise(s,s.player,95);
    for(let i=0;i<hz*8;i++){
      stepWorld(hadley,s,{},1/hz);
      assert.ok(!blocked(z,e.x,e.y,.32));
      if(!clearSight(z,e,s.player))assert.equal(s.hp,100);
    }
    assert.ok(e.x>40&&s.hp<100);
    assert.ok(resume(s));
  }
});

test("La meute envoie une avant-garde, deux flancs opposés et une créature en attente",()=>{
  for(const hz of rates){
    const s=horde();
    const [front,left,right,hidden]=Array.from({length:4},()=>pursuer(s,1071,420));
    run(s,1,hz);
    assert.equal(front.y,420);assert.ok(front.x<1070);
    assert.ok(left.y>421&&right.y<419);
    assert.equal(hidden.x,1071);assert.equal(hidden.moving,false);
    packNoise(s,s.player,90);
    run(s,.2,hz);
    assert.ok(hidden.moving&&hidden.x<1071);
    assert.match(packReadout(s),/Encerclement/);
  }
});

test("Barricade, générateur et porte bloquent les assaillants de horde et subissent leurs dégâts",()=>{
  for(const kind of ["barricade","generator","seal"]){
    const s=horde();
    if(kind==="seal")Object.assign(s.player,{x:1022,y:510});
    defenseAction(hadleyHorde,s,kind);
    const panel=s.defense.items[0],initial=panel.hp;
    const e=pursuer(s,panel.x+(kind==="seal"?0:5),panel.y-(kind==="seal"?5:0));
    run(s,2,60);
    assert.ok(Math.hypot(e.x-panel.x,e.y-panel.y)>=panel.radius+.45);
    assert.ok(panel.hp<initial&&panel.hp>0);
    assert.equal(s.hp,100);
    assert.ok(resume(s,hadleyHorde));
    run(s,9,60);
    assert.equal(s.defense.items.length,0);
    assert.ok(s.hp<100);
  }
});

test("Horde active sans préparation, la première embuscade arrive après 30 s aux deux cadences",()=>{
  for(const hz of rates){
    const s=beginWorld(hadleyHorde);
    observeField(s);
    let warned=0,released=0;
    for(let tick=1;tick<=40*hz;tick++){
      stepWorld(hadleyHorde,s,{},1/hz);
      if(s.horde.offers.length)chooseHorde(s,0);
      for(const cue of consumeField(s)){
        if(cue.id==="packWarning")warned=tick;
        if(cue.id==="vent")released=tick;
      }
    }
    assert.ok(warned>=30*hz);
    assert.equal(released-warned,2.5*hz);
    assert.equal(s.result,"playing");
    assert.ok(resume(s,hadleyHorde));
  }
});

test("Un conduit remplace un contact de la vague, respecte le tirage, les cartes et le plafond",()=>{
  const s=horde();
  s.horde.elapsed=s.time=35;s.horde.nextSpawn=0;
  const quiet=structuredClone(s);
  s.pack.pressure=2;packNoise(s,s.player,90);
  for(const state of [s,quiet])run(state,1/60,60);
  assert.equal(s.pack.warning.kind,"horde");
  assert.equal(s.horde.rng,quiet.horde.rng);
  assert.equal(quiet.horde.enemies.length-s.horde.enemies.length,1);
  const restored=resume(s,hadleyHorde);
  restored.horde.offers=["damage","range","armor"];
  run(restored,2,60);
  assert.deepEqual(restored.pack,s.pack);
  restored.horde.offers=[];
  while(restored.horde.enemies.length<HORDE.cap)pursuer(restored,1073,420);
  for(const state of [s,quiet,restored])run(state,2.5,60);
  assert.equal(s.horde.enemies.length,quiet.horde.enemies.length);
  assert.equal(s.horde.rng,quiet.horde.rng);
  assert.equal(restored.horde.enemies.length,HORDE.cap);
  assert.equal(restored.pack.warning,null);
  assert.ok(resume(restored,hadleyHorde));
});

test("Les parties antérieures reçoivent une meute vierge, les données corrompues sont rejetées",()=>{
  const old=beginWorld(hadley);
  for(const key of ["commandVersion","bonds","defense","pack"])delete old[key];
  assert.deepEqual(resume(old).pack,beginWorld(hadley).pack);
  const current=room();
  run(current,2.2,60,{fire:true});
  for(const change of [
    s=>delete s.pack,p=>p.pack.unknown=true,s=>s.pack.noise=101,s=>s.pack.cooldown=-1,
    s=>s.pack.trail.zone="pilot",s=>s.pack.warning.remaining=3,s=>s.pack.warning.x+=.1,
    s=>s.pack.warning.kind="horde",s=>s.pack.enemies.push(null),
    s=>s.pack.enemies.push({...warrior("operations",51,66),hp:46}),
    s=>s.pack.enemies.push({...warrior("operations",51,66),motion:{}}),
    s=>s.pack.enemies.push(...Array.from({length:3},()=>warrior("operations",51,66))),
  ]){
    const copy=structuredClone(current);change(copy);
    assert.equal(resume(copy),null,change.toString());
  }
});
