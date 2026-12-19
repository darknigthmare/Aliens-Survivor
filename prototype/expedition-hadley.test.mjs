import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,nearbyAction,interact,boardOrLeave,stepWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {mapProjection} from "./world-render.mjs";
import {DISPATCH,ISOLATOR,HOUSING} from "./world-colony.mjs";
import {SACHA,AID_POST} from "./world-stretcher.mjs";
import {WORKS,RIG_SECONDS} from "./world-works.mjs";
import {GRID} from "./world-grid.mjs";
import {INCIDENT} from "./world-incident.mjs";
import {interventionGoal} from "./expedition-interventions.mjs";
import {convoyView,assignmentPoint,shiftAssignment} from "./expedition-assignment.mjs";
import {fieldPoints,fieldAction,fieldGoal,fieldContext,focusAlert,resumeFieldRoute} from "./expedition-hadley.mjs";

const [surface]=hadley.zones;
const at=(s,{x,y})=>Object.assign(s.player,{x,y});
const step=(s,n)=>{for(let i=0;i<n;i++)stepWorld(hadley,s,{},1/60);};

test("Hadley propose deux balises dès le départ sans afficher de notification distante",()=>{
  for(const world of [hadley,hadleyHorde,...otherWorlds]){
    const s=beginWorld(world),before=encodeWorld(s);
    const local=world===hadley||world===hadleyHorde;
    const points=fieldPoints(s);
    assert.deepEqual(points.map(p=>p.route),local?["works","colony"]:[]);
    for(const point of points)assert.deepEqual(fieldGoal(world,s,point.route),point);
    assert.equal(focusAlert(s,s.player), "");
    assert.equal(resumeFieldRoute(s),"");
    assert.equal(fieldGoal(world,s,"next"),undefined);
    assert.equal(encodeWorld(s),before);
  }
});

test("la carte locale cadre les deux premières étapes dans les trois formats, y compris au clavier",()=>{
  const s=beginWorld(hadley);
  const apc=s.vehicles.find(v=>v.kind==="apc");
  for(const [w,h] of [[325,396],[760,205],[780,420]]){
    const view=convoyView(surface,w,h,apc);
    const {scale,ox,oy}=mapProjection(surface,w,h,view);
    for(const [x,y] of [[1040,420],[1080,410]]){
      const px=ox+x*scale,py=oy+y*scale;
      assert.ok(px>=16&&px<=w-16&&py>=16&&py<=h-16);
      const point=assignmentPoint(surface,"convoy",{x:(px-ox)/scale,y:(py-oy)/scale,zone:surface.id});
      assert.ok(Math.hypot(point.x-x,point.y-y)<.01);
      const shifted=shiftAssignment(surface,"convoy",point,1,0,scale);
      assert.ok(shifted.x>point.x);
      assert.equal(shifted.y,point.y);
      assert.equal(shifted.zone,surface.id);
    }
  }
  assert.equal(s.convoy.points.length,0);
});

test("un point refusé ne déplace pas les repères déjà posés et le guidage du conducteur survit à la reprise",()=>{
  let s=beginWorld(hadley);
  const order=(id,value)=>fieldAction(hadley,s,"convoy",id,value);
  const point={zone:surface.id,x:1040,y:420};
  order("add",point);
  assert.match(order("add",point),/six mètres/);
  assert.equal(s.convoy.points.length,1);
  order("add",{zone:surface.id,x:1080,y:410});
  assert.equal(fieldGoal(hadley,s,"convoy-2").x,1080);
  order("undo");
  assert.equal(fieldGoal(hadley,s,"convoy-2"),undefined);
  interact(hadley,s);boardOrLeave(hadley,s);
  order("formation","left");order("speed","slow");order("start","marine");
  assert.equal(s.convoy.mode,"auto");
  s=decodeWorld(encodeWorld(s),hadley);
  assert.equal(s.convoy.formation,"left");
  assert.equal(s.convoy.speed,"slow");
  assert.equal(fieldGoal(hadley,s,"next").route,"convoy-1");
  const cab=s.vehicles[s.seat];
  const active=focusAlert(s,cab);
  assert.equal(active,"route");
  assert.match(fieldContext(s,"keyboard",null,active),/^Maj · Freiner/);
  assert.match(fieldContext(s,"pad",null,active),/^RB \/ R1 · Freiner/);
  stepWorld(hadley,s,{brake:true},1/60);
  assert.equal(s.convoy.mode,"paused");
  assert.match(fieldContext(s,"touch",null,active),/Escouade · Secours · Convoi/);
  order("cancel");
  assert.ok(!fieldPoints(s).some(p=>p.route.startsWith("convoy-")));
});

