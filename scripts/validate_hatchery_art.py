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


def check_png(sprite, size, colour_types=(6,)):
    png = (ROOT / sprite["path"]).read_bytes()
    assert png[:8] == b"\x89PNG\r\n\x1a\n" and png[12:16] == b"IHDR"
    width, height, depth, colour = unpack(">IIBB", png[16:26])
    assert (width, height, depth) == (*size, 8) and colour in colour_types, sprite["path"]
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
paths = {s["path"] for s in sprites}
assert len(paths) == len(sprites) == len({s["sha256"] for s in sprites})

# Keep the historical manifests and every historical file check above intact.
# v145 is an explicit, digest-pinned extension, not a directory exclusion or a
# permissive glob. Reused paths must agree with their original inventory entry.
reconciliation = load_json("data/art-runtime-reconciliation.v145.json")
assert reconciliation["version"] == "1.45"
assert reconciliation["historicalPngCount"] == len(paths) == 582
historical_inventory = sorted(
    ({"path": row["path"], "sha256": row["sha256"]} for row in sprites),
    key=lambda row: row["path"])
inventory_payload = json.dumps(historical_inventory, sort_keys=True, separators=(",", ":")).encode()
assert sha256(inventory_payload).hexdigest() == reconciliation["historicalPngInventorySha256"]
historical_by_path = {row["path"]: row for row in sprites}


def pinned_manifest(record, expected_path):
    assert record["path"] == expected_path
    payload = (ROOT / expected_path).read_bytes()
    assert sha256(payload).hexdigest() == record["sha256"], expected_path
    return json.loads(payload)


individual_record = reconciliation["individualManifest"]
individual = pinned_manifest(individual_record, "data/individual-sprites-v145.json")
assert len(individual["entries"]) == individual_record["entryCount"] == 151
assert len({row["id"] for row in individual["entries"]}) == 151
individual_by_path = {}
for entry in individual["entries"]:
    previous = individual_by_path.get(entry["path"])
    if previous:
        assert (entry["sha256"], entry["dimensions"]) == (previous["sha256"], previous["dimensions"])
    individual_by_path[entry["path"]] = entry
assert len(individual_by_path) == individual_record["uniquePathCount"] == 141
new_individual_paths = set(individual_by_path) - paths
assert len(new_individual_paths) == reconciliation["newIndividualPngCount"] == 134
individual_roots = tuple("assets/" + folder + "/individual_v145/" for folder in ("characters", "enemies", "weapons", "props"))
for relative, entry in individual_by_path.items():
    assert ".." not in Path(relative).parts and relative.startswith("assets/")
    if relative in historical_by_path:
        assert entry["sha256"] == historical_by_path[relative]["sha256"], relative
    else:
        assert relative.startswith(individual_roots) and Path(relative).suffix == ".png", relative
    check_png({"path": relative, "sha256": entry["sha256"], "pivotXY": entry["anchor"]},
              entry["dimensions"], (2, 6) if entry.get("opaqueTexture") else (6,))

film = pinned_manifest(reconciliation["filmAdditionsManifest"], "data/film-creature-additions.v145.json")
expected_film_paths = {
    "assets/enemies/xeno_runner/alien3_1992/passing.png",
    "assets/enemies/xeno_runner/alien3_1992/stalk_b.png",
    "assets/enemies/xeno_stompy/isolation_2014/passing.png",
}
assert {row["path"] for row in film["sprites"]} == expected_film_paths
assert len(film["sprites"]) == reconciliation["newFilmPoseCount"] == film["newRuntimePngCount"] == 3
assert not (expected_film_paths & (paths | new_individual_paths))
for sprite in film["sprites"]:
    check_png(sprite, sprite["sizePx"])
