// V157 : le caméraman F92 garde l'escouade ORI et les sauvegardes v1.42,
// sans convertir son appareil de prise de vues en arme à distance.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create,step,addEnemy,clearLine,snapshot} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {ROSTER_BY_ID,ROSTER_STATS,ROSTER_TIMINGS} from "./franchise-roster.mjs";
import {squadRole} from "./human-squad.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {setContextProjection} from "./mission-projection.mjs";

const TECH="fr_wy_recovery_tech",COMMANDO="fr_wy_commando";
const idle={x:0,y:0};
const quiet=(seed=157)=>{
  const s=create(seed,"weapon_m41a","mission_salvage");
  s.nextSpawn=1e9;s.p.reload=1e9; // Isolate enemy behaviour; player damage remains enabled.
  return s;
};
const single=(type,projection="topdown",seed=157)=>{
  const s=quiet(seed);s.viewProjection=projection;
  const e=addEnemy(s,type,s.p.x+200,s.p.y);
  assert.ok(e&&clearLine(s.grid,e,s.p),"the subject has a real, unobstructed line to the player");
  return {s,e};
};
const ticks=(s,n)=>{for(let i=0;i<n;i++)step(s,idle);};
const ready=(s,e)=>{
  for(let i=0;i<ROSTER_TIMINGS.ranged.windup+1&&e.rWindup!==1;i++)step(s,idle);
  assert.equal(e.rWindup,1,"save one tick before the historical firing callback");
};

test("V157 keeps historical IDs, hostile simulation status and v1.42 save statistics",()=>{
  const historical=JSON.parse(readFileSync(new URL("../data/content-archetypes.v142.json",import.meta.url),"utf8"))
    .factions.find(e=>e.id===TECH);
  const {s,e}=single(TECH);
  assert.equal(ROSTER_BY_ID[TECH].stance,"hostile_simulation");
  for(const [key,value] of Object.entries(historical.stats))assert.equal(ROSTER_BY_ID[TECH][key],value,key);
  for(const [key,value] of Object.entries(ROSTER_STATS[TECH]))assert.equal(e[key],value,key);
  assert.equal(historical.stats.shot,"kinetic","the historical catalogue is retained, not rewritten");
  const restored=restoreRun(serializeRun(s));
  assert.deepEqual(restored.enemies,s.enemies,"no new saved fields or archetype migration");
});

test("the camera operator completes several framing cycles with zero projectiles, remote damage or effects",t=>{
  const {s,e}=single(TECH),rng=s.rng,hp=s.p.hp;
  let cycles=0,aimed=false;
  for(let i=0;i<600;i++){
    const before=e.rWindup;
    step(s,idle);
    aimed ||= e.rWindup>0;
    if(before===1&&e.rWindup===0)cycles++;
    assert.equal(s.enemyShots.length,0,`no camera projectile at tick ${s.tick}`);
    assert.equal(s.effects.length,0,`no camera flash or substitute attack at tick ${s.tick}`);
    assert.equal(s.p.hp,hp,`no remote damage at tick ${s.tick}`);
  }
  assert.ok(aimed&&cycles>=3,"framing and cooldown continue instead of freezing the actor");
  assert.equal(s.rng,rng,"framing consumes no RNG");
  assert.equal(s.enemies[0],e);assert.equal(s.state,"run");
  t.diagnostic(JSON.stringify({ticks:s.tick,framingCycles:cycles,enemyShots:0,effects:0,hp:s.p.hp,rng:s.rng}));
});

test("the armed commando still produces a kinetic projectile and damages the distant player",t=>{
  const {s,e}=single(COMMANDO),hp=s.p.hp;
  ready(s,e);step(s,idle);
  assert.equal(s.enemyShots.length,1);
  assert.equal(s.enemyShots[0].kind,"kinetic");
  assert.equal(s.enemyShots[0].damage,ROSTER_BY_ID[COMMANDO].shotDamage);
  assert.equal(e.rReady,s.tick+ROSTER_TIMINGS.ranged.cooldown);
  ticks(s,60);
  assert.equal(s.p.hp,hp-ROSTER_BY_ID[COMMANDO].shotDamage);
  assert.equal(s.enemies[0].x-s.p.x,200,"the damage was not contact damage");
  t.diagnostic(JSON.stringify({ticks:s.tick,shotDamage:ROSTER_BY_ID[COMMANDO].shotDamage,hp:s.p.hp}));
});

