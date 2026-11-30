#!/usr/bin/env python3
"""Verify canonical Alien_base media matrix v91, 6 shards, 31 RPG source topics and safe workorders."""
from pathlib import Path
import hashlib
import importlib.util
import json

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "data/franchise/references"
PINS = {
  "all-media-work-label-matrix-v91.json": "39614870822beb9a97207aa8c27299a712afa8a5",
  "rpg-evolved-edition-release-gates-v91.json": "7632a7759aa690811eb392eb30fcb90e9b58c6f9",
  "audit-v91/work-label-shard-01.json": "5b31aef74fb4274922539d36b50ecaf930e33e74",
  "audit-v91/work-label-shard-02.json": "8fa10ae03f5c6c521f086b118790c9e8051ea4dc",
  "audit-v91/work-label-shard-03.json": "e0b3b0a725ef4c25313fa0c5ad88b000c7b64e0e",
  "audit-v91/work-label-shard-04.json": "4646a680a7b3687c1a8bc0d5fbb8d0b0a3c23183",
  "audit-v91/work-label-shard-05.json": "d733fb0c6ab0f5777698f935e104878ff28925fc",
  "audit-v91/work-label-shard-06.json": "63bb3f4b38398903cde490fd339608475d4865bb"
}
def read(name): return json.loads((BASE/name).read_bytes())
def git_blob(data): return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()

def validate():
    for path, sha in PINS.items():
        data=(BASE/path).read_bytes()
        assert git_blob(data)==sha, ("mismatched Alien_base blob",path)
    matrix=read("all-media-work-label-matrix-v91.json")
    assert matrix["schemaVersion"]==2 and matrix["version"]=="v0.91"
    assert matrix["metrics"]["totalWorkOrEditionLabels"]==354
    assert matrix["metrics"]["historicalWorkFieldLabels"]==333
    assert matrix["metrics"]["newWorkFieldLabelsFromV90"]==21
    assert matrix["metrics"]["workFacetCheckSlots"]==3540
    assert len(matrix["facets"])==10 and len(matrix["shards"])==6
    rows=[]
    for i, index in enumerate(matrix["shards"], 1):
        assert index["path"].endswith(f"audit-v91/work-label-shard-{i:02d}.json")
        part=read(f"audit-v91/work-label-shard-{i:02d}.json")
        assert part["version"]=="v0.91" and part["shardIndex"]==i
        assert len(part["labels"])==index["labelCount"]==59
        rows.extend(part["labels"])
    assert len(rows)==len({x["id"] for x in rows})==354
    assert len({x["normalizedWorkLabel"] for x in rows})==354
    assert sum(x["archiveFieldOccurrences"] for x in rows)==396
    assert sum(len(x["v90SpecificTargetIds"]) for x in rows)==59
    assert sum(not x["detectedInHistoricalManifest"] for x in rows)==21
    for work in rows:
        assert not work["completedMediaAudit"] and not work["productionApproved"]
        assert not work["rightsCleared"] and work["certifiedNewCastes"]==0
        assert work["checklistStatus"]=="UNASSESSED"
        assert len(work["checklistFacets"])==10
        for i, item in enumerate(work["checklistFacets"]):
            assert item["facet"]==matrix["facets"][i] and item["status"]=="UNASSESSED"
            assert item["primaryMediaProof"]==[]
            assert item["verifiedFramesOrPanels"]==item["acceptedAngles"]==item["spriteFiles"]==item["licensedAssets"]==0
    rpg=read("rpg-evolved-edition-release-gates-v91.json")
    assert len(rpg["records"])==rpg["counts"]["topicRecords"]==31
    assert rpg["counts"]["products"]==8 and rpg["counts"]["unreleasedPreorders"]==5
    assert len(rpg["sourceIndex"])==8
    for row in rpg["records"]:
        assert not row["exactModelsVerified"] and not row["individualRosterConfirmed"]
        assert row["approvedViews"]==[] and row["verifiedAnimations"]==[]
        assert not row["spriteProduced"] and not row["gameplayImplemented"] and not row["rightsCleared"]
    source=ROOT/"scripts/export_all_media_workorders_v91.py"
    spec=importlib.util.spec_from_file_location("work_export",source)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    summary=module.summary()
    assert summary["workLabelFacets"]==3540
    assert summary["rpgEditionTopics"]==31
    assert summary["conditionalResearchWorkorders"]==summary["uniqueWorkorderIds"]==3571
    assert summary["finishedSprites"]==summary["productionEnabled"]==0
    old=read("all-media-specific-gaps-v90.json")
    assert len(old["targets"])==59
    backlog=json.loads((ROOT/"data/art-backlog.v1.json").read_bytes())
    assert backlog["count"]==len(backlog["tasks"])==125
    return {"ok":True,"version":"v0.91","workLabels":354,"sourceArchives":97,"reviewFacets":3540,"RPGSourceTopics":31,"conditionalWorkorders":3571,"oldArtEntities":125,"approvedSprites":0}
if __name__=="__main__": print(json.dumps(validate(),ensure_ascii=False,indent=2))
