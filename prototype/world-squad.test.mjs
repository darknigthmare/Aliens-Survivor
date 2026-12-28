import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,blocked,boardOrLeave,clearSight,decodeWorld,encodeWorld,flight,getZone,
  interact,nearbyAction,stepWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {vehicleDistance} from "./world-vehicles.mjs";
import {commandSquad,nearbySquad,squadSummary,stepSquad} from "./world-squad.mjs";

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const run=(world,s,n,input={},hz=60)=>{for(let i=0;i<n;i++)stepWorld(world,s,input,1/hz);};
const reload=(world,s)=>decodeWorld(encodeWorld(s),world);
function recruit(world=hadley,count=3){
  const s=beginWorld(world);
  for(let i=0;i<count;i++){
    assert.equal(nearbyAction(world,s)?.type,"recruit");
    interact(world,s);
    assert.equal(squadSummary(s).recruited,i+1);
  }
  return s;
}
function finishTransfer(world,s){
  for(let n=0;n<1200&&s.dropshipTransfer;n++)stepWorld(world,s,{},1/60);
  assert.equal(s.dropshipTransfer,undefined);
}
function partition(s,walls){
  return {...hadley,zones:hadley.zones.map(z=>z.id===s.zone?{...z,walls}:z)};
}

test("Les équipiers restent facultatifs et accessibles sur les quatre aires de départ",()=>{
  for(const w of [hadley,hadleyHorde,...otherWorlds]){
    const s=beginWorld(w);
    if(!["hadley","hadley-horde","fury161","planet4"].includes(w.id)){
      assert.equal(s.squad,undefined);
      continue;
    }
    const before=structuredClone(s.squad);
    run(w,s,30);
    assert.deepEqual(s.squad,before);
    for(const m of s.squad.members){
      assert.ok(dist(m,s.player)<=2.8);
      assert.ok(s.vehicles.every(v=>vehicleDistance(v,m.x,m.y)>.34));
    }
    const joined=recruit(w);
    assert.deepEqual(joined.squad.members.map(m=>m.role),["marine","medic","scout"]);
    assert.equal(nearbySquad(w,joined),null);
    assert.deepEqual(reload(w,joined).squad,joined.squad);
  }
  assert.equal(beginWorld({...hadleyHorde,vehicles:[]}).squad,undefined);
});

test("Recrutement à portée et en vue, secours prioritaire, aucune action depuis un siège",()=>{
  const s=beginWorld(hadley);
  const [m,medic]=s.squad.members;
  s.player.x+=10;
  commandSquad(hadley,s,"recruit");
  assert.equal(m.recruited,false);
  s.player.x-=10;
  const w=partition(s,[[1000,446,.05,4]]);
  assert.notEqual(nearbySquad(w,s)?.member,m);
  interact(hadley,s);
  m.hp=0;
  Object.assign(s.player,{x:medic.x,y:medic.y});
  assert.equal(nearbySquad(hadley,s).type,"rescue");
  assert.equal(nearbySquad(w,s).type,"recruit");
  interact(hadley,s);
  assert.equal(m.hp,40);
  assert.equal(medic.recruited,false);
  Object.assign(s.player,{x:hadley.start.x,y:hadley.start.y});
  boardOrLeave(hadley,s);
  assert.equal(nearbySquad(hadley,s),null);
  commandSquad(hadley,s,"recruit");
  assert.equal(medic.recruited,false);
});

