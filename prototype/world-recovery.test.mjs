import test from "node:test";
import assert from "node:assert/strict";
import {hadley as w} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {beginWorld,encodeWorld,decodeWorld,stepWorld,boardOrLeave,flight,interact,nearbyAction,getZone} from "./world-engine.mjs";
import {startCareer,advanceCareer,careerReady} from "./world-career.mjs";
import {beginRelief,validRelief} from "./world-relief.mjs";
import {dropshipRampFoot} from "./world-dropship-ramp.mjs";
import {heldCrate} from "./world-freight.mjs";
import {makeVehicle,stepVehicle,vehicleDistance,vehicleFits} from "./world-vehicles.mjs";
import {damageVehicle,maintenanceAction,serviceVehicle} from "./world-maintenance.mjs";
import {newRecovery,restoreSides,recoveryAction,recoveryStatus,recoveryDrive,recoveryPoints,recoveryGoal,
  recoveryPins,recoveryHint,recoveryReady,drawRecovery,drawRecoveryMap} from "./world-recovery.mjs";

const finish=s=>{for(let i=0;i<1200&&s.dropshipTransfer;i++)stepWorld(w,s,{},1/60)};
const load=(s,world=w)=>decodeWorld(encodeWorld(s),world);
const place=(actor,{x,y})=>Object.assign(actor,{x,y});
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+" ≠ "+y);
const yard={id:"bay",w:400,h:400,exterior:true,walls:[]};
const vehicle=kind=>makeVehicle({kind,x:100,y:100,zone:yard.id});
function ticks(s,n,input={},world=w,hz=60){
  for(let i=0;i<n;++i)stepWorld(world,s,input,1/hz);
}

test("Reprise avant 1.39 sans modification des engins, du fret ou du registre",()=>{
  for(const world of [w,hadleyHorde,...otherWorlds]){
    const s=world===w?startCareer(w):beginWorld(world);
    for(const key of ["reliefVersion","morale","incident","recovery"])delete s[key];
    const next=load(s,world);
    assert.ok(next,world.id);
    assert.deepEqual(next.recovery,newRecovery(world));
    assert.deepEqual(next.vehicles,s.vehicles);
    assert.deepEqual(next.freight,s.freight);
    assert.deepEqual(next.career,s.career);
    if(otherWorlds.includes(world)){
      assert.equal(recoveryStatus(world,next),null);
      next.recovery=newRecovery(w);assert.equal(load(next,world),null);
    }
  }
});

test("Un état de secours altéré ou incomplet ne recharge pas une mission partielle",()=>{
  for(const change of [
    s=>delete s.recovery,s=>s.recovery.patient="unknown",s=>s.recovery.patient="safe",
    s=>s.recovery.patient="carried",s=>s.recovery.tow="loader",s=>s.recovery.careElapsed=4,
    s=>delete s.recovery.sides.apc,s=>s.recovery.sides.apc.left=-1,s=>s.recovery.sides.loader.right=101,
    s=>s.recovery.stations.medic="constructor",s=>s.recovery.stations.medic=[],
    s=>s.recovery.stations.navigation=s.recovery.stations.mechanic="marine"
  ]){
    const s=startCareer(w);change(s);
    assert.equal(load(s),null,change.toString());
  }
});

for(const [world,hz] of [[w,60],[hadleyHorde,30]])test(world.id+" · Liv au Power Loader, avec pause, descente et reprise à "+hz+" Hz",()=>{
  let s=beginWorld(world);
  if(s.horde)s.horde.nextSpawn=60;
  const v=()=>s.vehicles.find(a=>a.kind==="loader");
  const drive=(input,n=1)=>ticks(s,n,input,world,hz);
  assert.equal(recoveryGoal(world,s).kind,"loader");
  for(let i=0;i<hz;i++)drive({x:v().x-s.player.x,y:v().y-s.player.y});
  assert.match(boardOrLeave(world,s),/Loader/);
  assert.equal(nearbyAction(world,s).type,"freight");
  assert.equal(recoveryGoal(world,s).route,"rescue-liv");
  for(let i=0;i<7*hz&&v().x<1025;i++)drive({forward:1});
  assert.match(interact(world,s),/Freiner/);
  assert.equal(s.recovery.patient,"waiting");
  drive({brake:true},hz/2);
  assert.match(interact(world,s),/Liv installée/);
  assert.ok(recoveryDrive(s).rescuing);
  assert.equal(recoveryGoal(world,s).route,"rescue-dock");
  assert.match(interact(world,s),/Quai/);
  assert.equal(heldCrate(s),undefined);
  assert.match(boardOrLeave(world,s),/pied/);
  s=load(s,world);
  assert.equal(s.recovery.patient,"carried");
  assert.equal(recoveryGoal(world,s).kind,"loader");
  assert.match(boardOrLeave(world,s),/Loader/);
  for(let i=0;i<6*hz&&v().x>1020;i++)drive({forward:-1});
  near(v().speed,-1.3);
  drive({brake:true},hz/2);
  assert.match(interact(world,s),/Liv à l’abri/);
  assert.ok(recoveryReady(load(s,world)));
  assert.equal(recoveryGoal(world,s),null);
  assert.deepEqual(recoveryPoints(world,s),[]);
  assert.doesNotMatch(recoveryAction(world,s,"admit"),/à l’abri/);
});

