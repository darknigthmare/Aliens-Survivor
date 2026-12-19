// v1.29: gameplay contracts at the profiled collision and squad hot paths.
import test from "node:test";
import assert from "node:assert/strict";
import {create,addEnemy,step,fits,COLS,ROWS,TILE,EGG_HATCH_TICKS} from "./core.mjs";
import {squadOf,squadRole} from "./human-squad.mjs";

test("squad queries retain ID order and see movement and deaths made earlier in the same tick", () => {
  const member=(id,x,y=0)=>({id,x,y,family:"human",archetype:"ranged"});
  const a=member(40,0),b=member(10,20),c=member(30,40),d=member(20,500);
  const s={tick:17,enemies:[a,c,d,b]};
  const before=JSON.stringify(s);
  assert.deepEqual(squadOf(s,a),[b,c,a]);
  assert.equal(squadRole(s,a),"flank_right");
  assert.equal(JSON.stringify(s),before,"cosmetic query cache is outside saved state");
  // The earlier actor just moved into range; the query must not use a frozen spatial snapshot.
  d.x=30;
  assert.deepEqual(squadOf(s,a),[b,d,c,a]);
  assert.equal(squadRole(s,a),"suppress");
  b.dead=true;
  assert.deepEqual(squadOf(s,a),[d,c,a]);
  assert.equal(squadRole(s,a),"flank_right");
  c.x=260; // strict radius: a contact exactly on its boundary is outside the squad.
  assert.deepEqual(squadOf(s,a),[d,a]);
  assert.equal(squadRole(s,a),"flank_left");
});

test("collision clearance keeps world bounds, narrow passages and all four obstacle corners", () => {
  const grid=new Uint8Array(COLS*ROWS).fill(1);
  assert.ok(fits(grid,16,16,16));
  assert.equal(fits(grid,16,16,16.001),false);
  assert.equal(fits(grid,COLS*TILE-16,16,16),false,"the right world edge is excluded");
  // A 32px corridor passes a radius-15 actor but not a radius-17 elite.
  grid.fill(0);
  for(let y=1;y<ROWS-1;y++)grid[y*COLS+4]=1;
  assert.ok(fits(grid,4.5*TILE,5.5*TILE,15));
  assert.equal(fits(grid,4.5*TILE,5.5*TILE,17),false);
  // Each corner can be blocked independently while the centre remains clear.
  const x=5*TILE,y=5*TILE;
  for(const [cx,cy] of [[4,4],[5,4],[4,5],[5,5]]) {
    grid.fill(1);grid[cy*COLS+cx]=0;
    assert.equal(fits(grid,x,y,17),false);
  }
});

test("newly hatched contacts wait until the following tick for their first AI move", () => {
  const s=create(129,"weapon_motion_tracker","mission_egg_drill");
  const egg=s.enemies[0],birth={x:egg.x,y:egg.y};
  s.p.x=egg.x-80;egg.hatch=EGG_HATCH_TICKS-1;
  step(s,{});
  const baby=s.enemies.find(e=>e.type==="hugger");
  assert.ok(baby);
  assert.deepEqual({x:baby.x,y:baby.y},birth);
  step(s,{});
  assert.notDeepEqual({x:baby.x,y:baby.y},birth);
});

test("spawners append minions without giving them a same-tick AI move", () => {
  const s=create(129,"weapon_m41a","mission_salvage");
  s.nextSpawn=1e9;s.p.reload=1e9;
  const parent=addEnemy(s,"fr_david",s.p.x+120,s.p.y);
  assert.ok(parent);
  const origin={x:parent.x,y:parent.y};
  step(s,{});
  const minions=s.enemies.filter(e=>e.type==="fr_bloodburster");
  assert.equal(minions.length,2);
  assert.ok(minions.every(e=>e.rWindup===0&&e.rTicks===0));
  const born=minions.map((e,k)=>{
    const angle=k*Math.PI+s.tick*.1;
    assert.equal(e.x,origin.x+Math.cos(angle)*(parent.r+12));
    assert.equal(e.y,origin.y+Math.sin(angle)*(parent.r+12));
    return {x:e.x,y:e.y};
  });
  step(s,{});
  assert.ok(minions.every((e,k)=>e.x!==born[k].x||e.y!==born[k].y),"the next tick starts normal movement");
});
