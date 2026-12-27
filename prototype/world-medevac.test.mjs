import test from "node:test";
import assert from "node:assert/strict";
import {hadley as w} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {beginWorld,interact,boardOrLeave,stepWorld,flight,encodeWorld,decodeWorld,nearbyAction} from "./world-engine.mjs";
import {vehicleDistance} from "./world-vehicles.mjs";
import {stretcherAction,stretcherStatus,stretcherGoal,SACHA,AID_POST} from "./world-stretcher.mjs";
import {mobilize} from "./world-specialists.mjs";
import {newMedevac,medevacAction,medevacStatus,nearbyMedevac} from "./world-medevac.mjs";
import {drawMedevac} from "./world-medevac-art.mjs";
import {runMedevac} from "../scripts/pilot_medevac_v141.mjs";

const reload=(s,world=w)=>decodeWorld(encodeWorld(s),world);
const tick=(s,frames=1,input={},world=w)=>{for(let i=0;i<frames;i++)stepWorld(world,s,input,1/60);};
function recruit(world=w){
  const s=beginWorld(world);
  for(let i=0;i<3;i++)interact(world,s);
  mobilize(world,s);
  return s;
}

test("Trajet APC au départ de la plateforme en libre et en Horde, avec et sans escouade",()=>{
  for(const world of [w,hadleyHorde])for(const hz of [30,60]){
    const team=recruit(world),solo=beginWorld(world);
    const a=runMedevac(world,team,hz),b=runMedevac(world,solo,hz);
    assert.ok(a.care>a.initial&&a.care>b.care&&b.care>0);
    assert.ok(team.time<solo.time);
    for(const s of [team,solo]){
      assert.equal(s.seat,-1);
      const copy=reload(s,world);
      assert.equal(copy.stretcher.done,true);
      assert.equal(copy.stretcher.care,s.stretcher.care);
      assert.equal(copy.medevac.carrier,"");
      assert.equal(stretcherGoal(world,s),null);
    }
  }
});

// Essais ciblés. Le transport est déjà garé près de Sacha. Un équipier
// blessé peut prendre sa place. L’approche, les soins et la conduite
// continuent à passer par les véritables actions et le pas du moteur.
function pickup(kind="apc",patient="sacha",world=w){
  const s=recruit(world),v=s.vehicles.find(a=>a.kind===kind);
  Object.assign(v,{x:SACHA.x+(kind==="apc"?6.2:14.2),y:SACHA.y,heading:Math.PI});
  Object.assign(s.player,{x:SACHA.x,y:SACHA.y});
  s.squad.members.forEach((m,k)=>Object.assign(m,{x:SACHA.x,y:SACHA.y+k*.1,...(m.id===patient?{hp:0}:{})}));
  stretcherAction(world,s,"start",patient);
  boardOrLeave(world,s);
  assert.equal(s.seat,-1);
  for(let i=0;i<420&&s.stretcher.phase!=="carry";i++)tick(s,1,{},world);
  assert.equal(s.stretcher.phase,"carry");
  assert.equal(nearbyAction(world,s)?.id,"load");
  assert.ok(medevacStatus(world,s).actions[0].enabled);
  return s;
}

function aboard(kind,patient){
  const s=pickup(kind,patient);
  boardOrLeave(w,s);
  for(let i=0;i<1200&&s.dropshipTransfer;i++)tick(s);
  assert.equal(s.vehicles[s.seat].kind,kind);
  assert.equal(s.stretcher.phase,"aboard");
  assert.equal(stretcherStatus(w,s),null);
  assert.equal(stretcherGoal(w,s),AID_POST);
  assert.deepEqual(s.stretcher.carriers,[]);
  assert.deepEqual(reload(s).stretcher,s.stretcher);
  return s;
}

test("Cheyenne · évacuation aérienne d’un équipier, interruption de livraison, reprise, débarquement soigné",()=>{
  let s=aboard("dropship","marine");
  const v=s.vehicles[s.seat];
  flight(w,s);
  assert.ok(v.airborne);
  assert.equal(nearbyMedevac(w,s),null);
  boardOrLeave(w,s);
  medevacAction(w,s,"unload");
  assert.equal(s.medevac.carrier,"dropship");
  for(let i=0;i<240&&v.x>=1034;i++)tick(s,1,{forward:.04});
  tick(s,20,{brake:true});
  assert.equal(s.medevac.elapsed,0);
  assert.equal(reload(s).squad.members[0].x,v.x);
  flight(w,s);
  tick(s,60);
  assert.ok(s.medevac.elapsed>.99);
  flight(w,s);
  assert.equal(s.medevac.elapsed,0);
  assert.ok(reload(s));
  flight(w,s);
  tick(s,90);
  assert.equal(s.squad.members[0].hp,0);
  s=reload(s);
  assert.ok(s.medevac.elapsed>1.49);
  s.vehicles[s.seat].maintenance.fuel=0;
  tick(s,90);
  const m=s.squad.members[0];
  assert.ok(m.aboard&&m.hp>=m.maxHp*.5);
  assert.equal(s.stretcher.done,false);
  assert.equal(s.medevac.carrier,"");
  assert.ok(reload(s));
  boardOrLeave(w,s);
  for(let i=0;i<1200&&s.dropshipTransfer;i++)tick(s);
  assert.equal(m.aboard,false);
  assert.ok(reload(s));
});

