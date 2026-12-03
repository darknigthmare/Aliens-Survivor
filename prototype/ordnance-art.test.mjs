import test from "node:test";
import assert from "node:assert/strict";
import {create,step,addEnemy} from "./core.mjs";
import {restoreRun,serializeRun} from "./save.mjs";

test("la grenade conserve son vol au rechargement et l’effet d’impact a son propre état",()=>{
  const s=create(24,"weapon_grenades");
  s.nextSpawn=1e6;
  addEnemy(s,"warrior",s.p.x+177,s.p.y);
  step(s);
  const b=s.bullets.find(b=>b.kind==="grenade");
  assert.ok(b.flightTicks>b.life && b.life>0);
  const legacy=JSON.parse(serializeRun(s));
  delete legacy.run.bullets[0].flightTicks;
  assert.equal(restoreRun(JSON.stringify(legacy)).bullets[0].life,b.life);
  const restored=restoreRun(serializeRun(s));
  while (restored.bullets.length) step(restored);
  const burst=restored.effects.find(effect=>effect.kind==="grenade_burst");
  assert.equal(burst.range,b.blast);assert.equal(burst.until-restored.tick,12);
  assert.deepEqual(restoreRun(serializeRun(restored)).effects,restored.effects);
});
