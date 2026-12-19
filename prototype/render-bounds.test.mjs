import test from "node:test";
import assert from "node:assert/strict";
import {enemyInView} from "./render-bounds.mjs";
import {ROSTER} from "./franchise-roster.mjs";
import {filmCreatureForType} from "./film-creatures.mjs";
import {WARRIOR} from "./core.mjs";
const visible=(x,y,r=17)=>enemyInView({x,y,r},100,200,640,480);
test("enemy culling retains tails and 250 px warnings on every edge, including the boundary",()=>{
 for(const [x,y] of [[100-320,400],[740+320,400],[300,200-320],[300,680+320]])assert.equal(visible(x,y),true);
 for(const [x,y] of [[100-250,400],[740+250,400],[300,200-250],[300,680+250]])assert.equal(visible(x,y),true);
 for(const [x,y] of [[100-321,400],[740+321,400],[300,200-321],[300,680+321]])assert.equal(visible(x,y),false);
 assert.equal(visible(-220,-120),true,"corner remains conservative");
});
test("large future bodies expand the margin and unknown geometry is never silently discarded",()=>{
 assert.equal(visible(-300,400,60),true);assert.equal(visible(-381,400,60),false);
 assert.equal(enemyInView({x:NaN,y:0,r:10},0,0,10,10),true);
 assert.equal(enemyInView({x:0,y:0},0,0,10,10),true);
});

function checkEdges(enemy,distance,expected) {
  const left=10.5,top=20.25,right=330.5,bottom=260.25;
  for(const [x,y] of [[left-distance,100],[right+distance,100],[100,top-distance],[100,bottom+distance]]){
    assert.equal(enemyInView({...enemy,x,y},left,top,right-left,bottom-top),expected,
      `${enemy.type} at ${x},${y} (windup ${enemy.rWindup??0})`);
  }
}

test("paint bounds keep rotated tails, pulsing rings and the entire windup across fractional camera edges",()=>{
  for(const {id:type,r} of ROSTER){
    const enemy={type,r};
    if(filmCreatureForType(type)){
      checkEdges(enemy,320,true); // unchanged stride sampling and on-demand texture loads
      continue;
    }
    checkEdges(enemy,Math.hypot(2.7*r,.6*r)+.07*r+1,true);
    checkEdges(enemy,r+6,true);
    checkEdges(enemy,100,false);
    checkEdges({...enemy,rWindup:1},172,true);
    checkEdges({...enemy,rWindup:1},180,false);
  }
});

test("warrior sprite, claw and unknown drawings retain their full visible extent",()=>{
  const enemy={type:"warrior",r:10};
  checkEdges(enemy,72*430/512+1,true);
  checkEdges(enemy,WARRIOR.reach+2,true);
  checkEdges(enemy,80,false);
  for(const type of ["spitter","security_synth","elite","fr_future","ori_future"])
    checkEdges({type,r:10},320,true);
});
