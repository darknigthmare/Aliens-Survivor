#!/usr/bin/env python3
"""Check v89 Alien_base blob parity, KESTREL original roster and all art candidate slots."""
from pathlib import Path
import hashlib
import importlib.util
import json

ROOT = Path(__file__).resolve().parents[1]
PIN = "c0de18f91ed34878ab48b2d965e9f98f85421615"
MANIFEST_PATH = ROOT / "data/kestrel-sprite-production-v89.json"

def load(path):
    return json.loads((ROOT / path).read_bytes())

def blob(raw):
    return hashlib.sha1(b"blob " + str(len(raw)).encode("ascii") + b"\0" + raw).hexdigest()

def validate():
    raw = MANIFEST_PATH.read_bytes()
    assert blob(raw) == PIN, "Canonical Alien_base v89 source SHA drift"
    doc = json.loads(raw)
    assert doc["version"] == "v0.89" and doc["asOf"] == "2026-11-30"
    assert doc["sourceOfTruth"] == "darknigthmare/alien_base"
    roles = doc["targetRoles"]
    original = load("data/original-expansion.json")["enemies"]
    coverage = load("data/prototype-kestrel-coverage.v88.json")
    backlog = load("data/art-backlog.v1.json")
    assert len(roles) == len(original) == len(coverage["roles"]) == 20
    assert len({x["gameEntityId"] for x in roles}) == 20
    assert {x["gameEntityId"] for x in roles} == {x["id"] for x in original}
    assert coverage["quality"]["prototypePartial"] == 20
    assert coverage["quality"]["certifiedSprites"] == 0
    assert backlog["count"] == len(backlog["tasks"]) == 125
    assert len([x for x in backlog["tasks"] if x.get("casteCandidateV80")]) == 6
    assert len([x for x in backlog["tasks"] if x.get("casteCandidateV83")]) == 14
    original_art = [t for t in backlog["tasks"] if t["category"] == "enemies"
                    and t["entityId"] in {x["id"] for x in original}]
    assert len(original_art) == 20
    role_ids = {x["id"] for x in original}
    for target in roles:
        eid = target["gameEntityId"]
        task = next(x for x in original_art if x["entityId"] == eid)
        assert target["gameName"] == next(r["name"] for r in original if r["id"] == eid)
        assert task["productionStatus"] == "MISSING"
        assert set(target["detachedSpriteParts"]) == set(task["partSeparation"])
        assert task["directionCountTarget"] == 8
        assert target["directionSet"] == ["north","north_east","east","south_east",
                                           "south","south_west","west","north_west"]
        assert len(target["animationStates"]) >= 7
        assert len(set(target["animationStates"])) == len(target["animationStates"])
        assert len(set(target["detachedSpriteParts"])) == len(target["detachedSpriteParts"])
        assert target["designSource"] in {"v80", "v83"}
        assert target["artStatus"] == "MISSING" and not target["approvedSpriteFiles"]
        assert not target["approvedViews"] and not target["verifiedAnimations"]
        assert not target["thirdPartyArtCopied"]
        assert target["rightsStatus"] == "review_required_for_public_fan_game"
        assert target["sourceGameplayStatus"] == "prototype_partial_not_production_complete"
        assert eid in role_ids
    scenes = doc["environmentFamilies"]
    assert len(scenes) == 9
    assert sum(x["instanceCount"] for x in scenes) == 20
    for scene in scenes:
        assert scene["artStatus"] == "MISSING" and not scene["sceneScreenshotsApproved"]
        assert scene["renderedTiles"] == 0 and not scene["textureRightsCleared"]
    quality = doc["quality"]
    assert quality["originalBacklogEntityCount"] == 125
    assert quality["directionalTurnaroundSlots"] == 160
    assert quality["animationDirectionSlots"] == 2016
    assert all(quality[x] == 0 for x in (
        "finishedSpritePNG", "approvedViews", "finalGameArtIntegrated",
        "copiedThirdPartyAssets", "rightsCleared"))
    loader = ROOT / "scripts/export_kestrel_sprite_workorders_v89.py"
    spec = importlib.util.spec_from_file_location("kestrel_art_export_v89", loader)
    assert spec is not None and spec.loader is not None
    exporter = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(exporter)
    rows = list(exporter.workorders())
    counts = exporter.summarize(rows, doc)
    assert counts["originalCreatureCandidateSlots"] == 15456
    assert counts["environmentCandidateSlots"] == 99
    assert counts["totalCandidateSlots"] == 15555
    assert counts["sourceEntities"] == 29
    assert counts["uniqueWorkorderIds"] == 15555
    assert counts["roleCount"] == 20 and counts["environmentFamilyCount"] == 9
    assert counts["completedPngFiles"] == counts["approvedFrames"] == counts["productionReady"] == 0
    assert all(row["productionStatus"] == "MISSING" and
               row["completionEvidence"] == "NONE" and row["conditionalPartSlot"] and
               not row["frameCountDefined"] and
               row["approvedFrames"] == row["generatedPngFiles"] == 0 for row in rows)
    return {
        "ok": True, "version": doc["version"], "canonicalBlobSHA": PIN,
        "originalCharacters": len(roles), "animationDirections": 2016,
        "conditionalCreaturePartSlots": 15456, "conditionalEnvironmentSlots": 99,
        "totalConditionalSlots": len(rows), "artFilesProduced": 0
    }

if __name__ == "__main__":
    print(json.dumps(validate(), ensure_ascii=False, indent=2))
