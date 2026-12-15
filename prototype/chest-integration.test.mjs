import test from "node:test";
import assert from "node:assert/strict";
import {create,equipWeapon,raisePassive,evolve,choose,nextChestPage,cancelChestChoice,eligibleEvolutions,
  openSurvivalChest,upgradeOffers,buildAtMaximum,canSkip,refreshRequisitions,step} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {newProfile,settleRun,validProfile,runCredits} from "./meta.mjs";
const weapons=["weapon_m56","weapon_m240","weapon_grenades","weapon_flare","weapon_pistol"];
const affinities=["passive_cadence","passive_stabilizer","passive_fuel","passive_magazine","passive_phosphor","passive_precision"];
function armed(mission="mission_extract",recipes=true){
  const s=create(131,"weapon_m41a",mission);s.p.rank=8;s.nextSpawn=10**9;
  for(const id of weapons){assert.ok(equipWeapon(s,id));s.supportWeapons.at(-1).rank=8;}
  if(recipes)for(const id of affinities)for(let rank=0;rank<3;rank++)assert.ok(raisePassive(s,id));
  return s;
}
function box(s,kind="elite"){s.chests.push({x:s.p.x,y:s.p.y,kind});}
test("Extraction and Archives expose all six evolutions through two saved pages, without consuming twice",()=>{
  for(const mission of ["mission_extract","mission_salvage"]){
    let s=armed(mission);box(s,"boss");assert.ok(evolve(s));
    assert.equal(s.pendingChest.type,"evolution");assert.equal(s.offers.length,3);assert.equal(canSkip(s),false);assert.equal(refreshRequisitions(s),false);
    const first=[...s.offers];assert.ok(nextChestPage(s));s=restoreRun(serializeRun(s));
    assert.equal(s.pendingChest.page,1);assert.equal(new Set([...first,...s.offers]).size,6);
    const selected=s.offers[2];assert.ok(choose(s,selected));assert.equal(s.pendingChest,null);assert.equal(s.chests.length,0);
    assert.equal(eligibleEvolutions(s).length,5);assert.equal(s.chestRewards.bosses,1);
    assert.equal(choose(s,selected),false);assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
  }
});
test("cancelling a boss choice returns the same reservation without credits or evolution; reopening grants once",()=>{
  const s=armed();box(s,"boss");const location={...s.chests[0]};evolve(s);nextChestPage(s);
  assert.ok(cancelChestChoice(s));assert.deepEqual(s.chests,[location]);assert.equal(s.chestRewards.credits,0);assert.equal(s.chestRewards.bosses,0);
  assert.equal(eligibleEvolutions(s).length,6);evolve(s);assert.ok(choose(s,s.offers[0]));
  assert.equal(s.chestRewards.credits,50);assert.equal(s.chestRewards.bosses,1);assert.equal(cancelChestChoice(s),false);
});
test("a boss chest guarantees three available ranks and its distinct reward settles only once",()=>{
  const s=create(131);box(s,"boss");assert.ok(openSurvivalChest(s,0));assert.equal(s.p.rank,4);
  assert.equal(s.chestRewards.bosses,1);assert.equal(s.chestRewards.credits,50);
  s.state="dead";const p=newProfile(),result=settleRun(p,s);assert.equal(result.credits,runCredits(s));
  assert.ok(result.unlocked.includes("success:boss_requisition"));assert.equal(settleRun(p,s),null);assert.ok(validProfile(p));
});
test("full-rank rewards respect healing perks, bounded power and the no-credit Infini contract",()=>{
  for(const mission of ["mission_extract","mission_salvage","mission_survival_endless"]){
    const s=armed(mission,false);for(let n=0;n<5;n++)raisePassive(s,"passive_firstaid");s.p.hp=20;box(s,"boss");evolve(s);
    assert.equal(s.pendingChest.type,"complete");assert.equal(s.offers.includes("reward:credits"),mission==="mission_extract");
    assert.ok(choose(s,"reward:heal"));assert.equal(s.p.hp,57.5);
    s.chestRewards.damage=9;box(s);evolve(s);assert.ok(choose(s,"reward:damage"));assert.equal(s.chestRewards.damage,10);
    // Décision 52 : au-delà de 10, le réglage d'armurier reste proposé dans le mode Infini seulement.
    box(s);evolve(s);
    if(mission==="mission_survival_endless"){assert.ok(s.offers.includes("reward:damage"));assert.ok(choose(s,"reward:damage"));assert.equal(s.chestRewards.damage,11);}
    else{assert.ok(!s.offers.includes("reward:damage"));assert.equal(choose(s,"reward:damage"),false);cancelChestChoice(s);}
    assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
    if(mission==="mission_survival_endless"){
      assert.equal(s.chestRewards.credits,0);s.state="dead";const p=newProfile(),before=JSON.stringify(p.unlocks),result=settleRun(p,s);
      assert.equal(result.credits,0);assert.equal(JSON.stringify(p.unlocks),before);assert.deepEqual(result.dossiers,[]);
    }
  }
});
test("a complete six-weapon six-passive build receives useful level cards rather than an unusable rank",()=>{
  const s=armed("mission_extract",false);
  for(const id of ["passive_damage","passive_mobility","passive_pickup","passive_mentorship","passive_firstaid","passive_awareness"])
    for(let n=0;n<5;n++)assert.ok(raisePassive(s,id));
  assert.ok(buildAtMaximum(s));s.state="upgrade";s.offers=upgradeOffers(s);assert.deepEqual(s.offers,["reward:heal","reward:credits","reward:damage"]);
  assert.ok(choose(s,"reward:credits"));assert.equal(s.chestRewards.credits,25);assert.equal(s.pendingChest,null);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("pending choices reject forged pages, currencies and mixed offers; old boxes remain ordinary",()=>{
  const s=armed();box(s);evolve(s);const raw=serializeRun(s);
  for(const change of [d=>d.pendingChest.page=2,d=>d.pendingChest.kind="queen",d=>d.offers[0]="reward:credits",d=>d.pendingChest.type="arbitrary"]){
    const doc=JSON.parse(raw);change(doc.run);assert.throws(()=>restoreRun(JSON.stringify(doc)));
  }
  const old=JSON.parse(raw);delete old.run.chestRewards;delete old.run.pendingChest;
  const migrated=restoreRun(JSON.stringify(old));assert.equal(migrated.pendingChest.kind,"elite");assert.ok(cancelChestChoice(migrated));assert.equal(migrated.chestRewards.bosses,0);
  const infinite=armed("mission_survival_endless",false);const corrupted=JSON.parse(serializeRun(infinite));corrupted.run.chestRewards.credits=25;
  assert.throws(()=>restoreRun(JSON.stringify(corrupted)),/récompenses/);
});
test("opening a chest freezes enemy damage and extraction time for the choice screen",()=>{
  const s=armed("mission_survival");box(s);const hp=s.p.hp;step(s);assert.equal(s.state,"upgrade");
  const saved=serializeRun(s);for(let i=0;i<60;i++)step(s,{x:1,interact:true});assert.equal(serializeRun(s),saved);assert.equal(s.p.hp,hp);
});
test("a chest choice expires sources on its opening tick and preserves the paused save on either early return",async()=>{
  const {layFireWall}=await import("./weapon-evolutions.mjs");
  for(const mission of ["mission_hunt_lv426","mission_survival"]){
    const s=armed(mission);s.enemies=[];
    s.supportWeapons.find(w=>w.weaponId==="weapon_m240").evolved=true;
    layFireWall(s,10,0,0,()=>true);assert.equal(s.zones.length,3);s.zones[0].until=210;
    box(s,"boss");s.tick=179;
    const before=serializeRun(s);assert.equal(serializeRun(restoreRun(before)),before);
    step(s);assert.equal(s.state,"upgrade");assert.equal(s.tick,180);assert.equal(s.pendingChest.type,"evolution");
    assert.equal(s.zones.length,1);assert.equal(s.zones[0].until,210);
    const saved=serializeRun(s),back=restoreRun(saved);assert.equal(serializeRun(back),saved);
    step(s);assert.equal(serializeRun(s),saved,"choice screens freeze after their opening tick");
    const selected=s.offers[0];assert(choose(s,selected));assert(choose(back,selected));
    step(s);step(back);assert.equal(serializeRun(back),serializeRun(s),mission+" resumed choice");
  }
});
