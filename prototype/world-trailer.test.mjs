import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,encodeWorld,decodeWorld,getZone,stepWorld,boardOrLeave,interact,nearbyAction} from "./world-engine.mjs";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {startCareer} from "./world-career.mjs";
import {recoveryAction,recoveryStatus} from "./world-recovery.mjs";
import {vehicleFits} from "./world-vehicles.mjs";
import {useFreight,heldCrate} from "./world-freight.mjs";
import {nearbyWorks} from "./world-works.mjs";
import {cameraFor} from "./world-render.mjs";
import {drawTrailer} from "./world-trailer-art.mjs";
import {fieldContext} from "./expedition-hadley.mjs";
import {trailerHint} from "./world-trailer.mjs";

const load=(s,w=world)=>decodeWorld(encodeWorld(s),w);
const hitch=(s,w=world)=>recoveryAction(w,s,"trailer-hitch");
const release=s=>recoveryAction(world,s,"trailer-release");
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+" ≠ "+y);
function seat(s=beginWorld(world),w=world){
  const b=s.vehicles[2];
  Object.assign(s.player,{x:b.x,y:b.y+1.5});
  assert.match(boardOrLeave(w,s),/Power Loader/);
  return s;
}
function ticks(s,n,input={},hz=60,w=world){
  for(let i=0;i<n;i++)stepWorld(w,s,input,1/hz);
}
function tow(){
  const s=seat();s.vehicles[0].maintenance.drive=0;
  assert.match(hitch(s),/APC sur galets/);
  return s;
}

for(const hz of [30,60])test("APC en panne, remorquage, interruption et reprise du dépannage à "+hz+" Hz",()=>{
  let s=tow();
  assert.match(boardOrLeave(world,s),/Dételer/);
  assert.equal(nearbyAction(world,s),undefined);
  assert.match(useFreight(world,s),/Dételer/);assert.equal(heldCrate(s),undefined);
  assert.equal(nearbyWorks(world,s),undefined);
  ticks(s,hz*2,{forward:-1},hz);
  assert.ok(s.vehicles[2].maintenance.fuel<100);
  assert.match(release(s),/APC attelé/);
  s=load(s);assert.ok(s.trailer);
  ticks(s,hz*3,{forward:-1},hz);ticks(s,hz/2,{brake:true},hz);
  assert.ok(s.trailer.x-s.vehicles[0].x>6&&s.trailer.x-s.vehicles[0].x<6.5);
  near(s.vehicles[2].x-s.vehicles[0].x,1.5);
  assert.equal(s.vehicles[0].maintenance.drive,0);
  assert.equal(nearbyAction(world,s).id,"trailer-repair");
  for(const [device,label] of [["keyboard","E · Dépanner"],["touch","Dépanner"],["pad","A / × · Dépanner"]])
    assert.ok(fieldContext(s,device,nearbyAction(world,s),"works").startsWith(label));
  interact(world,s);
  ticks(s,hz,{},hz);ticks(s,1,{turn:1},hz);
  assert.equal(s.trailer.phase,"haul");assert.equal(s.trailer.elapsed,0);
  assert.equal(s.vehicles[0].maintenance.drive,0);
  interact(world,s);ticks(s,hz,{},hz);
  assert.match(interact(world,s),/interrompu/);
  assert.equal(s.trailer.phase,"haul");
  interact(world,s);ticks(s,hz,{},hz);
  s=load(s);near(s.trailer.elapsed,1);
  ticks(s,2*hz-1,{},hz);
  assert.equal(s.vehicles[0].maintenance.drive,0);
  ticks(s,1,{},hz);
  s=load(s);assert.equal(s.trailer.phase,"ready");
  assert.deepEqual(s.vehicles[0].maintenance,{drive:45,steering:100,fuel:100});
  assert.match(interact(world,s),/Prêt à repartir/);
  assert.equal(s.trailer,undefined);
  assert.match(boardOrLeave(world,s),/pied/);
  for(let i=0;i<hz;i++){
    const a=s.vehicles[0];
    stepWorld(world,s,{x:a.x-s.player.x,y:a.y-s.player.y},1/hz);
  }
  assert.match(boardOrLeave(world,s),/APC/);
  const x=s.vehicles[0].x;ticks(s,hz,{forward:1},hz);
  assert.ok(s.vehicles[0].x>x+4);
  assert.ok(load(s));
});

test("l’exercice préserve l’APC sain et le dételage d’urgence laisse les pièces en panne",()=>{
  const s=seat(),a=s.vehicles[0];
  const action=()=>recoveryStatus(world,s).actions.find(a=>a.id==="trailer-hitch");
  assert.match(action().label,/Exercice/);
  const original=structuredClone(a.maintenance);
  hitch(s);ticks(s,320,{forward:-1});ticks(s,15,{brake:true});interact(world,s);
  ticks(s,180);assert.equal(s.trailer.phase,"ready");
  release(s);assert.deepEqual(a.maintenance,original);
  a.maintenance.fuel=0;s.recovery.sides.apc.left=20;
  assert.match(action().label,/Atteler/);
  hitch(s);ticks(s,160,{forward:1});ticks(s,15,{brake:true});interact(world,s);
  ticks(s,120);assert.equal(s.trailer.phase,"repair");
  assert.match(release(s),/sans dépannage/);
  assert.equal(a.maintenance.fuel,0);assert.equal(s.recovery.sides.apc.left,20);
  assert.ok(load(s));
});

