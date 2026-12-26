"""Validate prototype sprites, their production sources and the working masters."""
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

chestburster = load_json("data/chestburster-motion.v109.json")
film_refs = load_json(chestburster["referenceRegistry"])
assert chestburster["sourceRecord"] in {r["id"] for r in film_refs["records"]}
expected = {(pose, side) for pose in ("rest", "scurry_a", "scurry_b") for side in ("east", "west")}
assert {(s["pose"], s["facing"]) for s in chestburster["sprites"]} == expected
for sprite in chestburster["sprites"]:
    assert sprite["entity"] == "xeno_chestburster"
    assert sprite["pivotXY"] == ([0.65, 0.62] if sprite["facing"] == "east" else [0.35, 0.62])
    check_png(sprite, chestburster["sizePx"])

vent = load_json("data/containment-vent-art.v109.json")
assert {s["pose"] for s in vent["sprites"]} == {"open", "closed"}
for sprite in vent["sprites"]:
    assert sprite["facing"] == "fixed" and sprite["pivotXY"] == [0.5, 0.5]
    check_png(sprite, vent["sizePx"])

for sprite in chestburster["sprites"] + vent["sprites"]:
    master = ROOT / sprite["master"]
    assert sha256(master.read_bytes()).hexdigest() == sprite["masterSha256"], master

warrior = load_json("data/warrior-motion.v110.json")
directions = {"north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"}
poses = {"prowl_a", "prowl_b", "prowl_c", "claw_ready", "claw_strike"}
assert {(s["pose"], s["facing"]) for s in warrior["sprites"]} == {
    (pose, direction) for pose in poses for direction in directions
}
reference = load_json(warrior["referenceRegistry"])
assert reference["id"] == warrior["sourceRecord"]
assert (ROOT / warrior["model"]).is_file()
for sprite in warrior["sprites"]:
    check_png(sprite, [512, 512])
    assert sprite["entity"] == "xeno_warrior_1986"
    assert sha256((ROOT / sprite["master"]).read_bytes()).hexdigest() == sprite["masterSha256"], sprite["master"]

marine = load_json("data/marine-patrol-art.v111.json")
assert check_reference(marine)["entityId"] == marine["entity"]
assert {s["pose"] for s in marine["sprites"]} == {
    "m41a_patrol_a", "m41a_patrol_b", "unarmed_patrol_a", "unarmed_patrol_b"
}
for sprite in marine["sprites"]:
    check_png(sprite, marine["sizePx"])
    assert sprite["facing"] == "east" and sprite["pivotXY"] == [0.5, 0.5]
    assert sha256((ROOT / sprite["master"]).read_bytes()).hexdigest() == sprite["masterSha256"]

sprites = (hatchery["sprites"] + motion["sprites"] + [viewer["sprite"]] +
           recovery["sprites"] + sentry["sprites"] + chestburster["sprites"] + vent["sprites"] + warrior["sprites"] + marine["sprites"])
for manifest in sorted((ROOT / "data").glob("*.v112.json")):
    batch = load_json(manifest)
    if "referenceRegistrySha256" in batch:
        check_reference(batch)
    for key in ("model", "nativeMaster", "generator"):
        if key + "Sha256" in batch:
            assert sha256((ROOT / batch[key]).read_bytes()).hexdigest() == batch[key + "Sha256"]
    for sprite in batch["sprites"]:
        check_png(sprite, batch["sizePx"])
        assert sha256((ROOT / sprite["master"]).read_bytes()).hexdigest() == sprite["masterSha256"]
    sprites.extend(batch["sprites"])
assert len(sprites) == len({s["path"] for s in sprites}) == 115
assert len({s["sha256"] for s in sprites}) == len(sprites)
v120 = sorted((ROOT / "data").glob("*.v120.json"))
# Lot d'art v1.22 seulement : les mesures v1.22 du prototype (density-*, survival-seeds) partagent le suffixe.
v122 = [p for p in sorted((ROOT / "data").glob("*.v122.json")) if "sprites" in load_json(p)]
for manifest in sorted((ROOT / "data").glob("*.v11[346789].json")) + v120 + v122:
    batch = load_json(manifest)
    if "referenceRegistrySha256" in batch:
        check_reference(batch)
    for path in batch.get("files", []):
        assert (ROOT / path).is_file(), path
    if "generatorSha256" in batch:
        assert sha256((ROOT / batch["generator"]).read_bytes()).hexdigest() == batch["generatorSha256"]
    for sprite in batch["sprites"]:
        check_png(sprite, sprite.get("sizePx", batch.get("sizePx")))
        if "masterSha256" in sprite:
            assert sha256((ROOT / sprite["master"]).read_bytes()).hexdigest() == sprite["masterSha256"]
    sprites.extend(batch["sprites"])
