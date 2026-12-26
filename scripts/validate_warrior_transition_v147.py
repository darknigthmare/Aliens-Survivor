"""Validate the new articulated frames and retained key-pose chronology."""
from hashlib import sha256
import json
from pathlib import Path
from struct import unpack

ROOT = Path(__file__).resolve().parents[1]
record = json.loads((ROOT / "data/warrior-transition-art.v147.json").read_text())
directions = {"east", "southeast", "south", "southwest", "west", "northwest", "north", "northeast"}
assert record["imageCount"] == 32
assert record["classification"] == "original_articulated_reconstruction"
assert record["fidelityReview"] == "pending_art_approval"
assert record["pivotXY"] == [.5, .78]
assert record["timingTicks"] == {"fall": 12, "collapse": 26, "lifetime": 420, "cap": 24}
for key in ("model", "generator", "keyGenerator", "referenceRegistry", "keyFrameRegistry"):
    assert sha256((ROOT / record[key]).read_bytes()).hexdigest() == record[key + "Sha256"]
assert [(s["at"], s["pose"]) for s in record["stages"]] == [
    (0, "fall"), (4, "tipping"), (8, "buckling"), (12, "collapse"),
    (17, "landing"), (22, "settling"), (26, "grounded")]
assert {(s["pose"], s["direction"]) for s in record["sprites"]} == {
    (pose, direction) for pose in ("tipping", "buckling", "landing", "settling") for direction in directions}
digests = set()
for sprite in record["sprites"]:
    data = (ROOT / sprite["path"]).read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    assert unpack(">IIBB", data[16:26]) == (640, 512, 8, 6)
    assert sha256(data).hexdigest() == sprite["sha256"]
    assert not sprite["artisticallyApproved"]
    assert sprite["pivotXY"] == [.5, .78]
    x0, y0, x1, y1 = sprite["alphaBounds"]
    assert min(x0, y0, 640 - x1, 512 - y1) >= 8
    digests.add(sprite["sha256"])
assert len(digests) == 32
print("PASS 32 articulated death transitions, eight azimuths, unchanged key frames and chronology. Artistic approval pending.")
