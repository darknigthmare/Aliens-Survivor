import {test} from "node:test";
import assert from "node:assert/strict";
import {beginWorld,boardOrLeave,stepWorld,nearbyAction,interact,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {startCareer,advanceCareer} from "./world-career.mjs";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {heldCrate,freightAction} from "./world-freight.mjs";
import {nearbyRecovery} from "./world-recovery.mjs";
import {worksAction,worksLoad,worksGoal,worksStatus,WORKS} from "./world-works.mjs";
import {drawWorksFloor,drawWorks} from "./world-works-art.mjs";
import {runWorks} from "../scripts/pilot_works_v141.mjs";

const reload=(s,w=world)=>decodeWorld(encodeWorld(s),w);
const at=(s,x,y=451)=>Object.assign(s.player,{x,y});
function seat(s,x=1037.6){
  const v=s.vehicles.find(v=>v.kind==="loader");
  v.x=x;v.y=451;v.heading=0;at(s,x);
  boardOrLeave(world,s);
  assert.equal(s.vehicles[s.seat],v);
  return v;
}
function tick(s,n=1,input={},w=world){
  for(let i=0;i<n;i++)stepWorld(w,s,input,1/60);
}
function lift(s){
  const v=seat(s);
  assert.equal(nearbyAction(world,s)?.id,"grip");interact(world,s);
  assert.ok(worksLoad(s));return v;
}
function pointed(s,v,x){
  v.x=x;at(s,x);v.speed=0;
}
test("a real 1.40-shaped save receives four neutral layers only on Hadley",()=>{
  for(const w of [world,hadleyHorde,...otherWorlds]){
    const s=beginWorld(w),updated=w.id==="hadley"||w.id==="hadley-horde";
    const old=structuredClone(s);
    delete old.responseVersion;
    for(const k of ["works","colony","convoy","medevac"])delete old[k];
    const restored=reload(old,w);assert.ok(restored,w.id);
    assert.equal(restored.responseVersion,141);
    for(const k of ["works","colony","convoy","medevac"]){
      assert.equal(!!restored[k],updated,k+" "+w.id);
      assert.deepEqual(restored[k],s[k]);
    }
    assert.deepEqual(restored.freight,s.freight);
    assert.deepEqual(restored.stretcher,s.stretcher);
  }
});
test("partial layers, invalid intervals and false completion flags cannot enter saves",()=>{
  for(const key of ["works","medevac","colony","convoy","responseVersion"]){
    const s=beginWorld(world);delete s[key];assert.equal(reload(s),null,key);
  }
  for(const edit of [{elapsed:1},{phase:"complete"},{index:4},{braced:true},{powered:true},
      {index:1,phase:"ready",driven:2},{extra:true},{phase:"rig",method:"winch",elapsed:1}]){
    const s=beginWorld(world);Object.assign(s.works,edit);
    assert.equal(reload(s),null,JSON.stringify(edit));
  }
  const s=beginWorld(world);s.responseVersion=142;assert.equal(reload(s),null);
  const remote=otherWorlds[0],x=beginWorld(remote);x.works=s.works;
  assert.equal(reload(x,remote),null);
});
for(const hz of [30,60]){
  for(const foot of [false,true])test("three full construction tasks, reload during every operation, "+hz+" Hz "+(foot?"on foot":"in loader"),()=>{
    const s=beginWorld(world);let checks=0;
    const r=runWorks(world,s,hz,{foot,observe(w,s){
      const copy=reload(s);assert.ok(copy);assert.deepEqual(copy.works,s.works);
      assert.deepEqual(worksLoad(copy),worksLoad(s));checks++;
    }});
    assert.equal(checks,foot?9:12);
    assert.equal(s.works.driven,foot?0:3);assert.equal(r.fuel===100,foot);
    assert.equal(worksGoal(world,s),undefined);assert.equal(worksStatus(s),null);
    assert.equal(s.freight.supplies,0);assert.equal(heldCrate(s),undefined);
    assert.equal(worksAction(world,s,"secure"),"");assert.ok(reload(s));
  });
}
test("the loading cradle requires stopped, free, correctly oriented grippers",()=>{
  const s=beginWorld(world),v=seat(s);
  v.heading=Math.PI;assert.equal(worksAction(world,s,"grip"),"");
  v.heading=0;v.speed=.2;assert.equal(worksAction(world,s,"grip"),"");
  v.speed=0;s.recovery.patient="carried";assert.equal(worksAction(world,s,"grip"),"");
  s.recovery.patient="waiting";s.freight.crates[0].state="held";
  assert.equal(worksAction(world,s,"grip"),"");
  s.freight.crates[0].state="waiting";interact(world,s);
  assert.equal(s.works.phase,"carry");assert.equal(heldCrate(s),undefined);
  assert.equal(freightAction(world,s),undefined);
  assert.equal(nearbyRecovery(world,s),null);
  assert.equal(nearbyAction(world,s).id,"reset");
  interact(world,s);assert.equal(s.works.phase,"idle");assert.ok(reload(s));
});
test("a suspended load slows travel and the fork extension stops before a thin wall",()=>{
  const s=beginWorld(world),v=lift(s);
  const wall={...world,zones:world.zones.map(z=>z.id==="lv426"?{...z,walls:[[1042,447,.06,8]]}:z)};
  tick(s,36,{forward:1},wall);
  assert.ok(v.speed>0&&v.speed<=4.2*.65);
  tick(s,120,{forward:1},wall);
  assert.ok(worksLoad(s).x+.7<=1042);assert.ok(v.x>1039);assert.equal(v.speed,0);
  assert.ok(reload(s,wall));assert.equal(s.works.index,0);
});
test("parking, rotation and cancel leave the load on its original machine without duplicating it",()=>{
  const s=beginWorld(world),v=lift(s);
  pointed(s,v,1049.38);
  interact(world,s);tick(s,60);
  assert.equal(s.works.phase,"secure");assert.ok(worksStatus(s).percent>49);
  tick(s,1,{turn:1});assert.equal(s.works.phase,"carry");assert.equal(s.works.elapsed,0);
  interact(world,s);tick(s,45);interact(world,s);assert.equal(s.works.phase,"carry");
  interact(world,s);tick(s,10);boardOrLeave(world,s);
  assert.equal(s.seat,-1);assert.equal(s.works.phase,"carry");assert.ok(reload(s));
  assert.equal(worksGoal(world,s).x,v.x);
  boardOrLeave(world,s);interact(world,s);tick(s,119);
  assert.equal(s.works.index,0);tick(s);assert.equal(s.works.index,1);
  assert.equal(s.works.driven,1);assert.equal(worksLoad(s),null);
});
test("the gantry cancels if its operator leaves and cannot tick behind a choice",()=>{
  const s=beginWorld(world);at(s,1040);
  interact(world,s);tick(s,120);assert.ok(worksStatus(s).percent>19);
  tick(s,60,{y:-1});assert.equal(s.works.phase,"idle");assert.equal(s.works.elapsed,0);
  const h=beginWorld(hadleyHorde);at(h,1040);
  interact(hadleyHorde,h);assert.equal(h.works.phase,"rig");
  h.horde.offers=["power"];tick(h,120,{},hadleyHorde);
  assert.equal(h.works.elapsed,0);assert.equal(worksAction(hadleyHorde,h,"cancel"),"");
});
test("installed systems survive a failed deployment, a suspended load goes back into its cradle",()=>{
  for(const count of [0,1,2,3]){
    const s=startCareer(world);let before;
    runWorks(world,s,30,{observe(_,s,id){
      if(s.works.index===count&&id===(count===3?"installed":"grip"))before=structuredClone(s);
    }});
    before.result="lost";before.hp=0;
    const next=advanceCareer(world,reload(before));
    assert.equal(next.works.index,count);
    assert.equal(next.works.powered,count>=2);assert.equal(next.works.braced,count===3);
    assert.equal(next.works.driven,count);assert.equal(worksLoad(next),null);
    assert.ok(reload(next));
  }
});
test("art tracks the loaded attachment in eight headings, clips distant bays and freezes decorative motion",()=>{
  const s=beginWorld(world),v=lift(s);
  function paint(reduced,x=1028){
    const calls=[],ctx=new Proxy({
      globalAlpha:1,measureText:t=>({width:t.length*6}),createRadialGradient:()=>({addColorStop(){}})
    },{get:(g,k)=>g[k]??((...args)=>{calls.push([k,...args]);})});
    const camera={x,y:437,w:78,h:33,scale:18};
    drawWorksFloor(ctx,s,camera,reduced);drawWorks(ctx,s,camera,reduced);
    assert.equal(calls.filter(([id])=>id==="save").length,calls.filter(([id])=>id==="restore").length);
    return calls;
  }
  for(let i=0;i<8;i++){
    v.heading=i*Math.PI/4;
    const a=worksLoad(s);
    assert.ok(paint(false).some(([id,x,y])=>id==="translate"&&x===a.x&&y===a.y));
  }
  const still=paint(true);s.time+=1;assert.deepEqual(paint(true),still);
  assert.deepEqual(paint(false,3000),[]);assert.equal(WORKS.length,3);
});
