import test from "node:test";
import assert from "node:assert/strict";
import {create,step,addEnemy,equipWeapon,clearLine,f44Contact,snapshot,choose,isEnemyConcealed,center} from "./core.mjs";
import {rosterConcealed} from "./franchise-roster.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {SENSING,sensorAvailable,sensorRange,sensorDetects,sensorScan,bearing,beginSensorTick,finishSensorTick,
  movingContact,litAt,sensingRange,projector,approachingContacts} from "./sensing.mjs";
import {lightPolygon,cachedLightPolygon} from "./sensing-view.mjs";
const tracker="weapon_motion_tracker";
const rules=(...directives)=>({directives,alert:0,daily:""});
function fixture(crewId="marine",weaponId=tracker){
  return {p:{x:500,y:500,marineHeading:0},crewId,weaponId,supportWeapons:[],tick:1,radarUntil:100,radarRange:500,
    rules:rules(),zones:[],enemies:[],hero:{until:0}};
}
function moving(s,points){
  s.enemies=points.map((p,id)=>({id:id+1,type:"warrior",...p}));
  for(const e of s.enemies)e.x+=1;
  beginSensorTick(s);for(const e of s.enemies)e.x-=1;finishSensorTick(s);
  return s.enemies;
}
test("only equipment or a real hero sensor grants a field, and Silence blocks all of them",()=>{
  const s=fixture("marine","weapon_m41a");assert(!sensorAvailable(s));assert.equal(sensorRange(s),0);
  s.supportWeapons=[{weaponId:tracker}];assert.equal(sensorRange(s),500);
  s.tick=100;assert.equal(sensorRange(s),0);
  s.crewId="william_hudson";assert.equal(sensorRange(s),350);
  s.radarUntil=101;s.radarRange=900;assert.equal(sensorRange(s),900);
  s.supportWeapons=[];s.crewId="bishop";s.hero.until=101;assert.equal(sensorRange(s),900);
  s.rules=rules("silence");assert.equal(sensorRange(s),0);assert(!sensorAvailable(s));
});
test("a contact needs measured displacement, not speed, AI intent, eggs or a stun",()=>{
  const s=fixture(),[e]=moving(s,[{x:700,y:500,speed:0}]);assert(movingContact(s,e));
  beginSensorTick(s);finishSensorTick(s);assert(!movingContact(s,e));
  e.speed=999;assert(!movingContact(s,e));
  beginSensorTick(s);e.y++;finishSensorTick(s);assert(movingContact(s,e));
  for(const extra of [{type:"egg"},{type:"warrior",dead:true},{dead:false,stunUntil:10}]){
    Object.assign(e,extra);assert(!movingContact(s,e));
  }
});
test("500 px and both 90° edges are included, rear and just beyond range are excluded",()=>{
  const s=fixture();moving(s,[{x:1000,y:500},{x:500,y:1000},{x:500,y:0},{x:499.999,y:500},{x:1000.001,y:500}]);
  assert.deepEqual(sensorScan(s).contacts.map(e=>e.id),[1,2,3]);
  s.p.marineHeading=Math.PI;assert.deepEqual(sensorScan(s).contacts.map(e=>e.id),[2,3,4]);
  const b=bearing({x:0,y:0},{x:2,y:3},Math.PI/2);assert(Math.abs(b.forward-3)<1e-8);assert(Math.abs(b.side+2)<1e-8);
});
test("Panne uses exactly 70% until the contact itself is lit, with expiry and occlusion",()=>{
  const s=fixture();s.rules=rules("panne");const [e]=moving(s,[{x:850,y:500}]);
  assert(sensorDetects(s,e));e.x+=.001;assert(!sensorDetects(s,e));
  e.x=950;s.zones=[{x:950,y:500,until:20,lightRadius:100,kind:"fire"}];assert(sensorDetects(s,e));
  e.x=1000.001;assert(!sensorDetects(s,e));e.x=950;
  assert(!sensorDetects(s,e,()=>false));s.zones[0].active=false;assert(!sensorDetects(s,e));
  s.zones[0].active=true;s.zones[0].until=s.tick;assert(!sensorDetects(s,e));
  s.zones=[{x:500,y:500,until:20,lightRadius:100}];assert(!sensorDetects(s,e));
  assert.equal(sensingRange(s,380,e),266);
});
test("the existing shoulder projector restores its own clipped 146 px cone only",()=>{
  const s=fixture(),lamp=projector(s),point={x:lamp.x+146,y:lamp.y};
  assert(litAt(s,point));assert(!litAt(s,{...point,x:point.x+.001}));
  assert(!litAt(s,{x:lamp.x-20,y:lamp.y}));assert(!litAt(s,point,()=>false));
  const edge={x:lamp.x+100*Math.cos(SENSING.projectorHalf),y:lamp.y+100*Math.sin(SENSING.projectorHalf)};
  assert(litAt(s,edge));s.crewId="ellen_ripley";assert(!litAt(s,point));
  s.zones=[{x:point.x,y:point.y,until:20,r:36}];assert(litAt(s,point));
  const poly=lightPolygon({x:0,y:0,r:100},(_a,b)=>b.x<=30);
  assert(poly.every(p=>p.x<=30.3));assert(poly.some(p=>p.x<-99));
});
test("functional darkness changes automatic acquisition and an illuminated target restores it",()=>{
  function run(dark,light){
    const s=create(71,"weapon_m41a","mission_extract","marine",{rules:rules(...dark?["panne"]:[])});
    s.enemies=[];s.nextSpawn=1e9;const e=addEnemy(s,"warrior",s.p.x+300,s.p.y);assert(e);
    if(light)s.zones.push({x:e.x,y:e.y,r:36,damage:0,until:20,nextTick:20});
    step(s);return s;
  }
  assert.equal(run(false,false).shot,1);assert.equal(run(true,false).shot,0);assert.equal(run(true,true).shot,1);
});
test("fixed lights reuse clipped geometry and any bulkhead or source change invalidates it",()=>{
  const s={grid:new Uint8Array(8)},owner={},light={x:0,y:0,r:100};let calls=0;
  const visible=()=>{calls++;return true;};
  const first=cachedLightPolygon(s,owner,light,visible),count=calls;
  assert(count>0);assert.equal(cachedLightPolygon(s,owner,light,visible),first);assert.equal(calls,count);
  s.grid[3]=1;assert.notEqual(cachedLightPolygon(s,owner,light,visible),first);assert(calls>count);
  const before=calls;light.x=4;cachedLightPolygon(s,owner,light,visible);assert(calls>before);
});
test("darkness also reduces natural cloak detection, while armed attacks stay revealed",()=>{
  const s=fixture("ellen_ripley","weapon_m240");s.rules=rules("panne");
  const e={x:625,y:500,cloak:true,rTicks:0,rWindup:0};
  assert(rosterConcealed(s,e,s.p));e.x=590;assert(!rosterConcealed(s,e,s.p));
  e.x=625;s.zones=[{x:e.x,y:e.y,until:20,lightRadius:100}];assert(!rosterConcealed(s,e,s.p));
  s.zones=[];e.rWindup=1;assert(!rosterConcealed(s,e,s.p));
  const run=create(62,"weapon_m240","mission_extract","ellen_ripley",{rules:rules("panne")});
  const spot=center(14,21),coolant=addEnemy(run,"ori_coolant_stalker",spot.x,spot.y);assert(coolant);
  Object.assign(run.p,{x:spot.x-80,y:spot.y});assert(isEnemyConcealed(run,coolant));
  run.zones=[{...spot,until:20,lightRadius:100}];assert(!isEnemyConcealed(run,coolant));
});
test("F44AA retained locks also obey darkness, and cannot use light beyond nominal range",()=>{
  const s=create(72,"weapon_f44aa","mission_salvage","rain_carradine");s.enemies=[];
  const e=addEnemy(s,"warrior",s.p.x+300,s.p.y);assert(e);s.p.lockId=e.id;
  assert.equal(f44Contact(s),e);s.rules=rules("panne");assert.equal(f44Contact(s),null);
  s.zones=[{...e,until:20,lightRadius:100,kind:"fire"}];assert.equal(f44Contact(s),e);
  e.x=s.p.x+361;s.zones[0].x=e.x;assert.equal(f44Contact(s),null);
});
test("offscreen cues estimate 1–3 s from a real incoming contact and ignore a retreat",()=>{
  const scan={contacts:[{id:1,x:250,y:50,vx:-1,vy:0,distance:250},{id:2,x:250,y:50,vx:1,vy:0,distance:250},
    {id:3,x:150,y:50,vx:0,vy:1,distance:150}]};
  assert.deepEqual(approachingContacts(scan,{x:0,y:0,w:100,h:100}).map(e=>[e.id,e.seconds]),[[1,3]]);
});
test("movement sampling survives saves, absent historical samples migrate without false contacts",()=>{
  const s=create(73,tracker,"mission_extract");s.enemies=[];s.nextSpawn=1e9;
  assert(addEnemy(s,"warrior",s.p.x+200,s.p.y));step(s);
  assert(sensorScan(s).contacts.length);const raw=serializeRun(s),back=restoreRun(raw);
  assert.equal(serializeRun(back),raw);assert.deepEqual(sensorScan(back),sensorScan(s));
  for(let n=0;n<80;n++){step(s);step(back);assert.equal(snapshot(back),snapshot(s));}
  const legacy=JSON.parse(raw);delete legacy.run.enemies[0].sensorMotion;
  const old=restoreRun(JSON.stringify(legacy));assert.equal(sensorScan(old).contacts.length,0);step(old);assert(sensorScan(old).contacts.length);
  for(const bad of [{tick:999,vx:0,vy:0},{tick:1,vx:Infinity,vy:0},{tick:1,vx:0,vy:0,fake:true}]){
    const d=JSON.parse(raw);d.run.enemies[0].sensorMotion=bad;assert.throws(()=>restoreRun(JSON.stringify(d)));
  }
});
test("scans do not mutate RNG/state and two identical seeded tracker builds stay deterministic",()=>{
  for(const build of ["weapon_m41a","weapon_motion_tracker","weapon_m240"]){
    const a=create(74,build,"mission_survival"),b=create(74,build,"mission_survival");
    if(build!==tracker){assert(equipWeapon(a,tracker));assert(equipWeapon(b,tracker));}
    for(let n=0;n<360;n++){
      for(const s of [a,b]){if(s.state==="upgrade")choose(s,s.offers[0]);step(s,{x:Math.cos(n/60),y:Math.sin(n/60)});}
      const before=snapshot(a);sensorScan(a);sensorScan(a);assert.equal(snapshot(a),before);assert.equal(snapshot(a),snapshot(b));
    }
  }
});
test("1, 100 and 500 contacts keep real motion filtering at either presentation cadence",()=>{
  for(const count of [1,100,500]){
    const s=fixture();s.enemies=Array.from({length:count},(_,id)=>({id,type:"warrior",x:600+(id%10)*2,y:500+Math.floor(id/10)}));
    beginSensorTick(s);for(let n=0;n<count;n+=2)s.enemies[n].x--;finishSensorTick(s);
    const before=JSON.stringify(s),expected=Math.ceil(count/2);
    for(let frame=0;frame<60;frame++){
      assert.equal(sensorScan(s).contacts.length,expected); // 60 Hz presentation.
      if(frame%2===0)assert.equal(sensorScan(s).contacts.length,expected); // 30 Hz presentation.
    }
    assert.equal(JSON.stringify(s),before);
  }
});
