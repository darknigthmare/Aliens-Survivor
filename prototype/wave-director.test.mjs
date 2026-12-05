import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create,step,interactCache,clearLine,TICK} from "./core.mjs";

const roles=JSON.parse(readFileSync(new URL("../data/prototype-kestrel-coverage.v88.json",import.meta.url),"utf8")).roles;
const protectedRoles=new Set(["ori_hive_sentinel","ori_chamber_guardian","ori_resin_worker"]);

function sampleContracts(mission) {
  const counts=new Map();
  for(const seed of [42,79,317,1217,2026,66337,91913,109621]) {
    const s=create(seed,"weapon_motion_tracker",mission);
    while (s.nextSpawn<=310*TICK) {
      // Skip the quiet interval, keep the next scheduled wave tick, RNG, IDs and a real live egg.
      // Clear other prior contacts so a stationary test observer never blocks the population cap.
      s.tick=s.nextSpawn-1;
      s.enemies=s.enemies.filter(e=>e.type==="egg").slice(0,1);
      if (mission==="mission_salvage" && s.tick>120*TICK && !s.cacheTerminals[0].claimed) {
        const cache=s.cacheTerminals[0];
        Object.assign(s.p,{x:cache.x,y:cache.y});
        assert.ok(clearLine(s.grid,s.p,cache));
        assert.ok(interactCache(s));
      }
      const firstId=s.nextId, hadEgg=s.enemies.length>0;
      const duringAlarm=s.tick+1<s.alarmUntil;
      step(s);
      assert.equal(s.state,"run");
      const fresh=s.enemies.filter(e=>e.id>=firstId);
      for (const type of new Set(fresh.map(e=>e.type))) {
        counts.set(type,(counts.get(type)??0)+1);
        if (protectedRoles.has(type)) assert.ok(hadEgg,type+" must guard a live nest");
        if (type==="ori_pressure_hunter") assert.ok(duringAlarm);
        if (type==="ori_hatchling_cluster") {
          const pack=fresh.filter(e=>e.type===type);
          assert.equal(pack.length,3);
          assert.equal(new Set(pack.map(e=>e.groupId)).size,1);
          assert.equal(new Set(pack.map(e=>e.id)).size,3);
        }
      }
    }
  }
  return counts;
}

test("the real wave director reaches all twenty KESTREL roles in Archives and keeps Extraction inside Aliens (1986)",()=>{
  const archives=sampleContracts("mission_salvage"),outpost=sampleContracts("mission_extract");
  for (const id of [...roles.map(r=>r.id),"warrior","egg","hugger","spitter","security_synth","elite"])
    assert.ok(archives.get(id)>0,id+" inaccessible en Archives");
  for (const id of ["warrior","egg","hugger","elite"]) assert.ok(outpost.get(id)>0,id+" inaccessible en Extraction");
  const film=new Set(["warrior","egg","hugger","elite","chestburster","queen"]);
  for (const id of outpost.keys()) assert.ok(film.has(id),id+" hors continuité en Extraction");
  assert.ok(archives.get("drone")>0);
  assert.ok(!outpost.has("working_joe") && !archives.has("working_joe"));
  assert.ok(outpost.get("warrior")>outpost.get("hugger"));
});