test("Survitesse et virages dégradent la stabilité, le médecin embarqué réduit la perte puis soigne en ralentissant",()=>{
  const aid=aboard("apc","marine"),alone=aboard("apc","medic");
  for(const s of [aid,alone]){
    s.stretcher.stability=75;
    tick(s,75,{turn:-1,forward:.22});
    assert.ok(s.stretcher.stability<75);
    tick(s,85,{forward:1});
    boardOrLeave(w,s);
    assert.equal(s.medevac.carrier,"apc");
  }
  assert.ok(aid.stretcher.stability>alone.stretcher.stability);
  tick(aid,90,{brake:true});
  const initial=aid.stretcher.stability;
  tick(aid,60);
  assert.ok(aid.stretcher.stability>initial);
});

test("Repli au sol à sec, blessé en état critique repris manuellement, sans réanimation spontanée",()=>{
  let s=aboard("apc","marine");
  s.stretcher.stability=18;
  s.vehicles[s.seat].maintenance.fuel=0;
  assert.equal(nearbyAction(w,s).id,"unload");
  interact(w,s);
  assert.equal(s.seat,-1);
  const m=s.squad.members[0];
  assert.equal(m.aboard,false);
  assert.equal(m.hp,0);
  assert.equal(s.stretcher.phase,"stabilize");
  assert.ok(vehicleDistance(s.vehicles[0],m.x,m.y)>.33);
  s=reload(s);
  tick(s,240);
  assert.equal(s.stretcher.phase,"carry");
  assert.equal(s.stretcher.stability,100);
  assert.equal(s.squad.members[0].hp,0);
  assert.ok(reload(s));
});

test("Trois sorties bloquées puis libération, le patient reste à bord jusqu’à une pose sûre",()=>{
  const s=aboard("apc","sacha"),v=s.vehicles[s.seat],zone=w.zones.find(z=>z.id===s.zone);
  const walls=[[v.x-1,v.y+2.5,2,.5],[v.x-1,v.y-3,2,.5],[v.x+5,v.y-1,.5,2]];
  const blocked={...w,zones:w.zones.map(z=>z===zone?{...z,walls:[...z.walls,...walls]}:z)};
  medevacAction(blocked,s,"unload");
  assert.equal(s.medevac.carrier,"apc");
  assert.ok(reload(s,blocked));
  medevacAction(w,s,"unload");
  assert.equal(s.stretcher.phase,"carry");
  assert.equal(s.seat,-1);
  assert.ok(reload(s));
  medevacAction(w,s,"load");
  assert.equal(s.medevac.carrier,"apc");
  assert.ok(reload(s));
});

test("Une ancienne civière en marche garde son cap. Les autres sites et les identités incohérentes sont refusés",()=>{
  for(const world of [w,hadleyHorde]){
    const s=pickup("apc","sacha",world);
    for(const k of ["responseVersion","medevac","colony","works","convoy"])delete s[k];
    const copy=reload(s,world);
    assert.deepEqual(copy.stretcher,s.stretcher);
    assert.deepEqual(copy.medevac,newMedevac(world));
    interact(world,copy);
    assert.equal(copy.medevac.carrier,"apc");
  }
  for(const world of otherWorlds){
    const s=beginWorld(world);
    assert.equal(s.medevac,undefined);
    assert.equal(medevacStatus(world,s),null);
    s.medevac=newMedevac(w);
    assert.equal(reload(s,world),null);
  }
  const original=aboard("apc","marine");
  for(const edit of [
    s=>delete s.medevac,s=>s.medevac.carrier="loader",s=>s.medevac.carrier="dropship",
    s=>s.medevac.elapsed=.5,s=>s.medevac.elapsed=-1,s=>s.medevac.bad=true,s=>s.player.x+=2,
    s=>s.stretcher.phase="carry",s=>s.stretcher.patient="sacha",s=>s.stretcher.carriers=["scout","medic"],
    s=>s.squad.members[0].aboard=false,s=>s.squad.members[0].hp=4,s=>s.stretcher.x-=.1
  ]){
    const s=structuredClone(original);
    edit(s);
    assert.equal(reload(s),null,String(edit));
  }
});

test("Caisson de télémétrie sans mutation, hors champ et en animation réduite",()=>{
  const s=aboard("dropship","sacha"),before=encodeWorld(s);
  const c={x:1000,y:430,w:70,h:60,scale:18};
  let depth=0,painted=0;
  const ctx=new Proxy({globalAlpha:1,save(){depth++;},restore(){depth--;},fillRect(){painted++;}},
    {get:(a,k)=>a[k]??((...args)=>assert.ok(args.every(Number.isFinite)))});
  drawMedevac(ctx,s,{...c,x:0});
  assert.equal(painted,0);
  drawMedevac(ctx,s,c);
  drawMedevac(ctx,s,c,true);
  assert.ok(painted);
  assert.equal(depth,0);
  assert.equal(before,encodeWorld(s));
});

test("Le treuil du chantier et le portage ciblé ne peuvent démarrer ensemble entre deux pas de jeu",()=>{
  const s=recruit(),m=s.squad.members[0];
  Object.assign(s.player,{x:1040,y:451});
  Object.assign(m,{x:1040,y:451,hp:0});
  assert.equal(nearbyAction(w,s).id,"rig");
  interact(w,s);
  assert.equal(s.works.phase,"rig");
  stretcherAction(w,s,"start",m.id);
  assert.equal(s.stretcher.phase,"idle");
  assert.ok(reload(s));
  interact(w,s);
  stretcherAction(w,s,"start",m.id);
  assert.equal(s.stretcher.patient,m.id);
  assert.ok(reload(s));
});
