import {test} from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {beginWorld,encodeWorld,decodeWorld,nearbyAction,interact,stepWorld} from "./world-engine.mjs";
import {advanceCareer,careerFinished,careerGoal,careerReady,canContinue,missionCount,writeCareer} from "./world-career.mjs";
import {frontierEnding,frontierMeter,frontierPoints,frontierLog,nearbyFrontier,frequencyWindow,
  holdDuration,stepFrontier,RADIO_SITES} from "./world-frontier.mjs";
import {drawFrontier} from "./world-frontier-art.mjs";
import {chooseHorde} from "./world-horde.mjs";
import {fifthDebrief,frontierTour} from "../scripts/sim_frontier_v140.mjs";

// Cache immutable snapshots obtained through commands, then isolate edge cases
// by changing a single parameter (position, last instant, corrupted save, etc.).
const saves=new Map();
function read(n,tag="ready"){
  if(!saves.size){
    const {terminal}=fifthDebrief(30);
    saves.set("5complete",encodeWorld(terminal));
    frontierTour(30,terminal,{observe(_,s,phase){
      saves.set((s.career.stage+1)+phase,encodeWorld(s));
    }});
  }
  const s=decodeWorld(saves.get(n+tag),world);
  assert.ok(s,n+" "+tag);
  return s;
}
const reload=s=>decodeWorld(encodeWorld(s),world);
function here(s,id){
  const {x,y}=RADIO_SITES[id];
  Object.assign(s.player,{x,y});
}
function call(s,id){
  here(s,id);
  assert.equal(nearbyAction(world,s)?.id,id);
  interact(world,s);
  assert.ok(reload(s));
}
function until(s,n,hz=60){
  for(let i=0;i<n;i++){stepWorld(world,s,{},1/hz);while(s.horde?.offers.length)chooseHorde(s,0);} // BL-LORE-18 : prendre la carte de niveau, sinon le monde attend.
}
function connect(s,id){
  call(s,"relay");call(s,id);
  until(s,240);
  assert.equal(s.frontier.phase,"window");
}
test("a fifth debrief stays terminal until the dedicated opt-in, with a stale-tab guard",()=>{
  const s=read(5,"complete"),saved=encodeWorld(s);
  assert.ok(careerFinished(s)&&canContinue(s));
  assert.equal(missionCount(s),5);
  for(const flag of [false,true,"continue",1])assert.equal(advanceCareer(world,s,flag),null);
  const six=advanceCareer(world,s,"frontier");
  assert.equal(missionCount(six),10);assert.ok(!canContinue(six));
  assert.equal(encodeWorld(s),saved);
  assert.equal(advanceCareer(world,six,"frontier"),null);
  let disk=saved;
  const store={getItem:()=>disk,setItem:(_,text)=>{disk=text;}};
  assert.equal(writeCareer(store,world,six,saved),"saved");
  assert.equal(writeCareer(store,world,s,saved),"changed");
  assert.equal(decodeWorld(disk,world).frontier.phase,"aid");
});
test("a v139 debrief restores neutral equipment without leaking the new chapter into free play",()=>{
  const s=read(5,"complete");
  for(const k of ["frontierVersion","grid","stretcher","driver"])delete s[k];
  const loaded=reload(s);
  assert.equal(loaded.frontierVersion,140);
  assert.equal(loaded.frontier,undefined);
  assert.deepEqual(loaded.relief,s.relief);
  const six=advanceCareer(world,loaded,"frontier");
  assert.equal(six.frontier.transferred,4);assert.equal(six.frontier.condition,100);
  assert.equal(six.recovery.patient,"safe");
  const free=beginWorld(world);
  assert.deepEqual(frontierPoints(free),[]);
  assert.equal(frontierMeter(free),null);
  free.frontier=six.frontier;assert.equal(reload(free),null);
});
test("each completed assignment is required for extraction and carried once into the next shift",()=>{
  for(const [i,id] of ["aid","convoy","network","listen","beacon"].entries()){
    const s=read(i+6),end=read(i+6,"complete");
    assert.equal(s.frontier.phase,id);assert.ok(!careerReady(s));
    Object.assign(s.player,{x:world.extraction.x,y:world.extraction.y});
    interact(world,s);assert.equal(s.result,"playing");
    assert.ok(careerReady(end));
    assert.equal(careerFinished(end),i===4);
    assert.equal(end.career.history.length,Math.min(end.career.sorties,6));
  }
  assert.equal(read(7).frontier.care,read(6,"complete").stretcher.care);
  assert.equal(read(8).frontier.convoy,2);
  assert.equal(read(9).frontier.reserves,3);
  assert.equal(read(10).frontier.links,3);
});
test("the relay is mandatory, marks both choices, and accepts only a player on foot",()=>{
  const s=read(9);
  here(s,"shelter");assert.equal(nearbyFrontier(s),undefined);
  call(s,"relay");
  assert.deepEqual(frontierPoints(s).map(p=>p.id),["shelter","tower"]);
  here(s,"tower");s.seat=0;assert.equal(nearbyFrontier(s),undefined);
  s.seat=-1;call(s,"tower");
  assert.equal(careerGoal(world,s).id,"tower");
  here(s,"shelter");assert.equal(nearbyFrontier(s),undefined);
});
test("walking out pauses a link without losing progress on reload or counting travel time",()=>{
  const s=read(9);
  call(s,"relay");call(s,"shelter");until(s,60);
  const elapsed=s.frontier.elapsed;
  s.player.x+=4.01;until(s,240);
  assert.ok(frontierMeter(s).interrupted);
  const restored=reload(s);
  assert.equal(restored.frontier.elapsed,elapsed);
  here(restored,"shelter");until(restored,180);
  assert.equal(restored.frontier.phase,"window");
  assert.equal(frontierMeter(restored).left,12.5);
});
for(const hz of [30,60]){
  test("last legal tick accepts the second call, then grants a separate three seconds at "+hz+" Hz",()=>{
    const s=read(9);connect(s,"tower");
    until(s,hz*12.5-1,hz);assert.equal(s.frontier.phase,"window");
    call(s,"shelter");until(s,hz*3-1,hz);
    assert.equal(s.frontier.phase,"link");until(s,1,hz);
    assert.equal(s.frontier.links,3);assert.ok(careerReady(s));
    assert.equal(reload(s).frontier.message.id,"both");
  });
  test("exact cutoff closes only the unanswered line at "+hz+" Hz",()=>{
    for(const id of ["shelter","tower"]){
      const s=read(9);connect(s,id);until(s,hz*12.5,hz);
      here(s,id==="shelter"?"tower":"shelter");
      assert.ok(careerReady(s));assert.equal(nearbyFrontier(s),undefined);
      assert.equal(s.frontier.links,id==="shelter"?1:2);
      assert.equal(reload(s).frontier.message.id,id==="shelter"?"air":"light");
      assert.equal(frontierMeter(s),null);
    }
  });
}
test("the fallback timings and the convoy bonus apply across all circuit counts",()=>{
  for(let reserves=0;reserves<=3;reserves++){
    assert.equal(frequencyWindow({convoy:1,reserves}),6+1.5*reserves);
    assert.equal(frequencyWindow({convoy:2,reserves}),8+1.5*reserves);
    for(const links of [1,2,3])
      assert.equal(holdDuration({reserves,links}),22-2*reserves-(links===1?0:3));
  }
});
test("a beacon warning survives a save, progress pauses outside, arrivals stay capped",()=>{
  const s=read(10);call(s,"beacon");until(s,60);
  const r=reload(s);
  assert.ok(s.pack.warning?.remaining>0);assert.deepEqual(r.pack.warning,s.pack.warning);
  const before=r.frontier.elapsed;
  r.player.x-=6.1;until(r,3*60);
  assert.equal(r.frontier.elapsed,before);assert.ok(frontierMeter(r).interrupted);
  assert.equal(r.pack.enemies.length,1);assert.ok(reload(r));
  here(r,"beacon");
  for(let n=0;n<12*60;n++){
    stepWorld(world,r,{fire:true},1/60);
    assert.ok(r.pack.enemies.length<=2);
  }
  assert.ok(careerReady(r));assert.equal(r.result,"playing");
  assert.equal(frontierEnding(r),null);
});
test("a long hold sends one warning per crossing and ignores an extra step after completion",()=>{
  const s=read(10);call(s,"beacon");
  Object.assign(s.frontier,{links:1,reserves:0});
  const seen=[];
  for(let i=0;i<24*30;i++)stepFrontier(world,s,1/30,(_,__,index)=>seen.push(index));
  assert.deepEqual(seen,[0,1,2,3,4]);assert.ok(careerReady(s));
  assert.equal(s.frontier.log.filter(x=>x==="clear").length,1);
});
test("retries preserve only earned benefits, grant no duplicate kit and bound the radio log",()=>{
  const nine=read(9);connect(nine,"shelter");
  nine.result="lost";nine.hp=0;
  const replay=advanceCareer(world,reload(nine));
  assert.equal(replay.frontier.phase,"listen");assert.equal(replay.frontier.links,0);
  assert.equal(replay.career.kits,nine.career.kits);
  const end=read(9,"complete");end.career.kits=0;
  let s=advanceCareer(world,end);
  assert.equal(s.career.kits,1);
  for(let i=0;i<20;i++){
    s.result="lost";s.hp=0;
    s=advanceCareer(world,reload(s));
    assert.equal(s.career.kits,1);assert.equal(s.frontier.links,3);
    assert.equal(s.frontier.phase,"beacon");assert.equal(s.grid.phase,"stable");
  }
  assert.equal(frontierLog(reload(s)).length,16);
});
test("every condition of the full ending matters, including a loss during final extraction",()=>{
  const s=read(10,"complete");
  assert.equal(frontierEnding(s).id,"dawn");
  for(const [k,v] of Object.entries({care:79,condition:79,reserves:2,convoy:1,transferred:3})){
    const changed=structuredClone(s);changed.frontier[k]=v;
    assert.equal(frontierEnding(changed).id,"echo",k);
  }
  Object.assign(s.frontier,{care:80,condition:80});
  assert.equal(frontierEnding(s).id,"dawn");
  s.squad.members[0].hp=0;assert.equal(frontierEnding(s).id,"echo");
  s.frontier.links=1;assert.equal(frontierEnding(s).id,"refuge");
  s.frontier.links=2;assert.equal(frontierEnding(s).id,"passage");
  s.result="lost";assert.equal(frontierEnding(s),null);
});
test("incomplete versions, injected calls, fabricated timers and inconsistent state fail closed",()=>{
  const s=read(9);
  for(const key of ["frontierVersion","grid","stretcher","driver","frontier","recovery"]){
    const broken=structuredClone(s);delete broken[key];assert.equal(reload(broken),null,key);
  }
  for(const patch of [{log:["constructor"]},{log:[]},{log:Array(17).fill("listen")},
      {message:{...s.frontier.message,text:"injected"}},{message:{...s.frontier.message,until:999}},
      {phase:"choose"},{phase:"done",first:"tower",links:2},{first:"tower"},{links:-1},
      {extra:1},{reserves:1},{transferred:1},{convoy:0},{condition:101},{care:-1},{elapsed:1}]){
    const broken=structuredClone(s);Object.assign(broken.frontier,patch);
    assert.equal(reload(broken),null,JSON.stringify(patch));
  }
  connect(s,"shelter");s.frontier.elapsed=12.5;assert.equal(reload(s),null);
});
test("the field drawing names both sites, respects reduced motion and retains the final beacon",()=>{
  const s=read(9);call(s,"relay");
  function paint(s,reduced){
    const calls=[],ctx=new Proxy({
      measureText:text=>({width:6*text.length}),createRadialGradient:()=>({addColorStop(){}})
    },{get:(target,k)=>target[k]??((...args)=>{calls.push([k,...args]);})});
    drawFrontier(ctx,s,{x:990,y:390,w:100,h:90,scale:12},reduced);
    assert.equal(calls.filter(([k])=>k==="save").length,calls.filter(([k])=>k==="restore").length);
    return calls;
  }
  const labels=calls=>calls.filter(([k])=>k==="fillText").map(([,label])=>label);
  const still=paint(s,true);s.time+=1;
  assert.deepEqual(still,paint(s,true));assert.notDeepEqual(still,paint(s,false));
  assert.deepEqual(labels(still),["RELAIS   /   06","TOUR   /   EST","POMPES / NORD"]);
  const end=read(10,"complete");end.frontier.links=2;
  assert.deepEqual(labels(paint(end,false)),["BALISE   /   10"]);
});

