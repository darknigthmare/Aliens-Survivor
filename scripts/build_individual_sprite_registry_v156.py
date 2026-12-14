#!/usr/bin/env python3
"""Compile delivered V156 views as an additive batch; unavailable outputs stay absent."""
import argparse
from hashlib import sha256
import json
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / "data/individual-sprites-v156.json"
TARGET = ROOT / "prototype/individual-sprite-registry-v156.mjs"
RECONCILIATION = ROOT / "data/art-runtime-reconciliation.v156.json"
PREVIOUS = ROOT / "data/art-runtime-reconciliation.v155.json"
HISTORICAL_MANIFESTS = tuple(f"data/individual-sprites-v{version}.json" for version in (145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155))
VIEW_FIELDS = ("subjectId", "cameraElevation", "cameraElevationReference", "mirrorSafe", "directionCoverage", "pose", "dimensions", "runtimeWindowDegrees", "airborneOnly", "landedOnly", "projectionDefault")


def compile_addendum(manifest):
    if manifest["historicalManifests"] != list(HISTORICAL_MANIFESTS):
        raise ValueError("V156 must preserve every historical batch V145–V155")
    historical_ids = set()
    for path in HISTORICAL_MANIFESTS:
        historical_ids.update(row["id"] for row in json.loads((ROOT / path).read_text(encoding="utf-8"))["entries"])
    collisions = historical_ids & {row["id"] for row in manifest["entries"]}
    if collisions:
        raise ValueError(f"V156 would replace a historical sprite: {sorted(collisions)}")
    return compile_registry(manifest, VIEW_FIELDS).replace(
        "scripts/build_individual_sprite_registry.py", "scripts/build_individual_sprite_registry_v156.py", 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text(encoding="utf-8"))
    entries = manifest["entries"]
    paths = {row["path"] for row in entries}
    ids = {row["id"] for row in entries}
    return {
        "version": "1.56",
        "baseCommit": manifest["baseCommit"],
        "scope": "Bishop and Snake collector views, APC and referenced cooling structure; state-specific vehicle poses are selected explicitly; all historical assets retained.",
        "previousReconciliation": {
            "path": PREVIOUS.relative_to(ROOT).as_posix(),
            "sha256": sha256(PREVIOUS.read_bytes()).hexdigest(),
            "totalPngCount": previous["totalPngCount"],
        },
        "individualManifest": {
            "path": MANIFEST.relative_to(ROOT).as_posix(),
            "sha256": sha256(MANIFEST.read_bytes()).hexdigest(),
            "entryCount": len(entries),
            "uniquePathCount": len(paths),
        },
        "newRuntimePngCount": len(paths),
        "totalPngCount": previous["totalPngCount"] + len(paths),
        "topdownExportCount": len({e["path"] for e in entries if e["projection"] == "topdown"}),
        "threeQuarterExportCount": len({e["path"] for e in entries if e["projection"] == "three-quarter"}),
        "aliasReuseCount": sum(bool(e.get("reuseOf")) for e in entries),
        "subjectsInBatch": sorted({e["subjectId"] for e in entries}),
        "remainingPlannedExportIds": sorted({e["id"] for e in manifest["plannedExports"]} - ids),
        "completeAnimationCyclesAdded": 0,
        "certified1to1Assets": 0,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check the registry and reconciliation without writing them")
    args = parser.parse_args()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    outputs = {
        TARGET: compile_addendum(manifest),
        RECONCILIATION: json.dumps(reconciliation(manifest), ensure_ascii=False, indent=2) + "\n",
    }
    for path, content in outputs.items():
        if args.check:
            if not path.is_file() or path.read_text(encoding="utf-8") != content:
                raise SystemExit(f"Stale {path.relative_to(ROOT)}; run this script without --check.")
        else:
            path.write_text(content, encoding="utf-8")
    paths = {entry["path"] for entry in manifest["entries"]}
    print(f"V156: {len(manifest['entries'])} entries, {len(paths)} distinct PNGs; registry and inventory {'match' if args.check else 'compiled'}.")
