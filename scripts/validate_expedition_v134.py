#!/usr/bin/env python3
"""Verify expedition contracts and targeted Node evidence, independently of playtests."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SUITES = ("world-director", "world-rewards", "world-signals", "objective-targeting",
          "world-settlement", "world-extraction", "world-geometry", "horde-navigation",
          "world-audio", "arsenal-panel")
PROBE = """
import {HORDE,hadleyHorde} from './prototype/world-horde.mjs';
import {HORDE_CONTACT_XP} from './prototype/world-contacts.mjs';
import {CHEST_CAP,HORDE_PROTOCOLS} from './prototype/world-rewards.mjs';
import {TACTICAL_FOCUS} from './prototype/tactical-targeting.mjs';
import {hordePhase} from './prototype/world-director.mjs';
import {beginWorld} from './prototype/world-engine.mjs';
import {expeditionCredits} from './prototype/world-settlement.mjs';
const recipes = Object.fromEntries(Object.entries(HORDE_PROTOCOLS).map(([id,p])=>[id,p.requires]));
const phase = (elapsed,hold=0) => {
  const {id,remaining,pressure,warningCue} = hordePhase({elapsed,hold,nextElite:180*(1+Math.floor(elapsed/180))});
  return {id,remaining,pressure,warningCue};
};
// Explicit terminal fixtures for the rate calculation only. No profile writes.
const run = beginWorld(hadleyHorde);
Object.assign(run.horde,{elapsed:930,kills:100,hold:30});
run.result = 'complete';
const complete = expeditionCredits(run);
run.result = 'lost'; run.horde.hold = 0;
const lost = expeditionCredits(run);
console.log(JSON.stringify({world:hadleyHorde.id, horde:HORDE, xp:HORDE_CONTACT_XP,
  chestCap:CHEST_CAP, recipes, focus:TACTICAL_FOCUS, creditsAt930s100Kills:{complete,lost},
  phases:{start:phase(0), assault:phase(90), lull:phase(115), approach:phase(810),
    lastAssault:phase(870), defence:phase(912,12), finale:phase(920,20)},
  warnings:[phase(82).warningCue,phase(172).warningCue,phase(352).warningCue]}));
"""


def node(*args):
    task = subprocess.run(["node", *args], cwd=ROOT, capture_output=True, text=True, timeout=30)
    if task.returncode:
        raise SystemExit(f"v1.34 Node failed ({args[-1][:80]})\n{task.stderr}\n{task.stdout}")
    return task.stdout


def validate():
    registry = json.loads((ROOT / "data/prototype-v134.json").read_text(encoding="utf8"))
    if (registry["version"] != "v1.34" or registry["prototype_status"] != "prototype_tested"
            or registry["classification"] != "original_gameplay_adaptation"
            or registry["productionReady"] is not False or registry["balance_status"] != "not_measured_with_players"
            or registry["validation"] != {"method": "node_fixtures", "humanPlaytests": 0, "artistic1to1": "not_assessed"}):
        raise SystemExit("v1.34 evidence must be limited to prototype tests")
    if hashlib.sha256((ROOT / "data/prototype-v133.json").read_bytes()).hexdigest() != registry["previousRegistrySha256"]:
        raise SystemExit("v1.33 historical registry changed")
    live = json.loads(node("--input-type=module", "-e", PROBE))
    if live != registry["parameters"]:
        raise SystemExit(f"v1.34 runtime differs from registry: {json.dumps(live)}")
    # One TAP report per module so an empty suite cannot hide behind passing siblings.
    counts = {}
    for suite in SUITES:
        tap = node("--test", "--test-isolation=none", "--test-reporter=tap", f"prototype/{suite}.test.mjs")
        summary = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tap, re.M)}
        if (not summary.get("tests") or summary.get("pass") != summary["tests"]
                or any(summary.get(k, 1) for k in ("fail", "cancelled", "skipped", "todo"))):
            raise SystemExit(f"v1.34 incomplete suite {suite}: {summary}")
        counts[suite] = summary["pass"]
    print(f"PASS prototype v1.34: {sum(counts.values())} tests Node ciblés {counts}. "
          "Équilibrage humain et fidélité artistique non évalués.")


if __name__ == "__main__":
    validate()