test("Fret et nacelle sont exclusifs, la cinquième sortie réserve E au secours",()=>{
  const s=beginWorld(w);
  place(s.player,s.vehicles[2]);boardOrLeave(w,s);interact(w,s);
  assert.ok(heldCrate(s));assert.ok(load(s));
  assert.equal(recoveryHint(w,s),"");
  assert.match(recoveryGoal(w,s).label,/Libérer/);
  s.recovery.patient="carried";assert.equal(load(s),null);
  const c=startCareer(w);
  place(c.player,c.vehicles[2]);boardOrLeave(w,c);
  assert.equal(nearbyAction(w,c).type,"freight");
  assert.deepEqual(recoveryPoints(w,c),[]);
  c.career.stage=4;c.relief=beginRelief(2);
  assert.match(interact(w,c),/Liv à/);
  assert.equal(heldCrate(c),undefined);
  c.recovery.patient="safe";
  assert.equal(nearbyAction(w,c).type,"freight");
  assert.equal(careerReady(c),false,"le convoi reste à effectuer");
});

test("Trois postes exclusifs, actifs seulement à bord, soin périodique préservé à la reprise",()=>{
  let s=beginWorld(w);
  assert.match(recoveryAction(w,s,"medic","marine"),/indisponible/);
  for(let i=0;i<3;i++)interact(w,s);
  recoveryAction(w,s,"mechanic","marine");
  recoveryAction(w,s,"medic","marine");
  assert.equal(s.recovery.stations.mechanic,"");
  recoveryAction(w,s,"navigation","scout");
  recoveryAction(w,s,"mechanic","medic");
  assert.ok(recoveryStatus(w,s).stations.every(p=>!p.active));
  boardOrLeave(w,s);
  assert.ok(recoveryStatus(w,s).stations.every(p=>p.active));
  assert.ok(recoveryDrive(s).navigation&&recoveryDrive(s).mechanic);
  s.hp=60;ticks(s,120);s=load(s);
  ticks(s,119);assert.equal(s.hp,60);
  ticks(s,1);assert.equal(s.hp,63);
  recoveryAction(w,s,"medic","");
  ticks(s,240);assert.equal(s.hp,63);
  boardOrLeave(w,s);
  assert.ok(recoveryStatus(w,s).stations.every(p=>!p.active));
  assert.equal(s.recovery.stations.navigation,"scout");
});

test("Navigation raccourcit le freinage et améliore le virage, mécanique épargne uniquement les composants",()=>{
  const a=vehicle("apc"),b=vehicle("apc");
  for(const v of [a,b])stepVehicle(v,{forward:1,turn:1,mechanic:v===b},.25,yard);
  near(a.maintenance.fuel,b.maintenance.fuel);
  for(const key of ["drive","steering"])near(100-a.maintenance[key],2*(100-b.maintenance[key]));
  for(const v of [a,b])stepVehicle(v,{forward:1,turn:1,navigation:v===b},.25,yard);
  assert.ok(b.heading>a.heading);
  for(const v of [a,b])stepVehicle(v,{brake:true,navigation:v===b},.05,yard);
  assert.ok(b.speed<a.speed);
});

