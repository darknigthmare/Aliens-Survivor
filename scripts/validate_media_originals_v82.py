#!/usr/bin/env python3
"""Survivor v82: verify source blob, v79/v81 complement, edition boundaries, no certified sprite fiction."""
from pathlib import Path
from collections import Counter
import hashlib,json
ROOT=Path(__file__).resolve().parents[1]
SRC="data/franchise/references/media-original-complementary-visual-queue-v82.json"
PIN="69f59858301ad94eadb18c68d73483dc16c4dd41"
def get(p): return json.loads((ROOT/p).read_text(encoding="utf-8"))
def validate():
    raw=(ROOT/SRC).read_bytes()
    blob=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
    assert blob==PIN,("alien_base canonical blob mismatch",blob)
    data=json.loads(raw)
    v79=get("data/franchise/references/original-caste-variant-gap-v79.json")
    v81=get("data/franchise/references/game-original-visual-queue-v81.json")
    assert len(v79["mediaOriginals"])==37 and len(v81["organismTargets"])==16
    rows=data["remainingMorphologyLeads"]
    assert data["version"]=="v0.82" and data["asOf"]=="2026-11-30"
    assert len(rows)==21 and len(data["atomicAttackAndEquipmentEffects"])==6
    source_ids=set(data["sources"])
    assert len(source_ids)==14
    legacy={x["id"]:x for x in v79["mediaOriginals"]}
    previously={"missing-v79-%03d"%n for n in list(range(1,16))+[23]}
    added={x["priorCandidateId"] for x in rows}
    assert len(added)==21 and not added.intersection(previously)
    assert added|previously==set(legacy)
    assert len({x["id"] for x in rows})==21
    assert Counter(x["sourceGroup"] for x in rows)=={
        "KON90_JP_WORLD":4,"EXT03_K_SERIES":3,"INF11_NDS":2,"SNES93":3,"KEN92_98":9}
    for x in rows:
        assert x["name"]==legacy[x["priorCandidateId"]]["name"]
        assert x["medium"]==legacy[x["priorCandidateId"]]["work"]
        assert len(x["sourceIds"])>=2 and set(x["sourceIds"])<=source_ids
        assert len(x["spritePlan"]["separateParts"])>=4
        assert len(x["spritePlan"]["requiredViews"])>=6
        assert not x["spritePlan"]["approvedFrames"] and not x["spritePlan"]["approvedViews"]
        assert x["spritePlan"]["status"]=="RESEARCH_ONLY_MISSING"
        assert not any([x["canonicalPromotion"],x["sourceImagesCopied"],x["mediaFrameInspected"],
                        x["combat"]["gameplayImplemented"],x["spritePlan"]["rightsCleared"]])
        if x["classification"].startswith("collector"):
            assert "COLLECTIBLE_NOT_GAME_CANON" in x["boundaryFlags"]
        if x["gameplayReferenceLead"]:
            assert x["gameplayReferenceLead"]["timeType"]=="uploader_chapter_timestamp_unwatched"
    for item in data["atomicAttackAndEquipmentEffects"]:
        assert len(item["sourceIds"])>=2 and set(item["sourceIds"])<=source_ids
        assert len(item["parts"])>=4
        assert not item["visualReferenceApproved"] and not item["spriteProduced"]
        assert not item["gameplayIntegrated"] and not item["licensedAssetCopied"]
    assert all(s["url"].startswith("https://") for s in data["sources"].values())
    checks=data["checks"]
    assert (checks["priorCandidates"],checks["coveredInV81"],checks["newComplementLeads"],checks["allCandidatesIndexedAfterV82"])==(37,16,21,37)
    assert all(checks[z]==0 for z in ("newCanonicalCasteClaims","newFinalSprites","checkedFrameCount","approvedModelViews","rightsCleared"))
    import sys, subprocess
    proc=subprocess.run([sys.executable,str(ROOT/"scripts/build_production_workorders.py")],
                        capture_output=True,text=True,check=True)
    work=json.loads(proc.stdout)
    extra=[x for x in work["workorders"] if x["origin"]=="media_v82_research_only_not_playable"]
    older=[x for x in work["workorders"] if x["origin"]=="media_reference_only_not_playable_roster"]
    assert work["artEntityCount"]==125 and work["mediaResearchEntityCount"]==18
    assert work["mediaV82ResearchEntityCount"]==21 and work["mediaV82EffectsCount"]==6
    assert len(extra)==216 and len(older)==144
    assert len({x["taskId"] for x in extra})==216
    assert len({x["entityId"] for x in extra})==27
    assert all(x["status"]=="MISSING" and not x["completionEvidence"] and
               not x["productionAllowed"] and x["requiresRightsReview"] for x in extra)
    assert len([x for x in extra if x["category"]=="reference_atomic_effects"])==48
    return {"ok":True,"version":"v0.82","prior":37,"v81":16,"v82":21,"effectBundles":6,"certifiedSprites":0,"blob":blob,"v82Workorders":len(extra)}
if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