new_paths = new_individual_paths | expected_film_paths
assert len(new_paths) == reconciliation["newRuntimePngCount"] == 137
paths |= new_paths
assert len(paths) == reconciliation["totalPngCount"] == 719
# The v146 batch is additive and pinned independently. The 719-file v145
# reconciliation above remains an exact historical checkpoint.
addendum_record = load_json("data/art-runtime-reconciliation.v146.json")
assert addendum_record["version"] == "1.46"
previous_record = addendum_record["previousReconciliation"]
assert previous_record["path"] == "data/art-runtime-reconciliation.v145.json"
assert sha256((ROOT / previous_record["path"]).read_bytes()).hexdigest() == previous_record["sha256"]
assert previous_record["totalPngCount"] == len(paths)
addendum = pinned_manifest(addendum_record["individualManifest"], "data/individual-sprites-v146.json")
v146_paths = {row["path"] for row in addendum["entries"]}
assert len(v146_paths) == len(addendum["entries"]) == addendum_record["newRuntimePngCount"]
assert not (paths & v146_paths)
for entry in addendum["entries"]:
    assert entry["path"] == "assets/enemies/individual_v146/" + entry["id"] + ".png"
    check_png({"path": entry["path"], "sha256": entry["sha256"], "pivotXY": entry["anchor"]}, entry["dimensions"])
paths |= v146_paths
assert len(paths) == addendum_record["totalPngCount"] == 719 + len(v146_paths)
# View variants are additional exports, not new gameplay enemies. The Charger
# alias shares its canonical Crusher PNG and must not inflate file counts.
view_record = load_json("data/art-runtime-reconciliation.v147.json")
assert view_record["version"] == "1.47"
previous_view_record = view_record["previousReconciliation"]
assert previous_view_record["path"] == "data/art-runtime-reconciliation.v146.json"
assert sha256((ROOT / previous_view_record["path"]).read_bytes()).hexdigest() == previous_view_record["sha256"]
assert previous_view_record["totalPngCount"] == len(paths)
views = pinned_manifest(view_record["individualManifest"], "data/individual-sprites-v147.json")
v147_paths = {row["path"] for row in views["entries"]}
assert len(v147_paths) == view_record["newRuntimePngCount"] == 7
assert len(views["entries"]) == view_record["individualManifest"]["entryCount"] == 8
assert not (paths & v147_paths)
for entry in views["entries"]:
    canonical = entry.get("reuseOf", entry["id"])
    assert entry["path"] == "assets/enemies/individual_v147/" + canonical + ".png"
    check_png({"path": entry["path"], "sha256": entry["sha256"], "pivotXY": entry["anchor"]}, entry["dimensions"])
