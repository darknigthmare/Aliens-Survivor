#!/usr/bin/env python3
"""Validate only delivered v146 PNGs and preservation of the historical film poses."""
from hashlib import sha256
import json
import math
from struct import unpack
from build_individual_sprite_registry_v146 import ROOT, MANIFEST, TARGET, RECONCILIATION, compile_addendum, reconciliation

EXPECTED_IDS = {"fr_big_chap", "fr_deacon", "fr_newborn", "fr_romulus_warrior", "fr_dd_warrior", "fr_dd_praetorian"}


def validate():
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assert manifest["version"] == 146
    assert manifest["historicalManifest"] == "data/individual-sprites-v145.json"
    assert len(manifest["plannedIds"]) == len(EXPECTED_IDS) and set(manifest["plannedIds"]) == EXPECTED_IDS
    ids, paths = set(), set()
    old_coverage = json.loads((ROOT / "data/individual-sprite-coverage-v145.json").read_text(encoding="utf-8"))
    previous_status = {row["id"]: row["status"] for row in old_coverage["entries"]}
    for entry in manifest["entries"]:
        identity, relative = entry["id"], entry["path"]
        assert identity in EXPECTED_IDS and identity not in ids, identity
        ids.add(identity)
        assert previous_status[identity] == "generation_blocked", identity
        assert relative == f"assets/enemies/individual_v146/{identity}.png" and relative not in paths
        paths.add(relative)
        payload = (ROOT / relative).read_bytes()
        assert payload[:8] == b"\x89PNG\r\n\x1a\n" and payload[12:16] == b"IHDR", relative
        width, height, depth, colour = unpack(">IIBB", payload[16:26])
        assert [width, height] == entry["dimensions"] and depth == 8 and colour == 6, relative
        assert sha256(payload).hexdigest() == entry["sha256"] and len(payload) == entry["bytes"], relative
        assert entry["alphaExtrema"][0] == 0 and entry["alphaExtrema"][1] >= 250, identity
        bounds = entry["alphaBounds32"]
        assert len(bounds) == 4 and 0 <= bounds[0] < bounds[2] <= width and 0 <= bounds[1] < bounds[3] <= height, identity
        anchor = entry["anchor"]
        assert len(anchor) == 2 and all(isinstance(v, (int, float)) and math.isfinite(v) and 0 <= v <= 1 for v in anchor), identity
        assert entry["category"] == "enemy" and entry["facing"] == "east", identity
        assert entry["projection"] == "topdown", identity
        assert entry["visualStatus"] == "GENERATED_REVIEW_PENDING" and entry["generationMethod"] == "image_gen", identity
        assert entry["sourceWork"] and entry["sourceUrls"] and entry["limitations"], identity
        assert not entry.get("displayOnly") and not entry.get("artisticallyApproved", False), identity
        assert isinstance(entry["widthFactor"], (int, float)) and math.isfinite(entry["widthFactor"]) and entry["widthFactor"] > 0, identity
    on_disk = {p.relative_to(ROOT).as_posix() for p in (ROOT / "assets/enemies/individual_v146").glob("*.png")}
    assert paths == on_disk, paths ^ on_disk
    assert TARGET.read_text(encoding="utf-8") == compile_addendum(manifest), "stale runtime addendum"
    assert json.loads(RECONCILIATION.read_text(encoding="utf-8")) == reconciliation(manifest), "stale inventory addendum"
    historical = json.loads((ROOT / "data/film-creature-additions.v145.json").read_text(encoding="utf-8"))
    assert len(historical["remainingHistoricalPaths"]) == 4
    assert all(not (ROOT / path).exists() for path in historical["remainingHistoricalPaths"]), "A static addendum must not impersonate an authored film walk cycle"
    print(f"V146: {len(ids)} delivered creature PNGs verified; {len(EXPECTED_IDS - ids)} planned IDs without a new export; four historical Big Chap film poses still absent. Artistic approval and full animation not assessed.")


if __name__ == "__main__":
    validate()