test("Formations, couverture, maintien et repli aux deux cadences de simulation",()=>{
  for(const hz of [30,60]){
    const s=recruit(), squad=s.squad, [a,b,c]=squad.members;
    commandSquad(hadley,s,"line");
    run(hadley,s,hz,{},hz);
    assert.ok(Math.abs(a.x-b.x)<.2&&dist(b,c)>2.8);
    commandSquad(hadley,s,"file");
    run(hadley,s,hz,{},hz);
    assert.ok(a.x>b.x&&b.x>c.x&&Math.abs(a.y-b.y)<.2);
    commandSquad(hadley,s,"triangle");
    commandSquad(hadley,s,"cover");
    run(hadley,s,hz*2,{},hz);
    assert.ok(a.x>s.player.x&&b.x>a.x&&dist(b,c)>2.8);
    commandSquad(hadley,s,"hold");
    const fixed=structuredClone(squad.members);
    run(hadley,s,hz*2,{x:-1,sprint:true},hz);
    assert.deepEqual(squad.members,fixed);
    commandSquad(hadley,s,"retreat");
    run(hadley,s,hz*3,{},hz);
    assert.ok(squad.members.every(m=>dist(m,s.player)<1.5));
  }
});

test("Détour au pas, sauvegarde dans le virage puis passage en file dans un couloir",()=>{
  const s=recruit(hadley,1),m=s.squad.members[0];
  const w=partition(s,[[1014,443,.08,8]]),z=w.zones[0];
  s.player.x+=20;
  let restored;
  for(let i=0;i<270;i++){
    const from={x:m.x,y:m.y};
    stepSquad(w,s,1/60);
    assert.ok(clearSight(z,from,m)&&dist(m,from)<=9/60);
    assert.equal(blocked(z,m.x,m.y,.34),false);
    if(restored)stepSquad(w,restored,1/60);
    else if(m.via)restored=reload(w,s);
  }
  assert.ok(m.x>1020);
  assert.deepEqual(restored.squad,s.squad);
  const team=recruit();
  const corridor=partition(team,[[980,444,40,2],[980,448,40,2]]);
  team.squad.members.forEach((v,i)=>Object.assign(v,{x:997-i,y:447}));
  commandSquad(corridor,team,"line");
  for(let i=0;i<80;i++)stepSquad(corridor,team,1/60);
  const [a,b,c]=team.squad.members;
  assert.ok(a.x>b.x&&b.x>c.x&&team.squad.members.every(v=>v.y===447));
});

test("Les retardataires rejoignent la porte à pied et attendent une autorisation de passage",()=>{
  const s=recruit(),entry=getZone(hadley,s.zone),door=entry.portals[0];
  Object.assign(s.player,{x:door.x,y:door.y});
  commandSquad(hadley,s,"hold");
  interact(hadley,s);
  assert.equal(s.zone,door.to);
  run(hadley,s,15);
  assert.ok(s.squad.members.every(m=>m.zone===entry.id));
  const locked={...hadley,zones:[{...entry,portals:[{...door,requires:0}]},...hadley.zones.filter(z=>z!==entry)]};
  commandSquad(hadley,s,"follow");
  run(locked,s,600);
  assert.ok(s.squad.members.every(m=>m.zone===entry.id));
  for(let i=0;i<650;i++){
    const before=structuredClone(s.squad.members);
    stepWorld(hadley,s,{},1/60);
    s.squad.members.forEach((m,j)=>{
      const prev=before[j];
      if(prev.zone!==m.zone){
        assert.ok(dist(prev,door)<=1);
        assert.equal(m.x,door.exitX);assert.equal(m.y,door.exitY);
      }else assert.ok(dist(prev,m)<=9/60);
    });
  }
  assert.ok(s.squad.members.every(m=>m.zone===s.zone));
  assert.deepEqual(reload(hadley,s).squad,s.squad);
});

test("Le médecin soigne en vue avec un délai, le joueur en premier, sans relever un blessé à terre",()=>{
  const s=recruit(),[marine,medic,scout]=s.squad.members;
  commandSquad(hadley,s,"hold");
  s.hp=75;marine.hp=70;scout.hp=0;
  run(hadley,s,1);
  assert.equal(s.hp,83);assert.equal(marine.hp,70);
  assert.equal(medic.aid,18);
  run(hadley,s,1079);
  assert.equal(s.hp,83);
  s.hp=100;
  run(hadley,s,2);
  assert.equal(marine.hp,78);assert.equal(scout.hp,0);
  const wall=partition(s,[[1000,445,.05,7]]);
  medic.aid=0;
  stepSquad(wall,s,1/60);
  assert.equal(marine.hp,78);
});