paths |= v147_paths
assert len(paths) == view_record["totalPngCount"] == 731
# V148 remains additive; the 731-file V147 checkpoint above is unchanged.
next_record = load_json("data/art-runtime-reconciliation.v148.json")
assert next_record["version"] == "1.48"
previous_next = next_record["previousReconciliation"]
assert previous_next["path"] == "data/art-runtime-reconciliation.v147.json"
assert sha256((ROOT / previous_next["path"]).read_bytes()).hexdigest() == previous_next["sha256"]
assert previous_next["totalPngCount"] == len(paths)
next_views = pinned_manifest(next_record["individualManifest"], "data/individual-sprites-v148.json")
v148_paths = {row["path"] for row in next_views["entries"]}
assert len(v148_paths) == len(next_views["entries"]) == next_record["newRuntimePngCount"]
assert not (paths & v148_paths)
for entry in next_views["entries"]:
    assert entry["path"] == "assets/enemies/individual_v148/" + entry["id"] + ".png"
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v148_paths
assert len(paths) == next_record["totalPngCount"] == 731 + len(v148_paths)
# V149 adds only delivered views; V148 and its 735-file checkpoint stay intact.
latest_record = load_json("data/art-runtime-reconciliation.v149.json")
assert latest_record["version"] == "1.49"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v148.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 735
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v149.json")
v149_paths = {row["path"] for row in latest_views["entries"]}
assert len(v149_paths) == len(latest_views["entries"]) == latest_record["newRuntimePngCount"]
assert not (paths & v149_paths)
for entry in latest_views["entries"]:
    assert entry["path"] == "assets/enemies/individual_v149/" + entry["id"] + ".png"
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v149_paths
assert len(paths) == latest_record["totalPngCount"] == 735 + len(v149_paths)
# V150 adds only delivered views; V149 and its 737-file checkpoint stay intact.
latest_record = load_json("data/art-runtime-reconciliation.v150.json")
assert latest_record["version"] == "1.50"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v149.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 737
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v150.json")
v150_paths = {row["path"] for row in latest_views["entries"]}
assert len(v150_paths) == len(latest_views["entries"]) == latest_record["newRuntimePngCount"]
assert not (paths & v150_paths)
for entry in latest_views["entries"]:
    assert entry["path"] == "assets/enemies/individual_v150/" + entry["id"] + ".png"
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v150_paths
assert len(paths) == latest_record["totalPngCount"] == 737 + len(v150_paths)
# V151 adds only delivered views; V150 and its 743-file checkpoint stay intact.
latest_record = load_json("data/art-runtime-reconciliation.v151.json")
assert latest_record["version"] == "1.51"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v150.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 743
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v151.json")
v151_paths = {row["path"] for row in latest_views["entries"]}
assert len(v151_paths) == len(latest_views["entries"]) == latest_record["newRuntimePngCount"]
assert not (paths & v151_paths)
for entry in latest_views["entries"]:
    assert entry["path"] == "assets/enemies/individual_v151/" + entry["id"] + ".png"
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v151_paths
assert len(paths) == latest_record["totalPngCount"] == 743 + len(v151_paths)
# V152 adds only delivered views; V151 and its 746-file checkpoint stay intact.
latest_record = load_json("data/art-runtime-reconciliation.v152.json")
assert latest_record["version"] == "1.52"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v151.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 746
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v152.json")
v152_paths = {row["path"] for row in latest_views["entries"]}
assert len(v152_paths) == len(latest_views["entries"]) == latest_record["newRuntimePngCount"]
assert not (paths & v152_paths)
for entry in latest_views["entries"]:
    assert entry["path"] == "assets/enemies/individual_v152/" + entry["id"] + ".png"
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v152_paths
assert len(paths) == latest_record["totalPngCount"] == 746 + len(v152_paths)
# V153 adds only delivered views; V152 and its 749-file checkpoint stay intact.
latest_record = load_json("data/art-runtime-reconciliation.v153.json")
assert latest_record["version"] == "1.53"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v152.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 749
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v153.json")
v153_paths = {row["path"] for row in latest_views["entries"]}
assert len(v153_paths) == len(latest_views["entries"]) == latest_record["newRuntimePngCount"]
assert not (paths & v153_paths)
for entry in latest_views["entries"]:
    assert entry["path"] == "assets/enemies/individual_v153/" + entry["id"] + ".png"
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v153_paths
assert len(paths) == latest_record["totalPngCount"] == 749 + len(v153_paths)
# V154 adds only delivered views; V153 and its 751-file checkpoint stay intact.
latest_record = load_json("data/art-runtime-reconciliation.v154.json")
assert latest_record["version"] == "1.54"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v153.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 751
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v154.json")
v154_paths = {row["path"] for row in latest_views["entries"]}
assert len(v154_paths) == len(latest_views["entries"]) == latest_record["newRuntimePngCount"]
assert not (paths & v154_paths)
for entry in latest_views["entries"]:
    assert entry["path"] == "assets/enemies/individual_v154/" + entry["id"] + ".png"
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v154_paths
assert len(paths) == latest_record["totalPngCount"] == 751 + len(v154_paths)
# V155 has independent enemy, vehicle and environment/scenery exports.
latest_record = load_json("data/art-runtime-reconciliation.v155.json")
assert latest_record["version"] == "1.55"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v154.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 754
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v155.json")
v155_paths = {row["path"] for row in latest_views["entries"]}
assert len(v155_paths) == len(latest_views["entries"]) == latest_record["newRuntimePngCount"] == 6
assert not (paths & v155_paths)
for entry in latest_views["entries"]:
    assert any(entry["path"].startswith(f"assets/{folder}/individual_v155/") for folder in ("enemies", "vehicles", "props", "environment"))
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v155_paths
assert len(paths) == latest_record["totalPngCount"] == 760
# V156 adds authored character, vehicle-state and processor views without replacing V155.
latest_record = load_json("data/art-runtime-reconciliation.v156.json")
assert latest_record["version"] == "1.56"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v155.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 760
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v156.json")
v156_paths = {row["path"] for row in latest_views["entries"]}
assert len(v156_paths) == len(latest_views["entries"]) == latest_record["newRuntimePngCount"] == 6
assert not (paths & v156_paths)
for entry in latest_views["entries"]:
    assert any(entry["path"].startswith(f"assets/{folder}/individual_v156/") for folder in ("enemies", "vehicles", "environment"))
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v156_paths
assert len(paths) == latest_record["totalPngCount"] == 766
# V157 adds five files and an explicit, byte-identical reuse of a V154 uniform.
latest_record = load_json("data/art-runtime-reconciliation.v157.json")
assert latest_record["version"] == "1.57"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v156.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 766
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v157.json")
v157_paths = {row["path"] for row in latest_views["entries"]}
v157_new_paths = v157_paths - paths
v157_reused_paths = v157_paths & paths
assert len(latest_views["entries"]) == len(v157_paths) == 6
assert len(v157_new_paths) == latest_record["newRuntimePngCount"] == 5
assert v157_reused_paths == {"assets/enemies/individual_v154/fr_wy_commando__three_quarter_east.png"}
assert latest_record["aliasReuseCount"] == 1
for entry in latest_views["entries"]:
    if entry["path"] in v157_reused_paths:
        assert entry["reuseOf"] == "fr_wy_commando__three_quarter_east"
        assert entry["id"] == "fr_wy_recovery_lead__three_quarter_east"
    else:
        assert any(entry["path"].startswith(f"assets/{folder}/individual_v157/") for folder in ("enemies", "vehicles"))
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v157_paths
assert len(paths) == latest_record["totalPngCount"] == 771
# V158 revises three current dorsal defaults with two new PNGs and adds Auriga.
# Call's playable body and hostile copy share one file within this batch.
latest_record = load_json("data/art-runtime-reconciliation.v158.json")
assert latest_record["version"] == "1.58"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v157.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 771
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v158.json")
v158_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == 4 and len(v158_paths) == latest_record["newRuntimePngCount"] == 3
assert not paths & v158_paths and latest_record["aliasReuseCount"] == 1
v158_entries = {row["id"]: row for row in latest_views["entries"]}
for entry in latest_views["entries"]:
    assert any(entry["path"].startswith(f"assets/{folder}/individual_v158/") for folder in ("characters", "enemies"))
    if entry.get("reuseOf"):
        assert entry["id"] == "fr_call_copy__topdown_v158" and entry["reuseOf"] == "annalee_call__topdown_v158"
        for key in ("path", "sha256", "dimensions", "anchor"):
            assert entry[key] == v158_entries[entry["reuseOf"]][key]
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v158_paths
assert len(paths) == latest_record["totalPngCount"] == 774
# V159 preserves the original east view and adds two complete character PNGs.
latest_record = load_json("data/art-runtime-reconciliation.v159.json")
assert latest_record["version"] == "1.59"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v158.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 774
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v159.json")
v159_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v159_paths) == latest_record["newRuntimePngCount"] == 2
assert not paths & v159_paths and latest_record["aliasReuseCount"] == 0
for entry in latest_views["entries"]:
    assert entry["path"].startswith("assets/enemies/individual_v159/") and not entry.get("reuseOf")
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v159_paths
assert len(paths) == latest_record["totalPngCount"] == 776
# V160 separates one inspection-only export from three gameplay exports.
latest_record = load_json("data/art-runtime-reconciliation.v160.json")
assert latest_record["version"] == "1.60"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v159.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 776
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v160.json")
v160_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v160_paths) == latest_record["newPngCount"] == 4
assert latest_record["newRuntimePngCount"] == 3 and latest_record["newInspectionPngCount"] == 1
assert not paths & v160_paths and latest_record["aliasReuseCount"] == 0
for entry in latest_views["entries"]:
    assert entry["path"].startswith("assets/enemies/individual_v160/") and not entry.get("reuseOf")
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v160_paths
assert len(paths) == latest_record["totalPngCount"] == 780
# V161 adds the two original-generator oblique states without changing V145.
latest_record = load_json("data/art-runtime-reconciliation.v161.json")
assert latest_record["version"] == "1.61"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v160.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 780
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v161.json")
v161_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v161_paths) == latest_record["newPngCount"] == 2
assert latest_record["newRuntimePngCount"] == 2 and latest_record["newInspectionPngCount"] == 0
assert not paths & v161_paths and latest_record["aliasReuseCount"] == 0
for entry in latest_views["entries"]:
    assert entry["path"].startswith("assets/props/individual_v161/") and not entry.get("reuseOf")
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v161_paths
assert len(paths) == latest_record["totalPngCount"] == 782
# V162 adds original character views; every existing file keeps its provenance.
latest_record = load_json("data/art-runtime-reconciliation.v162.json")
assert latest_record["version"] == "1.62"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v161.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 782
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v162.json")
v162_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v162_paths) == latest_record["newPngCount"] == latest_record["newRuntimePngCount"]
assert latest_record["newInspectionPngCount"] == latest_record["aliasReuseCount"] == 0
assert not paths & v162_paths
for entry in latest_views["entries"]:
    assert entry["path"] == "assets/characters/individual_v162/" + entry["id"] + ".png"
    assert not entry.get("reuseOf")
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v162_paths
assert len(paths) == latest_record["totalPngCount"] == 782 + len(v162_paths)
# V163 adds explicit south wall faces; the historical full-camera defaults stay intact.
latest_record = load_json("data/art-runtime-reconciliation.v163.json")
assert latest_record["version"] == "1.63"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v162.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 787
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v163.json")
v163_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v163_paths) == latest_record["newPngCount"] == latest_record["newRuntimePngCount"]
assert latest_record["newInspectionPngCount"] == latest_record["aliasReuseCount"] == 0
assert not paths & v163_paths
for entry in latest_views["entries"]:
    assert entry["path"] == "assets/props/individual_v163/" + entry["id"] + ".png"
    assert not entry.get("reuseOf") and entry["projectionDefault"] is False
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v163_paths
assert len(paths) == latest_record["totalPngCount"] == 787 + len(v163_paths)
# V164 adds authored prop states and character views without replacing old PNGs.
latest_record = load_json("data/art-runtime-reconciliation.v164.json")
assert latest_record["version"] == "1.64"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v163.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 790
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v164.json")
v164_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v164_paths) == latest_record["newPngCount"] == latest_record["newRuntimePngCount"]
assert latest_record["newInspectionPngCount"] == latest_record["aliasReuseCount"] == 0
assert not paths & v164_paths
for entry in latest_views["entries"]:
    folder = "props" if entry["category"] == "prop" else "characters"
    assert entry["path"] == "assets/" + folder + "/individual_v164/" + entry["id"] + ".png"
    assert not entry.get("reuseOf")
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v164_paths
assert len(paths) == latest_record["totalPngCount"] == 790 + len(v164_paths)
# V165 retains all old files, including the cultists' historical shared source.
latest_record = load_json("data/art-runtime-reconciliation.v165.json")
assert latest_record["version"] == "1.65"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v164.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 799
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v165.json")
v165_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v165_paths) == latest_record["newPngCount"] == latest_record["newRuntimePngCount"]
assert latest_record["newInspectionPngCount"] == latest_record["aliasReuseCount"] == 0
assert not paths & v165_paths
for entry in latest_views["entries"]:
    folder = "props" if entry["category"] == "prop" else "characters"
    assert entry["path"] == "assets/" + folder + "/individual_v165/" + entry["id"] + ".png"
    assert not entry.get("reuseOf")
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v165_paths
assert len(paths) == latest_record["totalPngCount"] == 799 + len(v165_paths)

