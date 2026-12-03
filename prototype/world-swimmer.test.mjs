import test from "node:test";
import assert from "node:assert/strict";
import {auriga} from "./world-auriga.mjs";
import {beginWorld,blocked,decodeWorld,encodeWorld,stepWorld} from "./world-engine.mjs";
import {observeField,consumeField} from "./field-cues.mjs";

const galley=auriga.zones.find(z=>z.id==="auriga-galley");
function encounter(diver, swimmer) {
  const s=beginWorld(auriga);
  s.zone=galley.id;
  s.checked=[0,1];
  s.visited=auriga.zones.slice(0,3).map(z=>z.id);
  Object.assign(s.player,diver);
  Object.assign(s.enemies[0],swimmer);
  observeField(s);
  return s;
}
function advance(s,frames,input={}) {
  for(let i=0;i<frames;i++)stepWorld(auriga,s,input,1/60);
}

test("the jaw rush warns once, has a fixed bearing and cannot steer into a sidestep",()=>{
  const s=encounter({x:24,y:17},{x:19,y:17});
  const e=s.enemies[0];
  advance(s,1);
  assert.equal(e.swim.phase,"coil");
  assert.equal(s.hp,100);
  const bearing=e.heading;
  advance(s,75,{y:-1,sprint:true});
  assert.equal(e.swim.phase,"rush");
  assert.equal(e.heading,bearing);
  advance(s,30);
  assert.equal(e.swim.phase,"turn");
  assert.equal(s.hp,100);
  assert.deepEqual(consumeField(s).map(c=>c.id),["swimmerCoil","swimmerRush"]);
});

test("a committed swimmer hits once; the recovery cannot hurt a diver by contact",()=>{
  const s=encounter({x:24,y:17},{x:19,y:17});
  advance(s,90);
  assert.equal(s.hp,82);
  assert.equal(s.enemies[0].swim.phase,"turn");
  const strikeHeading=s.enemies[0].heading;
  advance(s,62);
  assert.ok(Math.abs(strikeHeading-s.enemies[0].heading)>1);
  assert.equal(s.hp,82);
  assert.equal(s.enemies[0].swim.phase,"turn");
});

test("galley work surfaces screen detection and stop a locked rush",()=>{
  const s=encounter({x:19.2,y:12},{x:14.5,y:12});
  advance(s,1);
  assert.equal(s.enemies[0].swim.phase,"cruise");
  const e=s.enemies[0];
  Object.assign(e,{x:14.5,y:12,heading:0,swim:{phase:"rush",left:.8,waypoint:0}});
  advance(s,20);
  assert.equal(e.swim.phase,"turn");
  assert.ok(e.x<16 && !blocked(galley,e.x,e.y,.42));
  assert.equal(s.hp,100);
});

test("a diver in an air pocket can refill while the creature patrols",()=>{
  const s=encounter({x:29,y:19},{x:26,y:19});
  s.breath=2;
  const e=s.enemies[0];
  advance(s,240);
  assert.equal(s.hp,100);assert.equal(s.breath,16);
  assert.ok(e.x!==26 || e.y!==19);
  assert.equal(consumeField(s).length,0);
});

test("each attack phase survives reload; old Auriga saves initialize in normal play",()=>{
  const source=encounter({x:24,y:17},{x:19,y:17});
  const legacy=decodeWorld(encodeWorld(source),auriga);
  assert.ok(legacy && !legacy.enemies[0].swim);
  for(const target of ["coil","rush","turn"]){
    for(let i=0;i<110 && legacy.enemies[0].swim?.phase!==target;i++)advance(legacy,1);
    assert.equal(legacy.enemies[0].swim.phase,target);
    const copy=decodeWorld(encodeWorld(legacy),auriga);
    assert.deepEqual(copy.enemies[0],legacy.enemies[0]);
    advance(copy,1);advance(legacy,1);
    assert.deepEqual(copy.enemies[0],legacy.enemies[0]);
    for(const bad of [{phase:"charge"},{left:7},{waypoint:-1}]){
      const broken=JSON.parse(encodeWorld(copy));
      Object.assign(broken.enemies[0].swim,bad);
      assert.equal(decodeWorld(JSON.stringify(broken),auriga),null);
    }
  }
});
