import {test} from "node:test";
import assert from "node:assert/strict";
import {beginWorld,boardOrLeave,getZone,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {drawCrowd,windows} from "./world-crowd-art.mjs";
import {crewPose} from "./world-crew-art.mjs";
import {boardingFrame,rampPose} from "./world-boarding-art.mjs";
import {cameraFor,mapProjection,drawChart} from "./world-render.mjs";
import {drawMist,drawHadleyLight} from "./world-atmosphere-art.mjs";
import {hadleyWeather,radioCaption,updateRadio} from "./world-atmosphere.mjs";
import {expeditionPins} from "./world-team-art.mjs";

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+" ≠ "+y);
function paint(render){
  const calls=[];
  let stack=0;
  const ctx=new Proxy({measureText:t=>({width:t.length*7}),
    getTransform:()=>({a:28,b:0,c:0,d:28,e:-100,f:-75}),
    createRadialGradient:(...args)=>{calls.push(["gradient",...args]);return {addColorStop(){}};}
  },{get(target,k){
    return target[k]??((...args)=>{
      if(k==="save")stack++;
      if(k==="restore")assert.ok(--stack>=0);
      for(const a of args)if(typeof a==="number")assert.ok(Number.isFinite(a),k);
      calls.push([k,...args]);
    });
  }});
  render(ctx);assert.equal(stack,0);return calls;
}

test("les quatre recadrages gardent l’ancrage, l’ordre et la taille de 1 500 acteurs visibles",()=>{
  const creatures=Object.fromEntries(Object.keys(windows).map(id=>[id,{id,complete:true,naturalWidth:512,naturalHeight:512}]));
  const camera={x:900,y:420,w:80,h:40,scale:14};
  const actors=Array.from({length:1500},(_,i)=>({
    zone:"lv426",x:904+i%70,y:425+i%30,kind:i%20===0?"elite":i%3?"warrior":"hugger",
    heading:i*.17,moving:true,elite:i%20===0
  }));
  actors.push({...actors[0],x:800},{...actors[1],zone:"post"});
  const s={time:0,zone:"lv426",horde:{enemies:actors}},before=structuredClone(s);
  const calls=paint(ctx=>drawCrowd(ctx,s,{creatures},camera,assert.fail));
  const matrices=calls.filter(([op])=>op==="setTransform");
  const frames=calls.filter(([op])=>op==="drawImage");
  assert.equal(frames.length,1500);assert.equal(matrices.length,1500);
  for(let i=0;i<frames.length;i++){
    const [,im,x,y,w,h,dx,dy,dw,dh]=frames[i],m=actors[i];
    const [,a,b,c,d,tx,ty]=matrices[i];
    assert.deepEqual([x,y,w,h],windows[im.id]);
    const side=(m.kind==="hugger"?1.8:3.45)*(m.elite?1.7:1);
    const angle=m.heading+(m.kind==="hugger"?Math.PI/2:0);
    near(dx-x*dw/w,-side/2);near(dy-y*dh/h,-side*(m.kind==="warrior"?.78:.5));
    near(dw*512/w,side);near(dh*512/h,side);
    near(tx,28*m.x-100);near(ty,28*m.y-75);
    near(a,28*Math.cos(angle));near(b,28*Math.sin(angle));near(c,-b);near(d,a);
  }
  assert.deepEqual(s,before);
});

test("sans image décodée les contacts visibles repassent par le dessin individuel",()=>{
  const s={zone:"lv426",horde:{enemies:[]}},c={x:0,y:0,w:40,h:40,scale:14};
  assert.deepEqual(paint(ctx=>drawCrowd(ctx,s,{},c,assert.fail)),[]);
  s.horde.enemies.push({x:1,y:3,zone:s.zone,kind:"elite",elite:true});
  const seen=[];
  paint(ctx=>drawCrowd(ctx,s,{},c,(_,m)=>seen.push(m)));
  assert.deepEqual(seen,s.horde.enemies);
});

