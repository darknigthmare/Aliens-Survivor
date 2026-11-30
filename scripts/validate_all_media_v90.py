#!/usr/bin/env python3
"""Check v90 central Alien Base cross-media audit, exact blobs, and research-only workorders."""
from collections import Counter
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PINS = {
    "data/franchise/references/all-media-corpus-audit-v90.json": "103076c49886ae213febc4cbf077de24741f2d85",
    "data/franchise/references/all-media-specific-gaps-v90.json": "cf13c8ac1f01ea5f6c2d861c113608c3537da975",
}

def read(name):
    return json.loads((ROOT / name).read_bytes())

def blob(raw):
    return hashlib.sha1(b"blob " + str(len(raw)).encode("ascii") + b"\0" + raw).hexdigest()

def validate():
    for path, sha in PINS.items():
        assert blob((ROOT / path).read_bytes()) == sha, ("central blob drift", path)
    corpus = read("data/franchise/references/all-media-corpus-audit-v90.json")
    gaps = read("data/franchise/references/all-media-specific-gaps-v90.json")
    assert corpus["version"] == gaps["version"] == "v0.90"
    assert corpus["numbers"]["archivedFiles"] == 175
    assert corpus["numbers"]["jsonInspected"] == corpus["numbers"]["jsonSHAExact"] == 97
    assert len(corpus["registries"]) == 97
    assert len({x["sourcePath"] for x in corpus["registries"]}) == 97
    assert corpus["numbers"]["readFailures"] == 0
    assert all(r["shaVerified"] and r["blobSha"] for r in corpus["registries"])
    assert sum(r["mainRecords"] for r in corpus["registries"]) == 4935
    assert sum(r["sourceLeads"] for r in corpus["registries"]) == 954
    assert gaps["counts"]["centralEntityCount"] == 652
    assert len(gaps["families"]) == 19
    assert all(x["certifiedComplete"] is False for x in gaps["families"])
    assert len(gaps["targets"]) == gaps["counts"]["newDetailedTargetLeads"] == 59
    assert len(gaps["sourceIndex"]) == gaps["counts"]["sourceLeads"] == 25
    assert len({x["id"] for x in gaps["targets"]}) == 59
    assert len(gaps["reviewCorrections"]) == 4
    assert all(not x["canonicalFilmCasteCreated"] for x in gaps["reviewCorrections"])
    assert all(x["editionReleaseConfidence"] == "DISPUTED_SECONDARY_SOURCES"
               for x in gaps["targets"] if x["mediaGroup"] == "TIGER94")
    for src in gaps["sourceIndex"].values():
        assert src["url"].startswith("https://")
        assert src["verifiedFrameCount"] == 0 and not src["artReusePermission"]
    for row in gaps["targets"]:
        assert row["sourceIds"] and set(row["sourceIds"]) <= set(gaps["sourceIndex"])
        assert row["sourceFramesReviewed"] == row["approvedViews"] == row["approvedSprites"] == []
        assert not row["rightsCleared"] and not row["gameplayImplemented"]
        assert not row["globalNewCaste"] and not row["thirdPartyArtCopied"]
        assert row["visualAccuracyStatus"] == "NOT_1_TO_1_APPROVED"
        assert isinstance(row["existingWorkFieldMatches"], list)
    groups = Counter(x["mediaGroup"] for x in gaps["targets"])
    assert groups["NOVEL25"] == 16 and groups["RPG25_26"] == 15
    assert groups["MARVEL26"] == 5 and groups["PINBALL16"] == 4
    assert groups["TIGER94"] == 2 and groups["FATE21"] == 2
    assert groups["KENNER98"] == 2 and groups["AUDIBLE"] == 3
    assert groups["FILM_TV"] == 3 and groups["MOBILE"] == 2
    assert groups["RETRO"] == 2 and groups["CUT"] == groups["CARDS"] == groups["ATTRACTION"] == 1
    assert gaps["counts"]["viewsApproved"] == gaps["counts"]["finalSprites"] == 0
    assert gaps["counts"]["newCanonicalCastes"] == 0
    backlog = read("data/art-backlog.v1.json")
    assert len(backlog["tasks"]) == backlog["count"] == 125
    v89 = read("data/kestrel-sprite-production-v89.json")
    assert len(v89["targetRoles"]) == 20 and v89["quality"]["finishedSpritePNG"] == 0
    proc = subprocess.run(
        [sys.executable, str(ROOT / "scripts/build_production_workorders.py")],
        capture_output=True, text=True, check=True
    )
    work = json.loads(proc.stdout)
    assert work["artEntityCount"] == 125
    assert work["mediaResearchEntityCount"] == 18
    assert work["mediaV82ResearchEntityCount"] == 21 and work["mediaV82EffectsCount"] == 6
    assert work["mediaV83AtomicResearchCount"] == 37
    assert work["mediaV90ResearchLeads"] == 59 and work["mediaV90ResearchWorkorders"] == 472
    rows = [r for r in work["workorders"]
            if r["origin"] == "media_v90_crossmedia_research_only_not_playable"]
    assert len(rows) == 472 and len({r["taskId"] for r in rows}) == 472
    assert len({r["entityId"] for r in rows}) == 59
    assert all(
        r["status"] == "MISSING" and r["directionCountTarget"] == 0
        and not r["completionEvidence"] and not r["productionAllowed"]
        and r["requiresRightsReview"]
        for r in rows
    )
    # Prose and audio are text-first. No fake official visual turnarounds.
    assert sum(r["continuity"] == "TITAN_PROSE" for r in rows) == 16 * 8
    return {
        "ok": True, "version": "v0.90", "historicalJsonWithExactSHA": 97,
        "distinctHistoricalCanonicalNames": "not_inferred_from_4935_rows",
        "mediaFamilies": 19, "additionalDetailedResearchLeads": 59,
        "additionalWorkorders": 472, "legacyArtEntities": 125,
        "certified1to1Sprites": 0
    }

if __name__ == "__main__":
    print(json.dumps(validate(), ensure_ascii=False, indent=2))
