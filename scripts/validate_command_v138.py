#!/usr/bin/env python3
"""Check command rules, focused tests and a run of all three shifts with six recruits."""
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PROBE = """
import {startCareer} from './prototype/world-career.mjs';
import {hadley} from './prototype/world-hadley.mjs';
import {otherWorlds} from './prototype/world-sites.mjs';
import {hadleyHorde,HORDE} from './prototype/world-horde.mjs';
import {beginWorld} from './prototype/world-engine.mjs';
import {PACKAGES} from './prototype/world-base.mjs';
import {roles} from './prototype/world-specialists.mjs';
const s=startCareer(hadley), worlds=[hadley,hadleyHorde,...otherWorlds];
const sites=worlds.filter(w=>{
  const field=beginWorld(w);
  if(field.base||[field.bonds,field.pack,field.defense].some(x=>!!x!==!!field.pack))
    throw Error("Unexpected command layers on "+w.id);
  return field.pack;
}).map(w=>w.id);
console.log(JSON.stringify({commandVersion:s.commandVersion, stock:s.base.stock,rooms:s.base.rooms,
  packages:Object.keys(PACKAGES),roles:roles.map(r=>r.role),initialTeam:s.squad.members.length,
  materials:s.defense.materials,sites,hordeLimit:HORDE.cap}));
"""


def node(*args):
    return subprocess.check_output(["node", *args], cwd=ROOT, timeout=100, text=True)


def validate():
    data = ROOT / "data"
    spec = json.loads((data / "prototype-v138.json").read_text(encoding="utf-8"))
    if (spec["version"] != "v1.38" or spec["classification"] != "original_gameplay_adaptation"
            or spec["prototype_status"] != "prototype_tested" or spec["productionReady"] is not False
            or spec["balance_status"] != "not_measured_with_players"
            or spec["validation"] != {"method": "control_only_simulation_and_fixtures",
                                      "humanPlaytests": 0, "artistic1to1": "not_assessed"}):
        raise SystemExit("Incorrect scope for the v1.38 prototype")
    if sha256((data / "prototype-v137.json").read_bytes()).hexdigest() != spec["previousRegistrySha256"]:
        raise SystemExit("The historical v1.37 registry changed")
    if json.loads(node("--input-type=module", "-e", PROBE)) != spec["parameters"]:
        raise SystemExit("Unexpected v1.38 rules")
    minimum = spec["minimumTests"]
    if set(minimum) != {"world-base", "world-defense", "world-specialists", "world-civilians",
                        "world-pack", "world-atmosphere", "expedition-support"}:
        raise SystemExit("Missing v1.38 tests")
    total = 0
    for name, count in minimum.items():
        tap = node("--test", "--test-isolation=none", "--test-reporter=tap", f"prototype/{name}.test.mjs")
        stats = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tap, re.M)}
        if (stats.get("tests", 0) < count or count < 1 or stats.get("pass") != stats["tests"]
                or any(stats.get(k, 1) for k in ("fail", "cancelled", "skipped", "todo"))):
            raise SystemExit(f"Incomplete suite {name} {stats}")
        total += stats["pass"]
    runs = json.loads(node("scripts/sim_command_v138.mjs"))["runs"]
    if [r["hz"] for r in runs] != [30, 60]:
        raise SystemExit("Both simulation rates are required")
    for run in runs:
        shifts = run["shifts"]
        if (run["restores"] < 19 or [r["stage"] for r in run["rows"]] != [1, 2, 3]
                or any(r["home"] != 6 or r["losses"] or len(r["experience"]) != 6 for r in run["rows"])
                or [r["stock"] for r in shifts] != [4, 6, 8]
                or [r["income"] for r in shifts] != [8, 7, 0]
                or [r["support"] for r in shifts] != ["medevac", "logistics", "supply"]
                or [i["kind"] for i in run["installations"]] != ["barricade", "generator"]):
            raise SystemExit(f"Command campaign failed at {run['hz']} Hz")
    print(f"PASS prototype v1.38, {total} focused tests and two full campaigns with a six-person squad")


if __name__ == "__main__":
    validate()
