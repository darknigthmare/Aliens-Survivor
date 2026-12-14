import {test} from "node:test";
import assert from "node:assert/strict";
import {beginWorld,boardOrLeave,flight,stepWorld,encodeWorld,decodeWorld,getZone,interact,actor} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {convoyAction} from "./world-convoy.mjs";
import {vehicleMix,localSound} from "./world-space-audio.mjs";
import {hadleyWeather} from "./world-atmosphere.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
import {drawFieldFx} from "./field-fx.mjs";
import {groundScale} from "./mission-projection.mjs";
import {rememberVehicleCue,vehicleTransitionFrame,drawVehicleTransitions,VEHICLE_FX_SECONDS} from "./world-vehicle-fx-v156.mjs";

test("l’APC a un mix continu selon vitesse/proximité/occlusion et reste muet à l’arrêt ou dans une autre salle",()=>{
  const s=beginWorld(hadley),v=s.vehicles[0],z=getZone(hadley,s.zone);
  Object.assign(v,{x:1000,y:500,speed:12});Object.assign(s.player,{x:990,y:500});
  const open={...z,walls:[]},wall={...z,walls:[[994,495,2,10]]},before=encodeWorld(s);
  const near=vehicleMix(s,open),occluded=vehicleMix(s,wall);
  assert.ok(near.level>.1&&near.pan>0);assert.equal(near.occluded,false);
  assert.ok(Math.abs(occluded.level-near.level*.32)<1e-12);assert.equal(occluded.occluded,true);
  assert.equal(occluded.rate,near.rate);assert.equal(encodeWorld(s),before);
  s.player.x=960;assert.ok(vehicleMix(s,open).level<near.level);
  s.player.x=950;assert.equal(vehicleMix(s,open).level,0);
  s.seat=0;const slow=vehicleMix(s,open);v.speed=24;
  assert.ok(vehicleMix(s,open).level>slow.level);assert.ok(vehicleMix(s,open).rate>slow.rate);
  v.speed=-24;assert.equal(vehicleMix(s,open).rate,vehicleMix({...s,vehicles:[{...v,speed:24}]},open).rate);
  assert.notEqual(localSound(s,open,hadleyWeather(0)).name,"groundMotor","pas de double moteur APC");
  v.speed=0;assert.equal(vehicleMix(s,open).level,0);v.speed=12;
  assert.equal(vehicleMix(s,{...open,exterior:false}).level,0);
  v.zone="operations";assert.equal(vehicleMix(s,open).level,0);v.zone=s.zone;
  s.result="defeat";assert.equal(vehicleMix(s,open).level,0);
});

test("le convoi réel accélère et freine la même boucle sans modifier la simulation par l’observation",()=>{
  const s=beginWorld(hadley);interact(hadley,s);boardOrLeave(hadley,s);
  convoyAction(hadley,s,"add",{zone:s.zone,x:1040,y:420});convoyAction(hadley,s,"start","marine");
  assert.equal(s.convoy.mode,"auto");
  const silent=structuredClone(s),z=getZone(hadley,s.zone);let peak=0;
  for(let i=0;i<240;i++){
    stepWorld(hadley,s,{},1/60);stepWorld(hadley,silent,{},1/60);
    peak=Math.max(peak,vehicleMix(s,z).level);
  }
  assert.ok(peak>.15);assert.equal(encodeWorld(s),encodeWorld(silent));
  convoyAction(hadley,s,"stop");
  for(let i=0;i<180;i++)stepWorld(hadley,s,{},1/60);
  assert.equal(vehicleMix(s,z).level,0);
});

function flyingFixture(){
  const s=beginWorld(hadley),v=s.vehicles.find(v=>v.kind==="dropship");
  Object.assign(s.player,{x:v.x,y:v.y});boardOrLeave(hadley,s);observeField(s);
  assert.equal(flight(hadley,s),"En vol.");return {s,v};
}
const collect=s=>drawFieldFx({},s,actor(s),.052);

