#!/usr/bin/env python3
"""Verify the optional two-shift continuation, its rules, and both transport routes."""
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
import {STANCES} from "./prototype/world-morale.mjs";
import {INCIDENT} from "./prototype/world-incident.mjs";
import {TRANSFER,TRIAGE,transferDuration} from "./prototype/world-relief.mjs";
const s=startCareer(hadley);
const sites=[hadley,hadleyHorde,...otherWorlds].filter(w=>{
  const field=beginWorld(w);
  if(field.relief||[field.morale,field.recovery,field.incident].some(x=>!!x!==!!field.morale))
    throw Error("Unexpected relief layers on "+w.id);
  return field.morale;
}).map(w=>w.id);
console.log(JSON.stringify({reliefVersion:s.reliefVersion, initialShifts:missionCount(s),
  missions:MISSIONS.slice(0,5).map(m=>m.title), stances:Object.keys(STANCES),
  stations:Object.keys(s.recovery.stations),sides:Object.keys(s.recovery.sides),
  liftSeconds:INCIDENT.liftTime,sites,
  transport:{loadRadius:TRANSFER.radius,dropRadius:TRIAGE.radius,
    distance:Math.hypot(TRIAGE.x-TRANSFER.x,TRIAGE.y-TRANSFER.y),
    loadSeconds:TRANSFER.duration,triageSeconds:[100,0].map(stability=>transferDuration({phase:"transit",stability}))},
  hordeLimit:HORDE.cap}));
"""


def node(*args):
    return subprocess.check_output(["node", *args], cwd=ROOT, timeout=100, text=True)


def validate():
    spec = json.loads((DATA / "prototype-v139.json").read_text(encoding="utf-8"))
    previous = DATA / "prototype-v138.json"
    if sha256(previous.read_bytes()).hexdigest() != spec["previousRegistrySha256"]:
        raise SystemExit("The historical v1.38 registry changed")
    old = json.loads(previous.read_text(encoding="utf-8"))
    if spec["version"] != "v1.39" or any(spec[k] != old[k] for k in (
            "classification", "prototype_status", "productionReady", "balance_status", "validation")):
        raise SystemExit("Incorrect scope for the relief prototype")
    if json.loads(node("--input-type=module", "-e", PROBE)) != spec["parameters"]:
        raise SystemExit("Unexpected v1.39 campaign parameters")
    minimum = spec["minimumTests"]
    if set(minimum) != {"world-relief", "world-recovery", "world-incident", "world-morale",
                        "world-boarding", "expedition-rescue"}:
        raise SystemExit("Missing v1.39 tests")
    total = 0
    for name, count in minimum.items():
        tap = node("--test", "--test-isolation=none", "--test-reporter=tap", f"prototype/{name}.test.mjs")
        stats = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tap, re.M)}
        if (stats.get("tests", 0) < count or count < 1 or stats.get("pass") != stats["tests"]
                or any(stats.get(k, 1) for k in ("fail", "cancelled", "skipped", "todo"))):
            raise SystemExit(f"Incomplete suite {name} {stats}")
        total += stats["pass"]
    runs = json.loads(node("scripts/sim_relief_v139.mjs"))["runs"]
    routes = [(hz, kind) for hz in (30, 60) for kind in ("apc", "dropship")]
    if [(run["hz"], run["rows"][-1]["carrier"]) for run in runs] != routes:
        raise SystemExit("Both vehicles and both simulation rates are required")
    for run in runs:
        shifts = run["rows"]
        if (run["restores"] < 28 or [r["stage"] for r in shifts] != [1, 2, 3, 4, 5]
                or any(r["home"] != 6 or r["losses"] or len(r["experience"]) != 6 for r in shifts)
                or shifts[3]["sheltered"] != 3 or shifts[4]["transferred"] != 4
                or shifts[4]["stability"] != 100
                or (shifts[4]["carrier"] == "dropship" and run["flight"]["aboard"] != 6)):
            raise SystemExit(f"Relief campaign failed at {run['hz']} Hz")
    print(f"PASS prototype v1.39, {total} focused tests and four complete five-shift campaigns")


if __name__ == "__main__":
    validate()
