#!/usr/bin/env python3
"""Verify the offline mirror and its references to earlier CPS2 research."""
from hashlib import sha1
import json
from pathlib import Path

REFS = Path(__file__).resolve().parents[1] / "data/franchise/references"
FILENAME = "capcom-cps2-boss-replay-poses-v106.json"
CENTRAL_BLOB = "9e7d6a974fc63096d7db966561a6959d1fbe59fd"


def validate():
    raw = (REFS / FILENAME).read_bytes()
    actual_sha = sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()
    assert actual_sha == CENTRAL_BLOB, "The offline register differs from the central blob"
    registry = json.loads(raw)
    previous = json.loads((REFS / "capcom-cps2-named-sheets-v104.json").read_text())
    sheets = {row["id"]: row for row in previous["rows"]}
    gaps = {row["name"]: row for row in previous["negativeSourceFindings"]}
    sources = registry["evidenceSources"]
    records = registry["records"]
    rounds = set()
    poses = set()
    sample_count = 0

    for record in records:
        assert all(source in sources and sources[source]["url"].startswith("https://")
                   for source in record["sourceIds"])
        if record["existingSheetId"]:
            assert sheets[record["existingSheetId"]]["name"] == record["name"]
        if record["name"] == "Arachnoid":
            assert record["originV92Id"] == gaps["Arachnoid"]["originV92Id"]
        for encounter in record["encounters"]:
            assert encounter["round"] not in rounds
            rounds.add(encounter["round"])
            assert set(encounter["replays"]) == {"replay-jp", "replay-us"}
            for source_id, replay in encounter["replays"].items():
                start = replay["chapterStartSec"]
                assert replay["openAt"] == sources[source_id]["video"] + f"&t={start}s"
                samples = replay["sampleSeconds"]
                assert samples == list(range(samples[0], samples[0] + 30, 10))
                assert start <= samples[0] < start + 10
                sample_count += len(samples)
        for pose in record["galleryPoses"]:
            source_id = pose["sourceId"]
            assert source_id not in poses and source_id in record["sourceIds"]
            poses.add(source_id)
            assert len(pose["canvasPx"]) == 2 and min(pose["canvasPx"]) > 0
            assert pose["fileFrames"] >= 1 and len(bytes.fromhex(pose["sha256"])) == 32

    assert rounds == set(range(1, 8))
    assert registry["counts"] == {
        "rounds": len(rounds), "editions": 2, "replayChapterLocators": 2 * len(rounds),
        "inspectedReplayThumbnails": sample_count, "galleryFiles": len(poses),
        "subjectRecords": len(records), "approvedOneToOneViews": 0,
    }
    assert all(not record["approvedViews"] for record in records)
    return {"gitBlob": actual_sha, **registry["counts"]}


if __name__ == "__main__":
    print(json.dumps(validate(), indent=2))
