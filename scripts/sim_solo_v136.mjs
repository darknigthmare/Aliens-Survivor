// node scripts/sim_solo_v136.mjs > data/solo-simulation.v136.json
// node scripts/sim_solo_v136.mjs --command > data/command-horde.v138.json
// node scripts/sim_solo_v136.mjs --relief > data/relief-horde.v139.json
// node scripts/sim_solo_v136.mjs --frontier > data/frontier-horde.v140.json
// node scripts/sim_solo_v136.mjs --response > data/response-horde.v141.json
// Control-only expedition comparison, using the same walking loop in every case.
// Set only the initial random seed. No health edits, jumps or free unlocks.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {beginWorld,stepWorld,interact,encodeWorld,decodeWorld} from "../prototype/world-engine.mjs";
import {commandSquad,squadSummary,nearbySquad} from "../prototype/world-squad.mjs";
import {hadleyHorde as world,chooseHorde,HORDE,onHordePad} from "../prototype/world-horde.mjs";
import {chooseChest,nearbyChest} from "../prototype/world-rewards.mjs";
import {mobilize} from "../prototype/world-specialists.mjs";

const response=process.argv.includes("--response");
const frontier=response||process.argv.includes("--frontier"),relief=frontier||process.argv.includes("--relief");
const command=relief||process.argv.includes("--command");
function checkFrontier(s,restored){
  assert.equal(restored.frontierVersion,140);
  for(const key of ["driver","grid","stretcher"]){
    assert.ok(s[key],key);
    assert.deepEqual(restored[key],s[key],key);
  }
  // La radio de campagne ne doit pas s’introduire dans les hordes libres.
  for(const state of [s,restored])assert.ok(!Object.hasOwn(state,"frontier"));
  if(response){
    assert.equal(restored.responseVersion,141);
    for(const key of ["medevac","works","convoy","colony"]){
      assert.ok(s[key],key);
      assert.deepEqual(restored[key],s[key],key);
    }
  }
}
const seeds=[11,7930,15849],formations=[null,"file","line","triangle"];
function attempt(seed,formation,hz,defendPad=false,crew=formation?3:0){
  let s=beginWorld(world);
  s.horde.rng=seed;
  if(formation){
    for(let i=0;i<3;i++)interact(world,s);
    assert.equal(squadSummary(s).recruited,3);
    if(crew===6){
      mobilize(world,s);
      assert.equal(squadSummary(s).recruited,6);
    }
    commandSquad(world,s,formation);
  }
  let loss=0,rescues=0,steps=0,shots=0,checkpoints=0,worstDown=0,attempts=0,longest=0;
  const history=[];
  while(s.result==="playing"&&s.time<HORDE.duration+120){
    const h=s.horde;
    if(h.offers.length){assert.ok(chooseHorde(s,0));continue;}
    if(h.rewards.pending){assert.ok(chooseChest(s,0));continue;}
    if(!h.hold&&(onHordePad(world,s)||nearbyChest(s))){
      interact(world,s);
      if(h.hold)attempts++;
    }
    if(nearbySquad(world,s)?.type==="rescue"){
      commandSquad(world,s,"rescue");rescues++;
    }
    const a=h.elapsed/9,ready=h.elapsed>=HORDE.duration;
    const goal=ready?world.extraction:{x:world.extraction.x+14*Math.cos(a),y:world.extraction.y+10*Math.sin(a)};
    let x=goal.x-s.player.x,y=goal.y-s.player.y;
    const g=Math.hypot(x,y)||1;
    x/=g;y/=g;
    for(const e of h.enemies){
      const dx=s.player.x-e.x,dy=s.player.y-e.y,d=Math.hypot(dx,dy);
      if(e.zone!==s.zone||!d||d>=6)continue;
      const weight=(6-d)/6*1.6;
      x+=dx/d*weight;y+=dy/d*weight;
    }
    // Separate diagnostic run for timeouts. After the call becomes available,
    // stay on the pad by walking inward near its edge, even if a contact is close.
    if(defendPad&&ready&&g>=HORDE.extractRadius*.85){
      x=goal.x-s.player.x;y=goal.y-s.player.y;
    }
    const n=Math.hypot(x,y)||1,hp=s.hp;
    stepWorld(world,s,{x:x/n,y:y/n},1/hz);
    longest=Math.max(longest,h.hold);
    loss+=Math.max(0,hp-s.hp);
    if(formation){
      shots+=s.squad.members.filter(m=>m.shotAt===s.time).length;
      worstDown=Math.max(worstDown,squadSummary(s).down);
    }
    steps++;
    if(steps%(hz*180)===0){
      const saved=encodeWorld(s),restored=decodeWorld(saved,world);
      assert.ok(restored,"Invalid save at "+s.time+" "+formation+" "+seed);
      assert.deepEqual(restored.squad,s.squad);
      assert.deepEqual(restored.horde,s.horde);
      if(command)for(const key of ["pack","defense","bonds"])assert.deepEqual(restored[key],s[key]);
      if(relief)for(const key of ["morale","recovery","incident"])assert.deepEqual(restored[key],s[key]);
      if(frontier)checkFrontier(s,restored);
      history.push([Math.round(s.time),h.level,s.hp,...s.squad.members.filter(m=>m.recruited).map(m=>m.hp)]);
      s=restored;checkpoints++;
    }
  }
  const end=decodeWorld(encodeWorld(s),world);
  assert.ok(end);
  if(frontier)checkFrontier(s,end);
  return {seed,formation,...(command?{crew}:{}),hz,result:s.result,seconds:Math.round(s.time),level:s.horde.level,
    ...(relief?{autonomousRevives:s.morale.saved,team:s.squad.members.filter(m=>m.recruited).map(m=>({
      role:m.id,hp:m.hp,...s.morale.crew[m.id],metresToPlayer:+Math.hypot(m.x-s.player.x,m.y-s.player.y).toFixed(2)
    }))}:{}),
    kills:s.kills,hp:s.hp,netLoss:Math.round(loss),shotsByCompanions:shots,rescues,worstDown,
    evacuated:squadSummary(s).evacuated,attempts,longestHold:Math.round(longest*100)/100,
    distanceToPad:Math.round(Math.hypot(s.player.x-world.extraction.x,s.player.y-world.extraction.y)*100)/100,
    checkpoints,history};
}
const rows=[];
for(const hz of [30,60])for(const seed of seeds)for(const formation of formations){
  for(const size of !formation?[0]:command?[3,6]:[3]){
    const row=attempt(seed,formation,hz,false,size);
    rows.push(row);
    console.error(hz,seed,formation??"alone",size,row.result,row.seconds,row.hp,row.evacuated);
  }
}
const retries=rows.filter(r=>r.result==="playing").map(r=>attempt(r.seed,r.formation,r.hz,true,r.crew));
const extra=command?["world-specialists","world-base","world-defense","world-pack","world-contacts"]:[];
if(relief)extra.push("world-incident","world-recovery","world-morale","world-maintenance","world-relief");
if(frontier)extra.push("world-driver","world-grid","world-stretcher","world-frontier","world-career","world-civilians");
if(response)extra.push("world-medevac","world-works","world-convoy","world-colony");
const hashes=Object.fromEntries(["world-squad","world-engine","world-horde","world-freight","world-vehicles",...extra].map(name=>
  [name,createHash("sha256").update(readFileSync(new URL("../prototype/"+name+".mjs",import.meta.url))).digest("hex")]));
console.log(JSON.stringify({version:response?"1.41":frontier?"1.40":relief?"1.39":command?"1.38":"1.36",node:process.version,hashes,
  method:"Expédition de survie de Hadley. Même trajet à pied sur trois graines, en solo puis avec "+
    (command?"trois ou six recrues":"les trois volontaires")+" en ordre Suivre. Premier choix de niveau ou de coffre. Secours à portée. Reprise depuis une vraie sauvegarde toutes les trois minutes.",
  limits:"Simulation avec accès aux positions des contacts. Aucun soin injecté. Les fréquences indiquent les pas de simulation par seconde. Aucun rendu ni joueur humain.",
  historyColumns:["seconds","level","hp","marineHpIfRecruited","medicHpIfRecruited","scoutHpIfRecruited",
    ...(command?["engineerHpIfRecruited","syntheticHpIfRecruited","pilotHpIfRecruited"]:[])],rows,
  retryMethod:"Hors série. Pour les essais encore en cours à 17 min, même partie depuis le départ. Dès 15 min, le pilote marche vers le centre au-delà de 85 % du rayon de la plateforme, même si un contact est proche.",
  retries},null,2));
