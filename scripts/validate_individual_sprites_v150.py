#!/usr/bin/env python3
"""Validate actual V150 tool outcomes, delivered images and preserved V145–V149 history."""
from collections import Counter
from hashlib import sha256
import json
import math
from pathlib import Path
from struct import unpack
from build_individual_sprite_registry_v150 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, PREVIOUS, HISTORICAL_MANIFESTS,
    compile_addendum, reconciliation,
)

BASE_COMMIT = "1f3c228aaeb6bcf45ad38f04f455ee2707ccd3c9"
PLANNED_SUBJECTS = {
    "fr_offspring", "fr_spore_pod", "fr_infected_fifield",
    "fr_fte_pathogen_brute", "fr_fte_pathogen_stalker", "fr_fte_pathogen_popper",
}
HISTORICAL_SHA256 = {
    "data/individual-sprites-v145.json": "0ab22fe7151b9358613de26cf6a64e01cdcc20d0a36fc3055a9e2b43f1d1eba6",
    "data/individual-sprites-v146.json": "6a7480de385fa78e31899927032aee81af0ab4d6f42b1c55ae163078541c65da",
    "data/individual-sprites-v147.json": "32c358a6b53afa439e29697a7c3524860c98dd75748d17be421996fd1cfd75ca",
    "data/individual-sprites-v148.json": "c0bed0986e7c1f6c402cdaff005b9f5f2bf95d8c7362b995c57cba1ecf178359",
    "data/individual-sprites-v149.json": "58153f719e4f603f43b437348a7c177c3931a3b1dd8e8fe061f8389f07da1f6e",
    "prototype/individual-sprite-registry-v145.mjs": "01da2ac33ffc65d68084dc3fc3e13e5cecf0065dd9ecd36b2d34a30c1dd55228",
    "prototype/individual-sprite-registry-v146.mjs": "088cc79c5179ae077be5e387a7d761da5f470640a9958c8dec3ebf17b24611a9",
    "prototype/individual-sprite-registry-v147.mjs": "9c129f028b08c5153237d6b54dccf1927ca9d7a0ef78c7e6f91783a478885481",
    "prototype/individual-sprite-registry-v148.mjs": "2fd3fcc2a74bfd2b6daa126a96e4d662ab792392f2fe7995b39d043749e0ec4c",
    "prototype/individual-sprite-registry-v149.mjs": "0f32b22e2e4f50559a49509833d0115c7c80bb6d90e181de9cb6a461ccb54821",
}
GENERATED_DISPOSITIONS = {"selected_review_pending", "superseded_not_exported", "rejected_qa_not_exported"}


def historical_inventory():
    for path, expected in HISTORICAL_SHA256.items():
        assert sha256((ROOT / path).read_bytes()).hexdigest() == expected, f"Historical file changed: {path}"
    rows = [e for path in HISTORICAL_MANIFESTS for e in json.loads((ROOT / path).read_text(encoding="utf-8"))["entries"]]
    assert (len(rows), len({e["path"] for e in rows}), len({e.get("subjectId", e["id"]) for e in rows})) == (170, 159, 162)
    assert json.loads(PREVIOUS.read_text(encoding="utf-8"))["totalPngCount"] == 737
    return rows


def historical_blocked_subjects():
    coverage = json.loads((ROOT / "data/individual-sprite-coverage-v145.json").read_text(encoding="utf-8"))
    blocked = {a["id"] for a in coverage["generationFailures"] if "moderation_blocked" in json.dumps(a)}
    for version in (146, 147, 148, 149):
        journal = json.loads((ROOT / f"data/generation-individual-sprites-v{version}.json").read_text(encoding="utf-8"))
        for attempt in journal["attempts"]:
            if attempt.get("toolOutcome") == "moderation_blocked" or "moderation_blocked" in json.dumps(attempt.get("error", "")):
                blocked.add(attempt.get("subjectId", attempt.get("id", attempt.get("targetId", "").split("__")[0])))
    for row in coverage["blockedDependencies"]:
        if row.get("aliasOf", row.get("blockedBy")) in blocked:
            blocked.add(row["id"])
    return blocked


