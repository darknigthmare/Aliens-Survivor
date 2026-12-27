import test from "node:test";
import assert from "node:assert/strict";
import {hadley as w} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {beginWorld,boardOrLeave,interact,stepWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {startCareer} from "./world-career.mjs";
import {mobilize} from "./world-specialists.mjs";
import {orderMember,commandSquad} from "./world-squad.mjs";
import {SACHA,AID_POST,newStretcher,stretcherAction,nearbyStretcher,stretcherActive,stretcherSpeed,
  stretcherStatus,stretcherReady,stretcherGoal,stretcherPoints} from "./world-stretcher.mjs";
import {drawStretcher} from "./world-stretcher-art.mjs";
import {runStretcher} from "../scripts/pilot_stretcher_v140.mjs";

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const reload=(s,world=w)=>decodeWorld(encodeWorld(s),world);
const frame=(s,input={},n=1)=>{for(let i=0;i<n;i++)stepWorld(w,s,input,1/60);};
const recruit=(s=beginWorld(w))=>{
  for(let i=0;i<3;i++)interact(w,s);
  mobilize(w,s);
  return s;
};
// Positions préparées pour les essais de collision, d’interruption et de
// secours ciblé. Le premier essai part du véritable point de départ.
function ready(s=recruit()){
  const {x,y}=SACHA;
  Object.assign(s.player,{x,y});
  s.squad.members.forEach((m,i)=>{if(m.recruited)Object.assign(m,{x:x-3,y:y-2+i});});
  return s;
}
function awaitPhase(s,phase){
  for(let n=0;n<600&&s.stretcher.phase!==phase;n++)frame(s);
  assert.equal(s.stretcher.phase,phase);
}

test("Itinéraire complet depuis le départ à 30 et 60 Hz, avec six volontaires et sans recrutement",()=>{
  for(const hz of [30,60]){
    const team=recruit(),solo=beginWorld(w);
    const a=runStretcher(w,team,hz),b=runStretcher(w,solo,hz);
    assert.equal(a.carriers.length,2);
    assert.equal(b.carriers.length,0);
    assert.ok(team.time<solo.time&&a.care>b.care);
    for(const s of [team,solo]){
      assert.ok(stretcherReady(s));
      assert.ok(dist(s.player,AID_POST)<.1);
      assert.equal(stretcherGoal(w,s),null);
      assert.deepEqual(reload(s).stretcher,s.stretcher);
      assert.equal(s.result,"playing");
    }
  }
});

test("Deux variantes de Hadley. Migration des sauvegardes antérieures et refus de l’état sur les autres sites",()=>{
  for(const world of [w,hadleyHorde]){
    const s=beginWorld(world);
    for(const k of ["stretcher","frontierVersion","driver","grid"])delete s[k];
    const copy=reload(s,world);
    assert.deepEqual(copy.stretcher,newStretcher(world));
    assert.equal(stretcherPoints(copy)[0].route,SACHA.route);
  }
  for(const world of otherWorlds){
    const s=beginWorld(world);
    assert.equal(s.stretcher,undefined);
    assert.equal(stretcherStatus(world,s),null);
    s.stretcher=newStretcher(w);
    assert.equal(reload(s,world),null);
  }
  const s=ready(startCareer(w));
  assert.equal(nearbyStretcher(w,s),null);
  stretcherAction(w,s,"start","sacha");
  assert.equal(stretcherActive(s),false);
  const h=ready(beginWorld(hadleyHorde));
  h.horde.offers=["damage"];
  stretcherAction(hadleyHorde,h,"start");
  assert.equal(stretcherActive(h),false);
});

test("Les porteurs atteignent chacun une poignée et la civière reste solidaire en courbe après reprise",()=>{
  let s=ready();
  assert.equal(nearbyStretcher(w,s).memberId,"sacha");
  interact(w,s);
  assert.equal(s.stretcher.phase,"approach");
  s=reload(s);
  awaitPhase(s,"stabilize");
  frame(s,{},40);
  const elapsed=s.stretcher.elapsed;
  s=reload(s);
  assert.equal(s.stretcher.elapsed,elapsed);
  awaitPhase(s,"carry");
  const crew=s.stretcher.carriers.map(id=>s.squad.members.find(m=>m.id===id));
  for(let i=0;i<160;i++){
    const prev=crew.map(m=>({...m}));
    frame(s,{x:-1,y:Math.sin(i/50),sprint:true});
    for(const [k,m] of crew.entries()){
      assert.ok(Math.abs(dist(m,s.stretcher)-1.47)<1e-8);
      assert.ok(dist(m,prev[k])<.11);
    }
    assert.ok(Math.abs(dist(...crew)-2.94)<1e-8);
  }
  assert.equal(stretcherSpeed(s),3.2);
  assert.deepEqual(reload(s).stretcher,s.stretcher);
  orderMember(w,s,crew[0].id,"hold");
  assert.equal(crew[0].task,undefined);
  const at={...s.stretcher.sacha};
  stretcherAction(w,s,"cancel");
  assert.equal(s.stretcher.phase,"lower-cancel");
  awaitPhase(s,"idle");
  assert.ok(dist(SACHA,at)>1);
  assert.deepEqual(s.stretcher.sacha,at);
  assert.ok(!stretcherActive(s));
  assert.equal(reload(s).stretcher.sacha.x,at.x);
  interact(w,s);
  assert.equal(s.stretcher.phase,"approach");
});

test("Un membre ciblé reste dans la civière même en présence d’Orin, puis revient soigné au poste",()=>{
  const s=ready(),m=s.squad.members[0];
  Object.assign(m,{x:s.player.x,y:s.player.y,hp:0});
  assert.ok(stretcherStatus(w,s).actions.some(a=>a.enabled&&a.memberId===m.id));
  stretcherAction(w,s,"start",m.id);
  commandSquad(w,s,"rescue");
  assert.equal(m.hp,0);
  awaitPhase(s,"carry");
  assert.equal(m.hp,0);
  for(let i=0;i<300&&dist(s.player,AID_POST)>.3;i++){
    frame(s,{x:AID_POST.x-s.player.x,y:AID_POST.y-s.player.y});
    assert.equal(dist(s.stretcher,m),0);
    assert.equal(m.hp,0);
  }
  awaitPhase(s,"handoff");
  frame(s,{},100);
  const copy=reload(s);
  assert.deepEqual(copy.stretcher,s.stretcher);
  frame(copy,{x:1});
  assert.equal(copy.stretcher.phase,"stabilize");
  awaitPhase(copy,"idle");
  assert.ok(copy.squad.members[0].hp>40);
  assert.equal(stretcherReady(copy),false);
  assert.equal(stretcherActive(copy),false);
  assert.equal(stretcherPoints(copy)[0].label,SACHA.label);
});

test("Une chute provoque une reprise manuelle. Le départ en véhicule reste bloqué pendant le portage",()=>{
  const s=ready();
  interact(w,s);
  awaitPhase(s,"carry");
  const carrier=s.squad.members.find(m=>m.id===s.stretcher.carriers[0]);
  s.squad.members[4].aid=12; // Orin est indisponible sur cette transition.
  carrier.hp=0;
  frame(s);
  assert.equal(stretcherSpeed(s),1.55);
  assert.equal(s.stretcher.phase,"stabilize");
  assert.deepEqual(s.stretcher.carriers,[]);
  assert.ok(reload(s));
  const other=recruit();
  other.squad.members[1].hp=0;
  stretcherAction(w,other,"start","medic");
  assert.ok(stretcherActive(other));
  boardOrLeave(w,other);
  assert.equal(other.seat,-1);
  stretcherAction(w,other,"manual");
  assert.equal(stretcherSpeed(other),1.55);
  stretcherAction(w,other,"cancel");
  boardOrLeave(w,other);
  assert.equal(other.seat,0);
});

test("Une cloison bloque la civière. Un choc demande une stabilisation sans avancer le transfert",()=>{
  const s=ready();
  interact(w,s);awaitPhase(s,"carry");
  const wall={...w,zones:w.zones.map(z=>z.id===s.zone?{...z,walls:[[1026,457,.06,8]]}:z)};
  for(let i=0;i<150;i++)stepWorld(wall,s,{x:-1},1/60);
  assert.ok(s.stretcher.x>1026.35);
  for(const id of s.stretcher.carriers)assert.ok(s.squad.members.find(m=>m.id===id).x>1026.35);
  s.stretcher.stability=25;
  s.hurt=.5;
  frame(s,{},24);
  assert.equal(s.stretcher.phase,"stabilize");
  assert.equal(stretcherReady(s),false);
  awaitPhase(s,"carry");
  assert.equal(s.stretcher.stability,100);
});

test("Refuser les porteurs fantômes, jauges et états de livraison incohérents",()=>{
  const s=ready();interact(w,s);awaitPhase(s,"carry");
  for(const edit of [
    t=>delete t.stretcher,t=>t.stretcher.carriers.reverse(),t=>t.stretcher.carriers.pop(),
    t=>t.stretcher.carriers[0]="ghost",t=>t.stretcher.patient="ghost",
    t=>t.stretcher.stability=110,t=>t.stretcher.elapsed=2,t=>t.stretcher.x+=.3,
    t=>t.stretcher.heading=3.5,t=>t.stretcher.done=true,t=>t.stretcher.care=65,
    t=>t.stretcher.sacha.x=-1,t=>t.stretcher.phase="handoff"
  ]){
    const altered=structuredClone(s);
    edit(altered);
    assert.equal(reload(altered),null,String(edit));
  }
});

test("Dessin de terrain en mètres, sans déplacement des personnes ni modification des jauges",()=>{
  const s=ready(),c={x:1000,y:430,w:40,h:40,scale:18};
  let depth=0,labels=[];
  const ctx=new Proxy({save(){depth++;},restore(){depth--;},fillText(t){labels.push(t);}},
    {get:(a,k)=>a[k]??((...args)=>assert.ok(args.every(Number.isFinite)))});
  const render=()=>{
    const before=encodeWorld(s);
    drawStretcher(ctx,s,c);
    assert.equal(encodeWorld(s),before);
    assert.equal(depth,0);
  };
  render();assert.equal(labels.length,2);
  interact(w,s);render();awaitPhase(s,"stabilize");render();awaitPhase(s,"carry");render();
  labels=[];drawStretcher(ctx,s,{...c,x:0});
  assert.equal(labels.length,0);
});

test("Livrer un deuxième blessé conserve le bilan de Sacha. Une stabilisation anticipée reste possible sous 80 %",()=>{
  const s=recruit();
  const first=runStretcher(w,s,30);
  const m=s.squad.members[3];
  Object.assign(m,{x:s.player.x+1.5,y:s.player.y,hp:0,moving:false,via:null});
  stretcherAction(w,s,"start",m.id);
  awaitPhase(s,"carry");
  s.stretcher.stability=75;
  assert.equal(nearbyStretcher(w,s).id,"stabilize");
  interact(w,s);
  assert.equal(s.stretcher.phase,"stabilize");
  awaitPhase(s,"carry");
  assert.equal(s.stretcher.stability,100);
  awaitPhase(s,"idle");
  assert.ok(m.hp>40);
  assert.equal(reload(s).stretcher.care,first.care);
});
