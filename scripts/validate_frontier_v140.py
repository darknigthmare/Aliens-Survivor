#!/usr/bin/env python3
"""Check the continuation, both routes to the beacon and all four endings."""
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
PROBE = """
import {startCareer,MISSIONS,missionCount} from "./prototype/world-career.mjs";
import {hadley} from "./prototype/world-hadley.mjs";
import {hadleyHorde,HORDE} from "./prototype/world-horde.mjs";
import {otherWorlds} from "./prototype/world-sites.mjs";
import {beginWorld} from "./prototype/world-engine.mjs";
import {RADIO_SITES,frequencyWindow,holdDuration,linkDuration,relayRange,holdRange} from "./prototype/world-frontier.mjs";
import {RAIL,STOPS} from "./prototype/world-driver.mjs";
import {stretcherSpeed} from "./prototype/world-stretcher.mjs";
import {GRID} from "./prototype/world-grid.mjs";
const s=startCareer(hadley);
const sites=[hadley,hadleyHorde,...otherWorlds].filter(w=>{
  const field=beginWorld(w);
  if(field.frontier||[field.stretcher,field.grid,field.driver].some(x=>!!x!==!!field.morale))
    throw Error("Unexpected intervention in "+w.id);
  return field.grid;
}).map(w=>w.id);
const byCircuit=fn=>[0,1,2,3].map(fn);
console.log(JSON.stringify({frontierVersion:s.frontierVersion,initialShifts:missionCount(s),
  missions:MISSIONS.slice(0,10).map(m=>m.title),sites,
  carrySpeed:[[],["marine","scout"]].map(carriers=>stretcherSpeed({stretcher:{phase:"carry",carriers}})),
  rail:{metres:RAIL.length,speed:RAIL.speed,stops:Object.keys(STOPS)},
  cells:GRID.cells.map(c=>c.name),locks:GRID.locks.length,radio:Object.keys(RADIO_SITES),
  linkSeconds:[0,1].map(links=>linkDuration({links})),ranges:[relayRange,holdRange],
  windowSeconds:[1,2].map(convoy=>byCircuit(reserves=>frequencyWindow({convoy,reserves}))),
  holdSeconds:[1,2].map(links=>byCircuit(reserves=>holdDuration({links,reserves}))),
  hordeLimit:HORDE.cap}));
"""


def node(*args):
    return subprocess.check_output(["node", *args], cwd=ROOT, timeout=180, text=True)


def validate():
    spec = json.loads((DATA / "prototype-v140.json").read_text(encoding="utf-8"))
    previous = DATA / "prototype-v139.json"
    if sha256(previous.read_bytes()).hexdigest() != spec["previousRegistrySha256"]:
        raise SystemExit("The historical v1.39 registry changed")
    old = json.loads(previous.read_text(encoding="utf-8"))
    if spec["version"] != "v1.40" or any(spec[k] != old[k] for k in (
            "classification", "prototype_status", "productionReady", "balance_status", "validation")):
        raise SystemExit("Incorrect scope for the frontier prototype")
    if json.loads(node("--input-type=module", "-e", PROBE)) != spec["parameters"]:
        raise SystemExit("Unexpected v1.40 campaign parameters")
    minimum = spec["minimumTests"]
    if set(minimum) != {"world-frontier", "world-stretcher", "world-driver", "world-grid",
                        "expedition-interventions", "world-storm", "world-team-art"}:
        raise SystemExit("Missing v1.40 tests")
    total = 0
    for name, count in minimum.items():
        tap = node("--test", "--test-isolation=none", "--test-reporter=tap", f"prototype/{name}.test.mjs")
        stats = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tap, re.M)}
        if (stats.get("tests", 0) < count or count < 1 or stats.get("pass") != stats["tests"]
                or any(stats.get(k, 1) for k in ("fail", "cancelled", "skipped", "todo"))):
            raise SystemExit(f"Incomplete suite {name} {stats}")
        total += stats["pass"]
    report = json.loads(node("scripts/sim_frontier_v140.mjs"))
    starts, runs = report["starts"], report["runs"]
    if [(s["hz"], s["rows"][-1]["transferred"]) for s in starts] != [(30, 4), (60, 4)]:
        raise SystemExit("Need two fifth debriefs reached through play")
    branches = [(6, "shelter", 3, "dawn"), (0, "tower", 3, "echo"),
                (3, "shelter", 1, "refuge"), (6, "tower", 2, "passage")]
    expected = [(hz, *route) for hz in (30, 60) for route in branches]
    if [(r["hz"], r["crew"], r["first"], r["links"], r["ending"]) for r in runs] != expected:
        raise SystemExit("Missing routes or inconsistent endings")
    for run in runs:
        shifts, crew, driver = run["shifts"], run["crew"], run["driver"]
        if ([r["mission"] for r in shifts] != [6, 7, 8, 9, 10] or run["restores"] < 22
                or any(r["home"] != crew or r["lost"] or not r["hp"] for r in shifts)
                or len(run["aid"]["carriers"]) != (2 if crew else 0) or run["aid"]["care"] < 80
                or driver["metres"] != 103 or driver["landed"] != crew
                or bool(crew) != (driver["assisted"] >= 55)
                or run["reserves"] != 3 or run["window"] != (12.5 if crew else 10.5)
                or run["hold"] != (13 if run["links"] & 2 else 16) or run["arrivals"] < 2):
            raise SystemExit(f"Campaign failed at {run['hz']} Hz for {run['ending']}")
    print(f"PASS prototype v1.40, {total} focused tests and eight paths to four endings")


if __name__ == "__main__":
    validate()
