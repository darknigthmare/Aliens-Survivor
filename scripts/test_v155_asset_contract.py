#!/usr/bin/env python3
"""Exercise seven invalid V155 asset contracts without changing their real files.

Run from any directory with Python 3, without -O. JSON mutations are deep copies;
PNG/WAV/manifest files are never written. Byte and WAV reads are overlaid only in
memory. The sole output is docs/art/v155/contract-negative-checks.json.
"""
import copy
from contextlib import redirect_stdout
from hashlib import sha256
import io
import json
from pathlib import Path
import struct
import sys
import traceback
from unittest.mock import patch

sys.dont_write_bytecode = True
import validate_individual_sprites_v155 as validator

ROOT = validator.ROOT
REPORT = ROOT / "docs/art/v155/contract-negative-checks.json"
AUDIO_REVIEW = "docs/art/v155/weather-audio-review.json"
ORIGINAL_READ_BYTES = Path.read_bytes
ORIGINAL_WAVE_OPEN = validator.wave.open
ORIGINAL_LOAD = validator.load


def absolute(path):
    return (ROOT / path).resolve()


def fingerprint(paths):
    return {path: sha256(ORIGINAL_READ_BYTES(absolute(path))).hexdigest()
            for path in sorted(paths)}


def pcm_bounds(raw):
    """Find the real PCM data chunk without assuming a 44-byte WAV header."""
    if raw[:4] != b"RIFF" or raw[8:12] != b"WAVE":
        raise ValueError("Fixture is not a RIFF/WAVE file")
    offset = 12
    while offset + 8 <= len(raw):
        size = struct.unpack_from("<I", raw, offset + 4)[0]
        if raw[offset:offset + 4] == b"data":
            if size < 4 or size % 2 or offset + 8 + size > len(raw):
                raise ValueError("Fixture has an invalid PCM data chunk")
            return offset + 8, offset + 8 + size
        offset += 8 + size + (size & 1)
    raise ValueError("Fixture contains no PCM data chunk")


def run_case(case_id, description, json_overlays=None, byte_overlays=None,
             expected_guard=None):
    documents = {absolute(p): copy.deepcopy(v)
                 for p, v in (json_overlays or {}).items()}
    binary = {absolute(p): bytes(v) for p, v in (byte_overlays or {}).items()}

    def read_json(path):
        key = absolute(path)
        return copy.deepcopy(documents[key]) if key in documents else ORIGINAL_LOAD(path)

    def read_bytes(path):
        key = path.resolve()
        return binary[key] if key in binary else ORIGINAL_READ_BYTES(path)

    def open_wave(file, mode=None):
        if isinstance(file, (str, Path)) and absolute(file) in binary:
            return ORIGINAL_WAVE_OPEN(io.BytesIO(binary[absolute(file)]), mode)
        return ORIGINAL_WAVE_OPEN(file, mode)

    result = {
        "id": case_id,
        "description": description,
        "expected": "rejected_by_guard" if expected_guard else "accepted",
        "jsonOverlays": sorted(str(p.relative_to(ROOT)) for p in documents),
        "byteOverlays": sorted(str(p.relative_to(ROOT)) for p in binary),
    }
    captured = io.StringIO()
    try:
        with patch.object(validator, "load", read_json), \
             patch.object(Path, "read_bytes", read_bytes), \
             patch.object(validator.wave, "open", open_wave), \
             redirect_stdout(captured):
            validator.validate()
    except Exception as error:
        frames = [frame for frame in traceback.extract_tb(error.__traceback__)
                  if Path(frame.filename).resolve() == Path(validator.__file__).resolve()]
        frame = frames[-1] if frames else None
        source = frame.line if frame else ""
        compact = lambda value: "".join(value.split())
        correct_guard = bool(expected_guard and compact(expected_guard) in compact(source or ""))
        result.update({
            "observed": "rejected",
            "passed": isinstance(error, AssertionError) and correct_guard,
            "exception": type(error).__name__,
            "message": str(error),
            "validatorLine": frame.lineno if frame else None,
            "validatorSource": source,
            "expectedGuard": expected_guard,
        })
    else:
        result.update({"observed": "accepted", "passed": expected_guard is None})
    if captured.getvalue().strip():
        result["validatorOutput"] = captured.getvalue().strip()
    return result


