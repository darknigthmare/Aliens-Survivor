import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {renaissance} from "./world-renaissance.mjs";
import {beginWorld,stepWorld} from "./world-engine.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {hadley} from "./world-hadley.mjs";
const WORLDS = [hadley, ...otherWorlds];

// BL-COH-05: « Pas feutrés » applies in exactly one sector and never in Survie.
test("only the Remus–Romulus junction is a quiet sector, across every expedition", () => {
  const quiet = WORLDS.flatMap(w => w.zones.filter(z => z.quietSector).map(z => z.id));
  assert.deepEqual(quiet, ["renaissance-passage"]);
});

test("the quiet walk slows the Marine in the junction only", () => {
  const travel = zoneIndex => {
    const s = beginWorld(renaissance);
    const zone = renaissance.zones[zoneIndex];
    s.zone = zone.id;
    Object.assign(s.player, {x: 4, y: 7});
    const x0 = s.player.x;
    stepWorld(renaissance, s, {x: 1, y: 0, quiet: true}, .2);
    return s.player.x - x0;
  };
  const cryo = travel(0), passage = travel(1);
  assert.ok(passage < cryo * .6, `junction ${passage} vs dépôt ${cryo}`);
});

test("the horde modes have no stealth input at all", () => {
  for (const file of ["core.mjs", "survival.mjs", "survival-sector.mjs", "queen-site.mjs"]) {
    const source = readFileSync(new URL("./" + file, import.meta.url), "utf8");
    assert.ok(!/input\.quiet|quietSector/.test(source), file);
  }
});
