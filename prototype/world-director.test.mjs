import test from "node:test";
import assert from "node:assert/strict";
import {hordePhase} from "./world-director.mjs";
import {beginWorld} from "./world-engine.mjs";
import {hadleyHorde, HORDE, stepHorde} from "./world-horde.mjs";

test("Hadley previews each assault, a timed elite and a simultaneous attack without advancing the saved RNG", () => {
  const h = Object.freeze({elapsed:82, nextElite:180, rng:0x5eed});
  assert.equal(hordePhase({...h, elapsed:81.99}).warning, "");
  assert.equal(hordePhase(h).warning, "Assaut dans 8 s");
  assert.equal(hordePhase({...h, elapsed:89.99}).warning, "Assaut dans 1 s");
  assert.equal(hordePhase({...h, elapsed:90}).id, "surge");
  assert.equal(hordePhase({...h, elapsed:90}).warning, "");
  assert.equal(hordePhase({...h, elapsed:173.25}).warning, "Élite dans 7 s");
  assert.equal(hordePhase({...h, elapsed:352, nextElite:360}).warning, "Élite + assaut dans 8 s");
  assert.deepEqual(hordePhase(h), hordePhase(JSON.parse(JSON.stringify(h))));
});

test("Hadley keeps pressure through the last minute, warns before the final rush and resumes the clock on retreat", () => {
  for (let elapsed = HORDE.duration - 60; elapsed < HORDE.duration; elapsed++) {
    assert.notEqual(hordePhase({elapsed}).id, "lull");
  }
  const pad = hold => hordePhase({elapsed:HORDE.duration + 110 + hold, hold});
  assert.equal(pad(0).id, "surge");
  assert.equal(pad(1).id, "hold");
  assert.equal(pad(12).warning, "Ruée dans 8 s");
  assert.equal(pad(19.9).id, "hold");
  assert.equal(pad(20).id, "finale");
  assert.equal(pad(20).remaining, 10);
  assert.equal(pad(30).remaining, 0);
  assert.ok(pad(20).packSize / pad(20).interval > pad(1).packSize / pad(1).interval);
  assert.ok(pad(20).huggerChance > pad(1).huggerChance);
  assert.equal(hordePhase({elapsed:HORDE.duration + 130, hold:0}).id, "lull");
  assert.equal(hordePhase({elapsed:300, hold:24}).id, "rise");
});

test("Long expedition saves keep bounded packs and rates beyond two hours", () => {
  for (const elapsed of [7200, 7301, 1000000, Number.MAX_SAFE_INTEGER]) {
    const p = hordePhase({elapsed, nextElite:elapsed + 5});
    assert.equal(p.warning, "Élite dans 5 s");
    assert.ok(p.remaining > 0 && p.remaining <= 90);
    assert.ok(Number.isInteger(p.packSize) && p.packSize >= 1 && p.packSize <= 6);
    assert.ok(p.huggerChance > 0 && p.huggerChance <= .4);
    assert.ok(p.interval > 0 && p.packSize / p.interval <= 4.66);
  }
});

test("The expedition spawner produces six real breathers on ten seeds, with no silent wave and rising baseline pressure", () => {
  // Isolate actual placements from damage, the active cap and blocked terrain.
  // Clear contacts after counting them. This measures flow, not survivability.
  const openGround = {blocked:() => false, clearSight:() => false};
  for (let i = 0; i < 10; i++) {
    const s = beginWorld(hadleyHorde), h = s.horde;
    h.rng = 11 + i * 7919;
    s.seat = 0;
    const segments = [];
    let elites = 0;
    while (h.elapsed < HORDE.duration) {
      stepHorde(hadleyHorde, s, .05, openGround);
      const {id} = hordePhase(h);
      if (id !== segments.at(-1)?.id) segments.push({id, ticks:0, count:0});
      const segment = segments.at(-1);
      segment.ticks++;
      for (const e of h.enemies) {
        if (e.elite) elites++;
        else segment.count++;
      }
      h.enemies.length = 0;
    }
    assert.equal(elites, 5);
    assert.equal(segments.filter(p => p.id === "lull").length, 6);
    const rate = p => p.count / (p.ticks * .05);
    for (let j = 0; j < 18; j += 3) {
      const [rise, surge, lull] = segments.slice(j, j + 3);
      assert.deepEqual([rise.id, surge.id, lull.id], ["rise", "surge", "lull"]);
      assert.ok(lull.ticks >= 300 && lull.ticks <= 600);
      assert.ok(rate(lull) > 0 && rate(lull) < rate(rise) && rate(rise) < rate(surge));
      if (j) assert.ok(rate(rise) > rate(segments[j - 3]));
    }
  }
});
