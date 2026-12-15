#!/usr/bin/env python3
"""Verify V163 offline payloads without materializing a complete HTML/asset map."""
import argparse
import base64
import hashlib
import json
import mmap
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
PAGES = {
    "accueil.html": "Aliens-Survivor-Accueil.html",
    "galerie-marine.html": "Aliens-Survivor-Marine.html",
    "galerie-creatures.html": "Aliens-Survivor-Creatures.html",
    "galerie-individuels.html": "Aliens-Survivor-Individuels.html",
    "index.html": "Aliens-Survivor.html",
    "expedition.html": "Aliens-Survivor-Expeditions.html",
}
MODULES = [
    "prototype/individual-sprites-v145.mjs",
    "prototype/individual-sprite-registry-current.mjs",
    "prototype/individual-sprite-registry-v163.mjs",
    "prototype/architecture-art-v163.mjs",
    "prototype/individual-scenery-v145.mjs",
    "prototype/quartiers-art-v144.mjs",
    "prototype/quartiers-v144.mjs",
    "prototype/mission-projection.mjs",
    "prototype/view.mjs",
]


def sha(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def verify(build_dir, web_dir, before=None):
    manifest = json.loads((ROOT / "data/individual-sprites-v163.json").read_text())
    checks, pages = [], []
    for entry in manifest["entries"]:
        assert sha(web_dir / entry["path"]) == entry["sha256"]
        checks.append({"build": "web", "path": entry["path"], "sha256": entry["sha256"]})
    for page, filename in PAGES.items():
        path = build_dir / filename
        assert path.stat().st_size > 0, filename + " must be complete"
        with path.open("rb") as handle, mmap.mmap(handle.fileno(), 0, access=mmap.ACCESS_READ) as html:
            assert b"</html>" in html[-4096:], filename + " must have its closing HTML"
            marker = b'<script type="importmap">'
            start = html.find(marker)
            assert start >= 0
            start += len(marker)
            end = html.find(b"</script>", start)
            assert end > start
            imports = json.loads(html[start:end])["imports"]
            source = (ROOT / "prototype" / page).read_text(encoding="utf-8")
            entry_module, = re.findall(r'<script type="module" src="\./([^\"]+\.mjs)"></script>', source)
            entry_name = "survivor/" + entry_module
            assert entry_name in imports
            assert html.find(('<script type="module">import "' + entry_name + '";</script>').encode(), end) >= 0
            if page in ("index.html", "expedition.html", "galerie-individuels.html"):
                assets_start = html.find(b"<script>const survivorAssets=")
                assets_end = html.find(b";globalThis.survivorAssetURL=", assets_start)
                assert 0 <= assets_start < assets_end < start
                for entry in manifest["entries"]:
                    key = json.dumps(entry["path"]).encode("ascii") + b':"'
                    at = html.find(key, assets_start, assets_end)
                    assert at >= 0, entry["path"] + " must be embedded"
                    assert html.find(key, at + len(key), assets_end) < 0, "duplicate asset key"
                    value_start = at + len(key)
                    value_end = html.find(b'"', value_start, assets_end)
                    assert value_end > value_start
                    payload = html[value_start:value_end]
                    prefix = b"data:image/png;base64,"
                    assert payload.startswith(prefix)
                    raw = base64.b64decode(payload[len(prefix):], validate=True)
                    assert hashlib.sha256(raw).hexdigest() == entry["sha256"]
                    checks.append({"build": page, "path": entry["path"], "sha256": entry["sha256"]})
        pages.append({"entry": page, "file": filename, "bytes": path.stat().st_size,
                      "sha256": sha(path), "entryModule": entry_name, "modules": len(imports)})
    modules = []
    for path in MODULES:
        digest = sha(ROOT / path)
        assert sha(web_dir / path) == digest
        modules.append({"path": path, "sha256": digest})
    comparisons = []
    if before:
        original = json.loads(before.read_text())
        by_name = {row["file"]: row for row in pages}
        for row in original["files"]:
            if not row["bytes"]:
                continue  # An interrupted build is not a reference output.
            current = by_name[row["file"]]
            assert current["sha256"] == row["sha256"] and current["bytes"] == row["bytes"]
            comparisons.append({"file": row["file"], "bytes": row["bytes"],
                                "sha256": row["sha256"], "identical": True})
    return {"version": 163, "passed": True, "web": True, "standalonePages": len(pages),
            "assetHashChecks": len(checks), "uniqueFileAndBuildHashChecks": len(checks),
            "checks": checks, "pages": pages, "webRuntimeModuleChecks": modules,
            "streamingPackaging": {"builder": "scripts/build_standalone.py",
                "builderSha256": sha(ROOT / "scripts/build_standalone.py"),
                "sameFormatAsBefore": True if comparisons else None, "priorCompletePageComparisons": comparisons,
                "comparisonCount": len(comparisons),
                "expeditionComplete": by_name["Aliens-Survivor-Expeditions.html"] if before else pages[-1]},
            "verification": {"script": "scripts/verify_architecture_builds_v163.py",
                "scriptSha256": sha(Path(__file__)), "boundedPayloadReads": True},
            "limitations": ["Complete standalone pages and exact embedded PNG bytes verified; no interactive browser or device playtest.",
                            "Five old-writer outputs are compared when the supplied fingerprint file is available; interrupted zero-byte output is excluded."]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build-dir", type=Path, required=True)
    parser.add_argument("--web-dir", type=Path, default=ROOT / "dist")
    parser.add_argument("--before", type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "docs/art/v163/build-validation.json")
    args = parser.parse_args()
    report = verify(args.build_dir, args.web_dir, args.before)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"passed": report["passed"], "standalonePages": report["standalonePages"],
                      "assetHashChecks": report["assetHashChecks"], "sameByteOutputs": report["streamingPackaging"]["comparisonCount"]}))
