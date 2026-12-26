import {test} from "node:test";
import assert from "node:assert/strict";
import {beginWorld,boardOrLeave,getZone,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {cameraFor,sceneryFor,mapProjection} from "./world-render.mjs";
import {expeditionPins} from "./world-team-art.mjs";
import {beginRelief,TRANSFER,TRIAGE} from "./world-relief.mjs";
import {boardingFrame,boardingGate,drawBoarding} from "./world-boarding-art.mjs";
import {crewPose,drawFieldMarine} from "./world-crew-art.mjs";
import {localSound} from "./world-space-audio.mjs";
import {hadleyWeather,updateRadio,radioCaption} from "./world-atmosphere.mjs";
import {mechanicalPcm} from "./mobility-audio.mjs";
import {radioPcm} from "./radio-audio.mjs";
import {isFieldAlert} from "./field-cues.mjs";

const start=()=>beginWorld(hadley);
const camera=s=>cameraFor(getZone(hadley,s.zone),s,720,420);
const sprite=id=>({id,complete:true,naturalWidth:512});
const marine={legs:{idle:sprite("idle")},torso:{unarmed:sprite("unarmed"),m41a:sprite("m41a")}};
for(let i=0;i<8;i++)marine.legs["walk_"+i]=sprite("walk_"+i);
function images(draw){
  let stack=0;
  const frames=[];
  const ctx=new Proxy({},{
    get(target,k){return target[k]??((...args)=>{
      for(const a of args)if(typeof a==="number")assert.ok(Number.isFinite(a),k);
      if(k==="save")stack++;
      if(k==="restore")assert.ok(--stack>=0);
      if(k==="drawImage")frames.push(args[0].id);
    });}
  });
  draw(ctx);assert.equal(stack,0);return frames;
}

test("APC, trois équipiers et une civile utilisent le seuil, sans mutation ni reprise de l’animation",()=>{
  const s=start();
  for(const m of s.squad.members)m.recruited=true;
  Object.assign(s.civilians[0],{x:s.player.x,y:s.player.y+1,state:"escorted"});
  const at=t=>{
    s.time=t;
    const cameraState=camera(s),before=encodeWorld(s),tr=boardingFrame(s,cameraState);
    assert.equal(encodeWorld(s),before);
    return {cameraState,tr};
  };
  const first=at(0);
  assert.equal(first.tr,null);
  assert.match(boardOrLeave(hadley,s),/APC/);
  const origin=at(.01);
  assert.equal(origin.tr.riders.size,4);
  assert.equal(origin.tr.enter,true);
  assert.equal(origin.cameraState.scale,14);
  const midway=at(.28);
  assert.ok(midway.cameraState.scale>7&&midway.cameraState.scale<14);
  assert.ok(midway.tr.open>.9);
  const frames=images(ctx=>drawBoarding(ctx,midway.tr,marine));
  assert.equal(frames.filter(f=>f==="unarmed").length,4);
  assert.deepEqual(at(.28).cameraState,midway.cameraState);
  const reloaded=structuredClone(s);
  assert.equal(boardingFrame(reloaded,camera(reloaded)),null);
  assert.equal(at(.61).tr,null);
  assert.match(boardOrLeave(hadley,s),/pied/);
  assert.equal(at(.62).tr.enter,false);
  assert.ok(at(.86).cameraState.scale>7);
  assert.equal(at(1.13).tr,null);
});

test("la reprise des commandes et les effets réduits coupent les raccords",()=>{
  const s=start();
  boardingFrame(s,camera(s));
  boardOrLeave(hadley,s);
  assert.equal(boardingFrame(s,camera(s),true),null);
  assert.equal(boardingFrame(s,camera(s)),null);
  boardOrLeave(hadley,s);
  assert.equal(boardingFrame(s,camera(s)).enter,false);
  s.player.moving=true;
  assert.equal(boardingFrame(s,camera(s)),null);
  for(const v of s.vehicles)for(let i=0;i<8;i++){
    v.heading=i*Math.PI/4;
    const p={x:v.x-7*Math.sin(v.heading),y:v.y+7*Math.cos(v.heading)};
    const gate=boardingGate(v,p);
    assert.ok(Math.abs(gate.angle-(v.kind==="dropship"?Math.PI:Math.PI/2))<1e-8);
    assert.ok(gate.y>0||v.kind==="loader"||v.kind==="dropship");
  }
});

test("huit pas, déplacement latéral et visée autonome, pose fixe en mode réduit",()=>{
  const s=start(),m=s.squad.members[0];
  m.moving=true;
  const paint=reduced=>images(ctx=>drawFieldMarine(ctx,m,s,marine,"weapon_m41a",0,reduced));
  for(let i=0;i<8;i++){
    m.x+=.22;m.stride=5*i;s.time+=.05;
    assert.deepEqual(paint(false),["walk_"+i,"m41a"]);
  }
  m.y+=.23;s.time+=.05;m.shotAt=s.time;m.aimX=m.x+5;m.aimY=m.y;
  const pose=crewPose(m,s,false);
  assert.equal(pose.heading,0);
  assert.equal(pose.travel,Math.PI/2);
  assert.deepEqual(paint(true),["idle","m41a"]);
});

test("filtre de surface ordonné, marge pour les phares et changement de secteur du cadre",()=>{
  const s=start(),z=getZone(hadley,s.zone);
  const initial=sceneryFor(z,camera(s));
  assert.equal(sceneryFor(z,camera(s)),initial);
  assert.ok(initial.props.length<z.props.length/2);
  for(const x of [990,1002,1016,1051,1111,1450,1255,2388,3368])for(const y of [435,443,602,970,2583]){
    s.player.x=x;s.player.y=y;
    const c=camera(s),view=sceneryFor(z,c);
    const inside=(x,y,w,h)=>x+w>=c.x-32&&x<=c.x+c.w+32&&y+h>=c.y-32&&y<=c.y+c.h+32;
    const walls=([x,y,w,h])=>inside(x,y,w,h);
    const props=p=>inside(p.x-p.w/2,p.y-p.h/2,p.w,p.h);
    assert.deepEqual(view.walls.filter(walls),z.walls.filter(walls));
    assert.deepEqual(view.props.filter(props),z.props.filter(props));
  }
});

test("les équipements émettent à gauche et à droite, atténués derrière un mur ou loin de la source",()=>{
  const s=start(),z={id:s.zone,walls:[],props:[]},sky=hadleyWeather(0);
  const g={kind:"generator",zone:s.zone,x:s.player.x+8,y:s.player.y};
  s.defense.items.push(g);
  const right=localSound(s,z,sky);
  assert.equal(right.name,"groundMotor");assert.ok(right.pan>0);
  g.x-=16;
  const left=localSound(s,z,sky);
  assert.equal(left.pan,-right.pan);assert.equal(left.strength,right.strength);
  z.walls.push([g.x+3,g.y-1,1,2]);
  assert.ok(localSound(s,z,sky).strength<left.strength*.4);
  g.x-=38;
  assert.equal(localSound(s,z,sky).name,undefined);
  assert.equal(localSound(s,{...z,exterior:true},hadleyWeather(80)).name,"rainGust");
  for(const name of ["ductHiss","groundMotor","rainGust"]){
    const pcm=mechanicalPcm(name);
    assert.ok(pcm.every(x=>Math.abs(x)<.75));
    assert.ok(pcm.some(x=>Math.abs(x)>.05));
  }
});

test("alertes de pression et d’incident, sans répétition des étapes passées",()=>{
  const s=start(),m=s.squad.members[0];
  m.recruited=true;s.time=10;updateRadio(s);
  s.morale.crew[m.id].stress=71;
  updateRadio(s);assert.match(radioCaption(s).text,/pression/);
  s.time+=4;updateRadio(s);assert.equal(radioCaption(s),null);
  for(const [phase,tone,word] of [["crisis","incidentAlarm","bloquée"],["arrived","liftReady","quai"],["clear","sectorClear","confirmée"]]){
    s.time+=5;s.incident.phase=phase;updateRadio(s);
    assert.ok(radioCaption(s).text.includes(word));
    assert.ok(isFieldAlert(tone));assert.ok(radioPcm(tone).length>0);
    const copy=structuredClone(s);updateRadio(copy);assert.equal(radioCaption(copy),null);
  }
});

test("les points de transfert et de soins restent sélectionnables au fil du convoi",()=>{
  const s=start(),z=getZone(hadley,s.zone);
  s.career={stage:4};s.relief=beginRelief(2);
  const projection=mapProjection(z,840,480);
  const pins=()=>expeditionPins(hadley,s,z,840,480,projection).filter(p=>p.kind.startsWith("relief-"));
  assert.deepEqual(pins(),[]);
  s.recovery.patient="safe";
  const initial=pins();
  assert.deepEqual(initial.map(p=>p.point),[TRANSFER,TRIAGE]);
  assert.ok(Math.hypot(initial[0].x-initial[1].x,initial[0].y-initial[1].y)>=14);
  s.relief.phase="transit";
  assert.deepEqual(pins().map(p=>p.point),[TRIAGE]);
  s.relief.phase="delivered";
  assert.deepEqual(pins(),[]);
});
