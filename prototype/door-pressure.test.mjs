import test from "node:test";
import assert from "node:assert/strict";
import {create,step,addEnemy,doorCenter,toggleDoor,fits,clearLine,snapshot,field,COLS,ROWS,center,sceneOf,rebuildNav} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
import {DOOR_PRESSURE,newDoorPressure,usesDoorPressure,pressingDoor,stepDoorPressure,doorPressureStatus,doorApproachField} from "./door-pressure.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {starterWeapon} from "./survival.mjs";

function closedRun(id="mission_extract",doorIndex=0){
  const s=create(54,starterWeapon(id),id);s.nextSpawn=10**9;s.p.reload=10**9;
  const d=sceneOf(s).doors[doorIndex],c=doorCenter(d),vertical=d.h>d.w;
  Object.assign(s.p,vertical?{x:d.x*32-16,y:c.y}:{x:c.x,y:d.y*32-16});
  assert.ok(toggleDoor(s,d.id));
  const point=vertical?{x:(d.x+d.w)*32+16,y:c.y}:{x:c.x,y:(d.y+d.h)*32+16};
  const e=addEnemy(s,"warrior",point.x,point.y);assert.ok(e,id+" warrior beside door");
  return {s,d,c,e};
}

test("a Warrior telegraphs at three seconds and forces a door at four, updating collision and navigation",()=>{
  const {s,d,c}=closedRun();observeField(s);
  assert.equal(fits(s.grid,c.x,c.y,10),false);
  for(let n=0;n<DOOR_PRESSURE.warnAt;n++)step(s);
  assert.equal(s.doors[d.id],false);assert.equal(s.doorPressure[d.id],180);
  assert.deepEqual(doorPressureStatus(s,d),{active:true,warning:true,progress:.75,secondsRemaining:1});
  assert.ok(consumeField(s).some(e=>e.id==="metal"));
  for(let n=180;n<239;n++)step(s);assert.equal(s.doors[d.id],false);
  step(s);assert.equal(s.doors[d.id],true);assert.equal(s.doorPressure[d.id],0);
  assert.ok(fits(s.grid,c.x,c.y,10));assert.ok(s.nav[Math.floor(c.y/32)*COLS+Math.floor(c.x/32)]>=0);
  assert.ok(s.navLarge[Math.floor(c.y/32)*COLS+Math.floor(c.x/32)]>=0);
  assert.ok(consumeField(s).some(e=>e.id==="door"));
  assert.equal(restoreRun(serializeRun(s)).doors[d.id],true);
});

test("pressure resets when contact is lost or the door is operated; pause and upgrade freeze it",()=>{
  const {s,d}=closedRun();for(let n=0;n<90;n++)step(s);
  assert.equal(s.doorPressure[d.id],90);
  s.paused=true;for(let n=0;n<90;n++)step(s);
  const pausedBack=restoreRun(serializeRun(s));assert.equal(pausedBack.paused,true);assert.equal(pausedBack.doorPressure[d.id],90);
  s.paused=false;assert.equal(s.doorPressure[d.id],90);
  s.state="upgrade";for(let n=0;n<90;n++)step(s);s.state="run";assert.equal(s.doorPressure[d.id],90);
  s.enemies=[];step(s);assert.equal(s.doorPressure[d.id],0);
  const c=doorCenter(d);assert.ok(addEnemy(s,"warrior",c.x+32,c.y));
  for(let n=0;n<30;n++)step(s);assert.equal(s.doorPressure[d.id],30);
  assert.ok(toggleDoor(s,d.id));assert.equal(s.doorPressure[d.id],0);
});

test("mid-breach saves retain the exact remaining time and reject invalid pressure",()=>{
  const {s,d}=closedRun();for(let n=0;n<123;n++)step(s);
  const back=restoreRun(serializeRun(s));assert.equal(back.doorPressure[d.id],123);
  for(let n=0;n<117;n++){step(s);step(back);assert.equal(snapshot(s),snapshot(back));}
  assert.equal(s.doors[d.id],true);
  for(const invalid of [-1,.5,240]){
    const bad=JSON.parse(serializeRun(s));bad.run.doors[d.id]=false;bad.run.doorPressure[d.id]=invalid;
    assert.throws(()=>restoreRun(JSON.stringify(bad)),/pression des sas/);
  }
  const open=JSON.parse(serializeRun(s));open.run.doorPressure[d.id]=1;
  assert.throws(()=>restoreRun(JSON.stringify(open)),/pression des sas/);
});

