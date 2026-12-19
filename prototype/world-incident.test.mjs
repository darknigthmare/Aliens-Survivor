import test from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {chooseHorde,hadleyHorde,hordeNeeded} from "./world-horde.mjs";
import {beginWorld,boardOrLeave,decodeWorld,encodeWorld,getZone,interact,nearbyAction,stepWorld} from "./world-engine.mjs";
import {startCareer} from "./world-career.mjs";
import {freightBlocked,freightHint} from "./world-freight.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
import {INCIDENT,fireRadius,incidentBlocked,incidentGoal,incidentReady,incidentStatus,nearbyIncident,survivors} from "./world-incident.mjs";
import {drawIncident,drawIncidentMap,incidentPin} from "./world-incident-art.mjs";
import {runIncident} from "../scripts/pilot_incident_v139.mjs";

const load=(s,w=world)=>decodeWorld(encodeWorld(s),w);
const stop=(s,p)=>Object.assign(s.player,{x:p.x,y:p.y});
function wait(s,seconds,w=world){
  for(let n=0;n<60*seconds;n++)stepWorld(w,s,{},1/60);
}
// Fixtures positionnées pour isoler les interactions. Le pilote de bout en
// bout ci-dessous n'utilise que les commandes du jeu.
function use(s,id,w=world){
  const at=id==="call"||id==="open"?INCIDENT.lift:INCIDENT[id];
  stop(s,id==="cover"?{...at,x:at.x+2}:at);
  const action=nearbyAction(w,s);
  assert.equal(action?.type,"incident");
  assert.equal(action.id,id);
  return interact(w,s);
}
function rescue(delay=0){
  const s=beginWorld(world);
  use(s,"alert");
  wait(s,delay);
  for(const id of ["valve","foam","cover","power","call"])use(s,id);
  wait(s,6);
  use(s,"open");
  return s;
}

test("Piste est • déclenchement volontaire, anciennes missions et reprise v1.38",()=>{
  const s=beginWorld(world);
  assert.equal(incidentStatus(s),null);
  assert.equal(incidentGoal(s).route,"incident");
  stop(s,INCIDENT.vent);wait(s,2);
  assert.equal(s.hp,100);
  assert.equal(s.incident.phase,"idle");
  const prior=structuredClone(s);
  for(const key of ["reliefVersion","incident","morale","recovery"])delete prior[key];
  assert.deepEqual(load(prior).incident,s.incident);
  prior.incident=s.incident;
  assert.equal(load(prior),null);
  const old=startCareer(world);
  stop(old,INCIDENT.alert);
  assert.equal(incidentGoal(old),null);
  assert.equal(nearbyIncident(world,old),null);
  old.incident.phase="crisis";
  assert.equal(load(old),null);
});

for(const w of [world,hadleyHorde])for(const hz of [30,60]){
  test("Piste est • "+w.id+" à "+hz+" Hz, secours par commandes sans spécialiste",()=>{
    const s=beginWorld(w);
    observeField(s);
    runIncident(w,s,hz);
    assert.equal(s.hp,100);
    assert.ok(incidentReady(load(s,w)));
    assert.equal(incidentGoal(s),null);
    assert.ok(s.squad.members.every(m=>!m.recruited));
    const signals=consumeField(s).map(c=>c.id);
    for(const id of ["incidentAlarm","liftReady","sectorClear"])
      assert.equal(signals.filter(x=>x===id).length,1,id);
    assert.equal(nearbyIncident(w,s),null);
  });
}

test("Piste est • aspiration, brûlure, protection temporaire et fin de partie",()=>{
  const s=beginWorld(world);
  use(s,"alert");
  const p=s.player,i=s.incident,r=fireRadius(i);
  stop(s,{...INCIDENT.vent,x:1047});
  stepWorld(world,s,{},1/60);
  assert.ok(p.x<1047&&p.x>1044);
  assert.equal(s.hp,95);
  stop(s,INCIDENT.fire);
  wait(s,.4);
  assert.equal(s.hp,95);
  assert.ok(fireRadius(i)>r);
  wait(s,.5);
  assert.equal(s.hp,86);
  use(s,"valve");
  stop(s,{...INCIDENT.vent,x:1047});wait(s,1);
  assert.equal(p.x,1047);
  stop(s,INCIDENT.fire);s.hp=5;
  stepWorld(world,s,{},1/60);
  assert.equal(s.result,"lost");
  assert.equal(load(s).hp,0);
  assert.equal(nearbyIncident(world,s),null);
});

test("Piste est • mise en pause de la panne pendant une offre de niveau",()=>{
  const s=beginWorld(hadleyHorde);
  use(s,"alert",hadleyHorde);
  s.horde.xp=hordeNeeded(1);
  stepWorld(hadleyHorde,s,{},1/60);
  const before=structuredClone(s.incident);
  stop(s,INCIDENT.foam);
  wait(s,1,hadleyHorde);
  assert.deepEqual(s.incident,before);
  assert.equal(nearbyIncident(hadleyHorde,s),null);
  assert.ok(chooseHorde(s,0));
  assert.equal(nearbyIncident(hadleyHorde,s).id,"foam");
});

