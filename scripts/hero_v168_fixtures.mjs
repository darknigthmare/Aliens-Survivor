// Staged presentation evidence using the actual starting kits and core rules.
// Position/state inputs are recorded; these are not a recorded player session.
import assert from "node:assert/strict";
import {create,addEnemy,step,fits,clearLine} from "../prototype/core.mjs";
import {observeField} from "../prototype/field-cues.mjs";

export const HERO_V168=Object.freeze([
  Object.freeze({subject:"class_tech",weaponId:"weapon_mines",label:"Technicien des Marines",seed:168}),
  Object.freeze({subject:"arch_ship_armorer",weaponId:"weapon_m41a",label:"Armurier de bord",seed:169})
]);
export const heroV168Id=(subject,side="east")=>subject+"__three_quarter_"+side;
export const HERO_DEPTH_ENEMY="fr_joe_hazard";

export function createHeroV168Scene(spec,{phase="idle",side="east",projection="three-quarter",depth=false}={}){
  const s=create(spec.seed,spec.weaponId,"mission_extract",spec.subject),initialSupport={x:s.p.x,y:s.p.y};
  s.viewProjection=projection;observeField(s);
  const direction=side==="west"?-1:1,heading=side==="west"?Math.PI:0;
  const staged={phase,side,initialSupport,inputs:[],enemies:[],removedAfterState:[]};
  s.p.marineHeading=heading;s.p.marineTravelHeading=heading;s.p.angle=heading;
  if(phase==="moving"){
    for(let i=0;i<3;i++){const input={x:direction};staged.inputs.push(input);step(s,input);}
    assert.ok(s.p.marineStride>0);assert.equal(s.p.marineLastStep,s.tick);
  }else if(phase==="firing"||phase==="deployed"){
    const point={x:s.p.x+90*direction,y:s.p.y};assert.ok(fits(s.grid,point.x,point.y,10)&&clearLine(s.grid,s.p,point));
    const enemy=addEnemy(s,HERO_DEPTH_ENEMY,point.x,point.y);assert.ok(enemy);staged.enemies.push({id:enemy.id,type:enemy.type,...point,role:"actual auto-fire target"});
    staged.inputs.push({});step(s,{});assert.equal(s.shot,1);
    if(phase==="deployed"){assert.equal(spec.weaponId,"weapon_mines");assert.equal(s.mines.length,1);}
    else {assert.equal(spec.weaponId,"weapon_m41a");assert.equal(s.bullets.length,1);assert.equal(s.p.marineLastShot,s.tick);}
  }else if(phase==="reload"){
    staged.magazineBefore=0;s.p.ammo=0;staged.inputs.push({reload:true});step(s,{reload:true});assert.ok(s.p.reload>0);
  }else if(phase==="damaged"||phase==="dead"){
    if(phase==="dead"){s.p.hp=1;staged.healthBefore=1;}else staged.healthBefore=s.p.hp;
    const enemy=addEnemy(s,HERO_DEPTH_ENEMY,s.p.x+2*direction,s.p.y);assert.ok(enemy);
    staged.enemies.push({id:enemy.id,type:enemy.type,x:enemy.x,y:enemy.y,role:"contact damage fixture"});
    staged.inputs.push({});step(s,{});assert.ok(s.p.invuln>0);
    assert.equal(s.state,phase==="dead"?"dead":"run");assert.ok(s.p.hp<staged.healthBefore);
    // The contact is removed after the real damage transition so the final
    // pose remains inspectable instead of hidden under the overlapping probe.
    s.enemies.splice(s.enemies.indexOf(enemy),1);staged.removedAfterState.push(enemy.id);
  }else assert.equal(phase,"idle");
  const fixtures=[];
  if(depth){
    for(const flank of ["front","rear"]){
      const sign=flank==="front"?1:-1;
      const candidates=[12,18,8].flatMap(dy=>[10,0,-10].map(dx=>({x:s.p.x+dx,y:s.p.y+dy*sign})));
      const at=candidates.find(p=>fits(s.grid,p.x,p.y,10));assert.ok(at);
      const e=addEnemy(s,HERO_DEPTH_ENEMY,at.x,at.y);assert.ok(e);
      fixtures.push({id:e.id,type:e.type,side:flank,x:e.x,y:e.y,r:e.r});
    }
  }
  return {s,spec,phase,side,projection,staged,fixtures};
}