def main():
    if not __debug__:
        raise SystemExit("Run without -O: the asset validator deliberately uses assertions.")
    manifest_path = validator.MANIFEST.relative_to(ROOT).as_posix()
    manifest = ORIGINAL_LOAD(manifest_path)
    journal_path = manifest["generationJournal"]
    journal = ORIGINAL_LOAD(journal_path)
    audio = ORIGINAL_LOAD(AUDIO_REVIEW)
    central = ORIGINAL_LOAD(manifest["centralRefusalSnapshot"]["path"])

    protected = set(manifest["historicalSha256"]) | set(validator.HISTORICAL_MANIFESTS)
    protected.update({manifest_path, journal_path, AUDIO_REVIEW,
                      manifest["centralRefusalSnapshot"]["path"],
                      validator.TARGET.relative_to(ROOT).as_posix(),
                      validator.RECONCILIATION.relative_to(ROOT).as_posix(),
                      "data/art-runtime-reconciliation.v154.json",
                      "data/individual-sprite-coverage-v145.json",
                      "data/sprite-production-gaps.v122.json",
                      "scripts/validate_individual_sprites_v155.py"})
    protected.update(f"data/{name}-art.v128.json"
                     for name in ("runner", "big-chap", "protomorph", "stompy"))
    protected.update(f"data/generation-individual-sprites-v{v}.json" for v in range(146, 155))
    protected.update(entry["path"] for entry in manifest["entries"])
    protected.update(track["path"] for track in audio["tracks"])
    before = fingerprint(protected)
    results = [run_case("unchanged_baseline", "The real, unchanged V155 contract must pass.")]

    changed = copy.deepcopy(journal)
    changed["attempts"][0]["prompt"] = "  "
    results.append(run_case(
        "missing_generation_prompt", "A returned image cannot be accepted with an empty recorded prompt.",
        {journal_path: changed}, expected_guard='a["prompt"].strip()'))

    changed = copy.deepcopy(journal)
    reference = next(ref for attempt in changed["attempts"] for ref in attempt["referencedImages"]
                     if ref["kind"] == "reference")
    reference["sha256"] = "0" * 64
    results.append(run_case(
        "reference_provenance_hash", "An input-reference hash must match its inspected reference catalog entry.",
        {journal_path: changed}, expected_guard='r["sha256"]==by_ref[r["file"]]["sha256"]'))

    changed_manifest, changed_journal = copy.deepcopy(manifest), copy.deepcopy(journal)
    reused = changed_journal["historicalReuses"][0]
    reused["sha256"] = "0" * 64
    next(entry for entry in changed_manifest["entries"] if entry["id"] == reused["targetId"])["sha256"] = "0" * 64
    results.append(run_case(
        "pinned_historical_reuse_hash", "Even mutually matching manifest/journal hashes cannot replace the pinned historical SHA.",
        {manifest_path: changed_manifest, journal_path: changed_journal},
        expected_guard='reused["sha256"]==REUSED_SHA'))

    changed = copy.deepcopy(journal)
    changed["attempts"][0]["targetId"] = "unplanned_identity__three_quarter_probe"
    changed["attempts"][0]["subjectId"] = "unplanned_identity_probe"
    results.append(run_case(
        "identity_outside_plan", "A generation attempt for an unplanned identity must be rejected.",
        {journal_path: changed}, expected_guard='a["targetId"] in planned'))

    changed = copy.deepcopy(manifest)
    refused = next(row for row in central["subjects"] if row["subject"] == "big-chap")
    changed["subjects"]["fr_mantis_neca_2016"]["centralIdentity"] = [
        refused["category"], refused["subject"], refused["workOrVariant"]]
    results.append(run_case(
        "historical_refusal_under_eligible_alias", "An eligible runtime ID cannot alias an identity in the immutable central refusal snapshot.",
        {manifest_path: changed}, expected_guard='tuple(info["centralIdentity"]) not in central_keys'))

    track = audio["tracks"][0]
    raw = ORIGINAL_READ_BYTES(absolute(track["path"]))
    start, end = pcm_bounds(raw)
    changed_bytes = bytearray(raw)
    changed_bytes[start + (end - start) // 2] ^= 1
    results.append(run_case(
        "altered_audio_bytes", "A same-length PCM payload change with unchanged review metadata must fail its digest.",
        byte_overlays={track["path"]: changed_bytes},
        expected_guard="digest(r['path'])==r['sha256']"))

    changed_bytes = bytearray(raw)
    first_sample = struct.unpack_from("<h", raw, start)[0]
    final_sample = first_sample + 1 if first_sample < 32767 else first_sample - 1
    struct.pack_into("<h", changed_bytes, end - 2, final_sample)
    changed_audio = copy.deepcopy(audio)
    changed_audio["tracks"][0]["sha256"] = sha256(changed_bytes).hexdigest()
    results.append(run_case(
        "broken_pcm_loop_with_matching_digest", "A recalculated SHA must not hide a changed final PCM sample and broken loop seam.",
        {AUDIO_REVIEW: changed_audio}, {track["path"]: changed_bytes},
        expected_guard="pcm[:2]==pcm[-2:]"))

    after = fingerprint(protected)
    changed_paths = [path for path in before if before[path] != after[path]]
    stable = lambda values: sha256(json.dumps(values, sort_keys=True).encode()).hexdigest()
    passed = all(result["passed"] for result in results) and not changed_paths
    report = {
        "version": 155,
        "script": "scripts/test_v155_asset_contract.py",
        "command": "python3 scripts/test_v155_asset_contract.py",
        "validator": "scripts/validate_individual_sprites_v155.py",
        "validatorSha256": before["scripts/validate_individual_sprites_v155.py"],
        "result": "PASS" if passed else "FAIL",
        "summary": {"cases": len(results), "negativeCases": len(results) - 1,
                    "passed": sum(result["passed"] for result in results),
                    "negativeRejectedAtExpectedGuard": sum(result["passed"] for result in results[1:])},
        "nonMutating": {"method": "deepcopy JSON overlays, mocked Path.read_bytes, in-memory wave.open",
                        "protectedFileCount": len(before), "beforeAggregateSha256": stable(before),
                        "afterAggregateSha256": stable(after), "changedProtectedFiles": changed_paths,
                        "protectedFilesSha256": before},
        "cases": results,
        "limits": ["These are validator contract checks, not image fidelity or audible-quality approval.",
                   "No image generation, network operation or modification of real manifests/assets is performed."],
    }
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for result in results:
        print(f"{'PASS' if result['passed'] else 'FAIL'} {result['id']}: {result['observed']}")
    print(f"Protected files unchanged: {len(before) - len(changed_paths)}/{len(before)}")
    print(f"Report: {REPORT.relative_to(ROOT)}")
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
