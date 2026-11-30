#!/usr/bin/env python3
"""Export Fandom P2 v98 source QA orders; never rasterize/reuse external images."""
import csv
import json
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-p2-media-edition-triage-v98.json"
STAGES=(
    "identify_exact_source_and_original_work",
    "verify_edition_date_and_alias",
    "locate_original_game_or_screen_frame",
    "decompose_moving_parts_projectiles_and_hitboxes",
    "compare_authentic_multiview_sources_and_palette",
    "rights_and_production_signoff",
)
def load():
    return json.loads(P.read_text())
def orders(d=None):
    if d is None: d=load()
    for x in d["records"]:
        for i,stage in enumerate(STAGES,1):
            yield {
                "taskId":f"fandom-v98-{x['id']}-qa-{i:02d}",
                "entityId":x["id"],
                "name":x["name"],
                "media":x["mediaOrEdition"] or "UNRESOLVED_SOURCE",
                "taxonomy":x["correctedTaxonomy"],
                "stage":stage,
                "sourceRefs":"|".join(x["additionalSourceIds"]),
                "sourceEvidenceTier":x["evidenceTier"],
                "visualPartCandidates":"|".join(x["visualAtomicParts"]),
                "status":"RESEARCH_ONLY",
                "productionAllowed":False,
                "approvedSpritePNG":False,
                "rightsCleared":False,
            }
def summary(d=None):
    if d is None: d=load()
    a=list(orders(d))
    return {"version":d["version"],"originalP2":len(d["records"]),
            "researchQAOrders":len(a),"stagesPerEntity":len(STAGES),
            "subjectSpecificLeads":d["summary"]["subjectSpecificResearchLeads"],
            "onlyCommunityCategory":d["summary"]["communityCategoryOnly"],
            "licensedPNGFiles":0,"productionReady":0}
if __name__=="__main__":
    d=load()
    if "--summary" in sys.argv:
        print(json.dumps(summary(d),ensure_ascii=False,indent=2))
    elif "--csv" in sys.argv:
        w=csv.DictWriter(sys.stdout,fieldnames=("taskId","entityId","name","media","taxonomy","stage","sourceRefs","sourceEvidenceTier","visualPartCandidates","status","productionAllowed","approvedSpritePNG","rightsCleared"))
        w.writeheader()
        w.writerows(orders(d))
    else:
        print(json.dumps({"summary":summary(d),"workorders":list(orders(d))},ensure_ascii=False,indent=2))
