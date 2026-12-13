#!/usr/bin/env python3
"""Compile the separate v146 addendum and its explicit inventory reconciliation."""
import argparse
from hashlib import sha256
import json
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / "data/individual-sprites-v146.json"
TARGET = ROOT / "prototype/individual-sprite-registry-v146.mjs"
RECONCILIATION = ROOT / "data/art-runtime-reconciliation.v146.json"
PREVIOUS = ROOT / "data/art-runtime-reconciliation.v145.json"


def compile_addendum(manifest):
    previous = json.loads((ROOT / manifest["historicalManifest"]).read_text(encoding="utf-8"))
    previous_ids = {row["id"] for row in previous["entries"]}
    collisions = previous_ids & {row["id"] for row in manifest["entries"]}
    if collisions:
        raise ValueError(f"An additive batch cannot replace historical IDs: {sorted(collisions)}")
    return compile_registry(manifest).replace(
        "scripts/build_individual_sprite_registry.py", "scripts/build_individual_sprite_registry_v146.py", 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text(encoding="utf-8"))
    paths = {row["path"] for row in manifest["entries"]}
    return {
        "version": "1.46",
        "baseCommit": manifest["baseCommit"],
        "scope": "Explicit new individual creature PNGs; no historical manifest, film pose or performance evidence rewritten.",
        "previousReconciliation": {
            "path": PREVIOUS.relative_to(ROOT).as_posix(),
            "sha256": sha256(PREVIOUS.read_bytes()).hexdigest(),
            "totalPngCount": previous["totalPngCount"],
        },
        "individualManifest": {
            "path": MANIFEST.relative_to(ROOT).as_posix(),
            "sha256": sha256(MANIFEST.read_bytes()).hexdigest(),
            "entryCount": len(manifest["entries"]),
            "uniquePathCount": len(paths),
        },
        "newRuntimePngCount": len(paths),
        "totalPngCount": previous["totalPngCount"] + len(paths),
        "remainingPlannedIds": sorted(set(manifest["plannedIds"]) - {row["id"] for row in manifest["entries"]}),
        "historicalFilmPosesUnchanged": True,
        "completeAnimationCyclesAdded": 0,
        "certified1to1Assets": 0,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if compiled outputs are stale")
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
    print(f"V146 addendum: {len(manifest['entries'])} delivered entries; registry and inventory {'match' if args.check else 'compiled'}.")
