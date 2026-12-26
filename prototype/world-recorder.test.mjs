import test from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {decodeWorld,encodeWorld,interact,nearbyAction,stepWorld} from "./world-engine.mjs";
import {MISSIONS,advanceCareer,careerReady,careerFinished,canRecoverLog,writeCareer,missionCount,careerGoal} from "./world-career.mjs";
import {frontierMeter,frontierEnding,frontierPoints} from "./world-frontier.mjs";
import {drawFrontier,drawRecorder} from "./world-frontier-art.mjs";
import {recorderPoint,recorderTeam,tracks} from "./world-recorder.mjs";
import {tenthDebrief,flyLog} from "../scripts/sim_recorder_v144.mjs";

const stored=new Map();
function read(phase){
  if(!stored.size){
    const end=tenthDebrief(30);
    stored.set("ten",encodeWorld(end));
    flyLog(end,30,6,(s,snapshot)=>{
      if(!stored.has(s.frontier.phase))stored.set(s.frontier.phase,snapshot);
      if(s.frontier.phase==="inbound"&&s.frontier.elapsed>0)stored.set("moving",snapshot);
      if(s.result==="complete")stored.set("end",snapshot);
    });
  }
  const s=decodeWorld(stored.get(phase),world);assert.ok(s,phase);return s;
}
const reload=s=>decodeWorld(encodeWorld(s),world);
function stand(s,p){
  Object.assign(s.player,{x:p.x,y:p.y});
}
test("le bilan dix attend un accord distinct, reste lisible et protège un onglet en retard",()=>{
  const old=read("ten"),before=encodeWorld(old);
  assert.equal(MISSIONS.length,11);assert.equal(MISSIONS[10].title,"La boîte noire");
  assert.ok(careerFinished(old)&&canRecoverLog(old));assert.equal(missionCount(old),10);
  assert.equal(frontierEnding(old).id,"dawn");
  for(const arg of [true,false,"frontier",11,"flight"])assert.equal(advanceCareer(world,old,arg),null);
  const start=advanceCareer(world,old,"recorder");
  assert.equal(encodeWorld(old),before);assert.equal(missionCount(start),11);
  assert.ok(!careerFinished(start)&&!canRecoverLog(start));
  assert.equal(start.frontier.phase,"launch");
  let value=before;
  const store={getItem:()=>value,setItem:(_,v)=>{value=v;}};
  assert.equal(writeCareer(store,world,start,before),"saved");
  assert.equal(writeCareer(store,world,old,before),"changed");
  assert.equal(decodeWorld(value,world).career.stage,10);
});

test("une liaison absente impose son poste, arrêt du couplage hors zone et maintien du choix historique",()=>{
  for(const links of [1,2]){
    const old=read("ten");
    old.frontier.links=links;old.frontier.first=links===1?"shelter":"tower";
    const s=advanceCareer(world,reload(old),"recorder");
    assert.equal(s.frontier.phase,links===1?"navPatch":"airPatch");
    const p=careerGoal(world,s);stand(s,p);
    assert.equal(nearbyAction(world,s).id,p.id);
    interact(world,s);
    for(let i=0;i<60;i++)stepWorld(world,s,{},1/60);
    const value=s.frontier.elapsed;
    assert.ok(value>.9);s.player.x+=5;
    for(let i=0;i<40;i++)stepWorld(world,s,{},1/60);
    assert.equal(s.frontier.elapsed,value);assert.ok(frontierMeter(s).interrupted);
    stand(s,p);
    for(let i=0;i<120;i++)stepWorld(world,s,{},1/60);
    assert.equal(s.frontier.phase,"launch");assert.equal(reload(s).frontier.links,links);
  }
});

test("le drone attend le joueur, le véhicule et la pause ne permettent pas de sauter une étape",()=>{
  const s=read("outbound"),p=recorderPoint(s.frontier);
  assert.equal(frontierPoints(s)[0].route,"frontier-drone");
  assert.equal(frontierMeter(s).unit,"m");
  assert.ok(!careerReady(s));
  assert.equal(recorderTeam(s,p),2);
  for(const m of s.squad.members)m.hp=0;
  assert.equal(recorderTeam(s,p),0);
  stand(s,world.extraction);interact(world,s);
  assert.equal(s.result,"playing");
  stepWorld(world,s,{},1/60);
  assert.equal(s.frontier.elapsed,0);assert.ok(frontierMeter(s).interrupted);
  stand(s,p);s.seat=0;
  assert.ok(frontierMeter(s).interrupted);
  s.seat=-1;stepWorld(world,s,{},1/60);
  assert.ok(s.frontier.elapsed>0);
  const paused=read("moving"),elapsed=paused.frontier.elapsed;
  stand(paused,world.extraction);paused.player.x-=20;
  stepWorld(world,paused,{},1/60);
  assert.equal(reload(paused).frontier.elapsed,elapsed);
});

test("la reprise refuse les distances hors trajet, les faux appels et les sauts de phase",()=>{
  for(const edit of [
    f=>{f.elapsed=-.2;},f=>{f.elapsed=tracks.inbound.length;},
    f=>{f.phase="done";f.elapsed=0;},f=>{f.log.splice(-2,1);},
    f=>{f.phase="archived";},f=>{f.message.text="inconnu";},
    f=>{f.phase="escort";},f=>{f.links=0;}
  ]){
    const s=read("moving");edit(s.frontier);assert.equal(reload(s),null);
  }
  const forged=read("ten");
  forged.career.stage=10;assert.equal(reload(forged),null);
});

test("une défaite relance le vol sans effacer les pertes ni multiplier les primes",()=>{
  const s=read("moving");
  const m=s.squad.members[0];m.hp=0;s.hp=0;s.result="lost";
  const retry=advanceCareer(world,s);
  assert.ok(reload(retry));assert.equal(retry.career.stage,10);
  assert.equal(retry.frontier.phase,"launch");assert.equal(retry.frontier.elapsed,0);
  assert.equal(retry.career.kits,s.career.kits);
  assert.equal(retry.career.roster[m.id].lost,true);
  assert.equal(advanceCareer(world,s,"recorder"),null);
  const done=read("end");assert.ok(careerFinished(done));
  assert.equal(frontierEnding(done).id,"intact");
  done.squad.members[0].hp=0;
  const ending=frontierEnding(done);assert.equal(ending.id,"names");
  assert.ok(ending.text.includes(m.name));
  for(const extend of [true,false,"recorder","frontier"])assert.equal(advanceCareer(world,done,extend),null);
});

test("la trajectoire, les turbines et le boîtier respectent la caméra et les effets réduits",()=>{
  const s=read("moving");
  function paint(x,reduced){
    const before=encodeWorld(s),ops=[];let depth=0;
    const g=new Proxy({},{
      get:(obj,k)=>obj[k]??((...args)=>{
        if(k==="save")depth++;if(k==="restore")assert.ok(--depth>=0);
        for(const v of args)if(typeof v==="number")assert.ok(Number.isFinite(v));
        ops.push([k,obj.fillStyle,...args]);
      })
    });
    const camera={x,y:415,w:90,h:60,scale:15};
    drawFrontier(g,s,camera,reduced);drawRecorder(g,s,camera,reduced);
    assert.equal(depth,0);assert.equal(encodeWorld(s),before);
    return ops;
  }
  assert.deepEqual(paint(0,false),[]);
  const a=paint(983,false),b=paint(983,true);
  assert.ok(a.some(([,color])=>color==="#e38535"));
  s.time+=.1;
  assert.notDeepEqual(paint(983,false),a);assert.deepEqual(paint(983,true),b);
});