// From a played eighth deployment, let the entire network burn out. After
// a real defeat the bypasses must still lead to an extractable final sortie.
for(const hz of [30,60])test("a blackout and a lost sortie still allow a solo extraction at "+hz+" Hz",()=>{
  let s=read(8);
  function walk(x,y,id){
    for(let i=0;i<20*hz;i++){
      const dx=x-s.player.x,dy=y-s.player.y,d=Math.hypot(dx,dy);
      if(d<.08){
        if(id){
          const action=nearbyAction(world,s);
          assert.equal(action?.id??action?.type,id);
          interact(world,s);
          s=reload(s);assert.ok(s,id);
        }
        return;
      }
      const scale=1/Math.max(7/hz,d);
      stepWorld(world,s,{x:dx*scale,y:dy*scale,sprint:true},1/hz);
      while(s.horde?.offers.length)chooseHorde(s,0); // BL-LORE-18 : prendre la carte de niveau, sinon le monde attend.
      assert.equal(s.result,"playing","Failed at "+s.time);
    }
    assert.fail("Blocked on way to "+x+","+y);
  }
  const exit=()=>{
    walk(world.extraction.x,world.extraction.y,"extract");
    assert.equal(s.result,"complete");
    if(!careerFinished(s))s=advanceCareer(world,s);
  };
  walk(1054,447);walk(1054,431,"start");until(s,60*hz,hz);
  assert.deepEqual(s.grid.cells.map(c=>c.circuit),[0,0,0]);
  walk(1056,431);walk(1056,418.3);until(s,hz*15,hz);
  assert.equal(s.result,"lost");
  const grid=s.grid;
  s=advanceCareer(world,reload(s));until(s,10*hz,hz);
  assert.deepEqual(s.grid,{...grid,paused:true});
  walk(1054,447);walk(1056,431);walk(1056,423);
  walk(1064,423,"lock0");walk(1080,423,"lock1");
  for(const [n,x] of [[2,1088],[1,1072],[0,1056]]){
    walk(x,423,"valve"+n);
    walk(x,418.3,"break"+n);walk(x,418.3,"patch"+n);
    walk(x,409,"fix"+n);walk(x,423);
  }
  walk(1056,431);walk(1054,431,"restart");
  assert.ok(careerReady(s));walk(1054,447);exit();
  assert.equal(s.frontier.reserves,0);
  walk(1019,418,"relay");walk(1019,402,"shelter");until(s,4*hz,hz);
  assert.equal(frontierMeter(s).left,8);
  until(s,8*hz,hz);assert.ok(careerReady(s));exit();
  walk(1034,459,"beacon");assert.equal(frontierMeter(s).left,22);
  for(let n=0;n<22*hz;n++)stepWorld(world,s,{fire:true},1/hz);
  assert.ok(careerReady(s));exit();
  assert.equal(frontierEnding(s).id,"refuge");
  assert.equal(s.career.sorties,10);
});
