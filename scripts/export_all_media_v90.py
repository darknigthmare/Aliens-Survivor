#!/usr/bin/env python3
"""Export 59 cross-media omission leads as 472 RESEARCH workorders (never assets)."""
import argparse
import csv
import json
import sys
from collections import Counter
from pathlib import Path
from build_production_workorders import build

ROOT = Path(__file__).resolve().parents[1]
GAPS = ROOT / "data/franchise/references/all-media-specific-gaps-v90.json"

def get():
    gap = json.loads(GAPS.read_text(encoding="utf-8"))
    byid = {"media-v90:" + item["id"]: item for item in gap["targets"]}
    source_index = gap["sourceIndex"]
    base = build()
    result = []
    for row in base["workorders"]:
        if row["origin"] != "media_v90_crossmedia_research_only_not_playable":
            continue
        target = byid[row["entityId"]]
        links = [source_index[key]["url"] for key in target["sourceIds"]]
        result.append({
            **row,
            "work": target["work"],
            "mediaGroup": target["mediaGroup"],
            "mediaKind": target["kind"],
            "sourceIds": target["sourceIds"],
            "sourceUrls": links,
            "modelVisualStatus": target["visualAccuracyStatus"],
            "verifiedModels": len(target["approvedViews"]),
            "generatedPngFiles": len(target["approvedSprites"]),
            "universalNewCaste": target["globalNewCaste"],
        })
    if len(result) != 472 or len(byid) != 59:
        raise ValueError("v90 source/works count drift")
    ids = {x["taskId"] for x in result}
    if len(ids) != 472 or any(x["productionAllowed"] or x["completionEvidence"] for x in result):
        raise ValueError("v90 IDs or false delivery")
    return gap, result

def summary(gap, rows):
    groups = Counter(row["mediaGroup"] for row in rows)
    return {
        "version": "v0.90",
        "scope": "59 media evidence leads * 8 research stages, not character sprites, canon castes or gameplay",
        "mediaFamilies": len(gap["families"]),
        "detailedLeads": len(gap["targets"]),
        "sourceUrlsIndexed": len(gap["sourceIndex"]),
        "workorders": len(rows),
        "byMediaGroup": dict(sorted(groups.items())),
        "finishedSprites": sum(r["generatedPngFiles"] for r in rows),
        "viewsApproved": sum(r["verifiedModels"] for r in rows),
        "gameplayApproved": 0,
    }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", action="store_true")
    parser.add_argument("--summary", action="store_true")
    args = parser.parse_args()
    gap, rows = get()
    totals = summary(gap, rows)
    if args.summary:
        print(json.dumps(totals, ensure_ascii=False, indent=2))
    elif args.csv:
        fields = list(rows[0])
        writer = csv.DictWriter(sys.stdout, fieldnames=fields)
        writer.writeheader()
        for row in rows:
            writer.writerow({
                **row,
                "partSeparation": "|".join(row["partSeparation"]),
                "completionEvidence": "",
                "sourceIds": "|".join(row["sourceIds"]),
                "sourceUrls": "|".join(row["sourceUrls"]),
            })
    else:
        print(json.dumps({"summary": totals, "workorders": rows}, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
