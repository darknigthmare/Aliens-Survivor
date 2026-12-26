"""Validate the frozen civilian-view registry using Python stdlib only."""
import hashlib
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / "data/civilian-views.v148.json").read_text())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def vp8l_size(raw):
    assert raw[:4] == b"RIFF" and raw[8:12] == b"WEBP", "Expected RIFF WEBP"
    assert struct.unpack_from("<I", raw, 4)[0] + 8 == len(raw)
    offset = 12
    while offset + 8 <= len(raw):
        tag, length = raw[offset:offset+4], struct.unpack_from("<I", raw, offset+4)[0]
        assert offset + 8 + length <= len(raw)
        if tag == b"VP8L":
            assert length >= 5 and raw[offset+8] == 0x2f
            packed = struct.unpack_from("<I", raw, offset+9)[0]
            assert packed >> 29 == 0, "Unsupported VP8L version"
            return [(packed & 0x3fff) + 1, ((packed >> 14) & 0x3fff) + 1]
        offset += 8 + length + (length & 1)
    raise AssertionError("Expected lossless VP8L payload")


assert data["version"] == "v1.48" and data["classification"] == "original_articulated_3d_costume_views"
assert not data["productionReady"] and not data["artisticApproval"]
assert data["sourceImageFilesChanged"] is False
assert data["balanceChanged"] is False and data["saveFormatChanged"] is False
assert sha(ROOT / data["generator"]["path"]) == data["generator"]["sha256"]
assert sha(ROOT / data["references"]["registry"]) == data["references"]["sha256"]
assert data["camera"]["elevationDegrees"] == 65 and data["camera"]["pivotXY"] == [.5, .5]
assert data["runtime"]["imageLimit"] == 24 and data["runtime"]["tintSurfaceLimit"] == 16
assert data["runtime"]["tintDimensions"] == [256, 256]
assert len(data["sprites"]) == 96 and len(data["costumes"]) == 4
assert len(set(data["headings"])) == 8 and len(set(data["gaits"])) == 8
expected = {(c, "torso", "idle", h) for c in data["costumes"] for h in data["headings"]}
expected |= {(None, "legs", p, h) for p in data["gaits"] for h in data["headings"]}
seen, paths = set(), set()
for sprite in data["sprites"]:
    key = tuple(sprite[k] for k in ("costume", "part", "pose", "direction"))
    assert key in expected and key not in seen, key
    seen.add(key)
    path = ROOT / sprite["path"]
    assert path.is_relative_to(ROOT / "assets/characters/nostromo_civilians/v148")
    assert path not in paths
    paths.add(path)
    raw = path.read_bytes()
    assert sha(path) == sprite["sha256"] and len(raw) == sprite["bytes"], path
    assert vp8l_size(raw) == sprite["dimensions"] == [384, 384]
    assert sprite["decodedPixelsIdentical"] is True
    for field in ("decodedRgbaSha256", "pngMasterSha256"):
        assert len(sprite[field]) == 64 and all(x in "0123456789abcdef" for x in sprite[field])
    x0, y0, x1, y1 = sprite["alphaBounds"]
    assert 0 < x0 < x1 < 384 and 0 < y0 < y1 < 384, sprite["path"]
assert seen == expected
assert len({s["decodedRgbaSha256"] for s in data["sprites"]}) == 96, "Duplicate decoded views"
print(f"PASS civilian views: 4 costumes × 8 independent headings + 8 gaits × 8 headings; {sum(s['bytes'] for s in data['sprites']):,} bytes; lossless WebP, frozen generator/reference hashes.")