# V166 adds explicit floor-shutter states and an existing static freight pile.
latest_record = load_json("data/art-runtime-reconciliation.v166.json")
assert latest_record["version"] == "1.66"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v165.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 809
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v166.json")
v166_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v166_paths) == latest_record["newPngCount"] == latest_record["newRuntimePngCount"]
assert latest_record["newInspectionPngCount"] == latest_record["aliasReuseCount"] == latest_record["characterViewCount"] == 0
assert not paths & v166_paths
for entry in latest_views["entries"]:
    assert entry["path"] == "assets/props/individual_v166/" + entry["id"] + ".png"
    assert entry["category"] == "prop" and entry["sourceWork"] == "ORI"
    assert entry["projectionDefault"] is False and not entry.get("reuseOf")
    assert entry["runtimeUse"] in ("authored_floor_prop_state", "authored_static_obstacle")
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v166_paths
assert len(paths) == latest_record["totalPngCount"] == 809 + len(v166_paths)

# V167 adds two independently authored flanks for each of two existing ORI NPCs.
latest_record = load_json("data/art-runtime-reconciliation.v167.json")
assert latest_record["version"] == "1.67"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v166.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 812
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v167.json")
v167_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v167_paths) == latest_record["newPngCount"] == latest_record["newRuntimePngCount"] == 4
assert latest_record["newInspectionPngCount"] == latest_record["aliasReuseCount"] == latest_record["newGameplayIdentities"] == 0
assert latest_record["newCatalogueSubjects"] == []
assert not paths & v167_paths
assert {(entry["subjectId"], entry["facing"]) for entry in latest_views["entries"]} == {
    (subject, side) for subject in ("pnj_personnel_compagnie", "pnj_armurier_comptoir") for side in ("east", "west")}
