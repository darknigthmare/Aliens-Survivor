// Campagne jouée par les commandes du moteur. Aucune position ni victoire injectée.
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
import {fifthDebrief,frontierTour} from "./sim_frontier_v140.mjs";
import {hadley as world} from "../prototype/world-hadley.mjs";
import {stepWorld,interact,nearbyAction,encodeWorld,decodeWorld} from "../prototype/world-engine.mjs";
import {advanceCareer,careerReady,careerFinished} from "../prototype/world-career.mjs";
import {frontierEnding} from "../prototype/world-frontier.mjs";
import {recorderPoint} from "../prototype/world-recorder.mjs";
import {mobilize} from "../prototype/world-specialists.mjs";
import {commandSquad} from "../prototype/world-squad.mjs";

export function tenthDebrief(hz,links=3,terminal=fifthDebrief(hz).terminal){
  let end;
  frontierTour(hz,terminal,{first:links===2?"tower":"shelter",both:links===3,observe(_,s,phase){
    if(phase==="complete"&&s.career.stage===9)end=s;
  }});
  assert.equal(end.frontier.links,links);
  return end;
}

export function flyLog(end,hz,crew=6,observe=()=>{}){
  let s=advanceCareer(world,end,"recorder"),restores=0,ambushes=0;
  const phases=[];
  function save(){
    const snapshot=encodeWorld(s),loaded=decodeWorld(snapshot,world);
    assert.ok(loaded,"Reprise refusée à "+s.frontier.phase+" / "+s.frontier.elapsed);
    assert.deepEqual(loaded.frontier,s.frontier);restores++;s=loaded;
    if(phases.at(-1)!==s.frontier.phase)phases.push(s.frontier.phase);
    observe(s,snapshot);
  }
  function tick(input={}){
    const was=s.pack.warning;
    stepWorld(world,s,input,1/hz);
    if(!was&&s.pack.warning)ambushes++;
    assert.equal(s.result,"playing","Échec à "+s.time);
  }
  function toward(p,fire=false){
    const x=p.x-s.player.x,y=p.y-s.player.y,d=Math.hypot(x,y);
    if(d<.12){tick({fire});return;}
    const r=1/Math.max(7/hz,d);
    tick({x:x*r,y:y*r,sprint:true,fire});
  }
  function walk(p){
    for(let i=0;i<hz*25;i++){
      if(Math.hypot(p.x-s.player.x,p.y-s.player.y)<.13)return;
      toward(p);
    }
    assert.fail("Passage bloqué vers "+JSON.stringify(p));
  }
  function use(){
    const p=recorderPoint(s.frontier);walk(p);
    assert.equal(nearbyAction(world,s)?.id,p.id);
    assert.ok(interact(world,s));save();
  }
  function escort(phase){
    assert.equal(s.frontier.phase,phase);
    for(let i=0;s.frontier.phase===phase&&i<30*hz;i++){
      toward(recorderPoint(s.frontier),true);
      if(i===hz*3||i===hz*8)save();
    }
    assert.notEqual(s.frontier.phase,phase);
    save();
  }
  save();
  for(let i=0;i<Math.min(3,crew);i++)interact(world,s);
  if(crew===6)mobilize(world,s);
  assert.equal(s.squad.members.filter(m=>m.recruited).length,crew);
  if(crew)commandSquad(world,s,"rally");
  if(s.frontier.links!==3){
    use();
    for(let i=0;i<6*hz&&s.frontier.phase==="patching";i++){
      tick();if(i===hz)save();
    }
    save();
  }
  use();escort("outbound");use();escort("inbound");
  assert.ok(careerReady(s));walk(world.extraction);
  for(let i=0;i<4*hz;i++)tick({fire:true});
  assert.match(interact(world,s),/Extraction/);save();
  assert.ok(careerFinished(s));assert.equal(advanceCareer(world,s),null);
  return {hz,crew,links:s.frontier.links,phases,restores,ambushes,seconds:+s.time.toFixed(2),hp:s.hp,ending:frontierEnding(s).id};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const runs=[];
  for(const hz of [30,60]){
    const {terminal}=fifthDebrief(hz);
    for(const links of [1,2,3]){
      const end=tenthDebrief(hz,links,terminal);
      for(const size of [0,6])runs.push(flyLog(end,hz,size));
    }
  }
  console.log(JSON.stringify(runs,null,2));
}
