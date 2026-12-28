import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,getZone,blocked,stepWorld,interact,nearbyAction,routePortal,encodeWorld,decodeWorld,boardOrLeave} from "./world-engine.mjs";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {startCareer} from "./world-career.mjs";
import {defenseAction} from "./world-defense.mjs";
import {stretcherAction,stretcherStatus,stretcherActive} from "./world-stretcher.mjs";
import {wardEntry,wardGoal,WARD_ROUTE,WARD_EXITS,NOA} from "./world-ward.mjs";
import {interventionGoal,interventionPoints,sectorPassage} from "./expedition-interventions.mjs";
import {medevacAction,medevacStatus} from "./world-medevac.mjs";
import {drawStretcher} from "./world-stretcher-art.mjs";

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const save=s=>decodeWorld(encodeWorld(s),world);
const frame=(s,n=1,keys={})=>{for(let i=0;i<n;i++)stepWorld(world,s,keys,1/60);};
const act=(s,id,member="ward")=>stretcherAction(world,s,id,member);

function clinic(crew=true){
  const s=beginWorld(world);
  if(crew)for(let i=0;i<3;i++)interact(world,s);
  s.zone=NOA.zone;s.visited.push(s.zone);
  Object.assign(s.player,{x:NOA.x-1,y:NOA.y});
  s.squad.members.forEach((m,i)=>{
    if(m.recruited)Object.assign(m,{zone:s.zone,x:NOA.x+2,y:NOA.y+i});
  });
  return s;
}

function guide(s,hz,collect=false){
  const p=s.player;
  for(let i=0;i<120*hz;i++){
    const goal=interventionGoal(world,s,collect?WARD_ROUTE:"next");
    assert.equal(goal?.route,WARD_ROUTE);
    const target=goal.zone===s.zone?sectorPassage(s,goal):
      wardEntry(world,s,goal)??routePortal(world,s.zone,goal.zone);
    const d=dist(target,p);
    if((collect||s.stretcher.phase==="carry")&&!target.detour&&d<.2)return;
    const wait=!collect&&s.stretcher.phase!=="carry";
    stepWorld(world,s,wait?{}:{x:target.x-p.x,y:target.y-p.y,sprint:collect},1/hz);
    assert.equal(s.result,"playing");
    if(!collect){
      const b=s.stretcher;
      assert.ok(dist(p,b)<5);
      for(const id of b.carriers){
        const m=s.squad.members.find(m=>m.id===id);
        assert.equal(m.zone,s.zone);
        assert.ok(!blocked(getZone(world,m.zone),m.x,m.y,.34));
        if(b.phase!=="approach")assert.ok(Math.abs(dist(b,m)-1.47)<1e-7);
      }
    }
  }
  assert.fail("Guidage interrompu en "+s.zone+" ("+p.x+", "+p.y+")");
}

// Le premier trajet part du point de recrutement et suit les mêmes flèches
// que le joueur. Ni repositionnement de la civière, ni validation d’objectif.
for(const hz of [30,60])for(const crew of [false,true])for(const via of ["casino","block-e"]){
  test("Medlab en "+hz+" Hz · "+via+(crew?" · deux porteurs":" · portage manuel"),()=>{
    let s=beginWorld(world);
    if(crew)for(let i=0;i<3;i++)interact(world,s);
    assert.ok(interventionPoints(s).some(p=>p.route===WARD_ROUTE));
    for(const to of ["casino","operations"]){
      guide(s,hz,true);
      assert.equal(nearbyAction(world,s).to,to);
      interact(world,s);
      assert.equal(s.zone,to);
    }
    guide(s,hz,true);
    frame(s,240);
    assert.equal(nearbyAction(world,s)?.memberId,"ward");
    interact(world,s);
    assert.equal(s.stretcher.carriers.length,crew?2:0);
    act(s,"via",via);
    frame(s,60);
    assert.equal(s.stretcher.phase,"stabilize");
    s=save(s);
    assert.equal(s.ward.via,via);
    for(const to of [via,"lv426"]){
      guide(s,hz);
      assert.equal(nearbyAction(world,s)?.to,to);
      interact(world,s);
      assert.equal(s.zone,to);
      s=save(s);
      assert.equal(s.ward.zone,to);
      assert.equal(s.stretcher.carriers.length,crew?2:0);
    }
    assert.equal(medevacStatus(world,s),null);
    assert.match(medevacAction(world,s,"load"),/Noa/);
    boardOrLeave(world,s);
    assert.equal(s.seat,-1);
    guide(s,hz);
    frame(s,90);
    assert.equal(s.stretcher.phase,"handoff");
    s=save(s);
    frame(s,1,{x:1});
    assert.equal(s.stretcher.phase,crew?"stabilize":"carry");
    assert.equal(s.ward.care,0);
    frame(s,crew?250:182);
    assert.ok(s.ward.care>20);
    assert.ok(dist(s.ward,WARD_EXITS[via])<=2.8);
    assert.equal(stretcherActive(s),false);
    assert.equal(s.stretcher.done,false);
    assert.equal(wardGoal(world,s),null);
    assert.deepEqual(save(s).ward,s.ward);
    assert.ok(!stretcherStatus(world,s).actions.some(a=>a.memberId==="ward"));
  });
}

