import test from 'node:test';
import assert from 'node:assert/strict';
import {beginWorld,interact,boardOrLeave,flight,stepWorld,encodeWorld,decodeWorld,dropshipRampClearance} from './world-engine.mjs';
import {hadley} from './world-hadley.mjs';
import {DROPSHIP_RAMP,dropshipRampFoot,dropshipRampState,setDropshipRamp,dropshipAccessPose,drawDropshipRamp,dropshipRampMetrics,recordDropshipRampLoad,dropshipRampLoad,rampCargoForDrawing} from './world-dropship-ramp.mjs';
import {boardingFrame,boardingGate,litterOnRamp} from './world-boarding-art.mjs';
import {getZone} from './world-engine.mjs';
import {cameraFor} from './world-render.mjs';

const finish=s=>{for(let i=0;i<1200&&s.dropshipTransfer;i++)stepWorld(hadley,s,{},1/60)};
const start=()=>{const s=beginWorld(hadley),v=s.vehicles.find(v=>v.kind==='dropship');Object.assign(s.player,dropshipRampFoot(v));return {s,v}};
test('real E opens and closes the aft access; boarding, closing under load and takeoff preserve ownership',()=>{
 const {s,v}=start();assert.match(interact(hadley,s),/ouverte/);assert.equal(v.rampOpen,true);
 assert.match(boardOrLeave(hadley,s),/Cheyenne/);assert.equal(s.seat,-1);finish(s);assert.equal(s.vehicles[s.seat],v);
 assert.match(interact(hadley,s),/refermée/);assert.equal(v.rampOpen,false);
 assert.match(interact(hadley,s),/ouverte/);assert.equal(v.rampOpen,true);
 assert.equal(flight(hadley,s),'En vol.');assert.equal(v.rampOpen,false);
 assert.match(interact(hadley,s),/Posez/);assert.equal(v.rampOpen,false);
 assert.equal(flight(hadley,s),'Dropship posé.');assert.match(boardOrLeave(hadley,s),/Débarquement/);finish(s);assert.equal(s.seat,-1);assert.equal(v.rampOpen,true);
});

test('a wall or a parked vehicle under the deployed deck prevents E and transfer without moving the pilot',()=>{
 const {s,v}=start(),p=dropshipRampFoot(v),copy=structuredClone(hadley),zone=copy.zones.find(z=>z.id===s.zone);
 zone.walls.push([p.x+1.25,p.y-.5,1,1]);const before=encodeWorld(s);
 assert.match(interact(copy,s),/Dégagez/);assert.match(boardOrLeave(copy,s),/Dégagez/);assert.equal(encodeWorld(s),before);
 const blocker=s.vehicles.find(t=>t.kind==='loader');blocker.x=p.x;blocker.y=p.y;
 assert.match(dropshipRampClearance(hadley,s,v),/Dégagez/);
 blocker.x+=20;assert.equal(dropshipRampClearance(hadley,s,v),'');
});

test('rampOpen alone is saved; old saves migrate closed and invalid flight/non-ship ramp states are rejected',()=>{
 const {s,v}=start();interact(hadley,s);const saved=encodeWorld(s),copy=decodeWorld(saved,hadley);
 assert.equal(copy.vehicles.find(v=>v.kind==='dropship').rampOpen,true);assert.equal(dropshipRampState(copy.vehicles[1],{time:copy.time}).fraction,1);
 const legacy=JSON.parse(saved);delete legacy.vehicles[1].rampOpen;assert.equal(decodeWorld(JSON.stringify(legacy),hadley).vehicles[1].rampOpen,false);
 for(const value of [null,1,'true',{},[]]){const bad=JSON.parse(saved);bad.vehicles[1].rampOpen=value;assert.equal(decodeWorld(JSON.stringify(bad),hadley),null)}
 const airborne=JSON.parse(saved);airborne.vehicles[1].airborne=true;assert.equal(decodeWorld(JSON.stringify(airborne),hadley),null);
 const wrong=JSON.parse(saved);wrong.vehicles[0].rampOpen=false;assert.equal(decodeWorld(JSON.stringify(wrong),hadley),null);
});

