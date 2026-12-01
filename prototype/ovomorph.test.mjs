import test from "node:test";
import assert from "node:assert/strict";
import { create, step, EGG_HATCH_TICKS } from "./core.mjs";
import { restoreRun, serializeRun } from "./save.mjs";
import { eggPose, drawEgg } from "./ovomorph.mjs";

test("eight egg drawings progress in order, survive a saved pause in proximity and lead to the Facehugger", () => {
  const sequence = ["closed","opening","lip_lift","chamber_reveal","petal_roll","open","finger_peek","emergence"];
  let run = create(112,"weapon_motion_tracker","mission_egg_drill");
  const observed = new Set();
  run.p.x = run.enemies[0].x - 80;
  for (let tick=0; tick<EGG_HATCH_TICKS; tick++) {
    const egg = run.enemies[0];
    observed.add(eggPose(egg.hatch));
    if (tick === 58) {
      run.p.x -= 100;
      for (let i=0; i<40; i++) step(run);
      run = restoreRun(serializeRun(run));
      assert.equal(eggPose(run.enemies[0].hatch),"finger_peek");
      assert.equal(run.enemies[0].hatch,58);
      run.p.x += 100;
    }
    step(run);
  }
  assert.deepEqual([...observed],sequence);
  assert.equal(run.enemies[0].type,"hugger");
});

test("the last three drawings retain the shrinking hatch warning on loaded sprites", () => {
  const sightings = [], rings = [];
  const context = {drawImage(image,x,y,w,h) { sightings.push([image.pose,x,y,w,h]); },
    beginPath() {}, ellipse(x,y,rx) { rings.push(rx); }, stroke() {}};
  for (const hatch of [40,45,55,65,74]) {
    const pose = eggPose(hatch);
    drawEgg(context,{x:100,y:90,r:12,hatch},{[pose]:{pose,complete:true,naturalWidth:512}});
  }
  assert.deepEqual(sightings.map(s=>s[0]),["petal_roll","open","finger_peek","emergence","emergence"]);
  assert(sightings.every(([,x,y,w,h])=>x===79 && Math.abs(y-52.2)<1e-9 && w===42 && h===42));
  assert.equal(rings.length,4);
  assert(rings.every((r,i)=>i===0||r<rings[i-1]));
});
