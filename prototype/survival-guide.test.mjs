import test from "node:test";
import assert from "node:assert/strict";
import {TICK,TILE,create,step,move,interactDoor,restoreGrid,pathClear,fits,clearLine,snapshot} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {RUN_MISSIONS,isSurvival,starterWeapon,survivalTimeline} from "./survival.mjs";
import {guideCommand,survivalGuide} from "./survival-guide.mjs";

const missions=[...RUN_MISSIONS].filter(isSurvival);
const start=(id="mission_survival",seed=12345)=>create(seed,starterWeapon(id),id);
const finishContact=s=>{for(let n=0;n<75&&s.civilianContact;n++)step(s);assert.equal(s.civilianContact,null)};
function ready(s){
  s.terminal.activated=s.bossSpawned=s.bossDefeated=true;
  s.tick=survivalTimeline(s.missionId).extractAt*TICK;
}

test("the guide is specific to Survie and leaves the end screen to the report",()=>{
  assert.equal(missions.length,9);
  for(const id of ["mission_extract","mission_salvage","mission_hunt_lv426","mission_queen_operation","mission_hangar_patrol"])
    assert.equal(survivalGuide({missionId:id}),null,id);
  for(const state of ["won","dead"])assert.equal(survivalGuide({missionId:missions[0],state}),null);
});

// Follow only the indicated arrow with ordinary cardinal inputs (3 px per tick).
// Use the simulation's collision checks and door controls, without combat or RNG.
function follow(s,stage){
  for(let n=0;n<1800;n++){
    const guide=survivalGuide(s);
    assert.equal(guide.stage,stage);
    if(guide.command==="interact")return;
    if(guide.command==="door"){
      assert.ok(interactDoor(s),"Sas must be usable from the indicated side");finishContact(s);
      continue;
    }
    const {waypoint,distance}=guide;
    assert.ok(distance>0&&Number.isInteger(distance));
    assert.ok(pathClear(s.grid,s.p,waypoint,s.p.r),"a turn must leave room for the Marine");
    const dx=Math.sign(waypoint.x-s.p.x),dy=Math.sign(waypoint.y-s.p.y);
    assert.equal(Math.abs(dx)+Math.abs(dy),1);
    move(s.grid,s.p,3*dx,3*dy);
  }
  assert.fail(s.missionId+" seed "+s.seed+" could not reach "+stage);
}

test("seeded routes reach both objectives in every layout, including corners, barricades and closed bulkheads",()=>{
  for(const id of missions)for(const seed of [1,4,135,12345]){
    const s=start(id,seed);s.nextSpawn=1e9;
    if(seed!==1){
      for(const door of Object.keys(s.doors))s.doors[door]=false;
      restoreGrid(s);
    }
    follow(s,"relay");
    assert.ok(Math.hypot(s.p.x-s.terminal.x,s.p.y-s.terminal.y)<48&&clearLine(s.grid,s.p,s.terminal));
    step(s,{interact:true});finishContact(s);
    assert.equal(s.terminal.activated,true);
    ready(s);follow(s,"extract");
    assert.ok(Math.hypot(s.p.x-s.exit.x,s.p.y-s.exit.y)<40);
    step(s,{interact:true});
    assert.equal(survivalGuide(s).stage,"hold");
  }
});

test("last tile and diagonal approaches use the true radii on all nine contracts",()=>{
  for(const id of missions){
    const s=start(id);
    for(const [goal,reach] of [[s.terminal,48],[s.exit,40]]){
      if(goal===s.exit)ready(s);
      assert.equal(goal.x%TILE,TILE/2);assert.equal(goal.y%TILE,TILE/2);
      // Same tile, next tile, diagonal neighbours and both sides of each radius.
      for(const dx of [-48,-47.9,-40,-39.9,-32,-16,0,15.9,32,39.9,40,47.9,48])
        for(const dy of [-40,-16,0,15.9,40]){
          Object.assign(s.p,{x:goal.x+dx,y:goal.y+dy});
          if(!fits(s.grid,s.p.x,s.p.y,s.p.r))continue;
          const g=survivalGuide(s);
          if(Math.hypot(s.p.x-goal.x,s.p.y-goal.y)<reach&&(goal===s.exit||clearLine(s.grid,s.p,goal))){
            assert.equal(g.command,"interact");assert.equal(g.waypoint,undefined);
          }else{
            assert.ok(Number.isFinite(g.waypoint.x)&&Number.isFinite(g.waypoint.y));
            assert.ok(pathClear(s.grid,s.p,g.waypoint,s.p.r));
            assert.equal(g.command,undefined);
          }
        }
    }
  }
});

test("a sealed shortcut prompts G after reload and the route updates on opening",()=>{
  const s=start();Object.assign(s.p,{x:688,y:672});
  s.doors.hangar_bulkhead=false;restoreGrid(s);
  const before=snapshot(s),grid=s.grid.slice();
  const closed=survivalGuide(s);
  assert.equal(closed.command,"door");assert.equal(closed.waypoint,undefined);
  assert.equal(snapshot(s),before);assert.deepEqual(s.grid,grid);
  const restored=restoreRun(serializeRun(s));
  assert.deepEqual(survivalGuide(restored),closed);
  step(restored,{door:true});
  assert.equal(restored.doors.hangar_bulkhead,true);
  assert.ok(survivalGuide(restored).waypoint.x>restored.p.x);
  assert.equal(survivalGuide(s).command,"door");
});