def validate_reference(ref, reference_names, generated_files, historical_paths):
    if ref["kind"] == "reference":
        assert reference_names[ref["file"]] == 1, f"Reference catalog mismatch: {ref['file']}"
    elif ref["kind"] == "historical_export":
        path = ref["path"]
        assert path in historical_paths and Path(path).name == ref["file"], f"Unknown historical input: {path}"
        assert ref["sha256"] == historical_paths[path]["sha256"] == sha256((ROOT / path).read_bytes()).hexdigest(), f"Historical input hash mismatch: {path}"
    else:
        assert ref["kind"] == "generated_view" and ref["file"] in generated_files, f"Generated reference was not returned by an earlier call: {ref['file']}"


def validate():
    historical = historical_inventory()
    historical_paths = {e["path"]: e for e in historical}
    historical_subjects = {e.get("subjectId", e["id"]) for e in historical}
    historical_blocked = historical_blocked_subjects()
    m = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assert m["version"] == 150 and m["baseCommit"] == BASE_COMMIT
    assert m["historicalManifests"] == list(HISTORICAL_MANIFESTS)
    planned = {r["id"]: r for r in m["plannedExports"]}
    assert planned and len(planned) == len(m["plannedExports"])
    assert {r["subjectId"] for r in planned.values()} == PLANNED_SUBJECTS, "Every audited V150 subject needs its real final outcome"
    for identity, row in planned.items():
        assert row["subjectId"] in historical_subjects and row["subjectId"] not in historical_blocked, f"Not a new view of an eligible existing identity: {identity}"
        assert row["projection"] == "three-quarter" and identity == row["subjectId"] + "__three_quarter_east"
    entries = {e["id"]: e for e in m["entries"]}
    assert len(entries) == len(m["entries"])
    paths = {e["path"] for e in entries.values()}
    assert len(paths) == len(entries) and not m.get("aliasReuses"), "V150 declares individual exports, not additional alias PNGs"
    assert paths == {p.relative_to(ROOT).as_posix() for p in (ROOT / "assets/enemies/individual_v150").glob("*.png")}
    for identity, e in entries.items():
        assert identity in planned and e["subjectId"] == planned[identity]["subjectId"]
        assert e["path"] == f"assets/enemies/individual_v150/{identity}.png"
        data = (ROOT / e["path"]).read_bytes()
        assert data[:8] == b"\x89PNG\r\n\x1a\n" and data[12:16] == b"IHDR"
        width, height, depth, colour = unpack(">IIBB", data[16:26])
        assert [width, height] == e["dimensions"] and depth == 8 and colour == 6
        assert len(data) == e["bytes"] and sha256(data).hexdigest() == e["sha256"]
        assert e["alphaExtrema"][0] == 0 and 250 <= e["alphaExtrema"][1] <= 255
        assert sum(e["alphaCounts"].values()) == width * height and e["alphaCounts"]["zero"] > 0 and e["alphaCounts"]["atLeast32"] > 0
        x0, y0, x1, y1 = e["alphaBounds32"]
        assert 0 < x0 < x1 < width and 0 < y0 < y1 < height
        assert len(e["anchor"]) == 2 and all(math.isfinite(x) and 0 <= x <= 1 for x in e["anchor"])
        assert math.isfinite(e["widthFactor"]) and 0 < e["widthFactor"] <= 12
        assert e["projection"] == "three-quarter" and e["facing"] == "east"
        assert e["cameraElevation"] == 35 and e["cameraElevationReference"] == "degrees_above_ground_requested"
        assert type(e["mirrorSafe"]) is bool
        assert e["directionCoverage"] == (["east_authored", "west_mirrored"] if e["mirrorSafe"] else ["east_authored"])
        assert e["pose"] and e["limitations"] and e["sourceWork"]
        assert len(e["sourceUrls"]) >= 2 and all(u.startswith("https://") for u in e["sourceUrls"])
        assert e["category"] == "enemy" and e["visualStatus"] == "GENERATED_REVIEW_PENDING"
        assert e["generationMethod"] == "image_gen" and not e["artisticallyApproved"] and not e["completeAnimationCycle"]

    assert m["generationJournal"] == "data/generation-individual-sprites-v150.json"
    journal = json.loads((ROOT / m["generationJournal"]).read_text(encoding="utf-8"))
    attempts = journal["attempts"]
    by_attempt = {a["attemptId"]: a for a in attempts}
    assert len(attempts) == len(by_attempt)
    references = journal["referenceCatalog"]["images"]
    reference_names = Counter(r["filename"] for r in references)
    assert all(r["url"].startswith("https://") and r["sha256"] and r["bytes"] > 0 and r["inspected"] for r in references)
    generated_files, newly_blocked = set(), set()
    for a in attempts:
        assert a["targetId"] in planned and a["subjectId"] == planned[a["targetId"]]["subjectId"]
        assert a["subjectId"] not in historical_blocked | newly_blocked, f"Repeated safety refusal: {a['subjectId']}"
        assert a["projection"] == planned[a["targetId"]]["projection"] and a["prompt"] and a["referencedImages"]
        for ref in a["referencedImages"]:
            validate_reference(ref, reference_names, generated_files, historical_paths)
        assert a["tool"] == "image_gen.imagegen" and a["transparentBackground"] is True
        if a["outcome"] == "blocked":
            assert "moderation_blocked" in json.dumps(a["error"]) and a["requestId"] and "output" not in a
            newly_blocked.add(a["subjectId"])
        else:
            assert a["outcome"] == "generated" and a["output"]["disposition"] in GENERATED_DISPOSITIONS
            output = a["output"]
            assert output["originalFile"] not in generated_files and output["sha256"] and output["bytes"] > 0
            generated_files.add(output["originalFile"])
            if output["disposition"] != "selected_review_pending":
                assert output.get("selectedPath") is None, "Rejected or superseded output cannot masquerade as an export"
    selected = [a for a in attempts if a.get("output", {}).get("disposition") == "selected_review_pending"]
    assert len(selected) == len(entries) and {a["targetId"] for a in selected} == set(entries)
    for identity, e in entries.items():
        a = by_attempt[e["selectedAttemptId"]]
        assert a["targetId"] == identity and a["outcome"] == "generated" and a["output"]["disposition"] == "selected_review_pending"
        assert a["output"]["selectedPath"] == e["path"] and a["output"]["sha256"] == e["sha256"] and a["output"]["bytes"] == e["bytes"]
    outcomes = m["generationResults"]
    assert outcomes == journal["plannedOutcomes"] and len(outcomes) == len(planned)
    assert {r["id"] for r in outcomes} == set(planned)
    for row in outcomes:
        identity = row["id"]
        assert row["subjectId"] == planned[identity]["subjectId"] and row["projection"] == planned[identity]["projection"]
        status = row["status"]
        assert status in {"generated_review_pending", "generation_blocked", "qa_rejected", "deferred_after_subject_refusal"}, f"Unfinished outcome: {identity}"
        if status == "generated_review_pending":
            assert row["path"] == entries[identity]["path"]
        else:
            assert row["path"] is None and identity not in entries
            matching = [a for a in attempts if a["targetId"] == identity]
            if status == "generation_blocked":
                assert any(a["outcome"] == "blocked" for a in matching)
            elif status == "qa_rejected":
                assert any(a.get("output", {}).get("disposition") == "rejected_qa_not_exported" for a in matching)
            else:
                assert not matching and row["subjectId"] in newly_blocked
    expected_summary = {
        "toolCalls": len(attempts),
        "generatedOutputs": sum(a["outcome"] == "generated" for a in attempts),
        "blockedOutputs": sum(a["outcome"] == "blocked" for a in attempts),
        "selectedPngs": len(paths),
        "supersededOutputs": sum(a.get("output", {}).get("disposition") == "superseded_not_exported" for a in attempts),
        "rejectedQaOutputs": sum(a.get("output", {}).get("disposition") == "rejected_qa_not_exported" for a in attempts),
        "deferredViews": sum(r["status"] == "deferred_after_subject_refusal" for r in outcomes),
    }
    assert journal["summary"] == expected_summary, "Generation totals must follow the actual outcomes"
    assert TARGET.read_text(encoding="utf-8") == compile_addendum(m)
    assert json.loads(RECONCILIATION.read_text(encoding="utf-8")) == reconciliation(m)
    print(f"V150: {len(entries)} original PNGs; {len(attempts)} actual tool outcomes; {expected_summary['blockedOutputs']} safety refusals; {expected_summary['rejectedQaOutputs']} QA-rejected outputs; historical V145–V149 preserved.")


if __name__ == "__main__":
    validate()
