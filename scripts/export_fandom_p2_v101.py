#!/usr/bin/env python3
"""Export a 60-row P2 source review overlay. Does not duplicate existing v98 QA tasks or download images."""
import csv
import json
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-p2-remaining-crosswalk-v101.json"

def summary(d):
    return {
        "version":d["version"],"remainingP2Examined":len(d["records"]),
        "specificSourceLeads":d["counts"]["newSubjectSpecificResearchLeads"],
        "stillCategoryOnly":d["counts"]["stillCategoryOnly"],
        "priorWorkordersReused":sum(len(r["priorQaTaskIds"]) for r in d["records"]),
        "newWorkordersCreated":0,"newApprovedSpritePNGs":0,
    }

def rows(d):
    for x in d["records"]:
        yield {
            "originId":x["originId"],"name":x["name"],"originTaxonomy":x["originTaxonomy"],
            "work":x["linkedWork"] or "UNRESOLVED",
            "identity":x["identityClassification"],"sourceTier":x["sourceAttributionTier"],
            "urls":"|".join(s["url"] for s in x["additionalSourceLinks"]),
            "parts":"|".join(x["partCandidates"]),
            "reusedQaTaskIds":"|".join(x["priorQaTaskIds"]),
            "status":"RESEARCH_ONLY","productionAllowed":False,"licensedMediaCopied":False,
        }

if __name__=="__main__":
    d=json.loads(P.read_text())
    if "--summary" in sys.argv:
        print(json.dumps(summary(d),ensure_ascii=False,indent=2))
    elif "--csv" in sys.argv:
        items=list(rows(d))
        assert len(items)==60
        w=csv.DictWriter(sys.stdout,fieldnames=list(items[0]))
        w.writeheader();w.writerows(items)
    else:
        print(json.dumps({"summary":summary(d),"rows":list(rows(d))},ensure_ascii=False,indent=2))
