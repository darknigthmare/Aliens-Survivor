import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,boardOrLeave,encodeWorld,decodeWorld,getZone,interact,stepWorld} from "./world-engine.mjs";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {startCareer,advanceCareer,careerReport,trainMember} from "./world-career.mjs";
import {commandSquad,orderMember,squadSummary,stepSquad,nextDoor} from "./world-squad.mjs";
import {canMobilize,mobilize,roles,bondStatus,personality,specialistActive} from "./world-specialists.mjs";
import {defenseAction} from "./world-defense.mjs";

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const resume=(s,w=world)=>decodeWorld(encodeWorld(s),w);
function march(s,n,input={},hz=60,w=world){
  for(let i=0;i<n;i++)stepWorld(w,s,input,1/hz);
}
function crew(w=world,s=beginWorld(w)){
  for(let i=0;i<3;i++)interact(w,s);
  assert.equal(squadSummary(s).recruited,3);
  assert.equal(canMobilize(w,s),true);
  mobilize(w,s);
  assert.equal(squadSummary(s).recruited,6);
  return s;
}

test("Les renforts restent volontaires et limités aux deux variantes de Hadley",()=>{
  for(const w of [world,hadleyHorde]){
    const s=beginWorld(w);
    assert.deepEqual(s.squad.members.map(m=>m.id),["marine","medic","scout"]);
    assert.equal(s.bonds.scores.length,3);
    const seated=beginWorld(w);
    boardOrLeave(w,seated);
    assert.equal(canMobilize(w,seated),false);
    crew(w,s);
    assert.deepEqual(s.squad.members.map(m=>m.id),roles.map(r=>r.role));
    assert.equal(new Set(s.squad.members.map(m=>personality(m).label)).size,6);
    assert.equal(s.bonds.scores.length,15);
    const before=encodeWorld(s);
    mobilize(w,s);
    assert.equal(encodeWorld(s),before);
    assert.deepEqual(resume(s,w).squad,s.squad);
  }
  for(const w of otherWorlds){
    const s=beginWorld(w),before=encodeWorld(s);
    assert.equal(canMobilize(w,s),false);
    mobilize(w,s);
    assert.equal(encodeWorld(s),before);
  }
  const away=beginWorld(world);
  march(away,200,{x:-1});
  assert.equal(canMobilize(world,away),false);
  const paused=beginWorld(hadleyHorde);
  paused.horde.offers=["damage"];
  assert.equal(canMobilize(hadleyHorde,paused),false);
});

test("Six personnes occupent des positions distinctes en formation et descendent réellement de l’APC",()=>{
  const s=crew();
  for(const formation of ["file","triangle","line"]){
    commandSquad(world,s,formation);
    march(s,100);
    for(const m of s.squad.members){
      assert.ok(dist(m,s.player)<7);
      assert.ok(s.squad.members.every(other=>other===m||dist(other,m)>.85),formation);
    }
  }
  commandSquad(world,s,"triangle");
  march(s,100);
  boardOrLeave(world,s);
  march(s,80);
  assert.equal(squadSummary(s).aboard,6);
  const copy=resume(s);
  boardOrLeave(world,copy);
  assert.equal(squadSummary(copy).aboard,0);
  assert.ok(copy.squad.members.every(m=>dist(m,copy.player)<2.5));
  orderMember(world,copy,"engineer","hold");
  const paz=copy.squad.members[3],pos={...paz};
  march(copy,180,{x:1});
  assert.equal(dist(paz,pos),0);
  assert.ok(copy.squad.members.slice(4).every(m=>dist(m,copy.player)<7));
});

test("Paz restaure la jauge prioritaire à portée et sans ravitailler le véhicule",()=>{
  const s=crew(),v=s.vehicles[0],paz=s.squad.members[3];
  commandSquad(world,s,"hold");
  Object.assign(v.maintenance,{fuel:22,drive:30,steering:10});
  assert.ok(specialistActive(s,"engineer"));
  march(s,1);
  assert.deepEqual(v.maintenance,{fuel:22,drive:30,steering:20});
  assert.equal(paz.aid,12);
  const restored=resume(s);
  march(restored,10);
  assert.equal(restored.vehicles[0].maintenance.steering,20);
  paz.aid=0;
  Object.assign(paz,{x:v.x+25,y:v.y});
  march(s,1);
  assert.equal(v.maintenance.steering,20);
  assert.equal(specialistActive(s,"engineer"),false);
});

