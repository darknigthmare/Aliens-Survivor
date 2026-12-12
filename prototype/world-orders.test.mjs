import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,blocked,boardOrLeave,clearSight,decodeWorld,encodeWorld,getZone,interact,stepWorld} from "./world-engine.mjs";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {commandSquad,memberLost,memberOrder,nearbySquad,orderMember,squadSummary,stepSquad} from "./world-squad.mjs";
import {startCareer} from "./world-career.mjs";
import {freightBlocked} from "./world-freight.mjs";

const surface=getZone(world,world.start.zone), door=surface.portals[0];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const reload=s=>decodeWorld(encodeWorld(s),world);
function team(s=beginWorld(world)){
  for(let i=0;i<3;i++)commandSquad(world,s,"recruit");
  return s;
}
function advance(s,frames,hz=60){
  for(let i=0;i<frames;i++)stepWorld(world,s,{},1/hz);
}
// Contacts et dossiers synthétiques pour isoler les effets de chaque rôle.
function contact(s,m,range,hp=100){
  const enemy={x:m.x-range,y:m.y,zone:m.zone??s.zone,hp,kind:"warrior"};
  s.enemies.push(enemy);
  return enemy;
}

test("Un membre tient, un autre couvre, le troisième rejoint son poste sans perdre l’ordre à la reprise",()=>{
  const s=team(),[a,b,c]=s.squad.members;
  const before={...a}, destination={x:1015,y:450};
  orderMember(world,s,a.id,"hold");
  orderMember(world,s,b.id,"cover");
  orderMember(world,s,c.id,"move",destination);
  destination.x=1500;
  commandSquad(world,s,"file");
  commandSquad(world,s,"retreat");
  assert.deepEqual(s.squad.members.map(m=>memberOrder(s,m)),["hold","cover","move"]);
  advance(s,60);
  const resumed=reload(s);
  assert.deepEqual(resumed.squad,s.squad);
  advance(s,120);advance(resumed,120);
  assert.deepEqual(resumed.squad,s.squad);
  assert.equal(dist(a,before),0);
  assert.ok(b.x>s.player.x);
  assert.ok(dist(c,{x:1015,y:450})<.11&&!c.moving);
  orderMember(world,s,a.id,"group");
  assert.equal(memberOrder(s,a),"retreat");
  commandSquad(world,s,"rally");
  assert.ok(s.squad.members.every(m=>!m.task&&memberOrder(s,m)==="follow"));
  advance(s,180);
  assert.ok(s.squad.members.every(m=>dist(m,s.player)<4));
});

test("Une garde tient le seuil même après changement de secteur, puis rallie par la porte malgré l’ordre collectif de tenir",()=>{
  const s=team(),[a]=s.squad.members;
  commandSquad(world,s,"hold");
  orderMember(world,s,a.id,"guard");
  assert.deepEqual(a.task,{order:"guard",zone:surface.id,x:door.x,y:door.y});
  advance(s,630);
  assert.ok(Math.abs(dist(a,door)-1.3)<.1);
  Object.assign(s.player,{x:door.x,y:door.y});
  interact(world,s);
  assert.equal(s.zone,door.to);
  advance(s,60);
  assert.equal(a.zone,surface.id);
  orderMember(world,s,a.id,"rally");
  advance(s,60);
  assert.equal(a.zone,s.zone);
  assert.equal(memberOrder(s,a),"hold");
  assert.equal(a.task,undefined);
  orderMember(world,s,a.id,"move",{zone:surface.id,x:door.x-4,y:door.y});
  advance(s,120);
  assert.equal(a.zone,surface.id);
  assert.ok(dist(a,a.task)<.11);
  assert.ok(reload(s));
});

test("Chaque accès extérieur de Hadley peut être gardé depuis l’aire de départ, au pas et sans traverser murs ou bobines",()=>{
  // Simulation ciblée des déplacements. Les ennemis et le joueur restent immobiles.
  for(const entry of surface.portals){
    const s=beginWorld(world);
    commandSquad(world,s,"recruit");
    const m=s.squad.members[0];
    orderMember(world,s,m.id,"guard",entry);
    assert.equal(m.task.x,entry.x);
    assert.equal(m.task.y,entry.y);
    for(let i=0;i<10500;i++){
      const before={x:m.x,y:m.y};
      stepSquad(world,s,.05);
      assert.ok(dist(m,before)<=.41);
      assert.ok(clearSight(surface,before,m));
      assert.ok(!blocked(surface,m.x,m.y,.34)&&!freightBlocked(s,surface,m.x,m.y,.34));
      if(!m.moving&&dist(m,entry)<1.5)break;
    }
    assert.ok(Math.abs(dist(m,entry)-1.3)<.11,entry.label);
    assert.equal(m.zone,surface.id);
  }
});

test("Trois équipiers à la même porte occupent des postes distincts et réagissent aux intrus au seuil",()=>{
  const s=team();
  for(const m of s.squad.members)orderMember(world,s,m.id,"guard",door);
  advance(s,360,30);
  for(const m of s.squad.members){
    assert.ok(dist(m,door)<1.5);
    assert.ok(s.squad.members.every(other=>other===m||dist(m,other)>1.2));
  }
  const [m,b,c]=s.squad.members;
  b.cooldown=c.cooldown=.5;
  const flank=contact(s,m,1.2),intruder=contact(s,door,.3);
  stepSquad(world,s,.01);
  assert.ok(intruder.hp<100&&flank.hp===100);
});

