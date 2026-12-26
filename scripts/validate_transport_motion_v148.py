"""Validate lossless transport exports, headers and provenance without Pillow."""
import json
from hashlib import sha256
from pathlib import Path
from struct import unpack

ROOT = Path(__file__).resolve().parents[1]
record = json.loads((ROOT / "data/transport-motion-art.v148.json").read_text())
assert record["classification"] == "original_transport_volume_reconstruction"
assert record["imageCount"] == 32 and record["headings"] == 16
assert record["fidelityReview"] == "pending_art_approval"
assert record["conversionDecodedPixelEquality"] is True
assert record["sourcePhotosRedistributed"] is False
assert record["sourceImagesChanged"] is False
for path_key, hash_key in [("modelAndGenerator", "modelAndGeneratorSha256"), ("referenceRegistry", "referenceRegistrySha256"), ("runningGearSource", "runningGearSourceSha256")]:
    assert sha256((ROOT / record[path_key]).read_bytes()).hexdigest() == record[hash_key]
for source in record["sourcePaintings"]:
    assert sha256((ROOT / source["path"]).read_bytes()).hexdigest() == source["sha256"]
expected = {(kind, f"h{i:02}") for kind in ("apc", "dropship") for i in range(16)}
assert {(s["kind"], s["direction"]) for s in record["sprites"]} == expected
hashes, total, margin = set(), 0, 768
for sprite in record["sprites"]:
    payload = (ROOT / sprite["path"]).read_bytes()
    assert payload[:4] == b"RIFF" and payload[8:12] == b"WEBP"
    assert unpack("<I", payload[4:8])[0] + 8 == len(payload)
    assert payload[12:16] == b"VP8L" and payload[20] == 0x2F
    bits = unpack("<I", payload[21:25])[0]
    assert ((bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1) == (768, 768)
    assert (bits >> 28) & 1 and bits >> 29 == 0
    assert sha256(payload).hexdigest() == sprite["sha256"]
    assert sprite["bytes"] == len(payload)
    assert sprite["sizePx"] == [768, 768] and sprite["pivotXY"] == [.5, .5]
    assert sprite["spanMetres"] == {"apc": 12.4, "dropship": 33.2}[sprite["kind"]]
    assert sprite["artisticallyApproved"] is False
    assert len(sprite["pngSha256"]) == len(sprite["pixelSha256"]) == 64
    x0, y0, x1, y1 = sprite["alphaBounds"]
    assert 0 <= x0 < x1 <= 768 and 0 <= y0 < y1 <= 768
    margin = min(margin, x0, y0, 768 - x1, 768 - y1)
    hashes.add(sprite["sha256"])
    total += len(payload)
assert len(hashes) == 32 and margin >= 16
assert total == record["imageBytes"]
assert record["camera"]["elevationDegrees"] == 55
assert record["runtimeCaches"]["viewLimitPerKind"] == 4
assert record["runtimeCaches"]["wheelLimit"] == 64
print(f"PASS 32 distinct lossless VP8L views, {total:,} bytes, {margin}px alpha margin metadata, sources intact. Artistic approval pending.")