test("les huit approches du chevet laissent assez de recul pour aligner les deux poignées sur la coursive",()=>{
  for(let i=0;i<8;i++){
    const s=clinic(),angle=i*Math.PI/4;
    Object.assign(s.player,{x:NOA.x+2.35*Math.cos(angle),y:NOA.y+2.35*Math.sin(angle)});
    interact(world,s);
    act(s,"via","block-e");
    guide(s,60);
    assert.equal(nearbyAction(world,s).to,"block-e");
    assert.equal(s.stretcher.carriers.length,2);
  }
});

test("un sas scellé, une civière distante et une zone d’arrivée occupée interdisent la traversée",()=>{
  const s=clinic();
  interact(world,s);frame(s,240);
  Object.assign(s.player,{x:7,y:7});
  assert.match(interact(world,s),/Rapprochez/);
  assert.equal(s.zone,"operations");
  Object.assign(s.player,{x:21,y:15});
  guide(s,60);
  defenseAction(world,s,"seal");
  assert.equal(nearbyAction(world,s).type,"unseal");
  interact(world,s);
  assert.equal(s.zone,"operations");
  interact(world,s);
  assert.equal(s.zone,"casino");
  // Retour au Medlab avant de passer par l'autre sas.
  interact(world,s);
  assert.equal(s.zone,"operations");
  assert.deepEqual(save(s).ward,s.ward);
  act(s,"via","block-e");
  guide(s,60);
  interact(world,s);
  assert.equal(s.zone,"block-e");
  guide(s,60);
  const a=s.vehicles.find(v=>v.kind==="apc"),old={...a};
  Object.assign(a,{x:1202,y:818});
  const snap=encodeWorld(s);
  assert.match(interact(world,s),/occupée/);
  assert.equal(encodeWorld(s),snap);
  Object.assign(a,old);
  interact(world,s);
  assert.equal(s.zone,"lv426");
});

test("une cloison bloque la civière, le patient déposé reste localisé après reprise",()=>{
  let s=clinic();
  interact(world,s);frame(s,240);
  frame(s,280,{x:1});
  assert.ok(s.stretcher.x<32);
  const at={...s.ward};
  act(s,"cancel");
  assert.equal(s.stretcher.phase,"lower-cancel");
  frame(s,50);
  assert.equal(s.stretcher.phase,"idle");
  s=save(s);
  assert.deepEqual(s.ward,at);
  const goal=interventionGoal(world,s,WARD_ROUTE);
  assert.equal(goal.x,at.x);
  assert.equal(goal.y,at.y);
  assert.match(act(s,"start"),/Noa/);
  act(s,"manual");frame(s,250);
  assert.equal(s.stretcher.carriers.length,0);
  assert.deepEqual(save(s).ward,s.ward);
});

test("aucun mélange entre les soins de Noa, une autre campagne, une horde ou une sauvegarde incohérente",()=>{
  const initial=clinic();
  assert.ok(save(initial));
  assert.equal(initial.ward,undefined);
  interact(world,initial);frame(initial,240);
  const reject=mutate=>{
    const bad=structuredClone(initial);
    mutate(bad);
    assert.equal(save(bad),null);
  };
  reject(s=>delete s.ward);
  reject(s=>s.ward.zone="casino");
  reject(s=>s.ward.via="service");
  reject(s=>s.ward.via="__proto__");
  reject(s=>s.ward.extra=true);
  reject(s=>s.ward.x+=1);
  reject(s=>s.ward.care=10);
  reject(s=>s.stretcher.phase="handoff");
  reject(s=>s.trailer={phase:"haul"});
  reject(s=>s.stretcher.carriers[0]=s.stretcher.carriers[1]);
  for(const [w,s] of [[world,startCareer(world)],[hadleyHorde,beginWorld(hadleyHorde)]]){
    assert.equal(wardGoal(w,s),null);
    assert.equal(interventionPoints(s).some(p=>p.route===WARD_ROUTE),false);
    s.ward={...initial.ward};
    assert.equal(decodeWorld(encodeWorld(s),w),null);
  }
});

test("le dessin de Noa et des poignées ne change jamais la pose enregistrée",()=>{
  const s=clinic(),c={x:0,y:0,w:50,h:30,scale:15};
  let depth=0;
  const labels=[];
  const ctx=new Proxy({},{
    get(target,key){
      return target[key]??((...args)=>{
        if(key==="save")depth++;
        if(key==="restore")assert.ok(--depth>=0);
        if(key==="fillText")labels.push(args.shift());
        assert.ok(args.every(a=>typeof a!=="number"||Number.isFinite(a)));
      });
    }
  });
  drawStretcher(ctx,s,c);
  assert.deepEqual(labels,["NOA"]);
  interact(world,s);frame(s,240);
  const before=encodeWorld(s);
  for(const reduced of [true,false])drawStretcher(ctx,s,c,reduced);
  assert.deepEqual(labels,["NOA"]);
  assert.equal(depth,0);
  assert.equal(encodeWorld(s),before);
});
