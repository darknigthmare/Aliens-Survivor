#!/usr/bin/env python3
"""Verify pinned Alien_base v81 reference + 18 supplemental art jobs; never claim finished graphics."""
from collections import Counter
import hashlib,json,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PIN="11c3af1621423f39c7dbc421d62b35dd09be8c96"
def git_blob(raw):
    return hashlib.sha1(b"blob "+str(len(raw)).encode("ascii")+b"\0"+raw).hexdigest()
def load(path):
    return json.loads((ROOT/path).read_bytes())
def validate():
    src="data/franchise/references/game-original-visual-queue-v81.json"
    raw=(ROOT/src).read_bytes()
    assert git_blob(raw)==PIN,"source blob drift"
    d=load(src)
    a=load("data/media-original-art-backlog-v81.json")
    original=load("data/art-backlog.v1.json")
    assert d["version"]=="v0.81"
    assert len(d["organismTargets"])==16 and len(d["equipmentTargets"])==2
    assert len(d["sourceIndex"])==21 and len(d["videoChapterLeads"])==14
    assert d["quality"]["gameplayFramesInspected"]==d["quality"]["finalSprites"]==0
    assert d["quality"]["capcomNamedSpriteSheetPages"]==5
    assert a["count"]==len(a["tasks"])==18 and a["sourceBlobSha"]==PIN
    assert a["sourceCommitSha"]=="c9d5f4ccf2abaa6331eddba656c5ba83e8454894"
    assert original["count"]==len(original["tasks"])==125
    old_ids={x["entityId"] for x in original["tasks"]}
    assert not old_ids.intersection(x["entityId"] for x in a["tasks"])
    assert Counter(x["category"] for x in a["tasks"])=={"enemies":11,"bosses":5,"weapons":2}
    assert len({x["entityId"] for x in a["tasks"]})==18
    for t in a["tasks"]:
        assert t["sourceManifestSha"]==PIN
        assert t["productionStatus"]=="MISSING" and t["visualQA"]==t["gameplayQA"]=="not_assessed"
        assert t["rights"]=="review_required" and t["productionAllowed"] is False
        assert t["assetPaths"]==t["verifiedFrameIds"]==[]
        assert len(t["partSeparation"])>=5
    all_ids={r["id"] for r in d["organismTargets"]+d["equipmentTargets"]}
    assert {t["originalEvidenceId"] for t in a["tasks"]}==all_ids
    for x in d["organismTargets"]:
        assert x["spriteStatus"]=="MISSING_REFERENCE_QA"
        assert x["approvedFrames"]==[] and not x["gameplayIntegrated"] and not x["licensingApproved"]
        assert all(z in d["sourceIndex"] for z in x["sourceIds"])
        assert all(z in d["videoChapterLeads"] for z in x["videoChapterIds"])
    for x in d["equipmentTargets"]:
        assert x["spriteStatus"]=="MISSING" and x["framesVerified"]==[] and not x["rightsCleared"]
    proc=subprocess.run([sys.executable,str(ROOT/"scripts/build_production_workorders.py")],
                        capture_output=True,text=True,check=True)
    work=json.loads(proc.stdout)
    rows=[x for x in work["workorders"] if x["origin"]=="media_reference_only_not_playable_roster"]
    assert work["artEntityCount"]==125 and work["mediaResearchEntityCount"]==18
    assert len(rows)==144 and len({x["taskId"] for x in rows})==144
    assert {x["entityId"] for x in rows}=={t["entityId"] for t in a["tasks"]}
    assert all(x["status"]=="MISSING" and not x["completionEvidence"] and
               not x["productionAllowed"] and x["requiresRightsReview"] for x in rows)
    return {"ok":True,"v":"v0.81","legacyArtTasks":125,"extraMediaArtTasks":18,
            "productionWorkorders":len(rows),"gameMorphs":16,"weapons":2,"spritesReady":0}
if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
