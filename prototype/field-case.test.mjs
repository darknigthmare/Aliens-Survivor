import test from "node:test";
import assert from "node:assert/strict";
import {create,step,needed,choose,upgradeOffers,clearLine,doorCenter,DOOR_DEFS,toggleDoor} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {requisition} from "./requisitions.mjs";
import {fieldCaseCapacity,validFieldCase} from "./field-case.mjs";
import {sampleGamepad} from "./gamepad.mjs";

function quietRun(mission) {
  const run=create(17,"weapon_m41a",mission);
  run.nextSpawn=30000;
  return run;
}
function advance(run,ticks,input={}) { for (let i=0;i<ticks;i++) step(run,input); }

test("une mallette reste au sol, exige une seconde continue et conserve sa réserve au ramassage",()=>{
  const run=quietRun("mission_salvage");
  run.p.hp=89;
  step(run,{medical:true});
  advance(run,29);
  const site=run.fieldCase.site;
  run.p.x=site.x+62;
  step(run,{medical:true});
  assert.equal(run.fieldCase.site,site);
  assert.equal(site.progress,0);
  run.p.x=site.x;
  advance(run,59);
  assert.equal(run.p.hp,89);
  const saved=restoreRun(serializeRun(run));
  step(saved,{});
  assert.equal(saved.p.hp,93);
  assert.equal(saved.fieldCase.reserve,20);
  step(saved,{medical:true});
  assert.equal(saved.fieldCase.site,null);
  assert.equal(saved.fieldCase.reserve,20);
  advance(saved,60);
  assert.equal(saved.p.hp,93);
});

test("les réquisitions de capacité et de ravitaillement affichent et appliquent le gain annoncé",()=>{
  const run=quietRun("mission_extract");
  run.p.level=2;
  run.p.xp=needed(run.p);
  step(run,{});
  assert.ok(run.offers.includes("medical:capacity"));
  assert.ok(requisition(run,"medical:capacity").detail.includes("24 → 36"));
  assert.ok(choose(run,"medical:capacity"));
  assert.equal(run.fieldCase.reserve,36);
  assert.equal(fieldCaseCapacity(run.fieldCase.rank),36);
  run.fieldCase.reserve=0;
  run.p.xp=needed(run.p);
  step(run,{});
  assert.ok(run.offers.includes("medical:refill"));
  assert.ok(requisition(run,"medical:refill").detail.includes("0 → 36"));
  const saved=restoreRun(serializeRun(run));
  assert.ok(choose(saved,"medical:refill"));
  assert.equal(saved.fieldCase.reserve,36);
  saved.fieldCase.rank=3;saved.p.level=9;
  assert.ok(!upgradeOffers(saved).includes("medical:capacity"));
});

test("pas de sursoin, de consommation à pleine santé ou de soins au travers d’un sas",()=>{
  const run=quietRun("mission_extract");
  run.p.hp=99;
  step(run,{medical:true});advance(run,125);
  assert.equal(run.p.hp,100); assert.equal(run.fieldCase.reserve,23);
  step(run,{medical:true});
  const door=DOOR_DEFS[0], c=doorCenter(door);
  run.p.x=c.x;run.p.y=c.y;
  step(run,{medical:true});
  run.p.x=c.x-48;
  assert.equal(toggleDoor(run,door.id),false);
  const x=door.x*32-13;
  run.fieldCase.site.x=x;run.fieldCase.site.y=c.y;
  assert.ok(toggleDoor(run,door.id));
  run.p.x=(door.x+door.w)*32+10;run.p.y=c.y;
  assert.equal(clearLine(run.grid,run.fieldCase.site,run.p),false);
  run.p.hp=81;
  advance(run,60);
  assert.equal(run.p.hp,81);
});

test("une ancienne sauvegarde obtient le kit seulement dans ses deux contrats, RB agit sur le front du bouton",()=>{
  for(const mission of ["mission_extract","mission_salvage","mission_seegson_lockdown","mission_queen_lv426"]) {
    const doc=JSON.parse(serializeRun(create(2,"weapon_m41a",mission)));delete doc.run.fieldCase;
    const run=restoreRun(JSON.stringify(doc));
    assert.equal(!!run.fieldCase,["mission_extract","mission_salvage"].includes(mission));
    if(run.fieldCase) {
      run.fieldCase.rank=4;
      assert.throws(()=>restoreRun(serializeRun(run)),/mallette/);
      assert.equal(validFieldCase({rank:1,reserve:24,site:{x:0,y:0,openedAt:0,progress:60}},0,()=>true),false);
    }
  }
  const pad={index:0,buttons:[],axes:[]},idle=sampleGamepad(pad);
  pad.buttons[5]={pressed:true};
  const pressed=sampleGamepad(pad,idle);
  assert.ok(pressed.edges.has("medical"));
  assert.equal(sampleGamepad(pad,pressed).edges.size,0);
});

test("une réquisition peut être renouvelée une fois par partie, même après une reprise du choix",async()=>{
  const {refreshRequisitions,refreshedOffers}=await import("./core.mjs");
  const run=quietRun("mission_extract");
  run.p.xp=needed(run.p);
  step(run,{});
  const original=run.offers.slice();
  const originalSave=JSON.parse(serializeRun(run));
  delete originalSave.run.requisitionRefresh;
  const resumed=restoreRun(JSON.stringify(originalSave));
  assert.equal(resumed.requisitionRefresh,true);
  assert.equal(refreshedOffers(resumed).length,3);
  assert.ok(refreshRequisitions(resumed));
  assert.ok(resumed.offers.every(id=>!original.includes(id)));
  const after=restoreRun(serializeRun(resumed));
  assert.equal(after.requisitionRefresh,false);
  assert.deepEqual(after.offers,resumed.offers);
  assert.ok(!refreshRequisitions(after));
  assert.ok(choose(after,after.offers[0]));
  assert.equal(after.state,"run");
  const scripted=create(8,"weapon_m41a","mission_seegson_lockdown");
  scripted.state="upgrade";
  assert.deepEqual(refreshedOffers(scripted),[]);
});
