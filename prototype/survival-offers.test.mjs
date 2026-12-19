import test from "node:test";
import assert from "node:assert/strict";
import {create,choose,step,xpNeeded,upgradeOffers,raisePassive,equipWeapon,passiveSlots,WEAPON_DEFS,banishOffer,refreshRequisitions,eligibleEvolutions,openSurvivalChest} from "./core.mjs";
import {starterWeapon,weaponAllowedIn} from "./survival.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const survival=(id="mission_survival")=>create(135,starterWeapon(id),id);
function levelUp(run) {
  run.p.xp=xpNeeded(run);
  step(run);
  assert.equal(run.state,"upgrade");
  return run.offers;
}

test("Survies sans soutien, une seconde arme offensive et le passif lié sont accessibles dès le premier choix",()=>{
  for(const id of ["mission_survival","mission_survival_endless",...FILM_MISSIONS]) {
    const run=survival(id),cards=levelUp(run);
    assert.equal(cards[0],"damage",id);
    const second=cards.find(card=>card.startsWith("equip:"))?.slice(6);
    assert.ok(second && weaponAllowedIn(id,second) && WEAPON_DEFS[second].damage>0,id);
    assert.ok(cards.includes(run.weaponId==="weapon_m41a"?"cadence":"specialization"),id);
    assert.ok(choose(run,"equip:"+second));
    const seen=new Set();
    for(let level=3;level<=30;level++) {
      run.p.level=level;
      const offered=upgradeOffers(run);
      assert.equal(new Set(offered).size,3);
      assert.ok(!offered.includes("heal"));
      for(const card of offered) {
        seen.add(card);
        if(card.startsWith("equip:")) assert.ok(weaponAllowedIn(id,card.slice(6)));
      }
    }
    assert.ok(seen.has("rank:"+second),id);
  }
  const convoy=survival("mission_survival_apc");
  assert.ok(levelUp(convoy).includes("rank:weapon_apc_support"));
});

test("Blessures, mallette et bruiteurs gardent une place sans effacer toute progression",()=>{
  const run=survival();run.p.level=2;
  run.p.hp-=4;
  assert.ok(upgradeOffers(run).includes("armor"));
  run.p.hp-=21;
  assert.ok(upgradeOffers(run).includes("heal"));
  run.p.level=3;
  assert.deepEqual(new Set(upgradeOffers(run)),new Set(["damage","medical:capacity","heal"]));
  run.fieldCase.reserve=0;run.noisemaker.charges=0;
  assert.deepEqual(new Set(upgradeOffers(run)),new Set(["damage","medical:refill","noise:reserve"]));
  run.p.rank=8;
  assert.deepEqual(new Set(upgradeOffers(run)),new Set(["cadence","medical:refill","noise:reserve"]));
});

test("Une recette partagée au rang 8 attire une seule carte, puis débouche sur les deux choix de coffre",()=>{
  const run=survival();
  for(const id of ["weapon_mines","weapon_grenades"]) {
    assert.ok(equipWeapon(run,id));run.supportWeapons.at(-1).rank=8;
  }
  for(let n=0;n<3;n++) {
    const cards=levelUp(run);
    assert.equal(cards.filter(id=>id==="passive:passive_magazine").length,1);
    assert.ok(choose(run,"passive:passive_magazine"));
  }
  assert.equal(eligibleEvolutions(run).length,2);
  run.chests.push({x:run.p.x,y:run.p.y,kind:"elite"});
  assert.ok(openSurvivalChest(run,0));
  assert.deepEqual(run.offers,["evolve:weapon_mines","evolve:weapon_grenades"]);
  assert.equal(refreshRequisitions(run),false);
});

test("Renouveler, écarter et recharger conservent les cartes réelles et le générateur de la partie",()=>{
  const run=survival(),cards=levelUp(run),before=serializeRun(run);
  const next=upgradeOffers(run,cards);
  assert.equal(serializeRun(run),before);
  assert.equal(new Set([...cards,...next]).size,6);
  const restored=restoreRun(before);
  assert.ok(refreshRequisitions(restored));
  assert.deepEqual(restored.offers,next);
  const second=cards.find(id=>id.startsWith("equip:"));
  assert.ok(banishOffer(run,second));
  assert.equal(run.rng,restored.rng);
  const after=restoreRun(serializeRun(run));
  assert.deepEqual(after.offers,run.offers);
  for(let level=2;level<65;level++) {after.p.level=level;assert.ok(!upgradeOffers(after).includes(second));}
});

test("Six armes et six passifs ne laissent entrer ni nouvel objet ni affinité bloquée",()=>{
  const run=survival();
  for(const id of ["m56","m240","pistol","grenades","mines"]) assert.ok(equipWeapon(run,"weapon_"+id));
  for(const id of ["armor","precision","damage","recovery","endurance","magazine"]) assert.ok(raisePassive(run,"passive_"+id));
  assert.equal(passiveSlots(run),6);
  run.p.rank=8;
  run.supportWeapons[0].rank=8;
  for(let level=2;level<=30;level++) {
    run.p.level=level;
    const cards=upgradeOffers(run);
    assert.equal(new Set(cards).size,3);
    for(const card of cards) {
      assert.ok(!card.startsWith("equip:") && !["cadence","passive:passive_stabilizer"].includes(card));
      const copy=structuredClone(run);copy.state="upgrade";copy.offers=cards;
      assert.ok(choose(copy,card),card);
    }
  }
});

test("Les directives restent effectives après renouvellement, les autres contrats gardent leur rotation",()=>{
  const run=create(135,"weapon_m240","mission_survival","marine",{rules:{directives:["flamme","silence"],alert:0,daily:""}});
  for(let level=2;level<60;level++) {
    run.p.level=level;
    const cards=upgradeOffers(run);
    for(const id of [...cards,...upgradeOffers(run,cards)]) {
      assert.ok(!id.startsWith("equip:") && !id.startsWith("rank:"),id);
    }
  }
  for(const id of ["mission_extract","mission_queen_operation","mission_betty_route","mission_hunt_lv426"]) {
    const other=survival(id);other.p.level=2;
    assert.deepEqual(upgradeOffers(other),["damage","equip:weapon_m56","equip:weapon_m240"]);
  }
});
