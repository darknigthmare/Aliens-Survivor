import test from "node:test";
import assert from "node:assert/strict";
import {create,step,addEnemy,equipWeapon,raisePassive,clearLine,DOOR_DEFS,doorCenter,toggleDoor,snapshot} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {attachHugger,attachedHugger} from "./hugger-grab.mjs";
import {litAt,sensorScan} from "./sensing.mjs";
import {launchFlareOrbit,syncFlareOrbits} from "./weapon-evolutions.mjs";
import {consumeField,observeField} from "./field-cues.mjs";
import {drawRadar} from "./radar.mjs";

const rules=(...directives)=>({directives,alert:0,daily:""});
const quiet=(weapon="weapon_m41a",crew="marine",directives=[])=>{
  const s=create(131,weapon,"mission_extract",crew,{rules:rules(...directives)});
  s.nextSpawn=1e9;s.enemies=[];return s;
};
function stationary(s,type,dx,dy=0){
  const e=addEnemy(s,type,s.p.x+dx,s.p.y+dy);assert(e);e.speed=0;return e;
}
function rank(s,id,n){for(let k=0;k<n;k++)assert(raisePassive(s,id));}
const visible=s=>(a,b)=>clearLine(s.grid,a,b);

test("evolved M56 target rotation obeys darkness for primary and secondary guns, including local restoration",()=>{
  for(const secondary of [false,true])for(const illuminated of [false,true]){
    const s=quiet(secondary?"weapon_m41a":"weapon_m56","marine",["panne"]);
    let slot=s.p;
    if(secondary){assert(equipWeapon(s,"weapon_m56"));slot=s.supportWeapons[0];slot.evolved=true;s.p.reload=1000;}
    else s.evolved=true;
    const target=stationary(s,"warrior",400);
    if(illuminated)s.zones.push({x:target.x,y:target.y,r:36,damage:0,until:100,nextTick:100,kind:"flare",lightRadius:100});
    step(s);
    assert.equal(s.shot,illuminated?1:0,"evolved target pool must use the same local sensing range");
    assert.equal(slot.smartgunTarget,illuminated?target.id:undefined);
  }
});

test("an attached Facehugger overrides an evolved M56 cycle, even if it was the last smartgun target",()=>{
  for(const secondary of [false,true]){
    const s=quiet(secondary?"weapon_motion_tracker":"weapon_m56");let slot=s.p;
    if(secondary){assert(equipWeapon(s,"weapon_m56"));slot=s.supportWeapons[0];slot.evolved=true;}
    else s.evolved=true;
    stationary(s,"warrior",100);
    const parasite=stationary(s,"hugger",50);assert(attachHugger(s,parasite));
    slot.smartgunTarget=parasite.id;
    const hp=parasite.hp;step(s);
    assert.equal(slot.smartgunTarget,parasite.id,"emergency target must bypass round-robin");
    assert(parasite.hp<hp);assert.equal(attachedHugger(s),null);
  }
});

test("Sang-froid duration, Drake stationary cadence and acquisition resume together after a grab",()=>{
  const s=quiet("weapon_m56","mark_drake");rank(s,"passive_composure",5);rank(s,"passive_adrenaline",5);
  s.p.hp=29;s.p.reload=1000;
  const parasite=stationary(s,"hugger",50);assert(attachHugger(s,parasite));assert.equal(parasite.motion.remaining,30);
  step(s,{x:1});const copy=restoreRun(serializeRun(s));
  const origin={x:s.p.x,y:s.p.y};
  for(let n=0;n<29;n++){
    step(s,{x:1});step(copy,{x:1});assert.equal(snapshot(copy),snapshot(s));
    assert.deepEqual({x:s.p.x,y:s.p.y},origin);
  }
  assert.equal(attachedHugger(s),null);
  s.p.reload=copy.p.reload=0;s.p.cooldown=copy.p.cooldown=0;
  stationary(s,"egg",100);stationary(copy,"egg",100);
  step(s);step(copy);assert.equal(snapshot(copy),snapshot(s));
  assert.equal(s.p.cooldown,8,"M56 10 × Drake .92 / Adrénaline 1.2, rounded once");
});

test("orbital lighting follows active geometry, never illuminates through a closed bulkhead, and resumes",()=>{
  const s=quiet("weapon_flare");s.evolved=true;s.p.reload=1000;
  const door=doorCenter(DOOR_DEFS[0]);Object.assign(s.p,{x:door.x+48,y:door.y,marineHeading:0});
  assert(toggleDoor(s,DOOR_DEFS[0].id));
  assert(launchFlareOrbit(s,5,0,point=>clearLine(s.grid,s.p,point)));
  s.zones[0].orbitPhase=Math.PI;
  syncFlareOrbits(s,point=>clearLine(s.grid,s.p,point));
  assert.equal(s.zones[0].active,false);
  assert(!litAt(s,{x:door.x-64,y:door.y},visible(s)));
  assert(litAt(s,{x:s.p.x+50,y:s.p.y},visible(s)));
  const back=restoreRun(serializeRun(s));assert.equal(serializeRun(back),serializeRun(s));
  for(let n=0;n<12;n++){step(s,{y:1});step(back,{y:1});assert.equal(serializeRun(back),serializeRun(s));}
});

test("empty or stationary contacts never sound like a motion return, including across saves",()=>{
  const s=quiet("weapon_motion_tracker");s.radarUntil=999;s.radarRange=500;s.p.reload=1000;
  stationary(s,"egg",100);stationary(s,"warrior",160);
  step(s);const back=restoreRun(serializeRun(s));
  const ctx={canvas:{width:164},save(){},restore(){},translate(){},scale(){},beginPath(){},arc(){},stroke(){},moveTo(){},lineTo(){},fillRect(){},fill(){},fillText(){},drawImage(){}};
  for(const run of [s,back]){
    observeField(run);assert.equal(sensorScan(run).contacts.length,0);
    drawRadar(ctx,run,{complete:false,naturalWidth:0});
    assert(!consumeField(run).some(c=>c.id==="tracker"||c.id==="trackerContact"));
  }
});