test("saving during framing cannot rearm the camera; a commando save still fires in either projection",()=>{
  for(const type of [TECH,COMMANDO])for(const projection of ["topdown","three-quarter"]){
    const {s,e}=single(type,projection);ready(s,e);
    const back=restoreRun(serializeRun(s));
    assert.equal(back.viewProjection,projection);
    assert.equal(back.enemies[0].rWindup,1);
    for(let i=0;i<240;i++){
      step(s,idle);step(back,idle);
      assert.equal(snapshot(back),snapshot(s),`${type}: identical resume at tick ${s.tick}`);
      if(i===0)assert.equal(back.enemyShots.length,type===TECH?0:1);
      if(type===TECH){assert.equal(back.enemyShots.length,0);assert.equal(back.p.hp,100);assert.equal(back.effects.length,0);}
    }
    assert.deepEqual(restoreRun(serializeRun(back)).enemies,back.enemies);
  }
});

test("the technician keeps squad flanking, orders and deterministic movement across a mid-move reload and view change",t=>{
  const formation=projection=>{
    const s=quiet(158);s.viewProjection=projection;s.p.invuln=1e9;
    for(const [type,dx,dy] of [["fr_wy_recovery_lead",200,-40],[TECH,210,0],[COMMANDO,200,40]])
      assert.ok(addEnemy(s,type,s.p.x+dx,s.p.y+dy));
    return s;
  };
  const top=formation("topdown"),oblique=formation("three-quarter");
  const technician=top.enemies[1],start={x:technician.x,y:technician.y},rng=top.rng;
  assert.deepEqual(top.enemies.map(e=>squadRole(top,e)),["leader","flank_left","flank_right"]);
  ticks(top,5);ticks(oblique,5);
  assert.ok(technician.rTicks>0&&Math.hypot(technician.x-start.x,technician.y-start.y)>1);
  const back=restoreRun(serializeRun(top));
  let framed=false,armedShot=false;
  for(let i=0;i<300;i++){
    for(const s of [top,oblique,back])step(s,idle);
    framed ||= technician.rWindup>0;
    armedShot ||= top.enemyShots.length>0;
    assert.equal(snapshot(top),snapshot(oblique),"view choice cannot change simulation or RNG");
    assert.equal(snapshot(top),snapshot(back),"mid-flank reload preserves the squad trajectory");
  }
  assert.ok(framed&&armedShot,"the camera frames while armed squadmates continue firing");
  assert.equal(top.rng,rng);
  t.diagnostic(JSON.stringify({ticks:top.tick,technicianMovement:Math.hypot(technician.x-start.x,technician.y-start.y),rng:top.rng}));
});

test("an already saved ownerless projectile is preserved without granting the camera a new shot",()=>{
  const {s,e}=single(TECH);ready(s,e);
  // v1.56 projectiles contain no shooter ID: deleting one would also erase legitimate fire.
  s.enemyShots.push({x:s.p.x-22,y:s.p.y,vx:260,vy:0,life:110,damage:7,kind:"kinetic"});
  const back=restoreRun(serializeRun(s));
  assert.deepEqual(back.enemyShots,s.enemyShots);
  ticks(back,60);
  assert.equal(back.p.hp,93,"the existing projectile retains its original collision and damage");
  assert.equal(back.enemyShots.length,0,"no replacement shot was created by the camera");
});

const renderContext=()=>{
  const calls=[];
  const methods=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage","beginPath","ellipse","arc","moveTo","lineTo","stroke","fill","rect","closePath","setLineDash","fillRect","strokeRect"].map(name=>[name,(...args)=>calls.push([name,...args])]));
  methods.getTransform=()=>({a:10,b:0,c:0,d:10,e:0,f:0});
  const ctx=new Proxy(methods,{set(target,key,value){calls.push(["set",key,value]);target[key]=value;return true;}});
  return {ctx,calls};
};
test("the actual renderer adds no weapon telegraph or flash to camera framing in either view and never mutates simulation",t=>{
  const previous=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=true;this.naturalWidth=1024;this.naturalHeight=1536;}};
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  for(const projection of ["topdown","three-quarter"]){
    const {s,e}=single(TECH,projection);ready(s,e);
    const {ctx,calls}=renderContext();setContextProjection(ctx,projection);
    const before=snapshot(s);
    assert.equal(drawFranchiseEnemy(ctx,e,s.p,s.tick),true);
    const framingCalls=[...calls];
    assert.equal(calls.some(([name])=>name==="setLineDash"),false);
    calls.length=0;
    drawFranchiseEnemy(ctx,{...e,rWindup:0},s.p,s.tick);
    assert.deepEqual(calls,framingCalls,"framing adds no beam, muzzle flash or damaging cue");
    assert.equal(snapshot(s),before,"drawing cannot alter saved combat or RNG state");
    calls.length=0;
    const control=single(COMMANDO,projection);ready(control.s,control.e);
    drawFranchiseEnemy(ctx,control.e,control.s.p,control.s.tick);
    assert.ok(calls.some(([name,dash])=>name==="setLineDash"&&dash[0]===6),"the armed commando retains its attack telegraph");
  }
});
