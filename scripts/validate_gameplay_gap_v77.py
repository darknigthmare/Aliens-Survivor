#!/usr/bin/env python3
"""Gameplay-first v0.77 verification / production workorder exporter.

Never interprets a video link, chapter marker, preview, patch note, game screenshot,
or creator sprite sheet as a watched frame, certified 1:1 view or redistribution right.
"""
from __future__ import annotations
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
import csv
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
REFS = ROOT / "data/franchise/references"
DATA = json.loads((REFS / "gameplay-gap-frames-v77.json").read_text(encoding="utf-8"))
COVERAGE = json.loads((ROOT / "data/franchise/gameplay-coverage-v77.json").read_text(encoding="utf-8"))
V68 = json.loads((REFS / "games-castes-weapons-multiref-v68.json").read_text(encoding="utf-8"))
V75 = json.loads((REFS / "caste-weapon-actionability-v75.json").read_text(encoding="utf-8"))
V76 = json.loads((REFS / "underreferenced-castes-arms-v76.json").read_text(encoding="utf-8"))
AMMO = json.loads((REFS / "weapon-research.json").read_text(encoding="utf-8"))

def timeline_seconds(at: str) -> int:
    bits = at.split(":")
    assert len(bits) in (2, 3) and all(x.isdigit() for x in bits), at
    vals = list(map(int, bits))
    if len(vals) == 2:
        mm, ss = vals
        assert 0 <= ss < 60
        return mm * 60 + ss
    hh, mm, ss = vals
    assert 0 <= mm < 60 and 0 <= ss < 60
    return hh * 3600 + mm * 60 + ss

