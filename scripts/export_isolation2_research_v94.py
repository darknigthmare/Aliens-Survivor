#!/usr/bin/env python3
"""Alien: Isolation 2 (June–November 2026) pre-alpha: 304 RESEARCH QA tasks, no assets produced."""
import argparse
import csv
import json
import sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/"data/franchise/references/isolation2-prealpha-official-audit-v94.json"
PHASES=[
 "source_and_release_edition",
 "identify_characters_locations_and_entities",
 "authenticate_prealpha_screenshot_or_demo_frame",
 "analyze_animation_interaction_or_enemy_behavior",
 "separate_props_projectiles_audio_vfx_if_applicable",
 "check_silhouette_and_actual_supported_views",
 "review_copyright_and_redistribution_rights",
 "decide_future_gameplay_integration_or_exclusion"
]
def data():return json.loads(SOURCE.read_text(encoding="utf-8"))
def rows():
    registry=data()
    for x in registry["records"]:
        for phase in PHASES:
            yield {
              "id":x["id"]+":"+phase,
              "entityId":x["id"],
              "sourceWork":"Alien: Isolation 2 (announced 2026)",
              "name":x["name"],
              "category":x["kind"],
              "evidenceState":x["evidenceStatus"],
              "releaseState":"UNRELEASED_DATE_TBD",
              "sourceIds":"|".join(x["sourceIds"]),
              "qaPhase":phase,
              "status":"UNASSESSED",
              "sourceFramesInspected":0,
              "approvedSprites":0,
              "rightsCleared":False,
              "productionAllowed":False,
              "fullGameModelAvailable":False,
              "completionEvidence":"NONE"
            }
def summary():
    registry=data()
    allrows=list(rows())
    return {
      "version":"v0.94",
      "officialGame":"Alien: Isolation 2",
      "releaseStatus":registry["media"]["releaseStatus"],
      "referenceSubjects":len(registry["records"]),
      "sources":len(registry["sourceIndex"]),
      "conditionalQAStagesPerSubject":len(PHASES),
      "conditionalResearchTasks":len(allrows),
      "uniqueTaskIds":len({x["id"] for x in allrows}),
      "fullyValidatedGameFrames":0,
      "approvedSprites":0,
      "gameplayIntegrated":0,
      "rightsCleared":0,
      "warning":"Pre-alpha research only. No official sprites or released campaign levels created."
    }
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--summary",action="store_true")
    parser.add_argument("--csv",action="store_true")
    args=parser.parse_args()
    if args.summary:print(json.dumps(summary(),ensure_ascii=False,indent=2))
    elif args.csv:
        w=None
        for r in rows():
            if w is None:
                w=csv.DictWriter(sys.stdout,fieldnames=list(r));w.writeheader()
            w.writerow(r)
    else:print(json.dumps({"summary":summary(),"rows":list(rows())},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