test("Le carburant réellement consommé diminue seulement avec Vale à bord",()=>{
  const drive=(hasPilot)=>{
    const s=crew();
    if(!hasPilot)orderMember(world,s,"pilot","hold");
    boardOrLeave(world,s);
    const v=s.vehicles[s.seat];
    march(s,60,{forward:1});
    const cost=100-v.maintenance.fuel;
    assert.ok(cost>0);
    assert.equal(s.squad.members[5].aboard,hasPilot);
    return cost;
  };
  assert.ok(Math.abs(drive(true)-drive(false)*.8)<1e-8);
  const empty=crew();
  boardOrLeave(world,empty);
  empty.vehicles[0].maintenance.fuel=.00001;
  march(empty,5,{forward:1});
  assert.equal(empty.vehicles[0].maintenance.fuel,0);
});

test("Les liens se forment en vue aux deux fréquences et persistent à la reprise",()=>{
  for(const hz of [30,60]){
    const s=beginWorld(world);
    interact(world,s);interact(world,s);
    commandSquad(world,s,"hold");
    const [a,b]=s.squad.members;
    march(s,10*hz,{},hz);
    assert.deepEqual(bondStatus(s,a),{partner:b,level:"Confiance",score:20,active:true});
    const copy=resume(s);
    march(copy,20*hz,{},hz);
    const [x,y]=copy.squad.members;
    assert.deepEqual(bondStatus(copy,y),{partner:x,level:"Binôme",score:60,active:true});
    assert.equal(bondStatus(copy,x).partner,y);
    const number=copy.bonds.scores[0];
    y.x+=12;
    march(copy,hz,{},hz);
    assert.equal(bondStatus(copy,x).active,false);
    assert.equal(copy.bonds.scores[0],number);
    y.x-=12;
    assert.equal(bondStatus(copy,x).active,true);
    const z=getZone(world,s.zone),wall={...z,walls:[[1000,443,.04,10]]};
    for(let i=0;i<hz;i++)stepSquad({...world,zones:[wall]},s,1/hz);
    assert.equal(bondStatus(s,a).score,20);
  }
});

test("L’entraide renforce la bonne paire et Orin secourt son partenaire en priorité",()=>{
  const s=crew(),[a,b,c,,orin]=s.squad.members;
  commandSquad(world,s,"hold");
  b.aid=18;
  // Deux blessés, le plus distant est le partenaire historique d’Orin.
  s.bonds.scores[6]=52;
  a.hp=c.hp=0;
  march(s,1);
  assert.equal(a.hp,25);
  assert.equal(c.hp,0);
  assert.equal(orin.aid,36);
  assert.equal(bondStatus(s,a).partner,orin);
  assert.equal(bondStatus(s,a).score,60);
  assert.equal(bondStatus(s,a).level,"Binôme");
  assert.deepEqual(resume(s).bonds,s.bonds);
  march(s,30);
  assert.equal(c.hp,0);
});

test("La confiance protège au contact et le binôme réduit le délai entre deux ripostes",()=>{
  for(const score of [0,20,60]){
    const s=crew(),[a,b]=s.squad.members;
    commandSquad(world,s,"hold");
    b.aid=18;
    s.bonds.scores[0]=score;
    s.enemies.push({x:a.x+.3,y:a.y,zone:a.zone,kind:"warrior",hp:100});
    stepSquad(world,s,1/60);
    assert.equal(a.hp,score?91:90);
    assert.equal(a.cooldown,score===60?.86*.9:.86);
  }
});

test("Les réactions privilégient les menaces du joueur, les huggers et les blessés les plus fragiles",()=>{
  const s=crew(),[marine,medic,scout,paz,orin,pilot]=s.squad.members;
  commandSquad(world,s,"hold");
  for(const m of [medic,paz,orin,pilot])m.cooldown=.5;
  const near={zone:s.zone,x:marine.x-3,y:marine.y,hp:30,kind:"warrior"};
  const threat={zone:s.zone,x:s.player.x+1.5,y:s.player.y,hp:30,kind:"warrior"};
  const fast={zone:s.zone,x:scout.x+3,y:scout.y,hp:10,kind:"hugger"};
  s.enemies.push(near,threat,fast);
  marine.hp=90;scout.hp=30;
  stepSquad(world,s,.01);
  assert.equal(threat.hp,22);
  assert.equal(near.hp,30);
  assert.equal(fast.hp,4);
  assert.equal(scout.hp,38);
  assert.equal(s.bonds.scores[2],8);
});

