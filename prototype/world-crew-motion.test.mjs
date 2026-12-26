import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,interact,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {commandSquad,stepSquad} from "./world-squad.mjs";
import {roles,mobilize,squadMembers} from "./world-specialists.mjs";
import {crewMotion,crewReload,recordCrewShot} from "./world-crew-motion.mjs";
import {drawFieldMarine} from "./world-crew-art.mjs";

const image=id=>({id,complete:true,naturalWidth:512});
const art={legs:{idle:image("idle")},torso:{}};
for(const name of ["m41a","m41a_fire","service_pistol","service_pistol_fire","unarmed","tracker_read"])
  art.torso[name]=image(name);
for(let i=0;i<8;i++)art.legs["walk_"+i]=image("walk_"+i);

function paint(m,time,gun,reduced=false){
  const calls=[],images=[];
  let depth=0;
  const g=new Proxy({},{
    get(target,k){return target[k]??((...args)=>{
      if(k==="save")depth++;
      if(k==="restore")assert.ok(--depth>=0);
      if(k==="drawImage")images.push(args[0].id);
      for(const value of args)if(typeof value==="number")assert.ok(Number.isFinite(value),k);
      calls.push([k,...args]);
    });}
  });
  const heading=drawFieldMarine(g,m,{time,tick:Math.round(time*60),zone:m.zone},art,gun,0,reduced,14);
  assert.equal(depth,0);
  return {calls,images,heading};
}

test("les vrais tirs commandent deux changements de chargeur à 30 et 60 Hz sans changer les dégâts ni la sauvegarde",()=>{
  for(const hz of [30,60]){
    const s=beginWorld(hadley);
    for(let i=0;i<3;i++)interact(hadley,s);
    mobilize(hadley,s);commandSquad(hadley,s,"hold");
    const target={kind:"warrior",hp:5000,zone:s.zone,x:s.player.x+5,y:s.player.y};
    s.enemies.push(target);
    const counts=Array(6).fill(0);
    for(let i=0;i<14*hz;i++){
      s.tick++;s.time+=1/hz;stepSquad(hadley,s,1/hz);
      s.squad.members.forEach((m,k)=>{
        if(m.shotAt!==s.time)return;
        counts[k]++;
        assert.equal(m.cooldown,roles[k].cooldown);
        assert.equal(crewReload(m,s.time),0);
        const recharge=counts[k]%(k===0?6:5)===0;
        assert.equal(crewReload(m,s.time+.32)>0,recharge);
        assert.equal(crewReload(m,s.time+m.cooldown-.03),0);
      });
    }
    assert.ok(counts.every((n,i)=>n>=(i===0?12:10)));
    assert.equal(target.hp,5000-counts.reduce((sum,n,i)=>sum+n*roles[i].damage,0));
    s.enemies.pop();
    const restored=decodeWorld(encodeWorld(s),hadley);
    assert.deepEqual(restored.squad,s.squad);
    for(const m of restored.squad.members)assert.equal(crewReload(m,m.shotAt+.3),0);
  }
});

test("les six allures ont huit appuis, des amplitudes distinctes et un raccord de boucle",()=>{
  const motions=new Set(),recoils=new Set();
  for(const m of squadMembers(hadley,6)){
    m.moving=true;
    for(let i=0;i<8;i++){
      m.stride=i*5;
      const frame=paint(m,1+i*.05,"weapon_pistol");
      assert.equal(frame.images[0],"walk_"+i);
    }
    m.stride=10;motions.add(crewMotion(m,1,true).sway);
    m.shotAt=2;recoils.add(crewMotion(m,2,false).pitch);
    assert.ok(crewMotion(m,2.1,false).pitch<0);
    assert.equal(crewMotion(m,2.2,false).pitch,0);
    m.stride=0;const start=crewMotion(m,3,true);
    m.stride=40;const end=crewMotion(m,3,true);
    for(const k of ["roll","pitch","sway","rock"])assert.ok(Math.abs(start[k]-end[k])<1e-10);
  }
  assert.equal(motions.size,6);assert.equal(recoils.size,6);
});

test("le trait part de l’arme et se termine sur la cible sans oscillation de marche aux huit caps",()=>{
  for(const m of squadMembers(hadley,6)){
    for(let i=0;i<8;i++){
      const cap=i*Math.PI/4;
      Object.assign(m,{heading:cap,moving:true,stride:10,shotAt:1,aimX:m.x+4*Math.cos(cap),aimY:m.y+4*Math.sin(cap)});
      const gun=m.role==="marine"?"weapon_m41a":"weapon_pistol";
      const shot=paint(m,1,gun);
      assert.ok(Math.abs(Math.cos(shot.heading-cap)-1)<1e-8);
      assert.ok(shot.images[1].endsWith("_fire"));
      const start=shot.calls.find(([k])=>k==="moveTo");
      const end=shot.calls.find(([k])=>k==="lineTo");
      assert.ok(start[1]>.8&&start[1]<1.4);
      assert.ok(Math.abs(end[1]-4)<1e-8&&end[2]===0);
    }
  }
});

test("le geste de recharge s’efface en brancardage, à terre, à bord ou en mode réduit",()=>{
  for(const m of squadMembers(hadley,6)){
    const rifle=m.role==="marine",gun=rifle?"weapon_m41a":m.role==="scout"?"weapon_motion_tracker":"weapon_pistol";
    for(let i=0;i<(rifle?6:5);i++){
      m.shotAt=i;m.cooldown=.45;recordCrewShot(m);
    }
    const before=structuredClone(m),time=m.shotAt+.26;
    const frame=paint(m,time,gun);
    assert.deepEqual(frame.images,["idle",rifle?"m41a":"service_pistol"]);
    assert.ok(frame.calls.some(([k])=>k==="clip"));
    assert.deepEqual(frame,paint(m,time,gun));
    for(const noArm of [paint(m,time,"unarmed"),paint(m,time,gun,true)])
      assert.ok(!noArm.calls.some(([k])=>k==="clip"));
    assert.deepEqual(m,before);
    assert.equal(crewReload(m,m.shotAt+.42),0);
    m.aboard=true;assert.equal(crewReload(m,time),0);
    m.aboard=false;m.hp=0;assert.equal(crewReload(m,time),0);
    m.hp=m.maxHp;m.zone="block-a";assert.equal(crewReload(m,time),0);
  }
});
