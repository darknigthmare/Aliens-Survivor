import test from "node:test";
import assert from "node:assert/strict";
import {create,equipWeapon} from "./core.mjs";
import {drawRadar,hasTracker} from "./radar.mjs";
import {beginSensorTick,finishSensorTick} from "./sensing.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
const tracker="weapon_motion_tracker",loadedViewer={complete:true,naturalWidth:512},failedViewer={complete:true,naturalWidth:0};
function render(run,viewer){
  const images=[],contacts=[],text=[];let circle;
  const ctx={canvas:{width:164},save(){},restore(){},translate(){},scale(){},
    beginPath(){circle=undefined;},stroke(){},moveTo(){},lineTo(){},fillRect(){},
    fillText(t){text.push(t);},drawImage(image){images.push(image);},
    arc(x,y,radius){circle={x,y,radius};},fill(){if(circle?.radius<3)contacts.push([circle.x,circle.y]);}};
  drawRadar(ctx,run,viewer);return {images,contacts,text};
}
function echo(run,x,y,type="warrior"){
  const e={id:1,type,x:x+1,y};run.enemies=[e];beginSensorTick(run);e.x=x;finishSensorTick(run);return e;
}
test("the registered viewer appears for a primary or support tracker",()=>{
  const primary=create(1,tracker),secondary=create();assert(equipWeapon(secondary,tracker));
  for(const s of [primary,secondary]){assert(hasTracker(s));assert.deepEqual(render(s,loadedViewer).images,[loadedViewer]);}
});
test("no tracker means no free contacts; unavailable art preserves only an equipped sensor",()=>{
  const ordinary=create();ordinary.radarUntil=99;ordinary.radarRange=500;
  echo(ordinary,ordinary.p.x+50,ordinary.p.y);assert.equal(render(ordinary,loadedViewer).contacts.length,0);
  assert(render(ordinary,loadedViewer).text.includes("AUCUN DÉTECTEUR"));
  const equipped=create(2,tracker);equipped.radarUntil=99;equipped.radarRange=500;
  echo(equipped,equipped.p.x+50,equipped.p.y+20);
  for(const viewer of [failedViewer,{complete:false,naturalWidth:512}]){
    const result=render(equipped,viewer);assert.deepEqual(result.images,[]);assert.deepEqual(result.contacts,[[20*59/500,-50*59/500]]);
  }
});
test("bezel and fallback share the exact active boundary and facing; rest is not a contact",()=>{
  const s=create(3,tracker);s.radarRange=500;s.radarUntil=101;s.tick=100;
  const e=echo(s,s.p.x+500,s.p.y);
  for(const viewer of [loadedViewer,failedViewer])assert.deepEqual(render(s,viewer).contacts,[[0,-59]]);
  e.x+=.001;assert.equal(render(s,loadedViewer).contacts.length,0);e.x-=.001;
  s.p.marineHeading=Math.PI;assert.equal(render(s,loadedViewer).contacts.length,0);
  s.p.marineHeading=0;beginSensorTick(s);finishSensorTick(s);
  assert.equal(render(s,loadedViewer).contacts.length,0);
  s.tick=101;assert(render(s,loadedViewer).text.includes("RECHARGE · SANS ÉCHO"));
});
test("the screen projects an oriented half-disc and never draws stationary eggs",()=>{
  const s=create(7,tracker);s.radarRange=500;s.radarUntil=180;s.p.marineHeading=Math.PI/2;
  echo(s,s.p.x+100,s.p.y+100);
  const [x,y]=render(s,loadedViewer).contacts[0];assert(Math.abs(x+11.8)<1e-8);assert(Math.abs(y+11.8)<1e-8);
  s.enemies[0].type="egg";assert.equal(render(s,loadedViewer).contacts.length,0);
});
test("only a real mobile echo emits a contact sound, once per interval, never at rest",()=>{
  const s=create(8,tracker);s.radarRange=500;s.radarUntil=999;observeField(s);
  render(s,loadedViewer);assert.deepEqual(consumeField(s),[]);
  const e=echo(s,s.p.x+100,s.p.y);render(s,loadedViewer);
  assert.deepEqual(consumeField(s).map(c=>[c.id,c.x,c.y]),[["trackerContact",e.x,e.y]]);
  render(s,loadedViewer);assert.deepEqual(consumeField(s),[]);
  s.tick+=60;beginSensorTick(s);finishSensorTick(s);render(s,loadedViewer);assert.deepEqual(consumeField(s),[]);
});