test("la cabine du transport remplace la consigne de marche et conserve le poste médical comme destination",()=>{
  const s=beginWorld(hadley);
  Object.assign(s.vehicles.find(v=>v.kind==="apc"),{x:1033,y:464,heading:Math.atan2(-9,-14)});
  at(s,SACHA);
  interact(hadley,s);step(s,245);
  const action=nearbyAction(hadley,s);
  assert.equal(action.type,"medevac");
  assert.equal(focusAlert(s,s.player),"stretcher");
  assert.match(fieldContext(s,"keyboard",action),/^E ou V · Embarquer/);
  assert.match(fieldContext(s,"pad",action),/^A ou X · Embarquer/);
  assert.match(fieldContext(s,"touch",action),/^Embarquer/);
  fieldAction(hadley,s,"medevac","load");
  assert.equal(focusAlert(s,s.vehicles[s.seat]),"medevac");
  assert.equal(interventionGoal(hadley,s,"next").route,AID_POST.route);
  fieldAction(hadley,s,"medevac","unload");
  assert.equal(focusAlert(s,s.player),"stretcher");
  assert.equal(interventionGoal(hadley,s,"next").route,AID_POST.route);
});

test("le chantier guide les trois interventions au treuil sans changer de repère",()=>{
  const s=beginWorld(hadley);
  for(const job of WORKS){
    const goal=fieldGoal(hadley,s,"works");
    assert.equal(goal.x,job.from.x);
    at(s,goal);
    assert.equal(focusAlert(s,s.player,goal),"works");
    const action=nearbyAction(hadley,s);
    assert.equal(action.type,"works");
    assert.match(fieldContext(s,"keyboard",action,"works"),/^E · Treuil/);
    interact(hadley,s);
    assert.equal(resumeFieldRoute(s),"works");
    step(s,RIG_SECONDS*60+2);
  }
  assert.equal(s.works.phase,"complete");
  assert.equal(resumeFieldRoute(s),"");
  assert.equal(fieldGoal(hadley,s,"works"),undefined);
  assert.ok(!fieldPoints(s).some(p=>p.route==="works"));
});

test("la consigne des logements suit les sas et les entrées, même pendant une panne du réseau nord",()=>{
  const s=beginWorld(hadley);
  at(s,GRID.main);interact(hadley,s);
  assert.equal(focusAlert(s,s.player),"grid");
  at(s,INCIDENT.alert);interact(hadley,s);
  assert.equal(focusAlert(s,s.player),"incident");
  at(s,DISPATCH);interact(hadley,s);
  const next=()=>fieldGoal(hadley,s,"colony");
  assert.equal(next().x,ISOLATOR.x);
  assert.equal(focusAlert(s,s.player,next()),"colony");
  at(s,ISOLATOR);interact(hadley,s);
  assert.equal(resumeFieldRoute(decodeWorld(encodeWorld(s),hadley)),"colony");
  assert.equal(next().id,"cross");
  assert.ok(s.colony.locks.every(Boolean));
  at(s,{x:1200,y:523});interact(hadley,s);
  assert.equal(s.zone,HOUSING[0].zone);
  assert.equal(next().id,"fan0");
  assert.equal(focusAlert(s,s.player),"colony");
  at(s,HOUSING[0].fan);interact(hadley,s);
  assert.equal(next().id,"wait");
});
