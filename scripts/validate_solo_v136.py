#!/usr/bin/env python3
"""Recruit, drive, deliver and resume at Hadley, then run the six focused suites."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PROBE = """
import {hadley} from './prototype/world-hadley.mjs';
import {hadleyHorde} from './prototype/world-horde.mjs';
import {otherWorlds} from './prototype/world-sites.mjs';
import {beginWorld,interact,stepWorld,boardOrLeave,encodeWorld,decodeWorld} from './prototype/world-engine.mjs';
import {FREIGHT} from './prototype/world-freight.mjs';
import {commandSquad,squadSummary} from './prototype/world-squad.mjs';
const sites=[hadley,hadleyHorde,...otherWorlds].filter(w=>beginWorld(w).squad).map(w=>w.id);
const s=beginWorld(hadley);
for(let i=0;i<3;i++)interact(hadley,s);
const run=(ticks,input)=>{for(let i=0;i<ticks;i++)stepWorld(hadley,s,input,1/60)};
commandSquad(hadley,s,"file");
run(80,{x:1,y:1});
boardOrLeave(hadley,s);
interact(hadley,s);
run(240,{forward:1});
run(30,{brake:true});
interact(hadley,s);
const t=decodeWorld(encodeWorld(s),hadley);
console.log(JSON.stringify({sites,soloVersion:t.soloVersion,roles:t.squad.members.map(m=>m.role),
  recruited:squadSummary(t).recruited,formation:t.squad.formation,vehicles:t.vehicles.map(v=>v.kind),
  driving:t.vehicles[t.seat].kind,freight:FREIGHT,supplies:t.freight.supplies}));
"""


def node(*args):
    task = subprocess.run(["node", *args], cwd=ROOT, capture_output=True, text=True, timeout=60)
    if task.returncode:
        raise SystemExit(f"v1.36 {args[0]} failed\n{task.stderr}\n{task.stdout}")
    return task.stdout


def validate():
    registry = json.loads((ROOT / "data/prototype-v136.json").read_text(encoding="utf-8"))
    if (registry["version"] != "v1.36" or registry["prototype_status"] != "prototype_tested"
            or registry["classification"] != "original_gameplay_adaptation"
            or registry["productionReady"] is not False or registry["balance_status"] != "not_measured_with_players"
            or registry["validation"] != {"method": "node_fixtures", "humanPlaytests": 0, "artistic1to1": "not_assessed"}):
        raise SystemExit("v1.36 evidence must be limited to prototype tests")
    if hashlib.sha256((ROOT / "data/prototype-v135.json").read_bytes()).hexdigest() != registry["previousRegistrySha256"]:
        raise SystemExit("v1.35 historical registry changed")
    live = json.loads(node("--input-type=module", "-e", PROBE))
    if live != registry["parameters"]:
        raise SystemExit(f"v1.36 configuration changed: {live}")
    minimum = registry["minimumTests"]
    if set(minimum) != {"world-squad", "world-mobility", "world-freight",
                        "expedition-briefing", "world-team-art", "mobility-audio"}:
        raise SystemExit("v1.36 incomplete suite registry")
    total = 0
    for suite, count in minimum.items():
        tap = node("--test", "--test-isolation=none", "--test-reporter=tap", f"prototype/{suite}.test.mjs")
        results = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tap, re.M)}
        if (results.get("tests", 0) < count or count < 1 or results.get("pass") != results["tests"]
                or any(results.get(k, 1) for k in ("fail", "cancelled", "skipped", "todo"))):
            raise SystemExit(f"v1.36 incomplete suite {suite}: {results}")
        total += results["pass"]
    print(f"PASS prototype v1.36, {total} targeted tests for solo expeditions, vehicles and freight")


if __name__ == "__main__":
    validate()