test("En campagne, l’équipe, ses pertes et les scores de liens passent à la prochaine sortie sans dupliquer l’XP",()=>{
  const s=crew(world,startCareer(world));
  assert.equal(Object.keys(s.career.roster).length,6);
  assert.deepEqual(resume(s).career,s.career);
  commandSquad(world,s,"hold");
  march(s,610);
  const links=[...s.bonds.scores];
  assert.ok(links.some(score=>score>=20));
  // Fixture de bilan. L’itinéraire depuis la plateforme est vérifié séparément.
  Object.assign(s.civilians[0],{x:1021,y:434,state:"evacuated",heading:0});
  const {x,y}=world.extraction;
  Object.assign(s.player,{x,y});
  for(const [i,m] of s.squad.members.entries())Object.assign(m,{x:x+i+1,y,moving:false,via:null});
  s.squad.members[4].hp=0;
  interact(world,s);
  assert.equal(s.result,"complete");
  const terminal=resume(s);
  assert.equal(careerReport(world,terminal).log.home,5);
  const next=advanceCareer(world,terminal);
  assert.equal(next.career.roster.synthetic.lost,true);
  assert.equal(next.squad.members.length,6);
  assert.deepEqual(next.bonds.scores,links);
  assert.notEqual(next.bonds.scores,terminal.bonds.scores);
  assert.equal(squadSummary(next).recruited,0);
  mobilize(world,next);
  assert.equal(squadSummary(next).recruited,2);
  assert.equal(next.squad.members[4].recruited,false);
  assert.equal(specialistActive(next,"synthetic"),false);
  assert.ok(trainMember(next,"engineer","veteran"));
  assert.ok(trainMember(next,"pilot","veteran"));
  const v=next.vehicles[0];
  v.maintenance.drive=10;
  march(next,1);
  assert.equal(v.maintenance.drive,26);
  assert.ok(resume(next));
  assert.equal(next.career.roster.engineer.xp,70);
});

test("Une porte condamnée suspend la traversée. Une affectation enregistrée reprend après ouverture",()=>{
  const s=crew();
  const surface=getZone(world,s.zone),door=surface.portals[0];
  Object.assign(s.player,{x:door.x,y:door.y});
  interact(world,s);
  assert.equal(s.zone,door.to);
  const [m,second]=s.squad.members;
  orderMember(world,s,m.id,"move",{zone:s.zone,x:18,y:5});
  assert.ok(m.task);
  defenseAction(world,s,"seal");
  assert.equal(nextDoor(world,s,m),null);
  orderMember(world,s,second.id,"move",{zone:s.zone,x:18,y:5});
  assert.equal(second.task,undefined);
  const copy=resume(s);
  assert.deepEqual(copy.squad.members[0].task,m.task);
  defenseAction(world,copy,"open");
  assert.equal(nextDoor(world,copy,copy.squad.members[0]).to,door.to);
});

test("Les sauvegardes du trio sont migrées, les liens, l’effectif et les temps de secours falsifiés sont refusés",()=>{
  const old=beginWorld(world);
  for(const key of ["commandVersion","bonds","pack","defense"])delete old[key];
  const migrated=resume(old);
  assert.deepEqual(migrated.bonds.scores,[0,0,0]);
  assert.equal(migrated.squad.members.length,3);
  const s=crew();
  for(const corrupt of [
    t=>delete t.bonds,t=>t.bonds.elapsed=-1,t=>t.bonds.elapsed=1,t=>t.bonds.scores[0]=101,
    t=>t.bonds.scores[0]=9.5,t=>t.bonds.scores.pop(),t=>t.squad.members.pop(),
    t=>t.squad.members[4].aid=37,t=>t.squad.members[3].hp=200,t=>t.squad.members[5].role="scout",
    t=>t.squad.members.reverse()
  ]){
    const changed=structuredClone(s);
    corrupt(changed);
    assert.equal(resume(changed),null,String(corrupt));
  }
  const bad=beginWorld(otherWorlds[0]);
  bad.bonds=structuredClone(s.bonds);
  assert.equal(resume(bad,otherWorlds[0]),null);
});