for entry in latest_views["entries"]:
    assert entry["id"] == entry["subjectId"] + "__three_quarter_" + entry["facing"]
    assert entry["path"] == "assets/characters/individual_v167/" + entry["id"] + ".png"
    assert entry["category"] == "npc" and entry["sourceWork"] == "ORI" and entry["projection"] == "three-quarter"
    assert not entry.get("reuseOf") and not entry.get("displayOnly")
    assert entry["mirrorSafe"] is False and entry["directionCoverage"] == [entry["facing"] + "_authored"]
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v167_paths
assert len(paths) == latest_record["totalPngCount"] == 812 + len(v167_paths) == 816

# V168 adds six original-character flanks and two complementary collector flanks.
# Its explicit subject/equipment inventory does not broaden earlier guards.
latest_record = load_json("data/art-runtime-reconciliation.v168.json")
assert latest_record["version"] == "1.68"
previous_latest = latest_record["previousReconciliation"]
assert previous_latest["path"] == "data/art-runtime-reconciliation.v167.json"
assert sha256((ROOT / previous_latest["path"]).read_bytes()).hexdigest() == previous_latest["sha256"]
assert previous_latest["totalPngCount"] == len(paths) == 816
latest_views = pinned_manifest(latest_record["individualManifest"], "data/individual-sprites-v168.json")
v168_paths = {row["path"] for row in latest_views["entries"]}
assert len(latest_views["entries"]) == len(v168_paths) == latest_record["newPngCount"] == latest_record["newRuntimePngCount"] == 8
assert latest_record["newInspectionPngCount"] == latest_record["aliasReuseCount"] == latest_record["newGameplayIdentities"] == 0
assert latest_record["newCatalogueSubjects"] == [] and not paths & v168_paths
v168_subjects = {
    "class_tech": ("hero", "weapon_mines", "deployed"),
    "arch_ship_armorer": ("hero", "weapon_m41a", "baked"),
    "pnj_synthetique_service": ("npc", None, None),
    "fr_snake_neca_2019": ("enemy", None, None),
    "fr_rhino_neca_2020": ("enemy", None, None),
}
assert {(entry["subjectId"], entry["facing"]) for entry in latest_views["entries"]} == {
    (subject, side) for subject, (category, _, _) in v168_subjects.items()
    for side in (("west",) if category == "enemy" else ("east", "west"))}