test("la coque, les bobines, la navette et une cloison sous le bras arrêtent les deux engins",()=>{
  const surface=getZone(world,"lv426");
  for(const obstacle of ["wall","reel","ship","bar"]){
    const s=tow(),a=s.vehicles[0],b=s.vehicles[2];
    const z={...surface,walls:[...surface.walls]},w={...world,zones:[z,...world.zones.slice(1)]};
    if(obstacle==="wall")z.walls.push([997.8,444,.02,2]);
    if(obstacle==="reel")Object.assign(s.freight.blockers[0],{x:997.5,y:445});
    if(obstacle==="ship")Object.assign(s.vehicles[1],{x:985,y:442});
    if(obstacle==="bar")z.walls.push([1003,447.4,.02,1.3]);
    ticks(s,240,{forward:-1},60,w);
    assert.ok(s.trailer.obstructed,obstacle);
    assert.match(trailerHint(s),/bloquée/);
    near(b.x-a.x,1.5);near(b.y-a.y,6);
    assert.ok(vehicleFits(a,z,s.vehicles));assert.equal(b.speed,0);
    assert.ok(a.x<1005&&a.x>1001);
    assert.ok(load(s,w));
    ticks(s,16,{forward:1},60,w);
    assert.equal(s.trailer.obstructed,false);
  }
});

test("contrôle du bras et des charges avant la prise, hors campagne et horde",()=>{
  const s=seat();
  const on=()=>recoveryStatus(world,s).actions.find(a=>a.id==="trailer-hitch").enabled;
  assert.equal(on(),true);
  interact(world,s);
  assert.ok(heldCrate(s));assert.equal(on(),false);
  assert.match(hitch(s),/Libérez/);
  const clamped=seat();
  clamped.works.method="loader";clamped.works.phase="carry";
  assert.match(hitch(clamped),/Libérez/);
  for(const update of [s=>s.stretcher.phase="carry",s=>s.recovery.patient="carried",s=>s.medevac.carrier="apc",
    s=>s.recovery.tow="loader",s=>s.freight.crates[0].state="apc",s=>s.convoy.mode="auto",
    s=>s.vehicles[2].speed=.3,s=>s.vehicles[0].speed=1,s=>s.vehicles[0].x=970,s=>s.vehicles[0].y=450]){
    const s=seat();update(s);hitch(s);
    assert.equal(s.trailer,undefined,update.toString());
  }
  for(const [s,w] of [[startCareer(world),world],[beginWorld(hadleyHorde),hadleyHorde]]){
    seat(s,w);hitch(s,w);assert.equal(s.trailer,undefined);
    assert.equal(recoveryStatus(w,s).actions.some(a=>a.id==="trailer-hitch"),false);
  }
});

test("la reprise tolère l’absence de remorque et refuse les combinaisons forgées",()=>{
  assert.equal(load(seat()).trailer,undefined);
  const s=tow();assert.deepEqual(load(s).trailer,s.trailer);
  for(const update of [s=>s.trailer=null,s=>s.trailer=[],s=>s.trailer.extra=true,s=>s.trailer.x=-20,
    s=>s.trailer.y="445",s=>s.trailer.obstructed=1,s=>s.trailer.phase="ready",s=>s.trailer.phase="repair",
    s=>s.trailer.phase="unknown",s=>s.trailer.elapsed=2,s=>s.vehicles[0].x+=20,s=>s.vehicles[0].speed=.1,
    s=>s.vehicles[2].speed=3,s=>s.seat=-1,s=>s.recovery.patient="carried"]){
    const bad=structuredClone(s);update(bad);assert.equal(load(bad),null,update.toString());
  }
});

test("les quatre galets et le bras restent cadrés aux huit caps et dans les deux orientations du téléphone",()=>{
  const s=tow(),a=s.vehicles[0],b=s.vehicles[2],zone=getZone(world,s.zone);
  for(let n=0;n<8;n++){
    a.heading=n*Math.PI/4;b.heading=-a.heading;
    b.x=a.x+9*Math.cos(a.heading);b.y=a.y+9*Math.sin(a.heading);
    for(const [w,h] of [[390,844],[844,390],[1440,900]]){
      const c=cameraFor(zone,s,w,h),before=encodeWorld(s);
      for(const v of [a,b])assert.ok(v.x>c.x+5&&v.x<c.x+c.w-5&&v.y>c.y+5&&v.y<c.y+c.h-5);
      let depth=0,galets=0;
      const ctx=new Proxy({},{get:(_,key)=>(...args)=>{
        if(key==="save")depth++;
        if(key==="restore")assert.ok(--depth>=0);
        if(key==="translate"&&Math.abs(args[1])===1.72)galets++;
        assert.ok(args.every(Number.isFinite));
      }});
      drawTrailer(ctx,s,c,n%2===0);
      assert.equal(depth,0);assert.equal(galets,4);
      assert.equal(encodeWorld(s),before);
    }
  }
});
