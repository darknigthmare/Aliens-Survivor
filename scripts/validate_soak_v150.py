"""Validate the immutable v1.50 replay evidence and its retained-cache budgets."""
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parents[1]
evidence=(ROOT/"data/prolonged-render-profile.v150.json").read_bytes()
# Verified against every module at ef8a237; subsequent releases have their own code.
assert sha256(evidence).hexdigest()=="18860e3662c49436b620b49115855701ae0075df0e97657e33464faf3649a114"
record=json.loads(evidence)
before,after=record["before"],record["after"]
assert record["version"]=="v1.50"
assert before["baseline"]=="7c88078ea147a4defcdd72bd78d3748dc945a626" and after["baseline"]is None
assert before["definition"]==after["definition"] and before["browser"]==after["browser"]
for key in ("definitionSha256","inputTraceSha256","scriptSha256"):
    assert before[key]==after[key] and re.fullmatch(r"[0-9a-f]{64}",after[key])
assert after["scriptSha256"]==sha256((ROOT/"scripts/bench_soak_v150.cjs").read_bytes()).hexdigest()
for name,digest in after["moduleSha256"].items():
    assert re.fullmatch(r"prototype/[a-z0-9_-]+\.mjs",name)
    assert re.fullmatch(r"[0-9a-f]{64}",digest),name

def budget(caches):
    for key,c in caches.items():
        if c is None:continue
        if key=="transport":assert c["apc"]<=c["limitPerKind"] and c["dropship"]<=c["limitPerKind"]
        elif key=="wheels":assert c["entries"]<=c["limit"]
        elif key=="civilian":assert c["retainedImages"]<=c["imageLimit"] and c["tintSurfaces"]<=c["tintLimit"]
        elif key=="team":assert c["entries"]<=c["limit"]
        elif key=="ramp":assert c["meshCount"]<=c["meshLimit"] and c["additionalImages"]==0
        else:assert c["images"]<=c["imageLimit"] and c["estimatedPixelBytes"]<=c["byteLimit"]

for d in (before,after):
    assert d["completeTenMinuteRun"] and d["measuredSeconds"]>=600 and d["wallSeconds"]>=d["measuredSeconds"]
    assert d["definition"]["seconds"]==600 and d["physicalDevices"]==0 and d["gpuMemory"]is None and d["temperature"]is None
    assert not d["errors"] and not d["httpErrors"] and len(d["rows"])==6
    assert {(r["scene"],r["profile"])for r in d["rows"]}=={(s,p)for s in ("horde","convoy","extract")for p in ("standard","lightCanvas")}
    for r in d["rows"]:
        assert r["elapsed"]>=100 and r["frames"]>2 and r["imageDraws"]>100 and r["changedPixelHashes"]>1 and not r["droppedSamples"]
        if r["scene"]=="horde":assert set(r["populations"])=={100,260,500,1500}
        for key in ("intervals","work"):
            s=r[key];assert 0<s["p50Ms"]<=s["p95Ms"]<=s["p99Ms"]<=s["maximumMs"]
        budget(r["caches"])
        for bucket in r["buckets"]:budget(bucket["caches"])
assert record["comparison"]["beforeMeasuredSeconds"]==before["measuredSeconds"]
assert record["comparison"]["afterMeasuredSeconds"]==after["measuredSeconds"]
print("PASS archived v1.50 real ten-minute replays, pinned evidence and source manifest, same trace/script/browser, six scenarios and retained-cache budgets. Not a measurement of later releases or physical-device/GPU/thermal behavior.")
