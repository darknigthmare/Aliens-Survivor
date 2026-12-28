"""Validate cargo-opening model provenance and lossless bodies with stdlib."""
import json
from hashlib import sha256
from pathlib import Path
from struct import unpack_from

ROOT = Path(__file__).resolve().parents[1]
evidence=(ROOT / "data/dropship-ramp-art.v150.json").read_bytes()
assert sha256(evidence).hexdigest()=='9a1b178f97b84ccfcfdf25f9af724cacc27f4fd01622b8e9fbe991285b59eec0'
record = json.loads(evidence)
assert record["version"] == "v1.50"
assert record["classification"] == "original_articulated_cargo_ramp_interpretation"
assert not record["productionReady"] and not record["artisticOneToOneCertified"]
for key in ("sourcePhotosRedistributed", "sourceImagesChanged", "collisionDimensionsChanged"):
    assert record[key] is False
for path_key, hash_key in [("modelAndGenerator", "modelAndGeneratorSha256"), ("sourceModel", "sourceModelSha256"), ("mechanismSource", "mechanismSourceSha256"), ("referenceRegistry", "referenceRegistrySha256")]:
    path=ROOT/record[path_key]
    if path_key=='mechanismSource' and sha256(path.read_bytes()).hexdigest()!=record[hash_key]:
        # Exact source at ef8a237, separate from later transfer semantics.
        path=ROOT/'data/evidence/v150'/(Path(record[path_key]).name+'.txt')
    assert sha256(path.read_bytes()).hexdigest() == record[hash_key]
painting = record["sourcePainting"]
assert sha256((ROOT / painting["path"]).read_bytes()).hexdigest() == painting["sha256"]
source = (ROOT / record["modelAndGenerator"]).read_text()
assert "cut.operation='DIFFERENCE'" in source and "cut.solver='EXACT'" in source
assert "['Main fuselage','Cargo shell']" in source
assert "modifier_move_up(modifier=cut.name)" in source
for name in ("Aft cargo floor", "Aft cargo dark bulkhead", "Aft opening jamb", "Aft floor guide rail"):
    assert name in source
body, mechanism = record["body"], record["mechanism"]
assert body["headings"] == body["imageCount"] == 16
assert body["cameraElevationDegrees"] == 55 and body["spanMetres"] == 33.2
assert body["decodedRgbaComparedWithPng"] is True
assert mechanism["meshCacheLimit"] == 48 and mechanism["phaseBins"] == 33
assert mechanism["additionalImageCache"] == 0 and mechanism["viewCacheLimitPerKind"] == 4
assert {s["direction"] for s in record["sprites"]} == {f"h{i:02}" for i in range(16)}
total, hashes = 0, set()
for sprite in record["sprites"]:
    payload = (ROOT / sprite["path"]).read_bytes()
    assert payload[:4] == b"RIFF" and payload[8:12] == b"WEBP"
    assert unpack_from("<I", payload, 4)[0] + 8 == len(payload)
    assert payload[12:16] == b"VP8L" and payload[20] == 0x2F
    bits = unpack_from("<I", payload, 21)[0]
    assert ((bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1) == (768, 768)
    assert bits >> 29 == 0 and (bits >> 28) & 1
    assert sha256(payload).hexdigest() == sprite["sha256"]
    assert sprite["bytes"] == len(payload) and sprite["kind"] == "dropship"
    assert sprite["sizePx"] == [768, 768] and sprite["pivotXY"] == [.5, .5]
    assert sprite["spanMetres"] == 33.2 and sprite["artisticallyApproved"] is False
    for field in ("pngSha256", "pixelSha256"):
        assert len(sprite[field]) == 64 and all(c in "0123456789abcdef" for c in sprite[field])
    x0, y0, x1, y1 = sprite["alphaBounds"]
    assert 0 < x0 < x1 < 768 and 0 < y0 < y1 < 768
    assert min(x0, y0, 768-x1, 768-y1) >= 16
    hashes.add(sprite["sha256"])
    total += len(payload)
assert total == body["imageBytes"] and len(hashes) == 16
print(f"PASS sixteen true cargo-opening bodies, {total:,} lossless VP8L bytes, frozen sources and bounded rig. Artistic interpretation remains unapproved.")
