#!/usr/bin/env python3
"""Source-traceable RESEARCH checklist for 354 work labels and 31 RPG edition topics.
A work label is not necessarily a licensed work or a unique character.
"""
import argparse
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "data/franchise/references"
INDEX = "all-media-work-label-matrix-v91.json"
RPG = "rpg-evolved-edition-release-gates-v91.json"

def read(name):
    return json.loads((DIR / name).read_text(encoding="utf-8"))

def labels():
    matrix = read(INDEX)
    if matrix["version"] != "v0.91" or len(matrix["shards"]) != 6:
        raise ValueError("Unexpected matrix or shard count")
    for item in matrix["shards"]:
        path = item["path"]
        marker = "/2026-11-30/"
        if marker not in path:
            raise ValueError("Noncanonical shard " + path)
        local = path.split(marker, 1)[1]
        shard = read(local)
        if shard["version"] != "v0.91" or len(shard["labels"]) != item["labelCount"]:
            raise ValueError("Shard changed " + local)
        yield from shard["labels"]

def workorders():
    matrix = read(INDEX)
    for work in labels():
        for facet in work["checklistFacets"]:
            yield {
                "taskId": work["id"] + ":" + facet["facet"],
                "sourceType": "ARCHIVED_WORK_LABEL_RESEARCH",
                "workId": work["id"],
                "workLabel": work["displayWorkLabel"],
                "mediaEditionEvidence": "HISTORICAL_REGISTER_OR_V90_LEAD_ONLY",
                "linkedV90Targets": "|".join(work["v90SpecificTargetIds"]),
                "archiveFiles": "|".join(work["archiveSourcePaths"]),
                "referenceSource": "data/franchise/references/" + INDEX,
                "facet": facet["facet"],
                "status": "UNASSESSED",
                "modelFramesVerified": 0,
                "visualRightsCleared": False,
                "productionAllowed": False,
                "approvedSprites": 0,
                "completionEvidence": "NONE",
            }
    rpg = read(RPG)
    for x in rpg["records"]:
        yield {
            "taskId": x["id"] + ":source_release_edition",
            "sourceType": "2025_2026_RPG_EDITION_VERIFICATION",
            "workId": x["id"],
            "workLabel": x["work"],
            "mediaEditionEvidence": x["publicationGate"],
            "linkedV90Targets": "",
            "archiveFiles": "",
            "referenceSource": "data/franchise/references/" + RPG,
            "facet": x["name"] + " [" + x["kind"] + "]",
            "status": "UNASSESSED",
            "modelFramesVerified": 0,
            "visualRightsCleared": False,
            "productionAllowed": False,
            "approvedSprites": 0,
            "completionEvidence": "NONE",
        }

def summary():
    rows = list(workorders())
    w = sum(x["sourceType"] == "ARCHIVED_WORK_LABEL_RESEARCH" for x in rows)
    r = len(rows) - w
    ids = {x["taskId"] for x in rows}
    return {
        "version": "v0.91",
        "workLabels": 354,
        "workLabelFacets": w,
        "rpgEditionTopics": r,
        "conditionalResearchWorkorders": len(rows),
        "uniqueWorkorderIds": len(ids),
        "finishedSprites": sum(x["approvedSprites"] for x in rows),
        "productionEnabled": sum(x["productionAllowed"] for x in rows),
        "warning": "Research tasks ONLY. Labels may denote variants/platforms. No official creatures, asset files or rights are created.",
    }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--summary", action="store_true")
    parser.add_argument("--csv", action="store_true")
    args = parser.parse_args()
    if args.summary:
        print(json.dumps(summary(), ensure_ascii=False, indent=2))
    elif args.csv:
        writer = None
        for row in workorders():
            if writer is None:
                writer = csv.DictWriter(sys.stdout, fieldnames=list(row))
                writer.writeheader()
            writer.writerow(row)
    else:
        print(json.dumps({"summary": summary(), "workorders": list(workorders())}, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