for manifest in sorted((ROOT / "data").glob("*.v11[789].json")) + v120:
    batch = load_json(manifest)
    if "audio" in batch:
        bank = batch["audio"]
        for field, checksum in (("path", "sha256"), ("generator", "generatorSha256")):
            if field in bank:
                assert sha256((ROOT / bank[field]).read_bytes()).hexdigest() == bank[checksum], bank[field]
    for frame in batch.get("illustrations", []):
        for field, checksum in (("path", "sha256"), ("master", "masterSha256")):
            picture = (ROOT / frame[field]).read_bytes()
            assert picture[:4] == b"RIFF" and picture[8:12] == b"WEBP", frame[field]
            assert sha256(picture).hexdigest() == frame[checksum], frame[field]

queen = load_json("data/queen-hive.v117.json")
actor_frames = [sprite for sprite in queen["sprites"] if "pose" in sprite]
assert len(actor_frames) == 32
assert {(s["pose"], s["facing"]) for s in actor_frames} == {
    (pose, direction) for pose in ("guard", "step", "coil", "lunge") for direction in directions
}
assert all(s["sizePx"] == [512, 512] and s["pivotXY"] == [0.5, 0.5] for s in actor_frames)
assert {s["id"] for s in queen["sprites"] if s.get("repeat")} == {"grating", "deck", "nest", "resin"}
deaths = load_json("data/warrior-death-art.v146.json")
check_reference(deaths)
for key in ("model", "generator"):
    assert sha256((ROOT / deaths[key]).read_bytes()).hexdigest() == deaths[key + "Sha256"]
assert {(s["pose"], s["direction"]) for s in deaths["sprites"]} == {
    (pose, direction) for pose in ("fall", "collapse", "grounded") for direction in directions
}
assert len(deaths["sprites"]) == 24
for sprite in deaths["sprites"]:
    assert sprite["path"].startswith("assets/enemies/xeno_warrior/aliens_1986/remains/v146/")
    assert sprite["sizePx"] == [640, 512] and sprite["pivotXY"] == [.5, .78]
    check_png(sprite, sprite["sizePx"])
sprites.extend(deaths["sprites"])
transitions = load_json("data/warrior-transition-art.v147.json")
check_reference(transitions)
for key in ("model", "generator", "keyGenerator", "keyFrameRegistry"):
    assert sha256((ROOT / transitions[key]).read_bytes()).hexdigest() == transitions[key + "Sha256"]
assert {(s["pose"], s["direction"]) for s in transitions["sprites"]} == {
    (pose, direction) for pose in ("tipping", "buckling", "landing", "settling") for direction in directions
}
assert len(transitions["sprites"]) == 32
for sprite in transitions["sprites"]:
    assert sprite["path"].startswith("assets/enemies/xeno_warrior/aliens_1986/remains/v147/")
    assert sprite["sizePx"] == [640, 512] and sprite["pivotXY"] == [.5, .78]
    check_png(sprite, sprite["sizePx"])
sprites.extend(transitions["sprites"])
transports = load_json("data/transport-views.v147.json")
check_reference(transports)
assert sha256((ROOT / transports["modelAndGenerator"]).read_bytes()).hexdigest() == transports["modelAndGeneratorSha256"]
for source in transports["sourcePaintings"]:
    assert sha256((ROOT / source["path"]).read_bytes()).hexdigest() == source["sha256"]
assert {(s["kind"], s["direction"]) for s in transports["sprites"]} == {
    (kind, direction) for kind in ("apc", "dropship") for direction in directions
}
assert len(transports["sprites"]) == 16
for sprite in transports["sprites"]:
    assert sprite["path"].startswith("assets/vehicles/expedition/v147/")
    assert sprite["sizePx"] == [1024, 1024] and sprite["pivotXY"] == [.5, .5]
    check_png(sprite, sprite["sizePx"])
sprites.extend(transports["sprites"])
paths = {s["path"] for s in sprites}
on_disk = {p.relative_to(ROOT).as_posix() for p in (ROOT / "assets").rglob("*.png")}
assert len(paths) == len(sprites) == len({s["sha256"] for s in sprites})
assert paths == on_disk, paths ^ on_disk
print(f"{len(sprites)} inventoried PNGs verified, including superseded full-body Marines.")
