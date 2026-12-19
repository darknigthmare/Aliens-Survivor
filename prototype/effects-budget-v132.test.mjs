import test from "node:test";
import assert from "node:assert/strict";
import {create,equipWeapon,addEnemy,step} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

test("six mixed weapons retain their attacks and ammunition costs when the cosmetic effects pool is full",()=>{
  for(const initialEffects of [299,300]){
    const s=create(132,"weapon_m240","mission_salvage");s.nextSpawn=1e9;s.enemies=[];
    for(const id of ["weapon_nostromo_incinerator","weapon_cattle_prod","weapon_em_pulse","weapon_acid_neutralizer","weapon_f44aa"])assert(equipWeapon(s,id));
    const target=addEnemy(s,"security_synth",s.p.x+50,s.p.y);assert(target);target.hp=1000;target.speed=0;
    s.acid.push({x:s.p.x,y:s.p.y,r:12,until:1000});
    s.effects=Array.from({length:initialEffects},()=>({x:s.p.x,y:s.p.y,angle:0,range:1,half:1,until:1000}));
    const slots=[s.p,...s.supportWeapons],ammo=slots.map(w=>w.ammo);assert(restoreRun(serializeRun(s)));
    step(s);
    assert.equal(s.effects.length,300,"only the cosmetic source is refused when full");
    assert.deepEqual(slots.map(w=>w.ammo),ammo.map(n=>n-1));
    assert.equal(target.hp,969,"M240, cone and melee damage still apply");
    assert(target.stunUntil>s.tick);assert.equal(s.acid.length,0);assert.equal(s.bullets.length,1);
    const saved=serializeRun(s);assert.equal(serializeRun(restoreRun(saved)),saved);
  }
});
