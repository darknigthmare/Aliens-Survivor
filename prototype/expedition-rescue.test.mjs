import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,nearbyAction,interact,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {STANCES,setStance} from "./world-morale.mjs";
import {recoveryHint,recoveryPoints,recoveryGoal} from "./world-recovery.mjs";
import {incidentGoal,incidentStatus} from "./world-incident.mjs";
import {convoyPoints} from "./world-relief.mjs";
import {sampleExpeditionPad} from "./expedition-pad.mjs";
import {convoyPrompt,emergencyReadout,fieldPrompt} from "./expedition-briefing.mjs";
import {incidentReadout,stanceHint} from "./expedition-support.mjs";

test("L3 ouvre les secours une seule fois et ne déclenche ni les ordres ni les défenses",()=>{
  const pad={index:1,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0,0,0]};
  const resting=sampleExpeditionPad(pad);
  pad.buttons[10].pressed=true;
  const click=sampleExpeditionPad(pad,resting);
  assert.deepEqual([...click.edges],["recovery"]);
  assert.equal(sampleExpeditionPad(pad,click).edges.size,0);
  assert.equal(sampleExpeditionPad(pad).edges.size,0);
  assert.equal(sampleExpeditionPad({...pad,index:2},resting).edges.size,0);
});

test("l’invite du treuil actif ne propose pas de décoller ni de descendre",()=>{
  for(const kind of ["apc","dropship"]){
    const read=mode=>fieldPrompt(mode,{kind,speed:0},null,null,null,null,"loader");
    assert.equal(read("keyboard"),"L · Libérer le treuil");
    assert.equal(read("pad"),"L3 · Libérer le treuil");
    assert.equal(read("touch"),"Escouade · Secours · Libérer le treuil");
  }
});

test("pendant l’embarquement et le transfert, le convoi demande de rester à bord",()=>{
  const s=beginWorld(hadley);
  s.relief={phase:"awaiting",elapsed:0};
  s.recovery.patient="safe";
  s.seat=s.vehicles.findIndex(v=>v.kind==="loader");
  assert.equal(convoyPrompt("keyboard",s),"V · Descendre du chargeur");
  s.seat=s.vehicles.findIndex(v=>v.kind==="apc");
  s.relief.elapsed=1;
  assert.match(convoyPrompt("keyboard",s),/^Maj · .*restez à bord/);
  Object.assign(s.relief,{phase:"transit",carrier:"apc",elapsed:0});
  assert.match(convoyPrompt("touch",s),/poste médical/);
  s.relief.elapsed=1;
  assert.match(convoyPrompt("pad",s),/^RB .*restez à bord/);
  Object.assign(s.relief,{phase:"delivered",elapsed:0});
  assert.equal(convoyPrompt("keyboard",s),"");
});

test("le guidage Liv distingue approche, immobilisation, embarquement et retour au quai",()=>{
  for(const world of [hadley,hadleyHorde]){
    const s=beginWorld(world);
    const [liv]=recoveryPoints(world,s);
    assert.equal(liv.route,"rescue-liv");
    assert.match(recoveryGoal(world,s).label,/Power Loader/);
    s.seat=s.vehicles.findIndex(v=>v.kind==="loader");
    const v=s.vehicles[s.seat],read=input=>fieldPrompt(input,v,nearbyAction(world,s),null,recoveryHint(world,s));
    Object.assign(v,{x:liv.x-1,y:liv.y,speed:1});
    assert.match(read("keyboard"),/^Maj · Freiner/);
    assert.match(read("pad"),/^RB .*Freiner/);
    v.speed=0;
    const before=encodeWorld(s);
    assert.equal(read("keyboard"),"E · Secourir Liv");
    assert.equal(read("touch"),"Secourir Liv");
    assert.equal(encodeWorld(s),before);
    interact(world,s);
    const [dock]=recoveryPoints(world,s);
    assert.equal(dock.route,"rescue-dock");
    assert.match(read("keyboard"),/^Liv à bord · Quai à \d+ m$/);
    Object.assign(v,{x:dock.x,y:dock.y});
    assert.equal(read("pad"),"A / × · Soigner Liv");
    interact(world,s);
    assert.equal(recoveryGoal(world,s),null);
    assert.deepEqual(recoveryPoints(world,s),[]);
  }
});

test("à l’approche du Power Loader, l’affichage ne confond pas distance et action à l’arrêt",()=>{
  const s=beginWorld(hadley);
  s.career={stage:4};
  s.seat=s.vehicles.findIndex(v=>v.kind==="loader");
  const a=nearbyAction(hadley,s);
  assert.equal(a.id,"approach");
  assert.match(fieldPrompt("keyboard",s.vehicles[s.seat],a,null,recoveryHint(hadley,s)),/^Liv à \d+ m$/);
});

test("l’alerte sur la piste est reste volontaire et la commande suit le poste indiqué",()=>{
  for(const world of [hadley,hadleyHorde]){
    const s=beginWorld(world),beacon=incidentGoal(s);
    assert.equal(beacon.route,"incident");
    assert.equal(incidentStatus(s),null);
    Object.assign(s.player,{x:beacon.x,y:beacon.y});
    const action=nearbyAction(world,s);
    assert.equal(action.type,"incident");
    assert.equal(fieldPrompt("touch",null,action),beacon.label);
    assert.equal(fieldPrompt("keyboard",null,action),"E · "+beacon.label);
    interact(world,s);
    assert.equal(incidentStatus(s).danger,true);
    assert.ok(incidentStatus(s).hint.startsWith(incidentGoal(s).label));
    assert.match(incidentReadout(s,incidentGoal(s)).hint,/^Perte dans \d+ s$/);
    assert.equal(incidentReadout(s,null).hint,incidentStatus(s).hint);
    Object.assign(s.incident,{phase:"rising",remaining:5,powered:true});
    assert.equal(incidentReadout(s,incidentGoal(s)).hint,"Cabine en approche");
    assert.match(incidentReadout(s,null).hint,/Ascenseur · 5 s/);
  }
});

test("chaque posture dispose d’une aide et le message du volontaire cesse dès la relève",()=>{
  const s=beginWorld(hadley),[helper,target]=s.squad.members;
  for(const [id,label] of Object.entries(STANCES)){
    assert.ok(stanceHint[id]?.length>0);
    assert.ok(setStance(s,id).includes(label));
  }
  assert.equal(emergencyReadout(s),"");
  helper.recruited=target.recruited=true;
  target.hp=0;
  s.morale.rescue={helper:helper.id,target:target.id,elapsed:0};
  assert.equal(emergencyReadout(s),helper.name+" rejoint "+target.name);
  s.morale.rescue.elapsed=.75;
  assert.equal(emergencyReadout(s),helper.name+" secourt "+target.name+" · 0,8 s");
  target.hp=20;
  assert.equal(emergencyReadout(s),"");
  target.hp=0;s.result="complete";
  assert.equal(emergencyReadout(s),"");
});

test("les autres sites ne reçoivent ni guidage de la piste ni missions de secours de Hadley",()=>{
  for(const world of otherWorlds){
    const s=beginWorld(world);
    assert.equal(emergencyReadout(s),"");
    assert.equal(incidentGoal(s),null);
    assert.equal(incidentStatus(s),null);
    assert.deepEqual(recoveryPoints(world,s),[]);
    assert.deepEqual(convoyPoints(s),[]);
    assert.equal(recoveryHint(world,s),"");
  }
});
