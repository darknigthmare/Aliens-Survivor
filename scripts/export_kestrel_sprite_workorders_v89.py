#!/usr/bin/env python3
"""Generate KESTREL-9 ORIGINAL visual candidate workorders, never PNG files.

15k+ rows are POSSIBLE production/QA combinations, not mandatory sprite frames:
animation frame counts, part applicability and licensing remain unapproved.
"""
import argparse
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
MANIFEST = "kestrel-sprite-production-v89.json"
NAME = re.compile(r"^[a-z0-9_]+$")

def load(path):
    return json.loads((DATA / path).read_text(encoding="utf-8"))

def slug_ok(part):
    if not NAME.fullmatch(part):
        raise ValueError("Invalid asset path segment: " + repr(part))
    return part

def workorders():
    d = load(MANIFEST)
    if d["version"] != "v0.89":
        raise ValueError("Canonical art manifest version mismatch")
    for role in d["targetRoles"]:
        eid = slug_ok(role["gameEntityId"])
        for direction in role["directionSet"]:
            direction = slug_ok(direction)
            for anim in role["animationStates"]:
                anim = slug_ok(anim)
                for part in role["detachedSpriteParts"]:
                    part = slug_ok(part)
                    yield {
                        "jobId": f"kestrel89:role:{eid}:{direction}:{anim}:{part}",
                        "sourceManifest": "data/" + MANIFEST,
                        "sourceEntityId": eid,
                        "subjectKind": "original_creature_candidate",
                        "designSource": role["designSource"],
                        "direction": direction,
                        "animation": anim,
                        "part": part,
                        "instanceId": "",
                        "assetPathTemplate": f"assets/original/kestrel9/{eid}/{direction}/{anim}/{part}_{{frame_000}}.png",
                        "productionStatus": "MISSING",
                        "requiresDesignSignoff": True,
                        "requiresRightsReview": True,
                        "conditionalPartSlot": True,
                        "frameCountDefined": False,
                        "approvedFrames": 0,
                        "generatedPngFiles": 0,
                        "completionEvidence": "NONE",
                    }
    for family in d["environmentFamilies"]:
        sid = slug_ok(family["id"])
        for n in range(1, family["instanceCount"] + 1):
            instance = f"site_{n:02d}"
            for part in family["requiredSeparatedArt"]:
                part = slug_ok(part)
                yield {
                    "jobId": f"kestrel89:environment:{sid}:{instance}:{part}",
                    "sourceManifest": "data/" + MANIFEST,
                    "sourceEntityId": sid,
                    "subjectKind": "original_environment_candidate",
                    "designSource": "original_outpost_runtime",
                    "direction": "site_specific",
                    "animation": "conditional",
                    "part": part,
                    "instanceId": instance,
                    "assetPathTemplate": f"assets/original/kestrel9/environment/{sid}/{instance}/{part}_{{frame_000}}.png",
                    "productionStatus": "MISSING",
                    "requiresDesignSignoff": True,
                    "requiresRightsReview": True,
                    "conditionalPartSlot": True,
                    "frameCountDefined": False,
                    "approvedFrames": 0,
                    "generatedPngFiles": 0,
                    "completionEvidence": "NONE",
                }

def summarize(rows, manifest):
    kinds = Counter(r["subjectKind"] for r in rows)
    sources = Counter(r["sourceEntityId"] for r in rows)
    return {
        "version": "v0.89",
        "scope": "Conditional production/QA slots only; no PNG output and no implied 1:1 approval",
        "totalCandidateSlots": len(rows),
        "originalCreatureCandidateSlots": kinds["original_creature_candidate"],
        "environmentCandidateSlots": kinds["original_environment_candidate"],
        "roleCount": len(manifest["targetRoles"]),
        "environmentFamilyCount": len(manifest["environmentFamilies"]),
        "environmentInstanceCount": sum(x["instanceCount"] for x in manifest["environmentFamilies"]),
        "directionalTurnaroundSlots": manifest["quality"]["directionalTurnaroundSlots"],
        "animationDirectionSlots": manifest["quality"]["animationDirectionSlots"],
        "sourceEntities": len(sources),
        "uniqueWorkorderIds": len(set(r["jobId"] for r in rows)),
        "completedPngFiles": sum(r["generatedPngFiles"] for r in rows),
        "approvedFrames": sum(r["approvedFrames"] for r in rows),
        "productionReady": sum(r["productionStatus"] != "MISSING" for r in rows),
        "warning": "Each part/state combination is a CONDITIONAL slot; an artist must validate applicable parts and exact frames before producing assets."
    }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--summary", action="store_true", help="Only show verified counts")
    parser.add_argument("--csv", action="store_true", help="Stream output to a CSV research file")
    args = parser.parse_args()
    manifest = load(MANIFEST)
    rows = list(workorders())
    counts = summarize(rows, manifest)
    if counts["uniqueWorkorderIds"] != counts["totalCandidateSlots"]:
        raise ValueError("Duplicate candidate job IDs")
    if args.summary:
        print(json.dumps(counts, ensure_ascii=False, indent=2))
    elif args.csv:
        writer = csv.DictWriter(sys.stdout, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    else:
        print(json.dumps({"summary": counts, "workorders": rows}, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
