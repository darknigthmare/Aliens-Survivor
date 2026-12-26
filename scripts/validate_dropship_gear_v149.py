"""Check the frozen gearless bodies and articulated mechanism, using stdlib."""
import json
from hashlib import sha256
from pathlib import Path
from struct import unpack_from

ROOT = Path(__file__).resolve().parents[1]
record = json.loads((ROOT / "data/dropship-gear-art.v149.json").read_text())
assert record["version"] == "v1.49"
assert record["classification"] == "original_articulated_landing_gear_interpretation"
assert not record["productionReady"] and not record["artisticOneToOneCertified"]
for key in ("sourcePhotosRedistributed", "sourceImagesChanged", "collisionDimensionsChanged", "saveFormatChanged"):
    assert record[key] is False
for path_key, hash_key in [("modelAndGenerator", "modelAndGeneratorSha256"), ("runningGearSource", "runningGearSourceSha256"), ("referenceRegistry", "referenceRegistrySha256")]:
    assert sha256((ROOT / record[path_key]).read_bytes()).hexdigest() == record[hash_key]
source = record["sourcePainting"]
assert sha256((ROOT / source["path"]).read_bytes()).hexdigest() == source["sha256"]
references = json.loads((ROOT / record["referenceRegistry"]).read_text())
assert set(record["reinspectedImages"]) <= {r["imageSha256"] for r in references["inspections"]}

# Every original Cheyenne volume stays identical except its four static legs
# and pads. Material/UV sources and the previous renderer remain unmodified.
old = (ROOT / "masters/expedition-vehicles/render_v148.py").read_text()
new = (ROOT / record["modelAndGenerator"]).read_text()
section = lambda text: text.split("def dropship():\n", 1)[1].split("\ndef aim(", 1)[0]
removed = """        for x in [5.4,-4.8]:
            pipe('Landing leg',[(x,s*1.25,1.2),(x-.3,s*1.45,.22)],.11,'panel')
            box('Landing pad',(x-.3,s*1.45,.12),(.85,.55,.15),'black',.07)
"""
assert removed in section(old)
assert section(old).replace(removed, "        # Landing legs and pads are articulated by world-dropship-gear.mjs.\n") == section(new)
body, mechanism = record["body"], record["mechanism"]
assert body["headings"] == body["imageCount"] == 16
assert body["cameraElevationDegrees"] == 55 and body["spanMetres"] == 33.2
assert body["decodedRgbaComparedWithPng"] is True
assert mechanism["durationSeconds"] == 1.6 and mechanism["presentationLiftMetres"] == 1.2
assert mechanism["phaseBins"] == 33 and mechanism["meshCacheLimit"] == 48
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
print(f"PASS sixteen distinct gearless Cheyenne VP8L bodies, {total:,} bytes, unchanged hull/model provenance; mechanism remains an original interpretation.")