test("Les dégâts latéraux suivent le cap, gênent un seul côté et se réparent au panneau ou à pied",()=>{
  const s=beginWorld(w),v=s.vehicles[0],sides=s.recovery.sides.apc;
  v.heading=Math.PI/2;
  damageVehicle(v,{x:v.x+3,y:v.y},125,s);
  assert.deepEqual(sides,{left:0,right:100});
  const left=vehicle("loader"),right=vehicle("loader");
  stepVehicle(left,{turn:-1,sides},.2,yard);
  stepVehicle(right,{turn:1,sides},.2,yard);
  near(-left.heading,right.heading*.4);
  v.heading=0;
  assert.match(recoveryAction(w,s,"repair"),/gauche/);
  assert.equal(sides.left,100);
  sides.right=35;
  serviceVehicle(w,s);
  assert.equal(maintenanceAction(w,s).part,"right");
  assert.match(serviceVehicle(w,s),/droit/);
  assert.deepEqual(sides,{left:100,right:100});
});

test("Le choc en virage abîme le flanc engagé, sans frais tant que la rotation reste libre",()=>{
  const sides={left:100,right:100},v=vehicle("loader");
  v.speed=4;
  stepVehicle(v,{forward:1,turn:1,sides},1/60,yard);
  assert.deepEqual(sides,{left:100,right:100});
  stepVehicle(v,{forward:1,turn:1,sides},1/60,yard,()=>true);
  assert.equal(v.speed,0);assert.equal(sides.left,100);assert.ok(sides.right<100);
});

test("Treuil de l’APC à l’arrêt, reprise à mi-course et dépannage du chargeur sans réparation complète",()=>{
  let s=beginWorld(w);
  const [cab,,loader]=s.vehicles;
  loader.maintenance.drive=0;loader.maintenance.fuel=12;
  s.recovery.sides.loader.left=24;
  boardOrLeave(w,s);
  assert.match(recoveryAction(w,s,"tow"),/Power Loader/);
  const y=loader.y;
  ticks(s,18,{forward:1,turn:1});
  assert.equal(cab.x,1005);
  assert.ok(loader.y<y);
  s=load(s);assert.equal(s.recovery.tow,"loader");
  ticks(s,120);
  assert.equal(s.recovery.tow,null);
  const v=s.vehicles[2];
  assert.deepEqual(v.maintenance,{drive:35,fuel:35,steering:100});
  assert.deepEqual(s.recovery.sides.loader,{left:35,right:100});
  assert.ok(vehicleFits(v,getZone(w,s.zone),s.vehicles));
  assert.ok(load(s));
});

test("La bobine interrompt la traction avant contact, sans dépanner à distance ni invalider la sauvegarde",()=>{
  const s=beginWorld(w),[cab,,v]=s.vehicles,reel=s.freight.blockers[0];
  place(cab,{x:1018,y:480});place(v,{x:1018,y:490});place(reel,{x:1018,y:484});
  v.maintenance.drive=0;
  place(s.player,cab);boardOrLeave(w,s);
  recoveryAction(w,s,"tow");
  assert.equal(load(s).recovery.tow,"loader");
  ticks(s,210);
  assert.equal(s.recovery.tow,null);
  assert.ok(v.y<490&&vehicleDistance(v,reel.x,reel.y)>=.7);
  assert.equal(v.maintenance.drive,0);
  assert.ok(load(s));
});

test("Approche latérale du Cheyenne avec l’APC déjà proche du flanc, seule la jonction déclenche le dépannage",()=>{
  for(const obstructed of [true,false]){
    const s=beginWorld(w),[v,ship]=s.vehicles;
    place(v,{x:1045,y:484});place(ship,{x:1045,y:474});place(s.player,dropshipRampFoot(ship));
    if(obstructed)place(s.freight.blockers[0],{x:1045,y:480.4});
    v.maintenance.drive=0;
    boardOrLeave(w,s);finish(s);recoveryAction(w,s,"tow");
    assert.equal(s.recovery.tow,"apc");
    ticks(s,120);
    assert.equal(s.recovery.tow,null);
    assert.equal(v.maintenance.drive,obstructed?0:35);
    assert.ok(load(s));
  }
});