test("a lateral approach to the five-tile Planète 4 door guides to its switch, not its solid edge",()=>{
  const s=start("mission_survival_c17",1);ready(s);
  Object.assign(s.p,{x:1552,y:816});
  s.doors.operations_bulkhead=false;restoreGrid(s);
  const first=survivalGuide(s);
  assert.ok(first.waypoint.y<s.p.y);
  assert.equal(first.command,undefined,"centre switch is still out of reach");
  follow(s,"extract");
  assert.equal(s.doors.operations_bulkhead,true);
});

test("the one interaction key reopens a deferred chest before the relay or the pad",()=>{
  for(const stage of ["relay","extract"]){
    const s=start();
    if(stage==="extract")ready(s);
    const {x,y}=stage==="extract"?s.exit:s.terminal;
    Object.assign(s.p,{x,y,rank:8});
    const original=survivalGuide(s);
    s.chests.push({kind:"elite",x,y,deferred:true});
    const chest=survivalGuide(s);
    assert.equal(chest.stage,stage);
    assert.equal(chest.command,"interact");assert.match(chest.objective,/coffre/);
    step(s,{interact:true});
    assert.equal(s.state,"upgrade");assert.equal(s.pendingChest.kind,"elite");
    assert.equal(s.extractionHold,-1);assert.equal(s.terminal.activated,stage==="extract");
    assert.equal(survivalGuide(s).objective,original.objective);
  }
});

test("keyboard, on-screen controls and standard gamepad use the actions bound in view",()=>{
  for(const [mode,relay,door] of [["keyboard","E · Interagir","G · Sas"],["touch","Interagir","Sas"],["gamepad","A / × · Interagir","B / ○ · Sas"]]){
    assert.equal(guideCommand("interact",mode),relay);
    assert.equal(guideCommand("door",mode),door);
    assert.equal(guideCommand(undefined,mode),"");
  }
});

test("director signals anticipate real peaks, lulls and the final leader without querying hidden contacts",()=>{
  for(const id of missions){
    const s=start(id),t=survivalTimeline(id);
    Object.defineProperty(s,"enemies",{get(){assert.fail("guide read an enemy");}});
    s.terminal.activated=true;
    const at=seconds=>{s.tick=Math.round(seconds*TICK);return survivalGuide(s);};
    assert.equal(at(0).stage,"survive");
    assert.match(at(0).objective,id==="mission_survival_apc"?/34:00/:/24:00/);
    assert.match(at(129.5).signal,/Pic dans 1 s/);
    assert.equal(at(130).phase,"pic");
    assert.match(at(159.5).signal,/Accalmie dans 1 s/);
    assert.equal(at(160).phase,"accalmie");
    assert.match(at(160).signal,/XP/);
    assert.equal(at(180).phase,"montée");
    assert.match(at(t.bossAt-1).signal,/Chef dans 1 s/);
    assert.equal(at(t.bossAt).stage,"survive","a failed spawn may be retried");
    s.bossSpawned=true;
    const boss=at(t.bossAt);
    assert.equal(boss.stage,"boss");assert.equal(boss.waypoint,undefined);assert.equal(boss.distance,undefined);
    s.terminal.activated=false;
    assert.equal(at(t.bossAt).stage,"relay");
    s.terminal.activated=s.bossDefeated=true;
    const wait=at(t.extractAt-.5);
    assert.equal(wait.stage,"wait");assert.match(wait.signal,/dans 1 s/);
    assert.ok(wait.waypoint);assert.equal(wait.command,undefined);
    assert.equal(at(t.extractAt).stage,"extract");
    const late=at(t.duration+160);
    assert.equal(late.stage,"extract");
    if(t.endless){
      assert.equal(late.phase,"accalmie");assert.match(late.objective,/facultatif/);
    }else assert.equal(late.signal,"Purge");
  }
});

test("the held pad uses simulation time through pause, upgrade, save and interruption",()=>{
  const s=start();ready(s);
  Object.assign(s.p,s.exit);s.nextSpawn=1e9;s.p.invuln=1e9;
  s.tick--;
  assert.equal(survivalGuide(s).command,undefined);
  step(s);assert.equal(survivalGuide(s).command,"interact");
  step(s,{interact:true});assert.equal(survivalGuide(s).seconds,30);
  for(let n=0;n<TICK*3;n++)step(s);
  const held=survivalGuide(s);
  assert.equal(held.seconds,27);assert.equal(held.command,undefined);
  s.paused=true;step(s);assert.deepEqual(survivalGuide(s),held);
  const back=restoreRun(serializeRun(s));
  assert.deepEqual(survivalGuide(back),held);
  back.paused=false;back.state="upgrade";step(back);
  assert.deepEqual(survivalGuide(back),held);
  back.state="run";back.p.x+=40;step(back);
  const interrupted=survivalGuide(back);
  assert.equal(interrupted.stage,"extract");assert.ok(interrupted.waypoint.x<back.p.x);
  assert.equal(interrupted.command,undefined);
});