def audit() -> tuple[dict, list[dict]]:
    d = DATA
    assert d["schema_version"] == 1 and d["version"] == "v0.77"
    assert d["asOf"] == "2026-11-30"
    assert len(d["records"]) == 277
    assert len(d["sources"]) == 58
    assert len(d["anchors"]) == 105
    assert len(d["explicitExclusions"]) >= 7
    assert len(V68["games"]) == 17 and len(V68["targets"]) == 228
    assert len(V75["assetDossiers"]) == 55
    assert len(V76["dossiers"]) == 65
    assert len(AMMO["records"]) == 129
    assert len({r["id"] for r in d["records"]}) == len(d["records"])
    assert len({(r["gameCode"], r["name"], r["kind"]) for r in d["records"]}) == len(d["records"])
    assert set(r["id"] for r in d["records"]) == {
        f"v77-{i:03d}" for i in range(1, len(d["records"]) + 1)
    }
    assert d["policy"]["approvedSprites"] == 0
    assert d["policy"]["approvedMultiViews"] == 0
    assert d["policy"]["fullVideosWatched"] == 0
    assert d["policy"]["mediaDownloaded"] == 0
    assert d["policy"]["rightsCleared"] == 0
    sources = d["sources"]
    for sid, src in sources.items():
        parts = urlsplit(src["url"])
        assert parts.scheme == "https" and parts.netloc, (sid, src)
        assert src["videoFramesWatched"] is False
        assert src["approvedArtViews"] == []
        assert src["productionAllowed"] is False
        assert src["rights"] == "not_cleared"
        assert src["downloadedMedia"] is False

    anchors = d["anchors"]
    for key, val in anchors.items():
        assert val["sourceId"] in sources
        assert val["provenance"] == "uploader_chapter_marker_NOT_frame_verified"
        assert timeline_seconds(val["at"]) >= 0
        assert val["label"], key

    outputs = []
    for r in d["records"]:
        assert r["name"] and r["kind"] and r["group"] and r["gameEdition"]
        assert r["sourceIds"] and len(r["sourceIds"]) == len(set(r["sourceIds"]))
        assert set(r["sourceIds"]) <= set(sources)
        assert r["rights"] == "not_cleared" and not r["assetCopyPermitted"]
        assert r["spriteApproved"] is False and r["productionReady"] is False
        assert r["gameplayFramesVerified"] == []
        assert r["requiredViews"] and len(r["atomicProductionParts"]) >= 5
        assert r["classification"] == "existing_name_missing_gameplay_state_or_weapon_part"
        assert r["evidenceTier"] in (
          "gameplay_video_identified_and_text_crosschecked_not_video_frames_inspected",
          "web_image_single_still_inspected_not_multiview",
          "gameplay_text_only_no_video_identified_for_original_2013_build",
          "publisher_patch_official_text_only_NO_footage"
        ), (r["id"], r["evidenceTier"])
        assert set(r["gameplayVisualStillIds"]) <= set(sources)
        assert all(s in r["sourceIds"] for s in r["gameplayVisualStillIds"])
        if r["videoAnchor"]:
            assert r["videoAnchor"] in anchors
            assert anchors[r["videoAnchor"]]["sourceId"] in r["sourceIds"]
            assert r["anchorConfidence"] == "uploader_timestamp_only_unwatched"
        if r["gameCode"] == "EVOL13" and r["group"] == "mobile_build_research":
            assert r["evidenceTier"] == "gameplay_text_only_no_video_identified_for_original_2013_build"
            assert "NO_ORIGINAL_2013_BUILD_VIDEO_MATCHED" in r["continuityFlags"]
        if r["gameCode"] == "EVOL13" and r["group"] == "ios_2015_remaster_playable_forms":
            assert "IOS2015_REMASTER_NOT_LAUNCH" in r["continuityFlags"] or \
                   "UPGRADE_MESH_UNCONFIRMED" in r["continuityFlags"]
        if r["gameCode"] == "AFE226" and r["group"] == "retail_patch4_weapons_and_enemy_variants":
            assert r["evidenceTier"] == "publisher_patch_official_text_only_NO_footage"
            assert "AFE2_PATCH4" in r["sourceIds"]
        if r["gameCode"] == "PRIMAL02":
            assert "PRIMAL_FULL" in r["sourceIds"]
            assert "PRIMAL_TIMED" in r["sourceIds"]
        if r["gameCode"] == "ROGUE24":
            assert "ROGUE24_FULL" in r["sourceIds"]
            assert "ROGUE25_FULL" not in r["sourceIds"]
        if r["gameCode"] == "ROGUE25":
            assert "ROGUE25_FULL" in r["sourceIds"]
            assert "ROGUE24_FULL" not in r["sourceIds"]
        if r["gameCode"] == "KON90":
            assert r["videoAnchor"] is None, "unreliable longplay timestamps must be excluded"
        if r["name"] != "Cystic Warrior HUD variant":
            assert "EXT_CYSTIC_STILL" not in r["sourceIds"], r["id"]
        if not r["name"].startswith("Pink"):
            assert "KON_SHOT" not in r["sourceIds"], r["id"]
        independent = len({urlsplit(sources[s]["url"]).netloc.lower().removeprefix("www.")
                          for s in r["sourceIds"]})
        # Evidence priority cannot by itself approve visuals or rights.
        readiness = "P0_EDITION_OR_IDENTITY" if r["continuityFlags"] else \
                    "P1_GAMEPLAY_FRAMES" if r["videoAnchor"] else "P2_FIND_EXACT_FRAME"
        outputs.append({
           "id": r["id"], "gameCode": r["gameCode"], "name": r["name"],
           "parentName": r["parentName"] or "", "kind": r["kind"],
           "edition": r["gameEdition"], "priority": readiness,
           "videoAnchor": r["videoAnchor"] or "",
           "sourceUrls": ";".join(sources[s]["url"] for s in r["sourceIds"]),
           "independentDomains": independent,
           "sourceIds": ";".join(r["sourceIds"]),
           "atomicParts": ";".join(r["atomicProductionParts"]),
           "viewsToCapture": ";".join(r["requiredViews"]),
           "continuityFlags": ";".join(r["continuityFlags"]),
           "visualEvidence": r["evidenceTier"],
           "approvedFrames": 0, "spriteProductionReady": False, "rightsCleared": False,
        })

    assert COVERAGE["schema_version"] == 1 and COVERAGE["version"] == "v0.77"
    assert COVERAGE["baseV68Records"] == 228
    assert len(COVERAGE["baselineMediaCoverage"]) == 17
    assert len(COVERAGE["additionalMediaReviewed"]) == 2
    assert len(COVERAGE["platformMediaToCapture"]) == 12
    assert {r["gameCode"] for r in COVERAGE["baselineMediaCoverage"]} == \
           {r["code"] for r in V68["games"]}
    assert sum(r["gameplayGapRecordsV77"] for r in COVERAGE["baselineMediaCoverage"]) == 246
    for c in COVERAGE["baselineMediaCoverage"]:
        assert c["sourceVideoIds"] and all(s in sources for s in c["sourceVideoIds"])
        assert c["gameplayGapRecordsV77"] > 0
        assert c["verifiedGameplayFrames"] == c["certifiedVisualAngles"] == c["productionSprites"] == 0
        assert c["assessment"] == "gameplay_video_located_item_frames_not_inspected"
        assert c["gameplayGapRecordsV77"] == sum(
            r["gameCode"] == {
             "AVP2": "AVP2GAME", "ALIEN3GUN": "GUN93"
            }.get(c["gameCode"], c["gameCode"]) for r in d["records"]
        )
    assert COVERAGE["policy"]["gameplayVideoLocatedV68"] == 17
    assert COVERAGE["policy"]["gameplayPixelVerified"] == 0
    assert COVERAGE["policy"]["approvedSpriteCount"] == 0
    assert len([r for r in d["records"] if r["gameCode"] == "AFE226" and r["kind"] == "patch_added_weapon"]) == 5
    assert all(x not in d["sources"] for x in ("AVP99_MANUAL",))
    summary = {
       "version": "v0.77",
       "gameplayGapRecords": len(outputs),
       "sourceLeads": len(sources),
       "uploaderTimeAnchors": len(anchors),
       "gameFamilies": len({r["gameCode"] for r in outputs}),
       "all17BaselineGamesHaveVideoLead": True,
       "baselineCatalogTargetsPreserved": len(V68["targets"]),
       "remainingRetroMobileBuildVideoWorklists": len(COVERAGE["platformMediaToCapture"]),
       "byGame": dict(sorted(Counter(r["gameCode"] for r in outputs).items())),
       "byPriority": dict(sorted(Counter(r["priority"] for r in outputs).items())),
       "verifiedVideoFrames": 0,
       "approved1to1Views": 0,
       "finalSprites": 0,
       "rightsCleared": 0,
       "note": "A record is an evidence gap or game-specific asset/behavior, not a newly discovered caste."
    }
    return summary, outputs

def main() -> None:
    summary, outputs = audit()
    if "--csv" in sys.argv:
        writer = csv.DictWriter(sys.stdout, fieldnames=list(outputs[0]))
        writer.writeheader()
        writer.writerows(sorted(outputs,key=lambda r: (r["priority"],r["gameCode"],r["name"])))
    elif "--summary" in sys.argv or "--validate" in sys.argv:
        print(json.dumps(summary,ensure_ascii=False,indent=2))
    else:
        print(json.dumps({"summary":summary,"workorders":outputs},ensure_ascii=False,indent=2))

if __name__ == "__main__":
    main()
