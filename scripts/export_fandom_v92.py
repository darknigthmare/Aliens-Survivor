#!/usr/bin/env python3
"""Fandom community leads -> research/QA CSV, NEVER new game entities or licensed art."""
from pathlib import Path
import argparse
import csv
import json
import sys
from collections import Counter

ROOT=Path(__file__).resolve().parents[1]
TRIAGE=ROOT/"data/franchise/references/fandom-audit-triage-v92.json"
def get():
    return json.loads(TRIAGE.read_text(encoding="utf-8"))

def workorders():
    data=get()
    assert data["version"]=="v0.92" and len(data["targets"])==214
    for target in data["targets"]:
        for phase in target["qaStages"]:
            yield {
                "taskId":"fandom-v92:"+target["id"]+":"+phase,
                "entityId":"fandom-v92:"+target["id"],
                "name":target["name"],
                "taxonomy":target["taxonomy"],
                "priority":target["priority"],
                "presence":target["presenceInterpretation"],
                "mediaEditionLead":target["workLead"] or "UNDETERMINED",
                "continuityGate":target["sourceContinuityGate"],
                "sourceUrl":target["strongerSources"][0] if target["strongerSources"] else target["sourceCategoryUrls"][0],
                "sourceCategoryUrls":";".join(target["sourceCategoryUrls"]),
                "sourcePartCandidates":";".join(target["neededOriginalVisualParts"]),
                "stage":phase,
                "origin":"FANDOM_V92_COMMUNITY_RESEARCH_NOT_ROSTER",
                "status":"MISSING",
                "proofLevel":"WIKI_LEAD_NEEDS_PRIMARY_MEDIA",
                "spriteProduced":False,
                "licenseCleared":False,
                "productionAllowed":False,
                "confirmedNewCaste":False,
                "completionEvidence":"NONE",
            }

def summary(rows):
    return {"version":"v0.92",
            "sourceSelectedNames":214,
            "sourceCategories":13,
            "totalReviewOnlyWorkorders":len(rows),
            "researchSubjects":len(set(x["entityId"] for x in rows)),
            "stagesPerSubject":6,
            "prioritySubjects":dict(Counter(x["priority"] for x in rows if x["stage"]=="identify_exact_title_version_character_or_object")),
            "newBiologicalCastesCertified":0,
            "approvedSpritePNGs":0,
            "productionTasksEnabled":0,
            "scope":"Fandom/Xenopedia lead, not verified licensed game character, art or film biology"}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--summary",action="store_true")
    parser.add_argument("--csv",action="store_true")
    args=parser.parse_args()
    rows=list(workorders())
    if len(rows)!=1284 or len(set(r["taskId"] for r in rows))!=1284:
        raise ValueError("Invalid Fandom source crosswalk workorders")
    if args.summary:
        print(json.dumps(summary(rows),ensure_ascii=False,indent=2))
    elif args.csv:
        w=csv.DictWriter(sys.stdout,fieldnames=list(rows[0]))
        w.writeheader();w.writerows(rows)
    else:
        print(json.dumps({"summary":summary(rows),"workorders":rows},ensure_ascii=False,indent=2))

if __name__=="__main__":
    main()