test("Piste est • perte après 16 et 32 s, débit réduit de moitié puis arrêté",()=>{
  const s=beginWorld(world);
  use(s,"alert");wait(s,8);use(s,"foam");
  assert.match(incidentStatus(s).hint,/16 s/);
  wait(s,15);
  assert.equal(survivors(s.incident),3);
  wait(s,1);
  assert.equal(survivors(s.incident),2);
  use(s,"valve");wait(s,1);
  assert.equal(survivors(s.incident),2);
  for(const [delay,count] of [[16,2],[36,1]]){
    const t=rescue(delay);
    assert.equal(t.incident.people.length,count);
    assert.match(use(t,"shelter"),/Attendez/);
    assert.ok(!incidentReady(t));
    wait(t,7);
    use(t,"shelter");
    assert.equal(load(t).incident.saved,count);
  }
});

test("Piste est • capot solide, dégagement du relais et reprise à mi-remontée",()=>{
  let s=beginWorld(world);
  use(s,"alert");
  stop(s,INCIDENT.power);
  assert.equal(nearbyIncident(world,s),null);
  stop(s,{x:1048,y:472});
  for(let n=0;n<30;n++)stepWorld(world,s,{x:-1},1/60);
  assert.ok(s.player.x>=1046+INCIDENT.coverRadius+.43);
  use(s,"cover");
  assert.ok(!incidentBlocked(s,s.zone,1046,472));
  stop(s,INCIDENT.power);
  assert.equal(nearbyIncident(world,s),null);
  for(const id of ["foam","valve","power","call"])use(s,id);
  wait(s,3);
  s=load(s);
  assert.equal(s.incident.phase,"rising");
  assert.equal(nearbyIncident(world,s),null);
  wait(s,3);
  assert.equal(load(s).incident.phase,"arrived");
  use(s,"open");
  for(let n=0;n<40;n++)stepWorld(world,s,{x:-1},1/60);
  const t=load(s);
  assert.deepEqual(t.incident,s.incident);
  wait(s,1);wait(t,1);
  assert.deepEqual(t.incident,s.incident);
});

test("Piste est • capot sous le chemin de descente du chargeur, sortie latérale",()=>{
  const s=beginWorld(world);
  use(s,"alert");
  const v=s.vehicles.find(v=>v.kind==="loader");
  Object.assign(v,{x:1048.1,y:472,heading:0});
  stop(s,v);boardOrLeave(world,s);
  assert.ok(s.seat>=0);
  assert.equal(nearbyIncident(world,s),null);
  boardOrLeave(world,s);
  assert.equal(s.seat,-1);
  assert.ok(!incidentBlocked(s,s.zone,s.player.x,s.player.y));
  assert.notEqual(s.player.y,472);
  assert.ok(load(s));
});

test("Piste est • éviter une bobine en sortie de cabine puis empêcher sa dépose sur un sinistré",()=>{
  const s=beginWorld(world);
  for(const id of ["alert","valve","foam","cover","power","call"])use(s,id);
  wait(s,6);
  const c=s.freight.blockers[0];
  Object.assign(c,{x:1059.4,y:477});
  use(s,"open");
  assert.ok(s.incident.people.every(p=>!freightBlocked(s,s.zone,p.x,p.y,.34)));
  assert.ok(load(s));
  const m=s.incident.people[0],v=s.vehicles.find(v=>v.kind==="loader");
  Object.assign(v,{x:m.x-2.1,y:m.y,heading:0});
  Object.assign(c,{state:"held",x:v.x+1.62,y:v.y});
  s.seat=s.vehicles.indexOf(v);stop(s,v);
  assert.match(freightHint(world,s),/zone de pose/);
  const prior=structuredClone(s.incident.people);
  wait(s,1);
  assert.deepEqual(s.incident.people,prior);
});

test("Piste est • refuser états incohérents, compte inventé et trajet hors carte",()=>{
  const s=rescue();
  for(const edit of [
    i=>i.exposure=40,i=>i.exposure=-1,i=>i.saved=2,i=>i.people.pop(),
    i=>i.people[0].x=-1,i=>i.people[0].via={x:99999,y:10},i=>i.people[0].repath=50,
    i=>i.people[0].extra=0,i=>i.broken=false,i=>i.powered=false,i=>i.sealed=1,
    i=>i.phase="rising",i=>i.phase="invalid",i=>i.remaining=5,i=>i.spare="extra"
  ]){
    const t=structuredClone(s);edit(t.incident);
    assert.equal(load(t),null,String(edit));
  }
  delete s.incident;
  assert.equal(load(s),null);
});

test("Piste est • repère de plan, rayon des dangers et immobilité des animations en mode réduit",()=>{
  const s=beginWorld(world),z=getZone(world,s.zone),projection={ox:0,oy:0,scale:.1};
  const pin=incidentPin(s,z,projection);
  assert.notEqual(pin.x,pin.px);
  assert.deepEqual(pin.point,incidentGoal(s));
  use(s,"alert");
  const scene=reduced=>{
    const ops=[];
    const ctx=new Proxy({measureText:text=>({width:text.length*6})},{
      get:(obj,key)=>obj[key]??((...args)=>ops.push([key,...args]))
    });
    const prior=encodeWorld(s);
    drawIncident(ctx,world,s,z,{x:1033,y:468,w:40,h:30,scale:14},reduced);
    drawIncidentMap(ctx,world,s,z,projection);
    assert.equal(encodeWorld(s),prior);
    return ops;
  };
  const fixed=scene(true),moving=scene(false);
  assert.ok(fixed.some(([op,x,y,r])=>op==="arc"&&x===1044&&y===477&&r===INCIDENT.ventRadius));
  assert.ok(fixed.some(([op,x,y,r])=>op==="arc"&&x===1053&&y===477&&r===fireRadius(s.incident)));
  s.time+=1;
  assert.deepEqual(scene(true),fixed);
  assert.notDeepEqual(scene(false),moving);
});
