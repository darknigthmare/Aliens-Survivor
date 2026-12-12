// Start on the surface on foot. Only movement, boarding and E are used.
// The observer can verify intermediate snapshots without editing the route.
import assert from "node:assert/strict";
import {boardOrLeave,interact,nearbyAction,stepWorld} from "../prototype/world-engine.mjs";
import {WORKS,SECURE_SECONDS,RIG_SECONDS} from "../prototype/world-works.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";

export function runWorks(world,s,hz,{foot=false,observe}={}){
  assert.ok([30,60].includes(hz));
  assert.equal(s.zone,"lv426");assert.equal(s.seat,-1);assert.equal(s.works.phase,"idle");
  const start=s.time,loader=s.vehicles.find(v=>v.kind==="loader");
  const actions=[];
  function tick(input={}){
    if(s.horde?.offers.length)assert.ok(chooseHorde(s,0));
    stepWorld(world,s,input,1/hz);
    assert.equal(s.result,"playing","Interrupted at "+s.time);
  }
  function walk(x,y){
    for(let i=0;i<20*hz;i++){
      const dx=x-s.player.x,dy=y-s.player.y,d=Math.hypot(dx,dy);
      if(d<.08)return;
      const scale=1/Math.max(7/hz,d);
      tick({x:dx*scale,y:dy*scale,sprint:true});
    }
    assert.fail("Blocked on foot near "+x);
  }
  function drive(x){
    for(let i=0;i<20*hz;i++){
      const d=x-loader.x;
      if(d<=.12&&loader.speed===0){assert.ok(Math.abs(d)<.3);return;}
      if(d<=.12)tick({brake:true});
      else tick({forward:Math.min(1,d*.62)});
    }
    assert.fail("Loader blocked at "+loader.x);
  }
  function use(id){
    if(s.horde?.offers.length)assert.ok(chooseHorde(s,0));
    const a=nearbyAction(world,s);
    assert.equal(a?.id,id,JSON.stringify(a));assert.equal(a.type,"works");
    interact(world,s);actions.push(id);observe?.(world,s,id);
  }
  if(!foot){
    walk(loader.x,loader.y);boardOrLeave(world,s);
    assert.equal(s.vehicles[s.seat],loader);assert.equal(loader.heading,0);
  }
  for(const [i,job] of WORKS.entries()){
    if(foot){
      walk(job.from.x,job.from.y);use("rig");
    }else{
      drive(job.from.x-2.4);use("grip");drive(job.to.x-1.62);use("secure");
    }
    for(let k=0;k<hz*(foot?RIG_SECONDS:SECURE_SECONDS);k++){
      tick();
      if(k===hz)observe?.(world,s,"progress");
    }
    observe?.(world,s,"installed");
    assert.equal(s.works.index,i+1);
    assert.equal(s.works.phase,i===2?"complete":"ready");
  }
  if(!foot)boardOrLeave(world,s);
  assert.equal(s.seat,-1);
  assert.equal(s.works.powered,true);assert.equal(s.works.braced,true);
  return {method:foot?"winch":"loader",actions,driven:s.works.driven,
    seconds:+(s.time-start).toFixed(3),fuel:+loader.maintenance.fuel.toFixed(3)};
}
