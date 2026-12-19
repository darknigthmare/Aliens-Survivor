import test from "node:test";
import assert from "node:assert/strict";
import {create,step,addEnemy,useHeroAbility,snapshot,HUGGER_MOTION,releaseHuggerGrab} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {HUGGER_GRAB,attachedHugger,attachHugger,huggerGrabTicks,huggerGrabNotice} from "./hugger-grab.mjs";
import {facehuggerPose,drawHuggerGrab} from "./ovomorph.mjs";

function fixture(weapon="weapon_motion_tracker",mission="mission_extract",crew="marine"){
  const s=create(131,weapon,mission,crew);s.nextSpawn=1e9;s.enemies=[];
  const enemy=addEnemy(s,"hugger",s.p.x+50,s.p.y);enemy.motion.readyAt=0;
  return {s,enemy};
}
function untilGrab(s,enemy){
  for(let n=0;n<100&&enemy.motion.phase!=="attached";n++)step(s);
  assert.equal(enemy.motion.phase,"attached");
}

test("the committed warning and leap lead to one short grip, one damage event and a safe natural release",()=>{
  const {s,enemy}=fixture(),hp=s.p.hp;
  step(s);assert.equal(enemy.motion.phase,"coil");assert.equal(enemy.motion.remaining,HUGGER_MOTION.coil);
  const heading=enemy.motion.heading;
  for(let n=0;n<HUGGER_MOTION.coil;n++)step(s);
  assert.equal(enemy.motion.phase,"leap");assert.equal(enemy.motion.heading,heading);
  untilGrab(s,enemy);
  assert.equal(s.p.hp,hp-enemy.damage);assert.equal(enemy.motion.remaining,HUGGER_GRAB.ticks);
  const point={x:s.p.x,y:s.p.y};
  for(let n=0;n<HUGGER_GRAB.ticks;n++){
    step(s,{x:1});assert.deepEqual({x:s.p.x,y:s.p.y},point);assert.equal(s.p.hp,hp-enemy.damage);
  }
  assert.equal(enemy.motion.phase,"recover");assert.equal(attachedHugger(s),null);
  assert.ok(enemy.motion.readyAt>=s.tick+HUGGER_GRAB.readyTicks);
  step(s,{x:1});assert.ok(s.p.x>point.x);
});

test("a real automatic ballistic hit interrupts the grip, and an existing F44 lock cannot hide that threat",()=>{
  for(const [weapon,mission,crew] of [["weapon_m41a","mission_extract","marine"],["weapon_m56","mission_extract","jenette_vasquez"],["weapon_f44aa","mission_salvage","rain_carradine"]]){
    const {s,enemy}=fixture(weapon,mission,crew);
    if(weapon==="weapon_f44aa")s.p.lockId=addEnemy(s,"warrior",s.p.x+150,s.p.y).id;
    assert.ok(attachHugger(s,enemy));const hp=enemy.hp;
    step(s);
    assert.equal(attachedHugger(s),null,weapon);assert.ok(enemy.hp<hp,weapon);
    assert.equal(enemy.motion.phase,"recover");assert.ok(s.shot>0);
  }
});

test("a usable existing hero ability releases before movement; cooldown is respected",()=>{
  const {s,enemy}=fixture();assert.ok(attachHugger(s,enemy));
  const x=s.p.x;step(s,{ability:true,x:1});
  assert.equal(enemy.motion.phase,"recover");assert.ok(s.p.x>x);assert.equal(s.hero.uses,1);
  assert.equal(useHeroAbility(s),false);
  const other=fixture();assert.ok(attachHugger(other.s,other.enemy));other.s.hero.ready=100;
  step(other.s,{ability:true,x:1});assert.equal(other.enemy.motion.phase,"attached");assert.equal(other.s.hero.uses,0);
});

test("ordinary first aid and EMP are not biological detachment tools",()=>{
  const med=fixture();attachHugger(med.s,med.enemy);med.s.p.hp=90;
  step(med.s,{medical:true});assert.equal(med.enemy.motion.phase,"attached");
  const emp=fixture("weapon_em_pulse","mission_salvage");attachHugger(emp.s,emp.enemy);
  addEnemy(emp.s,"security_synth",emp.s.p.x+100,emp.s.p.y);
  step(emp.s);assert.ok(emp.s.shot>0);assert.equal(emp.enemy.motion.phase,"attached");assert.equal(emp.enemy.hp,10);
});

