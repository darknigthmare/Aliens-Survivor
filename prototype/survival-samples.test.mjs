import test from "node:test";
import assert from "node:assert/strict";
import {create,step,raisePassive,TICK,COLS,TILE} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {sampleAttraction} from "./survival-samples.mjs";

function fresh(mission="mission_survival",difficulty="colonial"){
  const s=create(2000,"weapon_m41a",mission,"marine",{difficulty});
  s.nextSpawn=1e6;
  return s;
}
function orb(s,dx,xp=1){
  const d={x:s.p.x+dx,y:s.p.y,xp};s.drops.push(d);return d;
}
const frames=(s,n)=>{for(let i=0;i<n;i++)step(s);};

test("Samples move in sight, retain fractional XP on resume and grant it once",()=>{
  const s=fresh();
  orb(s,90,3.3);orb(s,170,1.2);orb(s,47,1.1);
  step(s);
  assert.deepEqual(s.drops.map(d=>d.x-s.p.x),[86,170]);
  assert.equal(s.p.xp,1.1);
  const save=serializeRun(s), restored=restoreRun(save);
  restored.paused=true;frames(restored,120);restored.paused=false;
  assert.equal(serializeRun(restored),save);
  frames(s,60);frames(restored,60);
  assert.equal(s.p.xp,1.1+3.3);assert.equal(s.drops.length,1);
  assert.equal(serializeRun(restored),serializeRun(s));
});

test("A lull expands sample collection, but a closed wall stops the pull",()=>{
  const s=fresh();
  assert.equal(sampleAttraction(s,159.99,48),96);
  assert.equal(sampleAttraction(s,160,48),192);
  assert.equal(sampleAttraction(s,180,48),96);
  assert.equal(sampleAttraction(s,1440,48),96);
  s.tick=160*TICK-1;
  const d=orb(s,160),cell=Math.floor(s.p.y/TILE)*COLS+Math.floor(s.p.x/TILE)+1;
  assert.equal(s.grid[cell],1);
  s.grid[cell]=0;frames(s,50);
  assert.equal(d.x,s.p.x+160);assert.equal(s.p.xp,0);
  s.grid[cell]=1;frames(s,50);
  assert.equal(s.drops.length,0);assert.equal(s.p.xp,1);
});

test("Recruit, acquisition and the temporary crate magnet have separate effects",()=>{
  const recruit=fresh("mission_survival","recruit"),normal=fresh(),kit=fresh();
  for(let i=0;i<5;i++)assert.ok(raisePassive(kit,"passive_pickup"));
  for(const s of [recruit,normal,kit]){orb(s,130);frames(s,60);}
  assert.equal(normal.p.xp,0);assert.equal(recruit.p.xp,1);assert.equal(kit.p.xp,1);
  orb(normal,850,2);normal.magnetUntil=normal.tick+2;step(normal);
  assert.equal(normal.p.xp,3);assert.equal(normal.drops.length,0);
  orb(normal,500);step(normal);assert.equal(normal.drops.length,1);
});

test("Classic Extraction keeps its immediate pickup and never attracts distant drops",()=>{
  const s=fresh("mission_extract");
  orb(s,40);const d=orb(s,65);frames(s,60);
  assert.equal(d.x,s.p.x+65);assert.equal(s.p.xp,1);
});

test("An XP choice suspends samples and a lethal tick cannot take more XP",()=>{
  const s=fresh();
  orb(s,0,8);orb(s,85);
  step(s);assert.equal(s.state,"upgrade");
  const paused=serializeRun(s);frames(s,40);assert.equal(serializeRun(s),paused);
  const b=fresh();
  orb(b,0,8);b.p.hp=1;b.tick=19;b.acid.push({x:b.p.x,y:b.p.y,r:12,until:40});
  step(b);assert.equal(b.state,"dead");assert.equal(b.drops.length,1);assert.equal(b.p.xp,0);
});
