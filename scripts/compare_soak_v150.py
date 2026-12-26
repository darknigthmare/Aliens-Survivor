"""Compare completed serial replays without treating them as phone/GPU tests."""
import argparse
import json
from pathlib import Path
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("before",type=Path);parser.add_argument("after",type=Path);parser.add_argument("output",type=Path)
args=parser.parse_args()
before=json.loads(args.before.read_text());after=json.loads(args.after.read_text())
for d in (before,after):
    assert d["completeTenMinuteRun"] and d["measuredSeconds"]>=600 and len(d["rows"])==6
    assert not d["errors"] and not d["httpErrors"] and d["physicalDevices"]==0
assert before["definitionSha256"]==after["definitionSha256"]
assert before["inputTraceSha256"]==after["inputTraceSha256"]
assert before["scriptSha256"]==after["scriptSha256"]
assert [(r["scene"],r["profile"])for r in before["rows"]]==[(r["scene"],r["profile"])for r in after["rows"]]
rows=[]
for a,b in zip(before["rows"],after["rows"]):
    memory=lambda r:[x["heapBytes"]for x in r["buckets"] if x["heapBytes"]is not None]
    ma,mb=memory(a),memory(b)
    rows.append({"scene":a["scene"],"profile":a["profile"],"before":{"fps":a["fps"],"intervals":a["intervals"],"work":a["work"],"perPopulation":a["perPopulation"],"heapStartEnd":ma[::max(1,len(ma)-1)] if ma else [],"lastCaches":a["caches"]},"after":{"fps":b["fps"],"intervals":b["intervals"],"work":b["work"],"perPopulation":b["perPopulation"],"heapStartEnd":mb[::max(1,len(mb)-1)] if mb else [],"lastCaches":b["caches"]},"workP95Ratio":b["work"]["p95Ms"]/a["work"]["p95Ms"]})
out={"version":"v1.50","definitionSha256":after["definitionSha256"],"beforeMeasuredSeconds":before["measuredSeconds"],"afterMeasuredSeconds":after["measuredSeconds"],"rows":rows,"physicalDevices":0,"temperature":None,"gpuMemory":None,"interpretation":"Serial before/after observations on a shared computer, no causal performance improvement claim. 500/1500 stress actors exceed production cap. Raw JS heap includes measurement buffers and uncollected allocations; it is not proof of a leak. Cache values estimate retained application entries only."}
args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(out,indent=2)+"\n")
print("PASS two complete ten-minute replays, same fixtures/script;",len(rows),"paired scenarios")