test("Le Cheyenne peut tracter l’APC au sol, le treuil interdit le décollage et se décroche à la descente",()=>{
  const s=beginWorld(w),[apc,ship]=s.vehicles;
  place(s.player,ship);boardOrLeave(w,s);finish(s);
  assert.match(recoveryAction(w,s,"tow"),/APC/);
  assert.match(flight(w,s),/treuil/);
  ticks(s,30);assert.ok(apc.x<1005);
  recoveryAction(w,s,"release");
  const x=apc.x;ticks(s,30);assert.equal(apc.x,x);
  recoveryAction(w,s,"tow");boardOrLeave(w,s);finish(s);
  assert.equal(s.recovery.tow,null);assert.ok(load(s));
});

test("Pas de traction avec un chargement ou un blessé à bord de l’engin cible",()=>{
  const s=beginWorld(w);
  const [apc,ship,v]=s.vehicles;
  place(s.player,v);boardOrLeave(w,s);interact(w,s);boardOrLeave(w,s);
  assert.ok(heldCrate(s));
  place(s.player,apc);boardOrLeave(w,s);
  recoveryAction(w,s,"tow");assert.equal(s.recovery.tow,null);
  s.freight.crates[0].state="waiting";s.recovery.patient="carried";
  recoveryAction(w,s,"tow");assert.equal(s.recovery.tow,null);
  boardOrLeave(w,s);place(s.player,ship);boardOrLeave(w,s);
  s.relief={...beginRelief(1),phase:"transit",carrier:"apc"};
  recoveryAction(w,s,"tow");assert.equal(s.recovery.tow,null);
});

test("L’engagement du treuil annule immédiatement le compte à rebours du transfert médical",()=>{
  const s=startCareer(w),[apc]=s.vehicles;
  s.career.stage=4;s.relief=beginRelief(2);s.recovery.patient="safe";
  place(apc,{x:1019,y:445});place(s.player,apc);boardOrLeave(w,s);
  ticks(s,30);
  assert.ok(validRelief(s)&&s.relief.elapsed>0);
  recoveryAction(w,s,"tow");
  assert.equal(s.recovery.tow,"loader");assert.equal(s.relief.elapsed,0);
  assert.ok(validRelief(s));
});

test("Les postes et les flancs suivent la carrière, les pertes et le treuil ne sont pas remobilisés",()=>{
  const s=startCareer(w);
  interact(w,s);interact(w,s);
  recoveryAction(w,s,"mechanic","marine");recoveryAction(w,s,"medic","medic");
  s.squad.members.find(m=>m.id==="medic").hp=0;
  boardOrLeave(w,s);recoveryAction(w,s,"tow");
  s.base.rooms.hangar=2;s.recovery.sides.apc.left=12;
  s.result="lost";s.hp=0;
  const next=advanceCareer(w,s);
  assert.equal(next.recovery.tow,null);
  assert.equal(next.recovery.stations.mechanic,"marine");
  assert.equal(next.recovery.stations.medic,"");
  assert.equal(next.recovery.sides.apc.left,27);
  restoreSides(next,40,next.vehicles[2]);assert.equal(next.recovery.sides.apc.left,27);
  restoreSides(next,90);assert.equal(next.recovery.sides.apc.left,100);
  assert.equal(s.recovery.sides.apc.left,12);
  assert.ok(load(next));
});

test("Repères et dessin restent cohérents à faible échelle, avec et sans mouvement, sans modifier la partie",()=>{
  const s=beginWorld(w),z=getZone(w,s.zone),projection={ox:12,oy:21,scale:2};
  const camera={x:950,y:400,w:150,h:150,scale:12};
  let depth=0,strokes=0;
  const ctx=new Proxy({save(){depth++;},restore(){depth--;},stroke(){strokes++;}},
    {get:(target,key)=>target[key]??(()=>{})});
  for(const [patient,route] of [["waiting","rescue-liv"],["carried","rescue-dock"],["safe",undefined]]){
    s.recovery.patient=patient;
    s.recovery.sides.apc.left=25;
    if(patient==="safe"){boardOrLeave(w,s);recoveryAction(w,s,"tow");}
    const before=encodeWorld(s);
    assert.equal(recoveryPins(s,z,projection)[0]?.point.route,route);
    for(const reduced of [true,false]){
      drawRecovery(ctx,w,s,z,camera,reduced);
      drawRecoveryMap(ctx,w,s,z,projection);
      assert.equal(depth,0);
    }
    assert.equal(encodeWorld(s),before);
  }
  assert.ok(strokes>0);
});