for entry in latest_views["entries"]:
    category, weapon, presentation = v168_subjects[entry["subjectId"]]
    folder = "enemies" if category == "enemy" else "characters"
    assert entry["id"] == entry["subjectId"] + "__three_quarter_" + entry["facing"]
    assert entry["path"] == "assets/" + folder + "/individual_v168/" + entry["id"] + ".png"
    assert entry["category"] == category and entry["projection"] == "three-quarter"
    assert not entry.get("reuseOf") and not entry.get("displayOnly")
    assert entry["mirrorSafe"] is False and entry["directionCoverage"] == [entry["facing"] + "_authored"]
    if entry["facing"] == "west":
        assert entry["projectionDefault"] is False
    if category == "hero":
        assert entry["runtimeUse"] == "authored_hero_loadout"
        assert entry["heroWeaponId"] == weapon and entry["weaponPresentation"] == presentation
    if category != "enemy":
        assert entry["sourceWork"] == "ORI"
    check_png({"path":entry["path"],"sha256":entry["sha256"],"pivotXY":entry["anchor"]},entry["dimensions"])
paths |= v168_paths
assert len(paths) == latest_record["totalPngCount"] == 816 + len(v168_paths) == 824
# V169's seven views are checked in depth by validate_individual_sprites_v169.py; here they only join the inventory.
v169_record = load_json("data/art-runtime-reconciliation.v169.json")
v169_views = pinned_manifest(v169_record["individualManifest"], "data/individual-sprites-v169.json")
v169_paths = {row["path"] for row in v169_views["entries"]}
assert len(v169_paths) == 7 and not (v169_paths & paths)
paths |= v169_paths
assert len(paths) == v169_record["totalPngCount"] == 831
# V170's generated textures, doors and props are checked in depth by validate_art_v170.py; here they only join the inventory.
v170_paths = {row["path"] for row in load_json("data/art-v170.json")["entries"]}
assert len(v170_paths) == 23 and not (v170_paths & paths)
paths |= v170_paths
v171_paths = {row["path"] for row in load_json("data/art-v171.json")["entries"]}  # V171 : même contrôle détaillé
assert len(v171_paths) == 16 and not (v171_paths & paths)
paths |= v171_paths
assert len(paths) == 870
on_disk = {p.relative_to(ROOT).as_posix() for p in (ROOT / "assets").rglob("*.png")}
assert paths == on_disk, paths ^ on_disk
print(f"{len(sprites)} historical PNGs unchanged + {len(new_paths)} v145 + {len(v146_paths)} v146 + {len(v147_paths)} v147 + {len(v148_paths)} v148 + {len(v149_paths)} v149 + {len(v150_paths)} v150 + {len(v151_paths)} v151 + {len(v152_paths)} v152 + {len(v153_paths)} v153 + {len(v154_paths)} v154 + {len(v155_paths)} v155 + {len(v156_paths)} v156 + {len(v157_new_paths)} v157 + {len(v158_paths)} v158 + {len(v159_paths)} v159 + {len(v160_paths)} v160 + {len(v161_paths)} v161 + {len(v162_paths)} v162 + {len(v163_paths)} v163 + {len(v164_paths)} v164 + {len(v165_paths)} v165 + {len(v166_paths)} v166 + {len(v167_paths)} v167 + {len(v168_paths)} v168 + {len(v169_paths)} v169 + {len(v170_paths)} v170 PNGs verified ({len(paths)} total), including inspection-only art, retained historical images and explicit shared-file reuse.")