test("Les alliés voient les contacts statiques et ceux de la horde, sans doubler les éliminations ni les coffres",()=>{
  const s=recruit(hadleyHorde);
  commandSquad(hadleyHorde,s,"hold");
  const m=s.squad.members[0],h=s.horde;
  const staticEnemy=s.enemies[0];
  Object.assign(staticEnemy,{x:m.x-3,y:m.y,zone:s.zone,hp:3});
  const elite={id:h.nextId++,x:m.x-4,y:m.y,zone:s.zone,kind:"elite",elite:true,hp:2,moving:false,heading:0};
  h.enemies.push(elite);
  const wall=partition(s,[[998,440,.04,20]]);
  stepSquad(wall,s,1/60);
  assert.equal(s.kills,0);
  commandSquad(hadleyHorde,s,"retreat");
  stepSquad(hadleyHorde,s,1/60);
  assert.equal(s.kills,0);
  commandSquad(hadleyHorde,s,"cover");
  run(hadleyHorde,s,1);
  assert.equal(s.kills,2);
  assert.equal(staticEnemy.hp,0);assert.equal(h.enemies.length,0);
  assert.equal(h.kills,2);assert.equal(h.rewards.chests.length,1);
  assert.ok(h.offers.length);
  const before=structuredClone(s.squad);
  commandSquad(hadleyHorde,s,"hold");
  run(hadleyHorde,s,10);
  assert.deepEqual(s.squad,before);
});

test("À terre après un contact, le compagnon doit être secouru avant de reprendre la marche",()=>{
  const s=recruit(hadley,1),m=s.squad.members[0];
  m.hp=1;
  Object.assign(s.enemies[0],{x:m.x,y:m.y,zone:m.zone,hp:20});
  stepSquad(hadley,s,1/60);
  assert.equal(m.hp,0);assert.equal(squadSummary(s).down,1);
  assert.equal(m.moving,false);
  interact(hadley,s);
  assert.equal(m.hp,40);assert.equal(m.hurt,2);
  stepSquad(hadley,s,1/60);
  assert.ok(m.moving);
});

test("APC et Cheyenne transportent uniquement les équipiers disponibles, y compris après reprise",()=>{
  for(const w of [hadley,otherWorlds.find(site=>site.id==="planet4")]){
    const s=recruit(w),v=s.vehicles[0],m=s.squad.members[0];
    commandSquad(w,s,"hold");
    boardOrLeave(w,s);
    finishTransfer(w,s);
    assert.equal(s.seat,0);assert.equal(squadSummary(s).aboard,0);
    boardOrLeave(w,s);
    finishTransfer(w,s);
    commandSquad(w,s,"follow");
    m.hp=0;
    boardOrLeave(w,s);
    finishTransfer(w,s);
    assert.equal(squadSummary(s).aboard,2);
    if(v.kind==="dropship"){
      flight(w,s);
      assert.equal(v.airborne,true);
      boardOrLeave(w,s);
      assert.equal(s.seat,0);
    }
    run(w,s,30,{forward:1});
    for(const ally of s.squad.members.slice(1))assert.equal(dist(v,ally),0);
    const copy=reload(w,s);
    assert.deepEqual(copy.squad,s.squad);
    run(w,copy,80,{brake:true});
    if(v.kind==="dropship")flight(w,copy);
    boardOrLeave(w,copy);
    finishTransfer(w,copy);
    assert.equal(copy.seat,-1);
    assert.equal(squadSummary(copy).aboard,0);
    for(const ally of copy.squad.members.slice(1)){
      assert.ok(dist(copy.player,ally)<1.3);
      assert.ok(!blocked(getZone(w,ally.zone),ally.x,ally.y,.34));
    }
  }
});

