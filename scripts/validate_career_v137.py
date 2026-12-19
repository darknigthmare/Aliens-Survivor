#!/usr/bin/env python3
"""Compare live field rules, run the focused suites and play three shifts twice."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PROBE = """
import {startCareer,CAREER_KEY,SHIFTS,SPECIALTY_XP} from './prototype/world-career.mjs';
import {hadley} from './prototype/world-hadley.mjs';
import {hadleyHorde} from './prototype/world-horde.mjs';
import {otherWorlds} from './prototype/world-sites.mjs';
import {beginWorld} from './prototype/world-engine.mjs';
import {passageBlocked} from './prototype/world-freight.mjs';
const s=startCareer(hadley), worlds=[hadley,hadleyHorde,...otherWorlds];
const civilians=Object.fromEntries(worlds.map(w=>[w.id,beginWorld(w).civilians?.length]).filter(([,n])=>n));
console.log(JSON.stringify({key:CAREER_KEY,fieldVersion:s.fieldVersion,shifts:SHIFTS.map(m=>m.title),
  specialtyXp:SPECIALTY_XP,clearance:passageBlocked(s),gauges:s.vehicles[0].maintenance,civilians}));
"""


def node(*args):
    return subprocess.check_output(["node", *args], cwd=ROOT, timeout=100, text=True)


def validate():
    d = json.loads((ROOT / "data/prototype-v137.json").read_text(encoding="utf-8"))
    if (d["version"] != "v1.37" or d["prototype_status"] != "prototype_tested"
            or d["classification"] != "original_gameplay_adaptation" or d["productionReady"] is not False
            or d["balance_status"] != "not_measured_with_players"
            or d["validation"] != {"method": "control_only_simulation_and_fixtures",
                                   "humanPlaytests": 0, "artistic1to1": "not_assessed"}):
        raise SystemExit("v1.37 evidence must be limited to prototype tests")
    if hashlib.sha256((ROOT / "data/prototype-v136.json").read_bytes()).hexdigest() != d["previousRegistrySha256"]:
        raise SystemExit("v1.36 historical registry changed")
    if json.loads(node("--input-type=module", "-e", PROBE)) != d["parameters"]:
        raise SystemExit("v1.37 field configuration changed")
    minimum = d["minimumTests"]
    if set(minimum) != {"world-orders", "world-career", "world-civilians", "world-maintenance",
                       "world-freight-passage", "world-freight-art", "expedition-assignment",
                       "expedition-briefing", "world-team-art"}:
        raise SystemExit("Incomplete v1.37 suite list")
    total = 0
    for name, count in minimum.items():
        tap = node("--test", "--test-isolation=none", "--test-reporter=tap", f"prototype/{name}.test.mjs")
        stats = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tap, re.M)}
        if (stats.get("tests", 0) < count or count < 1 or stats.get("pass") != stats["tests"]
                or any(stats.get(k, 1) for k in ("fail", "cancelled", "skipped", "todo"))):
            raise SystemExit(f"Incomplete suite {name} {stats}")
        total += stats["pass"]
    runs = json.loads(node("scripts/sim_career_v137.mjs"))["runs"]
    if ([r["hz"] for r in runs] != [30, 60] or any(r["restores"] < 16 for r in runs)
            or any([s["stage"] for s in r["rows"]] != [1, 2, 3] for r in runs)
            or any(s["home"] != 3 or s["losses"] for r in runs for s in r["rows"])):
        raise SystemExit("The campaign pilot could not evacuate the full team")
    print(f"PASS prototype v1.37, {total} focused tests and two complete three-shift tours")


if __name__ == "__main__":
    validate()
