#!/usr/bin/env python3
"""Exercise medical transport, convoy orders, works, the colony and mobile rendering."""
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
import {HOUSING} from "./prototype/world-colony.mjs";
import {WORKS,RIG_SECONDS,SECURE_SECONDS} from "./prototype/world-works.mjs";
import {convoyStatus} from "./prototype/world-convoy.mjs";
import {fieldDensity} from "./prototype/expedition-performance.mjs";
const s=startCareer(hadley);
const sites=[hadley,hadleyHorde,...otherWorlds].filter(w=>{
  const field=beginWorld(w);
  if([field.medevac,field.convoy,field.works,field.colony].some(x=>!!x!==!!field.morale))
    throw Error("Unexpected intervention in "+w.id);
  return field.colony;
}).map(w=>w.id);
const c=convoyStatus(hadley,s);
console.log(JSON.stringify({responseVersion:s.responseVersion,frontierVersion:s.frontierVersion,
  initialShifts:missionCount(s),missions:MISSIONS.slice(0,10).map(m=>m.title),sites,
  formations:c.formations.map(f=>f.id),speeds:c.speeds.map(f=>f.label),
  stations:WORKS.map(w=>[w.id,w.from.x,w.to.x]),seconds:[SECURE_SECONDS,RIG_SECONDS],
  housing:HOUSING.map(item=>item.id),density:[false,true].map(light=>fieldDensity(2,light)),hordeLimit:HORDE.cap}));
"""


def node(*args):
    return subprocess.check_output(["node", *args], cwd=ROOT, timeout=180, text=True)


def validate():
    spec = json.loads((DATA / "prototype-v141.json").read_text(encoding="utf-8"))
    previous = DATA / "prototype-v140.json"
    if sha256(previous.read_bytes()).hexdigest() != spec["previousRegistrySha256"]:
        raise SystemExit("The historical v1.40 registry changed")
    old = json.loads(previous.read_text(encoding="utf-8"))
    if spec["version"] != "v1.41" or any(spec[k] != old[k] for k in (
            "classification", "prototype_status", "productionReady", "balance_status", "validation")):
        raise SystemExit("Incorrect scope for the response prototype")
    if json.loads(node("--input-type=module", "-e", PROBE)) != spec["parameters"]:
        raise SystemExit("Unexpected v1.41 campaign parameters")
    minimum = spec["minimumTests"]
    if set(minimum) != {"world-medevac", "world-convoy", "world-colony", "world-works",
                        "expedition-hadley", "expedition-performance", "world-response-render"}:
        raise SystemExit("Missing v1.41 tests")
    total = 0
    for name, count in minimum.items():
        tap = node("--test", "--test-isolation=none", "--test-reporter=tap", f"prototype/{name}.test.mjs")
        stats = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tap, re.M)}
        if (stats.get("tests", 0) < count or count < 1 or stats.get("pass") != stats["tests"]
                or any(stats.get(k, 1) for k in ("fail", "cancelled", "skipped", "todo"))):
            raise SystemExit(f"Incomplete suite {name} {stats}")
        total += stats["pass"]
    report = json.loads(node("scripts/sim_response_v141.mjs"))
    for hz in (30, 60):
        runs = [r for r in report["runs"] if r["hz"] == hz]
        free = {r["mode"]: r for r in runs if r["world"] == "hadley"}
        horde = {(r["mode"], r["crew"]): r for r in runs if r["world"] == "hadley-horde"}
        if (len(runs) != 10 or set(free) != {"none", "grid", "loader", "linked", "winch", "tour"}
                or set(horde) != {("convoy", 6), ("loader", 0), ("loader", 3), ("winch", 0)}):
            raise SystemExit(f"Missing routes at {hz} Hz")
        for r in runs:
            if r is horde["loader", 0] and r["result"] == "lost" and r["hp"] == 0:
                continue  # Solo stress test. Survival is checked separately on foot.
            if r["result"] != "playing" or r["hp"] <= 0:
                raise SystemExit(f"Failed route {r['mode']} at {hz} Hz")
            if r["mode"] in ("convoy", "tour"):
                c = r["convoy"]
                if min(c["metres"], c["flight"]) < 200 or c["checks"] < 6 or c["stops"] != 3 or not c["detours"]:
                    raise SystemExit("Incomplete convoy")
            if r["mode"] != "convoy" and (r["checks"] < 18 or r["colony"]["saved"] != 6):
                raise SystemExit("Missing residents or snapshots")
        damage = {key: r["colony"]["damage"] for key, r in free.items()}
        if not (damage["linked"][2] < damage["loader"][2] < damage["none"][2]
                and damage["winch"] == damage["loader"] and damage["grid"][0] < damage["none"][0]):
            raise SystemExit(f"Inconsistent fire or pressure damage at {hz} Hz")
        care = [r for r in report["medical"] if r["hz"] == hz]
        if ([(r["crew"], r["home"], r["next"]) for r in care] != [(0, 0, 7), (6, 6, 7)]
                or not 0 < care[0]["care"] < care[1]["care"] == 100):
            raise SystemExit("Invalid treatment at seventh deployment")
        flights = [r for r in report["flights"] if r["hz"] == hz]
        if [(r["crew"], len(r["carriers"]), r["care"]) for r in flights] != [(0, 0, 100), (6, 2, 100)]:
            raise SystemExit("Incomplete Cheyenne rescue from the pad")
    print(f"PASS prototype v1.41, {total} focused tests and 28 control scenarios at 30 and 60 Hz")


if __name__ == "__main__":
    validate()
