#!/usr/bin/env python3
"""Verify canonical Alien_base v91 media asset evidence priority queue (not licensed assets)."""
from pathlib import Path
from collections import Counter
import hashlib
import json

ROOT=Path(__file__).resolve().parents[1]
PATH=ROOT/"data/franchise/references/all-media-asset-evidence-v91.json"
PIN="e444e1910d42b14cd5a7429cde3a0d0db6d2c22b"

def blob(raw):
    return hashlib.sha1(b"blob "+str(len(raw)).encode("ascii")+b"\0"+raw).hexdigest()

def validate():
    raw=PATH.read_bytes()
    assert blob(raw)==PIN,"Alien_base canonical git blob drift"
    doc=json.loads(raw)
    assert doc["version"]=="v0.91" and doc["asOf"]=="2026-11-30"
    assert doc["authority"]=="darknigthmare/alien_base"
    records=doc["workorders"]
    shards=doc["shards"]
    quality=doc["quality"]
    assert len(shards)==13 and len(records)==1200
    assert quality["shardCount"]==13 and quality["recordOccurrences"]==1200
    assert quality["sourceUrlOccurrences"]==2318
    assert quality["recordsLackingDirectSourceUrl"]==20
    assert quality["thumbnailObservationRows"]==11
    assert quality["rowsWithCentralNameOnlyCollision"]==166
    assert quality["visuallyCertifiedRowCount"]==0
    assert quality["newCanonicalBiologicalCastes"]==0
    assert quality["finalSpritePngGeneratedThisPass"]==0
    assert quality["copyPermissionObtained"]==0
    assert len({r["workorderId"] for r in records})==len(records)
    bypath={s["path"]:s for s in shards}
    assert len(bypath)==13
    assert all(len(s["gitBlobSha"])==40 and len(s["sourceBlobSha"])==40 for s in shards)
    counts=Counter(r["sourcePath"] for r in records)
    assert set(counts)==set(bypath)
    assert all(counts[s["path"]]==s["records"] for s in shards)
    assert sum(counts.values())==1200
    assert sum(r["sourceUrlCount"] for r in records)==quality["sourceUrlOccurrences"]
    assert sum(r["observedThumbnailLeads"]>0 for r in records)==11
    assert sum(r["centralSameNameCount"]>0 for r in records)==166
    assert sum(r["sourceUrlCount"]==0 for r in records)==20
    for row in records:
        assert row["priority"] in ("P0_VISUAL_IDENTITY","P1_DOCUMENTARY")
        assert row["sourcePath"].startswith("data/research/aliens-survivor/2026-11-30/audit-v91/")
        assert row["releaseAndRightsReview"] and not row["productionAllowed"]
        assert row["unverifiedMediaViews"] is True
        assert row["workorderId"].startswith("v91:"+row["family"]+":")
        assert row["sourcePath"]==bypath[row["sourcePath"]]["path"]
        assert row["archivalId"] and row["name"] and row["work"]
    art=json.loads((ROOT/"data/art-backlog.v1.json").read_bytes())
    original=json.loads((ROOT/"data/original-expansion.json").read_bytes())
    v90=json.loads((ROOT/"data/franchise/references/all-media-specific-gaps-v90.json").read_bytes())
    assert len(art["tasks"])==art["count"]==125
    assert len(original["enemies"])==20 and len(v90["targets"])==59
    assert not any(row["productionAllowed"] for row in records)
    return {
        "ok":True,"version":"v0.91","pinnedBlob":PIN,
        "historicalSourceStreams":13,"historicalAssetEvidenceRows":1200,
        "alreadyDocumentedV90Leads":59,"partiallyObservedThumbnails":11,
        "missingDirectSourceURLs":20,"certifiedSprites":0,
    }

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