test('a grounded pilot at zero fuel keeps a validated manual escape when the cargo ramp is blocked',()=>{
 const {s,v}=start();boardOrLeave(hadley,s);finish(s);v.maintenance.fuel=0;
 const blocker=s.vehicles.find(t=>t.kind==='loader');blocker.x=v.x-9;blocker.y=v.y;
 assert.match(dropshipRampClearance(hadley,s,v),/Dégagez/);
 assert.match(boardOrLeave(hadley,s),/Sortie de secours/);assert.equal(s.seat,-1);assert.equal(v.rampOpen,false);
 assert.ok(decodeWorld(encodeWorld(s),hadley));
});

test('pause, reversal and reduced effects keep a bounded presentation outside the save',()=>{
 const {s,v}=start();setDropshipRamp(v,true,10);const part=dropshipRampState(v,{time:10.3}),saved=JSON.stringify(v);
 assert.ok(part.fraction>0&&part.fraction<1);for(let i=0;i<20;i++)assert.deepEqual(dropshipRampState(v,{time:10.3}),part);
 assert.equal(JSON.stringify(v),saved);setDropshipRamp(v,false,10.3);assert.equal(dropshipRampState(v,{time:10.3}).fraction,part.fraction);
 const reduced=dropshipRampState(v,{time:10.4,reduced:true});assert.equal(reduced.fraction,0);
 assert.equal(dropshipRampState(v,{time:11}).phase,'closed');
});

test('boarding, stretcher and freight share one aft threshold; departed or closed transfers stop without cloning loads',()=>{
 const {s,v}=start(),camera=()=>cameraFor(getZone(hadley,s.zone),s,720,420);boardingFrame(s,camera());
 boardOrLeave(hadley,s);s.time=.25;const tr=boardingFrame(s,camera());assert.equal(tr.v,v);assert.deepEqual(boardingGate(v,{x:0,y:0}),{x:DROPSHIP_RAMP.hingeX,y:0,angle:Math.PI});
 const litter={...tr,litter:{...dropshipRampFoot(v),patient:'sacha'}};
 assert.equal(litterOnRamp(litter).projected,true);
 const crate={id:'A',state:'held'},from=dropshipRampFoot(v);recordDropshipRampLoad(v,crate,from,s.time,false);
 assert.equal(rampCargoForDrawing(s,crate),null);assert.equal(rampCargoForDrawing(s,crate,true),crate);
 const load=dropshipRampLoad(v,s.time);assert.equal(load.crate,crate);assert.equal(crate.state,'held');
 setDropshipRamp(v,false,s.time);assert.equal(dropshipRampLoad(v,s.time),null);assert.equal(rampCargoForDrawing(s,crate),crate);
 stepWorld(hadley,s,{},1/60);assert.equal(boardingFrame(s,camera()),null);
});

test('sixteen caps and thirty-three deck phases produce finite 3D faces with a fixed mesh ceiling',()=>{
 const {v}=start();let depth=0,faces=0;
 const g=new Proxy({globalAlpha:1},{get(o,k){return o[k]??((...args)=>{if(k==='save')depth++;if(k==='restore')depth--;if(k==='fill')faces++;assert.ok(args.filter(v=>typeof v==='number').every(Number.isFinite));assert.notEqual(k,'drawImage')})},set(o,k,v){o[k]=v;return true}});
 for(let i=0;i<16;i++)for(let n=0;n<=32;n+=2){v.heading=i*Math.PI/8;const before=JSON.stringify(v);drawDropshipRamp(g,v,{fraction:n/32,rawFraction:n/32,target:!!n,phase:'open'});assert.equal(JSON.stringify(v),before)}
 assert.equal(depth,0);assert.ok(faces>500);const metrics=dropshipRampMetrics();assert.equal(metrics.meshCount,metrics.meshLimit);assert.equal(metrics.additionalImages,0);
 for(const enter of [false,true])for(let n=0;n<=20;n++){const pose=dropshipAccessPose(v,dropshipRampFoot(v),n/20,enter);assert.ok([pose.x,pose.y,pose.height,pose.screenY,pose.heading,pose.alpha].every(Number.isFinite));assert.ok(pose.height>=0&&pose.height<=DROPSHIP_RAMP.floor)}
});
