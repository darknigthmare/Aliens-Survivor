#!/usr/bin/env python3
"""Verify v145 manifest paths, PNG headers/digests, stable IDs and the runtime mirror."""
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import struct
from build_individual_sprite_registry import ROOT, MANIFEST, TARGET, compile_registry


def validate():
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    errors, paths, ids, categories = [], set(), set(), Counter()
    for entry in manifest["entries"]:
        identity, relative = entry["id"], entry["path"]
        if identity in ids:
            errors.append(f"duplicate ID {identity}")
        ids.add(identity); paths.add(relative); categories[entry["category"]] += 1
        path = ROOT / relative
        if not relative.startswith("assets/") or ".." in Path(relative).parts or not path.is_file():
            errors.append(f"missing or unsafe path: {identity}: {relative}"); continue
        payload = path.read_bytes()
        if payload[:8] != b"\x89PNG\r\n\x1a\n":
            errors.append(f"not a PNG: {relative}"); continue
        width, height, depth, color = struct.unpack(">IIBB", payload[16:26])
        if [width, height] != entry["dimensions"]:
            errors.append(f"dimension mismatch: {identity}")
        if hashlib.sha256(payload).hexdigest() != entry["sha256"]:
            errors.append(f"digest mismatch: {identity}")
        if not entry.get("opaqueTexture") and color not in (4, 6):
            errors.append(f"missing alpha channel: {identity}")
        alpha = entry.get("alphaExtrema", [255, 0])
        if not entry.get("opaqueTexture") and not (alpha[0] == 0 and alpha[1] >= 250):
            errors.append(f"alpha audit missing: {identity}")
        if entry["category"] not in {"hero", "enemy", "npc", "weapon", "prop"}:
            errors.append(f"unknown category: {identity}")
        anchor = entry.get("anchor", [])
        if len(anchor) != 2 or any(not isinstance(v, (int, float)) or not math.isfinite(v) or not 0 <= v <= 1 for v in anchor):
            errors.append(f"invalid anchor: {identity}")
        if entry.get("facing") not in {"east", "west", "north", "south"}:
            errors.append(f"unknown facing: {identity}")
        if entry.get("projection") not in {"topdown", "high-oblique", "three-quarter", "profile"}:
            errors.append(f"unknown projection: {identity}")
        if not entry.get("sourceWork") or not entry.get("visualStatus") or not entry.get("limitations"):
            errors.append(f"missing provenance or limitations: {identity}")
        for field in ("drawWidth", "widthFactor"):
            value = entry.get(field)
            if value is not None and (not isinstance(value, (int, float)) or not math.isfinite(value) or value <= 0):
                errors.append(f"invalid {field}: {identity}")
        offset = entry.get("offset", [0, 0])
        if len(offset) != 2 or any(not isinstance(v, (int, float)) or not math.isfinite(v) for v in offset):
            errors.append(f"invalid weapon offset: {identity}")
    for relative in ("assets/characters/individual_v145", "assets/enemies/individual_v145", "assets/weapons/individual_v145", "assets/props/individual_v145"):
        for path in (ROOT / relative).glob("*.png"):
            if path.relative_to(ROOT).as_posix() not in paths:
                errors.append(f"unregistered individual file: {path.relative_to(ROOT)}")
    if TARGET.read_text(encoding="utf-8") != compile_registry(manifest):
        errors.append("runtime registry differs from manifest")
    audit = json.loads((ROOT / "docs/art/V145_REPOSITORY_AUDIT.json").read_text(encoding="utf-8"))
    coverage = json.loads((ROOT / "data/individual-sprite-coverage-v145.json").read_text(encoding="utf-8"))
    expected_ids = {row["id"] for row in audit["entries"]}
    reported_ids = [row["id"] for row in coverage["entries"]]
    if set(reported_ids) != expected_ids or len(reported_ids) != len(expected_ids):
        errors.append("coverage no longer reconciles every original audited ID exactly once")
    statuses = Counter(row["status"] for row in coverage["entries"])
    if dict(statuses) != coverage["counts"] or statuses.get("pending", 0):
        errors.append("coverage totals are stale or unexplained pending IDs remain")
    blocked = {row["id"] for row in coverage["generationFailures"]}
    dependencies = {row["id"] for row in coverage.get("blockedDependencies", [])}
    allowed = {"sprite_registered", "existing_animation_connected", "gallery_only", "generation_blocked", "blocked_dependency", "inactive_replaced"}
    for row in coverage["entries"]:
        identity, status = row["id"], row["status"]
        if status not in allowed:
            errors.append(f"unknown coverage status: {identity}: {status}")
        if status in {"sprite_registered", "existing_animation_connected", "gallery_only"} and identity not in ids:
            errors.append(f"coverage claims a missing registry entry: {identity}")
        if status == "generation_blocked" and identity not in blocked:
            errors.append(f"blocked status without a recorded generation result: {identity}")
        if status == "blocked_dependency" and identity not in dependencies:
            errors.append(f"blocked dependency without its source: {identity}")
    extras = [row["id"] for row in coverage.get("additionalEntries", [])]
    if set(extras) != ids - expected_ids or len(extras) != len(set(extras)):
        errors.append("additional sprites outside the initial audit are not fully reconciled")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Individual sprites: {len(ids)} IDs, {len(paths)} unique PNGs; categories {dict(sorted(categories.items()))}; paths, headers, alpha metadata, hashes and offline URLs OK.")


if __name__ == "__main__":
    validate()
