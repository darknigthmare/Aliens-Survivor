import test from "node:test";
import assert from "node:assert/strict";
import {drawFieldMarine,drawRampMarine,roleColours} from "./world-crew-art.mjs";
import {drawPassenger,drawWorker} from "./world-civilian-art.mjs";
import {hadley} from "./world-hadley.mjs";
import {squadMembers} from "./world-specialists.mjs";

const image=id=>({id,complete:true,naturalWidth:512});
const marine={legs:{idle:image("idle"),walk_2:image("walk_2")},
  torso:{unarmed:image("unarmed"),m41a:image("m41a"),m41a_fire:image("m41a_fire")}};
const scene={zone:"lv426",tick:60,time:1};

function paint(render){
  let depth=0;
  const calls=[];
  const g=new Proxy({},{
    get(target,k){return target[k]??((...args)=>{
      if(k==="save")depth++;
      if(k==="restore")assert.ok(--depth>=0);
      for(const v of args)if(typeof v==="number")assert.ok(Number.isFinite(v),k);
      calls.push([k,...args]);
    });},
    set(target,k,v){target[k]=v;calls.push([k,v]);return true;}
  });
  render(g);assert.equal(depth,0);
  return calls;
}
const images=calls=>calls.filter(([op])=>op==="drawImage").map(([,im])=>im.id);
function harness(calls){
  const overlay=calls.slice(calls.findLastIndex(([op])=>op==="drawImage")+1);
  let depth=0;
  return overlay.slice(0,overlay.findIndex(([op])=>{
    if(op==="save")depth++;
    if(op==="restore"&&--depth<0)return true;
    return false;
  }));
}

test("les six paquetages suivent le même pivot de torse au sol et sur la rampe dans huit directions",()=>{
  for(const m of squadMembers(hadley,6)){
    for(let i=0;i<8;i++){
      m.heading=i*Math.PI/4;
      const before=structuredClone(m);
      const foot=paint(g=>drawFieldMarine(g,m,scene,marine,"unarmed",0,true));
      const ramp=paint(g=>drawRampMarine(g,marine,m.role,m.heading,10));
      assert.deepEqual(images(foot),["idle","unarmed"]);
      assert.deepEqual(images(ramp),["walk_2","unarmed"]);
      assert.ok(foot.some(([op,a])=>op==="rotate"&&a===m.heading));
      const gear=harness(ramp);
      assert.ok(gear.some(([k,v])=>v===roleColours[m.role]&&["strokeStyle","fillStyle"].includes(k)));
      assert.deepEqual(harness(foot),gear);
      assert.deepEqual(m,before);
    }
  }
});

test("décodage incomplet, couches indépendantes puis rétablissement du pas et de la salve",()=>{
  const [m]=squadMembers(hadley);
  Object.assign(m,{stride:10,moving:true,shotAt:scene.time,aimX:m.x+4,aimY:m.y});
  const art={legs:{},torso:{}};
  const frame=()=>paint(g=>drawFieldMarine(g,m,scene,art,"weapon_m41a",0,false));
  const pending=frame();
  assert.deepEqual(images(pending),[]);
  assert.ok(pending.some(([,v])=>v===roleColours.marine));
  art.legs.idle=marine.legs.idle;
  assert.deepEqual(images(frame()),["idle"]);
  art.torso.unarmed=marine.torso.unarmed;
  art.torso.m41a_fire={complete:true,naturalWidth:0};
  assert.deepEqual(images(frame()),["idle","unarmed"]);
  art.legs.walk_2=marine.legs.walk_2;art.torso.m41a_fire=marine.torso.m41a_fire;
  assert.deepEqual(images(frame()),["walk_2","m41a_fire"]);
});

test("les civils gardent veste et accessoires sur la rampe et changent d’appui sans mutation",()=>{
  for(const id of ["mina","ivo","elio","sora"]){
    const c={id,heading:.8,stride:10,moving:true,state:"escorted",hp:48,maxHp:48};
    const before=structuredClone(c);
    assert.deepEqual(paint(g=>drawWorker(g,id,c)),paint(g=>drawPassenger(g,c,c.heading,c.stride)));
    assert.deepEqual(c,before);
    const reduced=paint(g=>drawWorker(g,id,c,true));
    const walking=paint(g=>drawWorker(g,id,c));
    c.stride+=20;assert.notDeepEqual(paint(g=>drawWorker(g,id,c)),walking);
    assert.deepEqual(paint(g=>drawWorker(g,id,c,true)),reduced);
    c.state="down";assert.notDeepEqual(paint(g=>drawWorker(g,id,c,true)),reduced);
  }
});

test("les groupes des trois logements adoptent un geste de secours puis une posture de protection",()=>{
  const p={heading:0,moving:false,stride:0};
  for(const id of ["A0","A1","B0","B1","D0","D1"]){
    const still=paint(g=>drawWorker(g,id,p));
    const sign=paint(g=>drawWorker(g,id,p,false,.9));
    const hurt=paint(g=>drawWorker(g,id,p,false,.9,true));
    assert.notDeepEqual(sign,still);assert.notDeepEqual(hurt,sign);assert.notDeepEqual(hurt,still);
  }
});
