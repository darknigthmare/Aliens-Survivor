"""Validate the runtime PNGs and their links to the photographed 1986 props."""
from hashlib import sha256
import json
from pathlib import Path
from struct import unpack

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / "data/hatchery-prototype-art.v106.json").read_text())
source = (ROOT / manifest["referenceRegistry"]).read_bytes()
assert sha256(source).hexdigest() == manifest["referenceRegistrySha256"]
views = {row["id"]: row for row in json.loads(source)["records"]}
assert {sprite["pose"] for sprite in manifest["sprites"]} == {"closed", "opening", "open", "alert"}
assert len(manifest["sprites"]) == len({sprite["path"] for sprite in manifest["sprites"]}) == 4

for sprite in manifest["sprites"]:
    assert sprite["entity"] == views[sprite["documentedView"]]["gameEntityId"]
    png = (ROOT / sprite["path"]).read_bytes()
    assert png[:8] == b"\x89PNG\r\n\x1a\n" and png[12:16] == b"IHDR"
    assert unpack(">IIBB", png[16:26]) == (*manifest["sizePx"], 8, 6), sprite["path"]
    assert sha256(png).hexdigest() == sprite["sha256"], sprite["path"]
    assert all(0 <= v <= 1 for v in sprite["pivotXY"])
print("Four referenced RGBA prototype sprites verified.")
