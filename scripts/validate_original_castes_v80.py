#!/usr/bin/env python3
"""v0.80: verify exact Alien_base source mirror and original-asset QA state."""
from __future__ import annotations
import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
REFERENCE=ROOT/"data/franchise/references/original-caste-deep-dive-v80.json"
ART=ROOT/"data/art-backlog.v1.json"
ORIGINAL=ROOT/"data/original-expansion.json"
EXPECTED_SHA="0b04df6dbab99fe73a3c3d2392aec6bf41ff7e97"

def git_blob_sha(raw: bytes) -> str:
    return hashlib.sha1(b"blob "+str(len(raw)).encode("ascii")+b"\0"+raw).hexdigest()

def validate() -> dict:
    raw=REFERENCE.read_bytes()
    assert git_blob_sha(raw)==EXPECTED_SHA, "Alien_base v0.80 source SHA drift"
    d=json.loads(raw)
    art=json.loads(ART.read_text(encoding="utf-8"))
    original=json.loads(ORIGINAL.read_text(encoding="utf-8"))
    assert d["schemaVersion"]=="1.0.0" and d["version"]=="v0.80"
    assert len(d["specificResearchDossiers"])==18
    assert len(d["kestrelCandidateMorphologies"])==6
    assert len(d["sources"])==14
    assert len({r["id"] for r in d["specificResearchDossiers"]})==18
    assert len({r["id"] for r in d["kestrelCandidateMorphologies"]})==6
    assert d["quality"]["newConfirmedBiologicalCastes"]==0
    for field in ("validatedFrames","approvedSprites","licensedThirdPartyArtCopied","gameplayIntegrated"):
        assert d["quality"][field]==0, field
    for r in d["specificResearchDossiers"]:
        assert r["sourceIds"] and all(x in d["sources"] for x in r["sourceIds"])
        assert r["sourceNameApproved"] is False
        assert r["rightsCleared"] is False
        assert r["approvedVisualViews"] == [] and r["spriteProduced"] is False
        assert r["mediaVersionConfirmedByFrames"] is False
    assert art["count"]==len(art["tasks"])==125, "Do not duplicate existing art jobs"
    assert len({t["taskId"] for t in art["tasks"]})==125
    game_enemy_ids={e["id"] for e in original["enemies"]}
    touched=[]
    for r in d["kestrelCandidateMorphologies"]:
        parent=r["parentGameEnemyId"]
        assert parent in game_enemy_ids
        row=next(t for t in art["tasks"] if t["entityId"]==parent)
        spec=row["casteCandidateV80"]
        assert row["continuity"]=="ORI" and row["category"]=="enemies"
        assert spec["id"]==r["id"] and spec["name"]==r["name"]
        assert spec["sourceSha"]==EXPECTED_SHA
        assert spec["morphology"]==r["distinctVisualAnatomy"]
        assert spec["animations"]==r["animationInventory"]
        assert spec["perspectives"]==r["requiredModelViews"]
        assert all(p in row["partSeparation"] for p in r["detachedArtParts"])
        assert not spec["biologicalCasteConfirmed"] and not spec["gameplayImplemented"]
        assert spec["approvedViewCount"]==0 and spec["finalSpritesCreated"]==0
        assert row["productionStatus"]=="MISSING" and row["visualQA"]=="not_assessed"
        assert row["referenceStatus"]=="original_morphology_brief_prepared_unapproved"
        touched.append(row["taskId"])
    assert len(set(touched))==6
    assert sum("casteCandidateV80" in t for t in art["tasks"])==6
    assert all(t["productionStatus"]=="MISSING" for t in art["tasks"])
    return {"ok":True,"version":"v0.80","sourceSha":EXPECTED_SHA,
            "mediaResearchDossiers":18,"originalMorphologyBriefs":6,
            "updatedArtTasks":len(touched),"totalArtTasks":125,
            "approvedViews":0,"finalSprites":0,"newOfficialCastes":0}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
