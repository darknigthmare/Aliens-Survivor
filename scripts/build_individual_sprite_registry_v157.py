#!/usr/bin/env python3
"""Compile V157 views and explicit historical reuse without duplicating PNGs."""
import argparse
from hashlib import sha256
import json
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / "data/individual-sprites-v157.json"
TARGET = ROOT / "prototype/individual-sprite-registry-v157.mjs"
RECONCILIATION = ROOT / "data/art-runtime-reconciliation.v157.json"
PREVIOUS = ROOT / "data/art-runtime-reconciliation.v156.json"
HISTORICAL_MANIFESTS = tuple(f"data/individual-sprites-v{v}.json" for v in range(145, 157))
VIEW_FIELDS = ("subjectId", "cameraElevation", "cameraElevationReference", "mirrorSafe", "directionCoverage", "pose", "dimensions", "runtimeWindowDegrees", "airborneOnly", "landedOnly", "projectionDefault")


def historical_entries():
    return [entry for path in HISTORICAL_MANIFESTS for entry in json.loads((ROOT / path).read_text())["entries"]]


def compile_addendum(manifest):
    if manifest["historicalManifests"] != list(HISTORICAL_MANIFESTS):
        raise ValueError("V157 must retain every historical batch V145–V156")
    collisions = {e["id"] for e in historical_entries()} & {e["id"] for e in manifest["entries"]}
    if collisions:
        raise ValueError(f"V157 would replace an existing sprite ID: {sorted(collisions)}")
    return compile_registry(manifest, VIEW_FIELDS).replace(
        "scripts/build_individual_sprite_registry.py", "scripts/build_individual_sprite_registry_v157.py", 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text())
    entries = manifest["entries"]
    paths = {e["path"] for e in entries}
    old_paths = {e["path"] for e in historical_entries()}
    new_paths = paths - old_paths
    return {
        "version": "1.57", "baseCommit": manifest["baseCommit"],
        "scope": "Two new enemy poses, one unchanged commando reuse and three dedicated west vehicle states; existing roster and historical exports retained.",
        "previousReconciliation": {"path": PREVIOUS.relative_to(ROOT).as_posix(), "sha256": sha256(PREVIOUS.read_bytes()).hexdigest(), "totalPngCount": previous["totalPngCount"]},
        "individualManifest": {"path": MANIFEST.relative_to(ROOT).as_posix(), "sha256": sha256(MANIFEST.read_bytes()).hexdigest(), "entryCount": len(entries), "uniquePathCount": len(paths)},
        "newRuntimePngCount": len(new_paths), "totalPngCount": previous["totalPngCount"] + len(new_paths),
        "topdownExportCount": 0, "threeQuarterExportCount": len(new_paths),
        "aliasReuseCount": sum(bool(e.get("reuseOf")) for e in entries),
        "subjectsInBatch": sorted({e["subjectId"] for e in entries}),
        "remainingPlannedExportIds": sorted({e["id"] for e in manifest["plannedExports"]} - {e["id"] for e in entries}),
        "completeAnimationCyclesAdded": 0, "certified1to1Assets": 0,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    manifest = json.loads(MANIFEST.read_text())
    outputs = {TARGET: compile_addendum(manifest), RECONCILIATION: json.dumps(reconciliation(manifest), ensure_ascii=False, indent=2) + "\n"}
    for path, content in outputs.items():
        if args.check:
            if not path.is_file() or path.read_text() != content:
                raise SystemExit(f"Stale {path.relative_to(ROOT)}; run this script without --check.")
        else:
            path.write_text(content)
    print(f"V157: {len(manifest['entries'])} entries; registry and inventory {'match' if args.check else 'compiled'}.")
