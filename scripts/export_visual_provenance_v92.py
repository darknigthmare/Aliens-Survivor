#!/usr/bin/env python3
"""Export source QA escalations only; NEVER generate or approve Alien media images."""
import argparse
import csv
import json
import sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
FILE=ROOT/"data/franchise/references/all-media-image-identity-escalations-v92.json"
def load():return json.loads(FILE.read_text(encoding="utf-8"))
def rows():
    for x in load()["checks"]:
        yield {
          "qaId":x["id"],"sourceWorkorderId":x["sourceWorkorderId"],
          "mediaFamily":x["mediaFamily"],"work":x["work"],"name":x["name"],
          "kind":x["kind"],"edition":x["edition"],
          "evidenceFlags":"|".join(x["flags"]),
          "actionList":"|".join(x["requiredActions"]),
          "priorSourceUrlCount":x["priorSourceUrlCount"],
          "centralSameNameCount":x["centralSameNameCount"],
          "thumbnailLeadCount":x["thumbnailLeadCount"],
          "status":"QUARANTINED_PENDING_DIRECT_REVIEW",
          "sourceFramesVerified":0,"approvedViews":0,"completedPngFiles":0,
          "reuseRightsCleared":False,"productionAllowed":False
        }
def summary():
    d=load()
    return {"version":"v0.92","sourceWorkorders":d["quality"]["priorWorkorders"],
      "quarantinedQA":len(d["checks"]),"missingURL":d["quality"]["missingDirectSourceUrl"],
      "nameCollision":d["quality"]["centralNameCollision"],
      "thumbnailOnly":d["quality"]["thumbnailOnlyLead"],
      "crossMediaBoundaries":len(d["ambiguousCrossMediaBoundaries"]),
      "completedPngFiles":0,"approvedViews":0,"productionAllowed":0}
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--summary",action="store_true")
    parser.add_argument("--csv",action="store_true")
    args=parser.parse_args()
    if args.summary:print(json.dumps(summary(),ensure_ascii=False,indent=2))
    elif args.csv:
        w=None
        for row in rows():
            if w is None:
                w=csv.DictWriter(sys.stdout,fieldnames=list(row))
                w.writeheader()
            w.writerow(row)
    else:print(json.dumps({"summary":summary(),"rows":list(rows())},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
