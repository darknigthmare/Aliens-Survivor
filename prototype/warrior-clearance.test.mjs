import test from 'node:test';
import assert from 'node:assert/strict';
import {WARRIOR_RECOIL_ENVELOPES as bank} from './warrior-clearance-atlas.mjs';
import {clipConvex,polygonArea,newPenetration,constrainedWarriorStage} from './warrior-clearance.mjs';
import {warmVisibleWarriorReaction,clearWarriorReactions,warriorReactionMetrics} from './warrior-reactions.mjs';

const square=[[0,0],[4,0],[4,4],[0,4]];
test('convex clipping respects winding, thin partitions and original overlap',()=>{
  assert.equal(polygonArea(clipConvex(square,[[2,-1],[5,-1],[5,5],[2,5]])),8);
  assert.equal(polygonArea(clipConvex(square,[[2,-1],[2,5],[5,5],[5,-1]])),8);
  assert.equal(newPenetration(square,square,[3,0,.01,4]),false);
  assert.equal(newPenetration(square,[[0,0],[5,0],[5,4],[0,4]],[4.01,0,.01,4]),true);
  assert.equal(newPenetration(square,[[0,0],[3,0],[3,4],[0,4]],[3.5,0,1,4]),false);
});
test('all authored phases retain the exact requested pose in open space without mutating actors',()=>{
  let count=0;
  for(const [part,poses]of Object.entries(bank))for(const pose of Object.keys(poses))for(let cap=0;cap<8;cap++)for(let phase=0;phase<3;phase++){
    const e={id:1,x:100,y:100,motion:{heading:cap*Math.PI/4,phase:'recover',remaining:27}};
    const old=JSON.stringify(e);assert.equal(constrainedWarriorStage(e,part,pose,phase,{walls:[]}),phase);assert.equal(JSON.stringify(e),old);count++;
  }
  assert.equal(count,1080);
});
test('cloison limits select an existing smaller recoil or the unchanged body, including eight caps',()=>{
  let wallsTested=0;
  for(const [part,poses]of Object.entries(bank))for(const [pose,data]of Object.entries(poses))for(let cap=0;cap<8;cap++){
    const h=cap*Math.PI/4+Math.PI/30,c=Math.cos(h),s=Math.sin(h),scale=72/3.98;
    const project=p=>[(p[0]*c+p[1]*s)*scale,(p[0]*s-p[1]*c)*scale];
    const base=data.base.map(project),full=data.frames[1].hull.map(project);
    for(let axis=0;axis<2;axis++)for(const side of[-1,1]){
      const old=Math.max(...base.map(p=>side*p[axis])),peak=Math.max(...full.map(p=>side*p[axis]));if(peak-old<.01)continue;
      const at=side*(old+(peak-old)/2),wall=axis===0?[side>0?at:at-.03,-200,.03,400]:[-200,side>0?at:at-.03,400,.03];
      const enemy={x:0,y:0,motion:{heading:cap*Math.PI/4}},stage=constrainedWarriorStage(enemy,part,pose,1,{walls:[wall]});
      assert.notEqual(stage,1);if(stage!==null)assert.equal(newPenetration(base,data.frames[stage].hull.map(project),wall),false);wallsTested++;
    }
  }
  assert.ok(wallsTested>300);
});
test('grid doors and world boundaries constrain the same geometry in their native units',()=>{
  const grid=Array(100).fill(1);grid[55]=0;
  const e={x:48,y:54,motion:{heading:0}},old=JSON.stringify(e);
  const phase=constrainedWarriorStage(e,'leftArm','claw_strike',1,{grid,cols:10,tile:10});assert.ok(phase===null||[0,1,2].includes(phase));
  const world={x:e.x*.052,y:e.y*.052,motion:e.motion};
  assert.equal(constrainedWarriorStage(world,'leftArm','claw_strike',1,{unit:.052,zone:{w:5.2,h:5.2,walls:[[2.6,2.6,.52,.52]]}}),phase);
  assert.equal(JSON.stringify(e),old);
});
test('visible-body prewarming shares one batch per pose/cap/tick and invalidates after eviction/clear',()=>{
  const previous=globalThis.Image;globalThis.Image=class{set src(v){this.url=v}removeAttribute(){this.url=null}};
  try{
    clearWarriorReactions();const before=warriorReactionMetrics().warmBatches;
    for(let n=0;n<1500;n++)warmVisibleWarriorReaction('prowl_a',0,1234);
    assert.equal(warriorReactionMetrics().warmBatches-before,1);assert.equal(warriorReactionMetrics().images,3);
    warmVisibleWarriorReaction('prowl_a',0,1235);assert.equal(warriorReactionMetrics().warmBatches-before,2);
    clearWarriorReactions();warmVisibleWarriorReaction('prowl_a',0,1235);assert.equal(warriorReactionMetrics().images,3);
  }finally{clearWarriorReactions();if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous}
});
