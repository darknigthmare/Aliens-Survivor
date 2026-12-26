"""Validate the 24 authored death views and their source provenance."""
from hashlib import sha256
import json
from pathlib import Path
from struct import unpack

ROOT = Path(__file__).resolve().parents[1]
record = json.loads((ROOT / "data/warrior-death-art.v146.json").read_text())
directions = {"east", "southeast", "south", "southwest", "west", "northwest", "north", "northeast"}
assert record["imageCount"] == 24
assert record["fidelityReview"] == "pending_art_approval"
assert record["classification"] == "original_posed_reconstruction"
assert record["pivotXY"] == [.5, .78]
for path_key, hash_key in [("model", "modelSha256"), ("generator", "generatorSha256"), ("referenceRegistry", "referenceRegistrySha256")]:
    assert sha256((ROOT / record[path_key]).read_bytes()).hexdigest() == record[hash_key]
assert {(s["pose"], s["direction"]) for s in record["sprites"]} == {(pose, direction) for pose in ("fall", "collapse", "grounded") for direction in directions}
digests = set()
for sprite in record["sprites"]:
    data = (ROOT / sprite["path"]).read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    assert unpack(">IIBB", data[16:26]) == (640, 512, 8, 6)
    assert sha256(data).hexdigest() == sprite["sha256"]
    assert not sprite["artisticallyApproved"]
    x0, y0, x1, y1 = sprite["alphaBounds"]
    assert min(x0, y0, 640 - x1, 512 - y1) >= 8
    digests.add(sprite["sha256"])
assert len(digests) == 24
print("PASS 24 distinct Warrior death views, RGBA exports and existing sculpt provenance. Artistic approval pending.")