test("Un membre séparé par une paroi reste dehors, un retardataire peut monter au retour",()=>{
  const s=recruit(hadley,1),m=s.squad.members[0];
  const w=partition(s,[[1000,435,.05,30]]);
  boardOrLeave(w,s);
  assert.equal(s.seat,0);
  assert.equal(m.aboard,false);
  run(w,s,20);
  assert.ok(m.x<1000&&!m.aboard);
  run(hadley,s,1);
  assert.ok(m.aboard);
});

test("Le chargeur monoplace garde les alliés distincts à l’arrière pendant le transport",()=>{
  const s=recruit(),v=s.vehicles.find(v=>v.kind==="loader");
  Object.assign(s.player,{x:v.x,y:v.y+1.55});
  boardOrLeave(hadley,s);
  interact(hadley,s);
  run(hadley,s,250,{forward:1});
  run(hadley,s,40,{brake:true});
  assert.equal(squadSummary(s).aboard,0);
  for(const m of s.squad.members){
    assert.ok(v.x>m.x&&vehicleDistance(v,m.x,m.y)>1);
    assert.ok(s.squad.members.every(other=>m===other||dist(m,other)>1));
  }
  assert.deepEqual(reload(hadley,s).squad,s.squad);
});

test("Évacuation partielle à pied, la mission se termine même si un membre est resté loin ou à terre",()=>{
  const s=recruit(),[marine,medic,scout]=s.squad.members;
  s.checked=hadley.objectives.map((_,i)=>i);
  s.operations={phase:"complete",elapsed:hadley.operations.duration};
  const {x,y}=hadley.extraction;
  Object.assign(s.player,{x,y});
  Object.assign(marine,{x:x+2,y});
  Object.assign(medic,{x:x+1,y,hp:0});
  Object.assign(scout,{x:x+10,y});
  assert.equal(squadSummary(s).evacuated,0);
  interact(hadley,s);
  assert.equal(s.result,"complete");
  const expected={recruited:3,aboard:0,down:1,evacuated:1};
  assert.deepEqual(squadSummary(s),expected);
  assert.deepEqual(squadSummary(reload(hadley,s)),expected);
  assert.equal(squadSummary(s,partition(s,[[x+1,y-2,.01,4]])).evacuated,0);
  assert.equal(commandSquad(hadley,s,"rescue"),"");
});

test("Les parties antérieures reçoivent des volontaires inactifs, les escouades altérées sont refusées",()=>{
  for(const world of [hadley,hadleyHorde,otherWorlds[0]]){
    const legacy=beginWorld(world);
    delete legacy.soloVersion;delete legacy.squad;
    if(legacy.freight){delete legacy.freight;legacy.vehicles.pop();}
    const migrated=reload(world,legacy);
    assert.deepEqual(migrated.squad,beginWorld(world).squad);
    const s=recruit(world);
    for(const alter of [
      q=>q.members.pop(),q=>q.members.push(q.members[0]),q=>q.members[0].role="scout",
      q=>q.order=["hold"],q=>q.formation="cross",q=>q.members[1].zone="none",
      q=>q.members[0].x=-1,q=>q.members[1].aid=19,q=>q.members[0].aboard=true,
      q=>q.members[1].via={x:-3,y:7},q=>q.members[1].shotAt=Infinity,
      q=>q.members[2].hp=90,q=>q.members[0].maxHp=500,q=>q.members[0].cooldown=-.01
    ]){
      const corrupt=structuredClone(s);
      alter(corrupt.squad);
      assert.equal(reload(world,corrupt),null,String(alter));
    }
    delete s.squad;
    assert.equal(reload(world,s),null);
  }
  const station=otherWorlds.find(w=>w.id==="nostromo"),unsupported=beginWorld(station);
  unsupported.squad=recruit().squad;
  assert.equal(reload(station,unsupported),null);
});
