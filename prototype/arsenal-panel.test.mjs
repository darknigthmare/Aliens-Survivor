import test from "node:test";
import assert from "node:assert/strict";
import {create,equipWeapon,raisePassive,openSurvivalChest,banishOffer,WEAPON_DEFS,SLOT_CAP} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {arsenalReadout,hasArsenal} from "./arsenal-panel.mjs";
import {equipmentIllustration,requisition} from "./requisitions.mjs";

test("L’arsenal couvre les contrats à progression et laisse les exercices et le transit à part",()=>{
  for(const id of ["mission_extract","mission_salvage","mission_survival","mission_survival_endless",
    "mission_survival_apc","mission_survival_f24","mission_hunt_lv426","mission_queen_operation","mission_betty_route"]) {
    assert.ok(hasArsenal(id),id);
  }
  for(const id of ["mission_seegson_lockdown","mission_queen_lv426","mission_sentry_drill"]) {
    assert.equal(arsenalReadout(create(134,"weapon_m41a",id)),null);
  }
});

test("Rang, passif et coffre sont lus sans modifier la partie, y compris après restauration",()=>{
  const run=create(), read=()=>arsenalReadout(run).weapons[0];
  assert.equal(arsenalReadout(run).passives.length,0);
  assert.equal(read().rank,1);
  assert.match(read().detail,/Arme rang 8.*Cadence 0\/3/);
  run.p.rank=8;
  for(let n=0;n<2;n++) assert.ok(raisePassive(run,"passive_cadence"));
  assert.equal(read().status,"pending");
  assert.equal(read().detail,"Cadence 2/3");
  assert.ok(raisePassive(run,"passive_cadence"));
  assert.equal(read().status,"ready");
  run.chests.push({x:run.p.x,y:run.p.y,kind:"elite"});
  assert.ok(openSurvivalChest(run,0));
  assert.equal(read().status,"active");
  assert.equal(read().evolution,WEAPON_DEFS.weapon_m41a.evolution);
  const before=serializeRun(run), resumed=restoreRun(before);
  assert.deepEqual(arsenalReadout(run),arsenalReadout(resumed));
  assert.equal(serializeRun(run),before);
});

test("Un passif partagé par deux armes compte une fois, même lorsque les deux évolutions sont prêtes",()=>{
  const run=create(134,"weapon_grenades");
  assert.ok(equipWeapon(run,"weapon_mines"));
  run.p.rank=8;
  run.supportWeapons[0].rank=8;
  for(let n=0;n<4;n++) assert.ok(raisePassive(run,"passive_magazine"));
  const {weapons,passives}=arsenalReadout(run);
  assert.deepEqual(weapons.map(w=>w.status),["ready","ready"]);
  assert.deepEqual(passives.map(p=>[p.label,p.rank]),[["Chargeur tactique",4]]);
  assert.ok(weapons.every(w=>!w.detail));
});

test("Un passif manquant à six places est signalé, le passif déjà possédé reste améliorable",()=>{
  const run=create();
  for(const id of ["m56","m240","mines","pistol","motion_tracker"]) assert.ok(equipWeapon(run,"weapon_"+id));
  for(const id of ["stabilizer","damage","recovery","armor","mentorship","endurance"]) assert.ok(raisePassive(run,"passive_"+id));
  const {weapons,passives}=arsenalReadout(run);
  assert.equal(weapons.length,SLOT_CAP);
  assert.equal(passives.length,SLOT_CAP);
  assert.equal(weapons[0].status,"blocked");
  assert.match(weapons[0].detail,/Passifs complets/);
  assert.match(weapons[1].detail,/Stabilisateur 1\/3/);
  assert.equal(weapons[1].status,"pending");
  assert.ok(raisePassive(run,"passive_stabilizer"));
});

test("Second souffle épuisé et blindage conservent leur état réel en pause",()=>{
  const run=create();
  for(let n=0;n<5;n++) assert.ok(raisePassive(run,"passive_second_wind"));
  assert.ok(raisePassive(run,"passive_armor"));
  const show=id=>arsenalReadout(run).passives.find(p=>p.id===id).detail;
  assert.match(show("passive_armor"),/1 PV.*contact/);
  assert.match(show("passive_second_wind"),/30 %/);
  run.passiveState.secondWindUsed=true;
  assert.match(show("passive_second_wind"),/Déjà utilisé/);
});

test("Une carte écartée ne donne pas une fausse promesse de montée de niveau",()=>{
  for(const [weapon,card] of [["weapon_m41a","cadence"],["weapon_m56","specialization"]]) {
    const run=create(134,weapon);
    run.state="upgrade";run.offers=["damage",card,"heal"];
    assert.ok(banishOffer(run,card));
    assert.match(arsenalReadout(run).weapons[0].detail,/Passif écarté/);
  }
  const run=create();
  assert.ok(equipWeapon(run,"weapon_m56"));
  run.state="upgrade";run.offers=["damage","rank:weapon_m56","heal"];
  assert.ok(banishOffer(run,"rank:weapon_m56"));
  assert.match(arsenalReadout(run).weapons[1].detail,/par coffre/);
});

test("Les pictogrammes réutilisent les réquisitions et leur image générique",()=>{
  const run=create();
  for(const id of ["passive_acquisition","passive_magazine","passive_processor","passive_armor","passive_cadence"]) {
    const {picture}=requisition(run,"passive:"+id);
    assert.ok(equipmentIllustration(id).href.endsWith("/"+picture+".png"));
  }
  assert.ok(equipmentIllustration("weapon_m41a").href.endsWith("/m41a.png"));
  assert.ok(equipmentIllustration("weapon_ithaca37").href.endsWith("/supply.png"));
});
