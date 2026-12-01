"""Validate the runtime images and the source records for the 1986 props."""
from hashlib import sha256
import json
from pathlib import Path
from struct import unpack

ROOT = Path(__file__).resolve().parents[1]


def load_json(path):
    return json.loads((ROOT / path).read_bytes())


def check_reference(manifest):
    source = (ROOT / manifest["referenceRegistry"]).read_bytes()
    assert sha256(source).hexdigest() == manifest["referenceRegistrySha256"]
    return json.loads(source)


def check_png(sprite, size):
    png = (ROOT / sprite["path"]).read_bytes()
    assert png[:8] == b"\x89PNG\r\n\x1a\n" and png[12:16] == b"IHDR"
    assert unpack(">IIBB", png[16:26]) == (*size, 8, 6), sprite["path"]
    assert sha256(png).hexdigest() == sprite["sha256"], sprite["path"]
    assert len(sprite["pivotXY"]) == 2 and all(0 <= v <= 1 for v in sprite["pivotXY"])


hatchery = load_json("data/hatchery-prototype-art.v106.json")
views = {row["id"]: row for row in check_reference(hatchery)["records"]}
assert {s["pose"] for s in hatchery["sprites"]} == {"closed", "opening", "open", "alert"}
for sprite in hatchery["sprites"]:
    assert sprite["entity"] == views[sprite["documentedView"]]["gameEntityId"]
    check_png(sprite, hatchery["sizePx"])

motion = load_json("data/facehugger-motion.v107.json")
assert motion["sourceRegistry"] == hatchery["referenceRegistry"]
assert views[motion["sourceRecord"]]["gameEntityId"] == motion["entity"]
observations = load_json(motion["motionResearchRegistry"])
assert {r["id"] for r in observations["records"]} == {
    "f86-facehugger-locomotion-v107", "gx875-starry-faced-factory-v107"
}
assert {s["pose"] for s in motion["sprites"]} == {"crawl_a", "crawl_b", "coil", "leap"}
for sprite in motion["sprites"]:
    assert (sprite["entity"], sprite["facing"]) == ("xeno_facehugger", "north")
    assert sprite["pivotXY"] == [0.5, 0.36]
    assert sprite["displayScale"] == (1.19 if sprite["pose"] == "leap" else 1)
    check_png(sprite, motion["sizePx"])

viewer = load_json("data/motion-tracker-viewer.v107.json")
assert check_reference(viewer)["entity"] == viewer["entity"] == "weapon_motion_tracker"
assert viewer["sprite"]["facing"] == "front"
check_png(viewer["sprite"], viewer["sizePx"])
recovery = load_json("data/facehugger-recovery.v108.json")
load_json(recovery["recoveryReferenceRegistry"])
assert recovery["entity"] == motion["entity"]
assert {sprite["pose"] for sprite in recovery["sprites"]} == {"landing", "rise"}
for sprite in recovery["sprites"]:
    assert sprite["facing"] == "north" and sprite["pivotXY"] == [0.5, 0.36]
    check_png(sprite, [512, 512])

sentry = load_json("data/sentry-art.v108.json")
load_json(sentry["visualRegistry"])
assert sentry["entity"] == "weapon_sentry"
assert {sprite["part"] for sprite in sentry["sprites"]} == {"tripod", "head"}
for sprite in sentry["sprites"]:
    assert sprite["pivotXY"] == [0.5, 0.5]
    check_png(sprite, [512, 512])

sprites = hatchery["sprites"] + motion["sprites"] + [viewer["sprite"]] + recovery["sprites"] + sentry["sprites"]
assert len(sprites) == len({s["path"] for s in sprites}) == 13
print("Thirteen referenced RGBA prototype sprites verified.")
