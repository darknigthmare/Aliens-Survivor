#!/usr/bin/env python3
"""96 source crosswalk rows; not duplicate v98 sprite review workorders."""
from pathlib import Path
import csv
import json
import sys
ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-p2-source-differential-v99.json"
COLUMNS=("id","name","originalTaxonomy","preciseOriginalWork","identityClassification","sourceConfidence","legacyWrongGenericGameCategory","supplementalSourceUrls","visualAtomicParts","identityEditionWarning","inheritExistingV98Tasks","rightsCleared","visual1to1Approved")
def rows():
    d=json.loads(P.read_text())
    for x in d["rows"]:
        yield {col:("|".join(x[col]) if isinstance(x.get(col),list) else x.get(col)) for col in COLUMNS}
def summary():
    d=json.loads(P.read_text())
    return {"version":d["version"],"rows":len(d["rows"]),"falseVideoGameLinks":d["summary"]["falseGenericVideoGameCategory"],
            "subjectSpecific":d["summary"]["sourceSpecificFollowups"],"unknownMedia":d["summary"]["stillOriginalWorkUnresolved"],
            "existingQATasksReferenced":d["summary"]["alreadyExistingV98QAOrdersRetained"],"approvedSprites":0}
if __name__=="__main__":
    if "--summary" in sys.argv:
        print(json.dumps(summary(),ensure_ascii=False,indent=2))
    elif "--csv" in sys.argv:
        w=csv.DictWriter(sys.stdout,fieldnames=COLUMNS)
        w.writeheader();w.writerows(rows())
    else:
        print(json.dumps({"summary":summary(),"rows":list(rows())},ensure_ascii=False,indent=2))
