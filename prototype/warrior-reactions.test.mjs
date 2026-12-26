import test from "node:test";
import assert from "node:assert/strict";
import {create,addEnemy,step,snapshot,WARRIOR} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {damageWorldContact} from "./world-contacts.mjs";
import {recordWarriorImpact,warriorImpact,WARRIOR_PARTS} from "./warrior-trauma.mjs";
import {WARRIOR_REACTION_ATLAS} from "./warrior-reaction-atlas.mjs";
import {drawWarriorReaction,warmWarriorReaction,warriorReactionStage,warriorReactionMetrics,clearWarriorReactions} from "./warrior-reactions.mjs";
import {drawWarrior,warriorPose} from "./warrior.mjs";
const poses=Object.keys(WARRIOR_REACTION_ATLAS.leftArm),directions=Object.keys(WARRIOR_REACTION_ATLAS.leftArm.prowl_a);
function withImages(ready,action){const old=globalThis.Image,created=[];globalThis.Image=class{constructor(){this.complete=ready;this.naturalWidth=ready?256:0;this.dataset={};created.push(this)}set src(v){this.url=String(v)}removeAttribute(){delete this.url}};clearWarriorReactions();try{action(created)}finally{clearWarriorReactions();if(old===undefined)delete globalThis.Image;else globalThis.Image=old}}
function context(){const calls=[],saved=[],g=new Proxy({globalAlpha:.63},{get(o,k){if(k in o)return o[k];return(...args)=>{assert.ok(args.filter(v=>typeof v==='number').every(Number.isFinite),k);if(k==='save')saved.push(o.globalAlpha);if(k==='restore')o.globalAlpha=saved.pop();calls.push([k,...args])}}});return {g,calls,balanced:()=>assert.equal(saved.length,0)}}
const enemy=()=>({id:1,type:'warrior',x:0,y:0,hp:100,motion:{heading:0,phase:'prowl',remaining:0,stride:0,facing:'east'}});
test('three transient reaction stages expire at twelve ticks and reject invalid presentation ages',()=>{
 for(const [age,expected]of [[0,0],[2,0],[3,1],[7,1],[8,2],[11,2],[-1,null],[12,null],[NaN,null],[Infinity,null]])assert.equal(warriorReactionStage(age),expected);
});
test('all 1080 reaction choices preserve original live sprite plane and never mutate combat or drawing state',()=>withImages(true,()=>{
 for(const part of WARRIOR_PARTS)for(const pose of poses)for(let i=0;i<8;i++)for(const age of [0,4,9]){
  const e=enemy(),s={tick:100};e.motion.heading=i*Math.PI/4;
  const hit=recordWarriorImpact(s,e,1,{x:10,y:2},'weapon_m41a');hit.part=part;
  const before=JSON.stringify(e),c=context();assert.equal(drawWarriorReaction(c.g,e,pose,100+age),true);
  const draw=c.calls.find(x=>x[0]==='drawImage'),f=WARRIOR_REACTION_ATLAS[part][pose][directions[i]].frames[warriorReactionStage(age)];
  assert.equal(draw.length,10);assert.equal(draw[6],-36+f.dx*72/256);assert.equal(draw[7],-72*430/512+f.dy*72/256);
  assert.equal(JSON.stringify(e),before);assert.equal(c.g.globalAlpha,.63);c.balanced();
 }
}));
test('source atlas eviction respects both budgets, removes src and reloads the same original URI',()=>withImages(true,created=>{
 const first=warmWarriorReaction('leftArm','prowl_a',0).image,url=first.url;
 for(const part of WARRIOR_PARTS)for(const pose of poses)for(let i=0;i<8;i++){
  warmWarriorReaction(part,pose,i*Math.PI/4);const m=warriorReactionMetrics();assert.ok(m.images<=128&&m.estimatedPixelBytes<=32*1024*1024);
 }
 assert.equal(first.url,undefined);const revisit=warmWarriorReaction('leftArm','prowl_a',0).image;assert.notEqual(revisit,first);assert.equal(revisit.url,url);
 clearWarriorReactions();assert.equal(warriorReactionMetrics().images,0);assert.ok(created.every(im=>!im.url));
}));
test('reduced mode, fatal hits and pending decodes keep the existing pose instead of hiding the enemy',()=>{
 const e=enemy();recordWarriorImpact({tick:10},e,1,{x:10,y:0},'weapon_m41a');
 withImages(false,()=>assert.equal(drawWarriorReaction(context().g,e,'prowl_a',10),false));
 withImages(true,()=>{assert.equal(drawWarriorReaction(context().g,e,'prowl_a',10,true),false);e.hp=1;recordWarriorImpact({tick:10},e,8,{x:10,y:0},'weapon_m41a');assert.equal(drawWarriorReaction(context().g,e,'prowl_a',10),false)});
});
test('real nonfatal projectile keeps gait and attack clocks, HP/save state and determinism while the transient pose expires',()=>{
 const run=create(150,'weapon_motion_tracker');run.nextSpawn=100000;const e=addEnemy(run,'warrior',run.p.x+65,run.p.y);e.hp=100;
 run.bullets.push({x:e.x-1,y:e.y,vx:60,vy:0,damage:8,life:2,sourceWeapon:'weapon_m41a'});step(run);
 assert.equal(e.hp,92);assert.equal(run.kills,0);assert.equal(run.acid.length,0);assert.ok(warriorImpact(e,run.tick));
 const saved=serializeRun(run),copy=restoreRun(saved);assert.equal(serializeRun(copy),saved);assert.equal(warriorImpact(copy.enemies[0],copy.tick),null);
 run.paused=true;const before=snapshot(run);step(run);assert.equal(snapshot(run),before);run.paused=false;
 for(let i=0;i<13;i++){step(run);step(copy)}assert.equal(snapshot(run),snapshot(copy));assert.equal(warriorImpact(e,run.tick),null);
 withImages(true,()=>{const image={complete:true,naturalWidth:512},sprites=Object.fromEntries(directions.map(d=>[d,Object.fromEntries(poses.map(p=>[p,image]))]));
  for(const phase of ['prowl','windup','recover'])for(let remaining=0;remaining<(phase==='windup'?WARRIOR.windupTicks:WARRIOR.recoverTicks);remaining++){
   const target=enemy();Object.assign(target.motion,{phase,remaining,stride:4});recordWarriorImpact({tick:100},target,1,{x:10,y:0},'weapon_m41a');const state=JSON.stringify(target.motion),pose=warriorPose(target.motion);assert.ok(poses.includes(pose));
   const c=context();drawWarrior(c.g,target,sprites,104);assert.equal(JSON.stringify(target.motion),state);assert.equal(warriorPose(target.motion),pose);c.balanced();
  }
 });
});
test('expedition contacts use a sixty-Hz presentation clock without adding saved fields or changing rewards',()=>{
 const e={id:'static-warrior',kind:'warrior',x:2,y:0,hp:20,motion:{heading:0}},s={time:1.2,tick:7,kills:0};
 assert.equal(damageWorldContact(s,{enemy:e,source:'static'},1,{from:{x:4,y:0},weapon:'weapon_m41a'}),false);
 assert.equal(e.hp,19);assert.equal(s.kills,0);assert.ok(warriorImpact(e,72));assert.equal(warriorImpact(e,84),null);
 assert.deepEqual(Object.keys(e).sort(),['hp','id','kind','motion','x','y']);assert.equal(recordWarriorImpact({tick:NaN},e,1,{x:3,y:0},'weapon_m41a'),null);
});