test("les vrais cues Cheyenne sont consommés une fois, figés en pause et absents après reprise de sauvegarde",()=>{
  const {s,v}=flyingFixture();const before=encodeWorld(s);
  collect(s);assert.deepEqual(consumeField(s),[]);assert.equal(encodeWorld(s),before);
  const initial=vehicleTransitionFrame(s);assert.equal(initial.length,1);assert.equal(initial[0].id,"jetLift");
  assert.equal(initial[0].heading,v.heading);
  for(let i=0;i<20;i++)collect(s);
  assert.deepEqual(vehicleTransitionFrame(s),initial,"repaints sans avancement : effet figé, non relancé");
  const restored=decodeWorld(encodeWorld(s),hadley);assert.ok(restored);collect(restored);
  assert.deepEqual(vehicleTransitionFrame(restored),[]);
  stepWorld(hadley,s,{},.04);
  assert.ok(Math.abs(vehicleTransitionFrame(s)[0].progress-.04/VEHICLE_FX_SECONDS.jetLift)<1e-12,
    "durée en secondes, pas en nombre de ticks variables");
  assert.equal(flight(hadley,s),"Dropship posé.");collect(s);
  assert.equal(vehicleTransitionFrame(s).length,1);assert.equal(vehicleTransitionFrame(s)[0].id,"jetSettle");
  s.time+=2;assert.deepEqual(vehicleTransitionFrame(s),[]);
  v.maintenance.fuel=0;assert.match(flight(hadley,s),/Ravitaillez/);collect(s);
  assert.deepEqual(vehicleTransitionFrame(s),[],"un décollage refusé ne produit aucun effet");
});

function context(verticalScale){
  let m={a:14,b:0,c:0,d:14*verticalScale,e:0,f:0},path=[],stack=[];const strokes=[];
  const point=(x,y)=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f];
  return {strokes,stack,save(){stack.push({...m});},restore(){m=stack.pop();},
    translate(x,y){m.e+=m.a*x+m.c*y;m.f+=m.b*x+m.d*y;},
    rotate(a){const c=Math.cos(a),s=Math.sin(a),old={...m};m.a=old.a*c+old.c*s;m.c=old.c*c-old.a*s;m.b=old.b*c+old.d*s;m.d=old.d*c-old.b*s;},
    beginPath(){path=[];},moveTo(x,y){path.push(point(x,y));},lineTo(x,y){path.push(point(x,y));},
    ellipse(x,y,rx,ry,angle,start,end){for(let i=0;i<=12;i++){
      const a=start+(end-start)*i/12,dx=Math.cos(a)*rx,dy=Math.sin(a)*ry;
      path.push(point(x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dx*Math.sin(angle)+dy*Math.cos(angle)));
    }},stroke(){strokes.push(path);}};
}

test("les souffles au sol suivent l’orientation et la projection, sans animation en mode réduit",()=>{
  const {s,v}=flyingFixture(),[event]=consumeField(s);v.heading=.7;rememberVehicleCue(s,event);s.time+=.45;
  const c={x:v.x-25,y:v.y-25,w:50,h:50},top=context(1),oblique=context(groundScale("three-quarter"));
  const before=encodeWorld(s);assert.equal(drawVehicleTransitions(top,s,c,hadleyWeather(s.time)),1);
  assert.equal(drawVehicleTransitions(oblique,s,c,hadleyWeather(s.time)),1);
  assert.equal(top.strokes.length,6);assert.equal(oblique.strokes.length,6);
  for(let i=0;i<top.strokes.length;i++)for(let j=0;j<top.strokes[i].length;j++){
    assert.ok(Math.abs(top.strokes[i][j][0]-oblique.strokes[i][j][0])<1e-7);
    assert.ok(Math.abs(top.strokes[i][j][1]*groundScale("three-quarter")-oblique.strokes[i][j][1])<1e-7);
  }
  const reduced=context(1);assert.equal(drawVehicleTransitions(reduced,s,c,hadleyWeather(s.time,true)),0);
  assert.deepEqual(reduced.strokes,[]);assert.equal(top.stack.length,0);assert.equal(oblique.stack.length,0);
  assert.equal(encodeWorld(s),before);
  assert.equal(drawVehicleTransitions(context(1),s,{x:0,y:0,w:1,h:1},hadleyWeather(s.time)),0);
});

test("les transitions expirent, restent bornées et ne reviennent pas après changement de zone ou recul d’horloge",()=>{
  const {s,v}=flyingFixture(),[event]=consumeField(s);rememberVehicleCue(s,event);
  assert.equal(rememberVehicleCue(s,event),false,"cue identique dédupliqué");
  s.zone="operations";assert.deepEqual(vehicleTransitionFrame(s),[]);s.zone=event.zone;
  assert.deepEqual(vehicleTransitionFrame(s),[]);
  s.time=10;rememberVehicleCue(s,event);s.time=9;assert.deepEqual(vehicleTransitionFrame(s),[]);
  for(let i=0;i<12;i++){
    const ship={...v,x:v.x+50+i*10};s.vehicles.push(ship);
    rememberVehicleCue(s,{...event,x:ship.x,tick:i});
  }
  assert.equal(vehicleTransitionFrame(s).length,8);
  s.time+=2;assert.deepEqual(vehicleTransitionFrame(s),[]);
});