test("Les équipiers détachés n’embarquent pas, un ordre de ralliement les ramène au véhicule",()=>{
  const s=team(),[a,b,c]=s.squad.members;
  orderMember(world,s,a.id,"hold");
  orderMember(world,s,b.id,"move",{x:1015,y:451});
  boardOrLeave(world,s);
  assert.ok(!a.aboard&&!b.aboard&&c.aboard);
  orderMember(world,s,c.id,"guard",door);
  assert.ok(!c.task);
  orderMember(world,s,a.id,"rally");
  advance(s,1);
  assert.ok(a.aboard&&!a.task);
  commandSquad(world,s,"rally");
  advance(s,2);
  assert.equal(squadSummary(s).aboard,3);
  assert.ok(reload(s));
});

test("Une demande invalide conserve le poste, une sauvegarde falsifiée ou une affectation en attente de niveau est refusée",()=>{
  const s=team(),[a]=s.squad.members;
  orderMember(world,s,a.id,"cover");
  const task=a.task;
  for(const point of [undefined,{x:NaN,y:1},{x:0,y:0},{x:1200,y:550},
    {zone:"traffic",x:10,y:15},s.freight.blockers[0]]){
    orderMember(world,s,a.id,"move",point);
    assert.equal(a.task,task);
  }
  orderMember(world,s,a.id,"guard",s.player);
  assert.equal(a.task,task);
  for(const invalid of [null,{},[],{order:"rally",hp:80},{order:"fly"},{order:"group"},
    {order:"guard",zone:surface.id,x:door.x+.1,y:door.y},{order:"move",zone:surface.id,x:1200,y:550},
    {order:"move",zone:"traffic",x:10,y:10},{order:"move",zone:surface.id,x:1000,y:451,underway:true}]){
    const bad=structuredClone(s);
    bad.squad.members[0].task=invalid;
    assert.equal(reload(bad),null,JSON.stringify(invalid));
  }
  const unclaimed=beginWorld(world);
  unclaimed.squad.members[0].task=task;
  assert.equal(reload(unclaimed),null);
  const paused=beginWorld(hadleyHorde);
  commandSquad(hadleyHorde,paused,"recruit");
  paused.horde.offers=["damage"];
  orderMember(hadleyHorde,paused,"marine","cover");
  assert.equal(paused.squad.members[0].task,undefined);
});

test("En carrière, les blessés partent avec 60 % des PV et perdent en mobilité et en efficacité",()=>{
  const s=startCareer(world),[a,b,c]=s.squad.members;
  for(const r of Object.values(s.career.roster))r.injured=true;
  assert.deepEqual(s.squad.members.map(m=>m.hp),[100,75,80]);
  team(s);
  assert.deepEqual([a.hp,b.hp,c.hp],[60,45,48]);
  assert.ok(reload(s));
  orderMember(world,s,a.id,"move",{x:1018,y:a.y});
  s.player.x+=10;
  const start={...a};
  stepSquad(world,s,.05);
  assert.ok(Math.abs(dist(start,a)-.3)<1e-8);
  b.cooldown=c.cooldown=.5;
  const enemy=contact(s,a,3);
  stepSquad(world,s,.05);
  assert.equal(enemy.hp,94);
});

test("Spécialités de carrière, cadence du Marine, soins, portée et protection personnelle",()=>{
  for(const specialty of ["","veteran","survivor"]){
    const s=team(startCareer(world)),[a,b,c]=s.squad.members;
    for(const r of Object.values(s.career.roster))Object.assign(r,{xp:60,specialty});
    commandSquad(world,s,"hold");
    s.hp=60;
    const target=contact(s,a,.2);
    stepSquad(world,s,.01);
    assert.equal(a.hp,specialty==="survivor"?92:90);
    assert.equal(a.cooldown,.86*(specialty==="veteran"?.75:1));
    assert.equal(s.hp,specialty==="veteran"?72:68);
    target.hp=0;
    c.cooldown=0;
    const distant=contact(s,c,26);
    stepSquad(world,s,.01);
    assert.equal(distant.hp,specialty==="veteran"?94:100);
  }
});

test("Un équipier perdu ne peut être recruté, soigné, commandé, embarqué ou comptabilisé",()=>{
  const s=startCareer(world),[a,b,c]=s.squad.members;
  for(const r of Object.values(s.career.roster))r.lost=true;
  s.career.sorties=1;
  s.career.history.push({stage:0,won:false,home:0,lost:3,rescued:0});
  assert.ok(reload(s));
  assert.equal(nearbySquad(world,s),null);
  team(s);
  assert.ok(s.squad.members.every(m=>memberLost(s,m)&&!m.recruited));
  // Même un état corrompu en mémoire ne doit donner aucun avantage.
  a.recruited=b.recruited=c.recruited=true;
  assert.equal(reload(s),null);
  const target=contact(s,a,.1);
  s.hp=20;
  orderMember(world,s,a.id,"cover");
  stepSquad(world,s,.01);
  assert.ok(!a.task&&target.hp===100&&s.hp===20);
  boardOrLeave(world,s);
  assert.ok(s.squad.members.every(m=>!m.aboard));
  assert.equal(squadSummary(s).recruited,0);
});

test("Une bobine déposée après l’ordre laisse la consigne en attente, puis le poste est rejoint",()=>{
  const s=team(),m=s.squad.members[0],reel=s.freight.blockers[0];
  const target={x:1001,y:455};
  orderMember(world,s,m.id,"move",target);
  const old={...reel};
  Object.assign(reel,target);
  for(let i=0;i<180;i++)stepSquad(world,s,1/60);
  assert.ok(dist(m,target)>1&&dist(m,target)<1.5);
  assert.equal(m.task.order,"move");
  Object.assign(reel,old);
  for(let i=0;i<60;i++)stepSquad(world,s,1/60);
  assert.ok(dist(m,target)<.11);
  Object.assign(m,{x:reel.x,y:reel.y});
  assert.equal(reload(s),null);
});
