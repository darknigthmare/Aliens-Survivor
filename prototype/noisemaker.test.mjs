import test from "node:test";
import assert from "node:assert/strict";
import {create,step,throwNoisemaker,choose,addEnemy,center,restoreGrid,fits,utilityProfile} from "./core.mjs";
import {STATION,SEEGSON_MISSION} from "./seegson-contract.mjs";
import {lureFlight,lureDuration} from "./noisemaker.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
import {requisition} from "./requisitions.mjs";
const advance=(s,n)=>{for(let i=0;i<n;i++)step(s);};

test("le lancer atteint le sol, détourne un drone et survit à la reprise au milieu du vol",()=>{
  const s=create(5,"weapon_motion_tracker","mission_salvage");s.nextSpawn=1e6;
  const e=addEnemy(s,"drone",s.p.x+110,s.p.y+68);
  observeField(s);
  step(s,{noisemaker:true});
  assert.equal(s.noisemaker.charges,1);assert.equal(throwNoisemaker(s),false);
  advance(s,10);
  const copy=restoreRun(serializeRun(s));
  const stop=s.noisemaker.device;
  advance(s,10);advance(copy,10);
  assert.equal(serializeRun(s),serializeRun(copy));
  assert.ok(consumeField(s).some(c=>c.id==="noisemaker"));
  const before=Math.hypot(e.x-stop.x,e.y-stop.y);
  advance(s,45);
  assert.ok(Math.hypot(e.x-stop.x,e.y-stop.y)<before-14);
  assert.ok(e.x>s.p.x+103,"l’adulte marche vers la source placée à l’est");
  assert.equal(e.hp,34);
  advance(s,stop.until-s.tick);
  assert.equal(s.noisemaker.device,null);
});

test("à court de bruiteurs, la réquisition de niveau refait le stock et conserve la pause",()=>{
  const s=create(1,"weapon_motion_tracker");s.nextSpawn=1e6;
  assert.ok(throwNoisemaker(s));advance(s,lureFlight+lureDuration);
  assert.ok(throwNoisemaker(s));assert.equal(s.noisemaker.charges,0);
  s.p.xp=8;step(s);
  const current=s.tick;
  assert.equal(s.state,"upgrade");assert.ok(s.offers.includes("noise:reserve"));
  assert.equal(requisition(s,"noise:reserve").picture,"noisemaker");
  advance(s,24);assert.equal(s.tick,current);
  const restored=restoreRun(serializeRun(s));
  assert.ok(choose(restored,"noise:reserve"));assert.equal(restored.noisemaker.charges,2);
  assert.ok(restored.noisemaker.device);
  assert.equal(throwNoisemaker(restored),false);
  advance(restored,restored.noisemaker.device.until-restored.tick);
  assert.ok(throwNoisemaker(restored));
});

test("un Joe quitte sa veille pour entendre le bruit et attaque si on le frôle",()=>{
  const s=create(1,"weapon_m41a",SEEGSON_MISSION),joe=s.enemies[0];
  Object.assign(s.p,center(20,14),{marineTravelHeading:0});
  Object.assign(joe,center(25,12));step(s,{noisemaker:true});
  advance(s,lureFlight);
  assert.equal(joe.motion.phase,"walk");assert.equal(joe.motion.awake,true);
  const point=s.noisemaker.device;
  const distance=Math.hypot(joe.x-point.x,joe.y-point.y);advance(s,20);
  assert.ok(Math.hypot(joe.x-point.x,joe.y-point.y)<distance-12);
  Object.assign(s.p,{x:joe.x-22,y:joe.y});step(s);
  assert.equal(joe.motion.phase,"reach");
  Object.assign(s.p,STATION.bench);step(s,{interact:true});assert.equal(s.noisemaker.charges,2);
  assert.ok(s.noisemaker.device);
});

test("un sas fermé bloque le lancer et le son, les contrats spécialisés conservent leur équipement",()=>{
  const s=create(4,"weapon_motion_tracker","mission_salvage");
  const position=center(24,21);
  const drone=addEnemy(s,"drone",position.x,position.y);
  Object.assign(s.p,center(21,21));s.doors.hangar_bulkhead=false;restoreGrid(s);
  step(s,{noisemaker:true});
  assert.ok(s.noisemaker.device.x<22*32);
  assert.ok(fits(s.grid,s.noisemaker.device.x,s.noisemaker.device.y,4));
  advance(s,lureFlight+36);
  assert.ok(drone.x>22*32);
  const raw=JSON.parse(serializeRun(s));
  delete raw.run.noisemaker;
  assert.deepEqual(restoreRun(JSON.stringify(raw)).noisemaker,{charges:2,device:null});
  const nest=create(1,"weapon_m41a","mission_queen_lv426");
  assert.equal(throwNoisemaker(nest),false);
  const invalid=JSON.parse(serializeRun(s));
  invalid.run.noisemaker.device.until+=500;
  assert.throws(()=>restoreRun(JSON.stringify(invalid)),/bruiteur/);
});

test("le passage de rang transforme le scanner, l’IEM et le neutralisant aux distances annoncées",()=>{
  for(const weapon of ["weapon_motion_tracker","weapon_em_pulse","weapon_acid_neutralizer"]) {
    const s=create(1,weapon);
    s.nextSpawn=1e6;
    const base=utilityProfile(weapon,1,0),next=utilityProfile(weapon,2,0);
    assert.ok(requisition(s,"damage").detail.includes(base.radius+" → "+next.radius));
    s.p.xp=8;step(s);assert.ok(choose(s,"damage"));
    s.p.cooldown=s.p.reload=0;s.p.ammo=s.p.mag;
    const point={x:s.p.x+next.radius-1,y:s.p.y};
    const enemy=weapon==="weapon_em_pulse" ? addEnemy(s,"security_synth",point.x,point.y) : null;
    if (weapon==="weapon_acid_neutralizer") s.acid.push({...point,r:7,until:s.tick+100});
    step(s);
    if (weapon==="weapon_motion_tracker"){
      assert.equal(s.radarRange,next.radius);assert.equal(s.radarUntil-s.tick,next.duration);
    } else if (enemy) assert.equal(enemy.stunUntil-s.tick,next.duration);
    else assert.equal(s.acid.length,0);
  }
});