test("disconnected Warriors can approach a sealed door without passing through its closed collision",()=>{
  const grid=new Uint8Array(COLS*ROWS),d={id:"sealed",x:7,y:20,w:1,h:3};
  for(let y=20;y<23;y++)for(let x=2;x<13;x++)if(x!==7)grid[y*COLS+x]=1;
  const p={...center(4,21),r:10},e={...center(10,21),r:10,hp:34,type:"warrior"};
  const s={missionId:"mission_extract",state:"run",paused:false,tick:1,p,enemies:[e],doors:{sealed:false},doorPressure:newDoorPressure([d]),grid,navOrigin:21*COLS+4};
  s.nav=field(grid,s.navOrigin);assert.equal(s.nav[21*COLS+10],-1);
  const approach=doorApproachField(s,e,[d],field);assert.ok(approach);assert.ok(approach[21*COLS+10]>=0);
  assert.equal(approach[21*COLS+8],0,"the goal is on the attacker's real side");
  assert.equal(approach[21*COLS+7],-1,"the route never crosses the sealed tile");
  Object.assign(e,center(8,21));
  assert.equal(pressingDoor(s,e,[d],(a,b)=>clearLine(grid,a,b)),d);
  for(let n=0;n<240;n++)stepDoorPressure(s,[d],(a,b)=>clearLine(grid,a,b));
  assert.equal(s.doors.sealed,true);
});

test("only living, unstunned Warriors on a visible face can force ordinary bulkheads",()=>{
  const {s,d,e}=closedRun();const visible=(a,b)=>clearLine(s.grid,a,b);
  assert.equal(pressingDoor(s,e,[d],visible),d);
  for(const type of ["hugger","elite","drone","queen","working_joe"]){const copy={...e,type};assert.equal(pressingDoor(s,copy,[d],visible),null,type);}
  assert.equal(pressingDoor(s,{...e,dead:true},[d],visible),null);
  assert.equal(pressingDoor(s,{...e,stunUntil:10},[d],visible),null);
  assert.equal(pressingDoor(s,e,[d],()=>false),null,"nearby walls transmit no force");
  for(const id of ["mission_queen_operation","mission_hunt_lv426","mission_queen_nest","mission_betty_route","mission_seegson"]){
    assert.equal(usesDoorPressure(id),false,id);
    assert.equal(pressingDoor({...s,missionId:id},e,[d],visible),null,id);
  }
});

test("the core walks a disconnected Warrior to the door without crossing a sealed tile",()=>{
  const {s,d,c,e}=closedRun();
  s.grid=new Uint8Array(COLS*ROWS);
  for(let y=19;y<23;y++)for(let x=17;x<29;x++)if(x!==d.x)s.grid[y*COLS+x]=1;
  Object.assign(s.p,center(19,21));Object.assign(e,center(27,21));rebuildNav(s);
  assert.equal(s.nav[Math.floor(e.y/32)*COLS+Math.floor(e.x/32)],-1);
  let n=0;
  while(!s.doors[d.id]&&n++<600){
    step(s);if(!s.doors[d.id])assert.ok(e.x-e.r>=(d.x+d.w)*32,"the body stays outside the closed collision");
  }
  assert.ok(n<600,"the unreachable contact did not remain stranded");
  assert.equal(s.doors[d.id],true);assert.ok(fits(s.grid,c.x,c.y,10));
});

test("distinct film layouts use their own door geometry for the same breach contract",()=>{
  for(const id of FILM_MISSIONS)for(const doorIndex of [0,1]){
    const {s,d,c}=closedRun(id,doorIndex);for(let n=0;n<240;n++)step(s);
    assert.equal(s.doors[d.id],true,id);assert.ok(fits(s.grid,c.x,c.y,10),id);
    assert.equal(restoreRun(serializeRun(s)).doors[d.id],true,id);
  }
});
