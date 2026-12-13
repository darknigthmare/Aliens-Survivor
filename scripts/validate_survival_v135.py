#!/usr/bin/env python3
"""Verify the live Survie configuration and run the six focused suites."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PROBE = """
import {create,step,xpNeeded} from './prototype/core.mjs';
import {isSurvival,RUN_MISSIONS} from './prototype/survival.mjs';
import {survivalGuide} from './prototype/survival-guide.mjs';
import {SAMPLE} from './prototype/survival-samples.mjs';
const missions=[...RUN_MISSIONS].filter(isSurvival);
const s=create(135,'weapon_m41a','mission_survival');
const {stage:firstStage,distance:tiles}=survivalGuide(s);
s.p.xp=xpNeeded(s);
step(s);
if(s.state!=='upgrade'||s.p.level!==2)throw Error('Missing first level');
console.log(JSON.stringify({samplePixels:SAMPLE,missions,
  hadleySeed135:{firstStage,tiles,levelTwo:s.offers}}));
"""


def node(*args):
    task = subprocess.run(["node", *args], cwd=ROOT, capture_output=True, text=True, timeout=60)
    if task.returncode:
        raise SystemExit(f"v1.35 {args[0]} failed\n{task.stderr}\n{task.stdout}")
    return task.stdout


def validate():
    registry = json.loads((ROOT / "data/prototype-v135.json").read_text(encoding="utf-8"))
    if (registry["version"] != "v1.35" or registry["prototype_status"] != "prototype_tested"
            or registry["classification"] != "original_gameplay_adaptation"
            or registry["productionReady"] is not False or registry["balance_status"] != "not_measured_with_players"
            or registry["validation"] != {"method": "node_fixtures", "humanPlaytests": 0, "artistic1to1": "not_assessed"}):
        raise SystemExit("v1.35 evidence must be limited to prototype tests")
    if hashlib.sha256((ROOT / "data/prototype-v134.json").read_bytes()).hexdigest() != registry["previousRegistrySha256"]:
        raise SystemExit("v1.34 historical registry changed")
    live = json.loads(node("--input-type=module", "-e", PROBE))
    # v1.44 (décision 65) : ajout additif déclaré dans data/prototype-v144-derelict.json (registre non verrouillé).
    expected = json.loads(json.dumps(registry["parameters"]))
    for key, change in json.loads((ROOT / "data/prototype-v144-derelict.json").read_text(encoding="utf-8"))["parametersV135"].items():
        expected[key].insert(expected[key].index(change["insertAfter"]) + 1, change["add"])
    if live != expected:
        raise SystemExit(f"v1.35 configuration changed: {live}")
    minimum = registry["minimumTests"]
    if set(minimum) != {"survival-samples", "survival-offers", "chest-contact", "survival-guide",
                        "survival-report", "render-bounds"}:
        raise SystemExit("v1.35 incomplete suite registry")
    total = 0
    for suite, count in minimum.items():
        tap = node("--test", "--test-isolation=none", "--test-reporter=tap", f"prototype/{suite}.test.mjs")
        results = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tap, re.M)}
        if (results.get("tests", 0) < count or count < 1 or results.get("pass") != results["tests"]
                or any(results.get(k, 1) for k in ("fail", "cancelled", "skipped", "todo"))):
            raise SystemExit(f"v1.35 incomplete suite {suite}: {results}")
        total += results["pass"]
    print(f"PASS prototype v1.35, {total} targeted tests for Survie and rendering")


if __name__ == "__main__":
    validate()
