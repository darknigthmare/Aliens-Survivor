import test from "node:test";
import assert from "node:assert/strict";
import {enemyInView} from "./render-bounds.mjs";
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
