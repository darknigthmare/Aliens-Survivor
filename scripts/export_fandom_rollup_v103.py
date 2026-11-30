#!/usr/bin/env python3
"""Export a 214-row named evidence index. No new historical QA workorders and no copyrighted images."""
import csv
import json
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-214-evidence-rollup-v103.json"

def summary(d):
    return {"version":d["version"],"selectedCommunityNames":len(d["rows"]),
            "originalQAReferences":d["counts"]["existingV92QaTasksReferenced"],
            "newQATasks":d["counts"]["additionalHistoricalQaStages"],
            "certifiedSprites":d["counts"]["approvedSprites"],
            "tierCounts":d["evidenceTierCounts"]}
def rows(d):
    for x in d["rows"]:
        yield {"id":x["id"],"name":x["name"],"priority":x["originalPriority"],
               "identity":x["identityScope"],"work":x["attributedWorkOrEdition"] or "",
               "sourceTier":x["sourceResearchTier"],"sourceManifest":x["researchManifest"],
               "oldQAStagesCount":len(x["oldQaStagesRetained"]),
               "approvedVisual":False,"implementedInGame":False,"rightsCleared":False}
if __name__=="__main__":
    d=json.loads(P.read_text())
    if "--summary" in sys.argv:
        print(json.dumps(summary(d),ensure_ascii=False,indent=2))
    elif "--csv" in sys.argv:
        a=list(rows(d))
        assert len(a)==214
        w=csv.DictWriter(sys.stdout,fieldnames=list(a[0]))
        w.writeheader();w.writerows(a)
    else:
        print(json.dumps({"summary":summary(d),"rows":list(rows(d))},ensure_ascii=False,indent=2))
