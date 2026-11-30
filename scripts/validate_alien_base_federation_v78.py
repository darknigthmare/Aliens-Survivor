#!/usr/bin/env python3
"""Validate the 96 byte-identical public reference mirrors of private alien_base.

Works with no network or private repository credentials. It validates provenance,
not copyright clearance, sprite fidelity or truth of individual source links.
"""
from __future__ import annotations
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / "data/franchise/alien-base-reference-federation.v78.json").read_text(encoding="utf-8"))
MIRROR = json.loads((ROOT / "data/franchise/references/gameplay-remainders-v78.json").read_text(encoding="utf-8"))

def blob_sha(data: bytes) -> str:
    return hashlib.sha1(b"blob " + str(len(data)).encode("ascii") + b"\0" + data).hexdigest()

def validate() -> dict:
    m = MANIFEST
    assert m["schema_version"] == 1 and m["version"] == "v0.78"
    assert m["central"]["repository"] == "darknigthmare/alien_base"
    assert m["central"]["visibility"] == "private"
    assert m["central"]["centralCommitSha"] == "7f707120e1849b399172b7e19a9fd84f9f557378"
    assert m["central"]["mergePullRequest"] == 33
    assert m["central"]["sourceSnapshotCommit"] == "170e05ffb0458d9815d442b72489cb22287f7578"
    assert m["central"]["archivedFiles"] == m["central"]["originalGitSHAIdentical"] == 175
    assert m["central"]["referenceJSON"] == 96
    assert m["central"]["bytes"] == 3807015
    assert m["consumer"]["publicGameNeverFetchesPrivateRepo"] is True
    assert m["consumer"]["gameplayDataRemainsLocal"] is True
    rows = m["localMirroredFranchiseFiles"]
    assert len(rows) == 96
    assert len({r["path"] for r in rows}) == 96
    assert sum(r["kind"] == "reference-registry" for r in rows) == 81
    assert sum(r["kind"] == "reference-support" for r in rows) == 15
    verified=0
    total=0
    for row in rows:
        path=row["path"]
        assert path.startswith("data/franchise/") and "/base/" not in path
        assert path.endswith(".json") and not path.startswith("/")
        assert ".." not in path
        raw=(ROOT / path).read_bytes()
        assert len(raw) == row["bytes"], path
        assert blob_sha(raw) == row["blobSha"], path
        assert isinstance(json.loads(raw),dict),path
        verified+=1
        total+=len(raw)
    assert total == sum(r["bytes"] for r in rows)
    assert m["additionalMirroredResearch"][0]["records"] == 52
    add=m["additionalMirroredResearch"][0]
    assert add["path"] == "data/franchise/references/gameplay-remainders-v78.json"
    raw=(ROOT / add["path"]).read_bytes()
    assert blob_sha(raw) == add["sourceBlobSha"]
    assert MIRROR["version"]=="v0.78-research" and len(MIRROR["records"])==52
    assert len(MIRROR["sources"])==20 and len(MIRROR["videoAnchors"])==42
    assert all(r["sourceVisualApproved"] is False and r["productionReady"] is False and not r["copyPermitted"]
               and r["rights"] == "not_cleared" for r in MIRROR["records"])
    assert len({r["id"] for r in MIRROR["records"]}) == 52
    for r in MIRROR["records"]:
        assert set(r["sourceIds"]) <= set(MIRROR["sources"])
        if r["videoChapterAnchor"]:
            assert r["videoChapterAnchor"] in MIRROR["videoAnchors"]
        if r["kind"] == "excluded_weapon":
            assert r["game"]=="AVP_JAG94" and "CUT_NOT_RETAIL" in r["continuityFlags"]
    assert all(m["quality"][k]==0 for k in
               ("frameByFrameVideoChecks", "final1to1SpritesApproved", "rightsClearances"))
    return {
        "version":"v0.78",
        "publicReferenceFilesVerifiedByGitBlob":verified,
        "publicReferenceBytes":total,
        "privateArchiveOriginalFiles":m["central"]["archivedFiles"],
        "retroGameplayNewResearchRecords":52,
        "retroSourcePages":20,
        "retroUploaderChapterAnchors":42,
        "approvedFrames":0,
        "approvedSprites":0,
        "rightsCleared":0
    }

if __name__ == "__main__":
    print(json.dumps(validate(),indent=2,ensure_ascii=False))