test("a death or lethal shot leaves no immobilizing reference, and releases never cross solid geometry",()=>{
  const death=fixture();attachHugger(death.s,death.enemy);death.s.p.hp=1;
  death.s.enemyShots.push({x:death.s.p.x,y:death.s.p.y,vx:0,vy:0,life:1,damage:2,kind:"kinetic"});
  step(death.s);assert.equal(death.s.state,"dead");assert.equal(attachedHugger(death.s),null);
  assert.equal(serializeRun(restoreRun(serializeRun(death.s))),serializeRun(death.s));
  const shot=fixture("weapon_pistol");attachHugger(shot.s,shot.enemy);step(shot.s);
  assert.equal(attachedHugger(shot.s),null);assert.ok(shot.enemy.dead);assert.equal(shot.s.enemies.length,0);
  const released=fixture();attachHugger(released.s,released.enemy);
  assert.ok(releaseHuggerGrab(released.s));assert.equal(serializeRun(restoreRun(serializeRun(released.s))),serializeRun(released.s));
});

test("one gripper reserves the leap slot and the grip resumes exactly across pause, upgrade and save",()=>{
  const {s,enemy}=fixture();untilGrab(s,enemy);
  const other=addEnemy(s,"hugger",s.p.x+70,s.p.y);other.motion.readyAt=0;
  assert.equal(attachHugger(s,other),false);
  let resumed=restoreRun(serializeRun(s));assert.equal(snapshot(resumed),snapshot(s));
  s.paused=true;const stopped=snapshot(s);for(let n=0;n<40;n++)step(s,{x:1});assert.equal(snapshot(s),stopped);s.paused=false;
  s.state="upgrade";s.offers=["damage"];const panel=snapshot(s);step(s,{x:1});assert.equal(snapshot(s),panel);s.state="run";s.offers=[];
  for(let n=0;n<90;n++){step(s);step(resumed);assert.equal(snapshot(s),snapshot(resumed));
    assert.ok(s.enemies.filter(e=>["coil","leap","attached"].includes(e.motion.phase)).length<=1);}
});

test("the final extraction-hold tick clears the attachment before storing the terminal result",()=>{
  const {s,enemy}=fixture();s.tick=360*60;s.bossDefeated=true;s.terminal.activated=true;
  Object.assign(s.p,s.exit);Object.assign(enemy,s.exit);s.extractionHold=1799;assert.ok(attachHugger(s,enemy));
  step(s,{interact:true});assert.equal(s.state,"won");assert.equal(attachedHugger(s),null);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});

test("grip duration follows the bounded Sang-froid rank without creating another saved field",()=>{
  const {s}=fixture();const expected=[60,54,48,42,36,30];
  for(let rank=0;rank<=5;rank++){s.extraPassives.passive_composure=rank;assert.equal(huggerGrabTicks(s),expected[rank]);}
  s.extraPassives.passive_composure=500;assert.equal(huggerGrabTicks(s),30);
  s.extraPassives.passive_composure=-5;assert.equal(huggerGrabTicks(s),60);
  s.extraPassives.passive_composure=NaN;assert.equal(huggerGrabTicks(s),60);
});

test("saved attachment rejects counterfeit counts, locations, simultaneous attacks and terminal states",()=>{
  const {s,enemy}=fixture();untilGrab(s,enemy);
  for(const mutate of [d=>d.run.enemies[0].motion.remaining=61,d=>d.run.enemies[0].motion.remaining=0,d=>d.run.enemies[0].x+=20,d=>d.run.state="dead",d=>d.run.p.hp=0]){
    const doc=JSON.parse(serializeRun(s));mutate(doc);assert.throws(()=>restoreRun(JSON.stringify(doc)),/Facehugger|prise|joueur/);
  }
  const second=addEnemy(s,"hugger",s.p.x+70,s.p.y),doc=JSON.parse(serializeRun(s));
  Object.assign(doc.run.enemies[1].motion,{phase:"coil",remaining:30});
  assert.throws(()=>restoreRun(JSON.stringify(doc)),/bonds simultanés/);
  const legacy=JSON.parse(serializeRun(fixture().s));delete legacy.run.enemies[0].motion;
  assert.equal(restoreRun(JSON.stringify(legacy)).enemies[0].motion.phase,"alert");
  assert.ok(second);
});

test("the separate existing sprite overlay exposes the grip and leaves saved gameplay untouched at 30/60 draw schedules",()=>{
  for(const cadence of [1,2]){
    const {s,enemy}=fixture();untilGrab(s,enemy);const before=snapshot(s),draws=[],labels=[];
    const sprites=Object.fromEntries(["alert","crawl_a","crawl_b","coil","leap","landing","rise"].map(p=>[p,{pose:p,complete:true,naturalWidth:512}]));
    const ctx={save(){},restore(){},translate(){},rotate(){},drawImage(image){draws.push(image.pose);},beginPath(){},arc(){},stroke(){},fillText(text){labels.push(text);}};
    for(let n=0;n<10;n+=cadence)assert.ok(drawHuggerGrab(ctx,s,sprites));
    assert.equal(snapshot(s),before);assert.equal(facehuggerPose(enemy.motion),"leap");
    assert.ok(draws.every(p=>p==="leap"));assert.ok(labels.every(t=>t==="AGRIPPÉ"));assert.match(huggerGrabNotice(s),/tir automatique ou capacité/);
  }
});