test("appuis latéraux, marche arrière, pivot et arrêt des effets conservent les positions",()=>{
  const s=beginWorld(hadley),p=s.player;
  Object.assign(p,{moving:true,heading:0,travelHeading:Math.PI/2});
  near(crewPose(p,s,false).lateral,1);
  s.time=.06;p.heading=.7;
  assert.ok(crewPose(p,s,false).bank>0);
  s.time=.12;p.travelHeading=p.heading+Math.PI;
  near(crewPose(p,s,false).forward,-1);
  const before=encodeWorld(s),fixed=crewPose(p,s,true);
  assert.equal(fixed.bank,0);assert.equal(fixed.drive,0);
  assert.equal(encodeWorld(s),before);
});

test("chaque flanc dispose de son accès et les pieds s’alignent sur la rampe dans les huit caps",()=>{
  const s=beginWorld(hadley),z=getZone(hadley,s.zone),v=s.vehicles.find(v=>v.kind==="apc");
  const [a,b]=s.squad.members;
  Object.assign(a,{recruited:true,x:v.x,y:v.y+2.2});
  Object.assign(b,{recruited:true,x:v.x,y:v.y-2.2});
  boardingFrame(s,cameraFor(z,s,660,390));boardOrLeave(hadley,s);
  const tr=boardingFrame(s,cameraFor(z,s,660,390));
  assert.ok(tr.riders.get(a).gate.y*tr.riders.get(b).gate.y<0);
  for(let i=0;i<8;i++){
    const heading=i*Math.PI/4;
    const ground=rampPose(3,-2,heading,0,true),inside=rampPose(3,-2,heading,1,true);
    near(ground.x,3);near(ground.y,-2);near(inside.x,0);near(inside.y,0);
    near(Math.cos(inside.heading-heading),-1);
    near(Math.cos(rampPose(3,-2,heading,1,false).heading-heading),1);
  }
});

test("deux faisceaux de l’APC et une brume statique à effets réduits",()=>{
  const s=beginWorld(hadley),z=getZone(hadley,s.zone);
  boardOrLeave(hadley,s);
  const c=cameraFor(z,s,844,390),sky=hadleyWeather(75);
  const calls=paint(ctx=>drawHadleyLight(ctx,s,z,c,sky));
  assert.equal(calls.filter(([op])=>op==="clip").length,2);
  const low=t=>paint(ctx=>drawMist(ctx,c,hadleyWeather(t,true)));
  assert.deepEqual(low(0),low(75));
  assert.deepEqual(paint(ctx=>drawMist(ctx,c,hadleyWeather(75,true),true)),[]);
});

test("les numéros d’étape ne masquent ni les travaux ni les secours à plusieurs zooms",()=>{
  const s=beginWorld(hadley),z=getZone(hadley,s.zone),p={zone:s.zone,x:1040,y:451};
  s.convoy.points.push(p);
  for(const zoom of [1,4,8,16]){
    const view={...p,zoom},proj=mapProjection(z,640,390,view);
    const pins=expeditionPins(hadley,s,z,640,390,proj);
    const works=pins.find(p=>p.kind==="works");
    near(works.px,320);near(works.py,195);
    for(const pin of pins)assert.ok(Math.hypot(pin.x-320,pin.y-195)>=17);
    const calls=paint(ctx=>drawChart(ctx,640,390,hadley,s,z,null,view,true));
    assert.ok(calls.some(([op,text,x])=>op==="fillText"&&text==="1"&&x===320));
  }
});

test("la radio accompagne le chargement, l’incident et la mise à l’abri sans rejouer la partie",()=>{
  const s=beginWorld(hadley);s.time=4;updateRadio(s);
  s.stretcher.phase="aboard";updateRadio(s);
  assert.match(radioCaption(s).text,/Patient à bord/);
  s.colony.phase="alert";updateRadio(s);
  assert.match(radioCaption(s).text,/Fermez les sas/);
  s.time=11;s.colony.phase="safe";updateRadio(s);
  assert.match(radioCaption(s).text,/Six habitants/);
  const copy=structuredClone(s);updateRadio(copy);assert.equal(radioCaption(copy),null);
});
