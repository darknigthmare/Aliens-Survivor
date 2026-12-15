#!/usr/bin/env python3
"""Verify V169 offline payloads without materializing a complete HTML/asset map."""
import argparse
import base64
import hashlib
import json
import mmap
from pathlib import Path
import re
from build_individual_sprite_registry_v169 import EXPECTED_IDS
from build_standalone import IMPORT, SPRITE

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
    "prototype/hero-art-v169.mjs",
    "prototype/hero-art-v168.mjs",
    "prototype/field-cues.mjs",
    "prototype/field-fx.mjs",
    "prototype/individual-sprite-registry-current.mjs",
    "prototype/individual-sprite-registry-v169.mjs",
    "prototype/npc-art-v162.mjs",
    "prototype/contenu-lot3-v142.mjs",
    "prototype/contenu-lot4-v143.mjs",
    "prototype/core.mjs",
    "prototype/view.mjs",
    "prototype/individual-sprite-missions-v151.mjs",
    "prototype/galerie-individuels.mjs",
]
INTERFACES = ["prototype/" + page for page in PAGES] + ["prototype/combat-console.css"]
RUNTIME_PAGES = ("index.html", "expedition.html", "galerie-individuels.html")
REQUIRED_BUNDLED_MODULES = {
    "survivor/individual-sprites-v145.mjs", "survivor/hero-art-v169.mjs",
    "survivor/hero-art-v168.mjs", "survivor/individual-sprite-registry-current.mjs",
    "survivor/individual-sprite-registry-v169.mjs",
}


def sha(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def load_manifest():
    manifest = json.loads((ROOT / "data/individual-sprites-v169.json").read_text())
    assert manifest["version"] == 169 and manifest["batchState"] == "complete"
    assert len(manifest["entries"]) == len(EXPECTED_IDS)
    assert {entry["id"] for entry in manifest["entries"]} == EXPECTED_IDS
    assert len({entry["path"] for entry in manifest["entries"]}) == len(EXPECTED_IDS)
    assert all(not entry.get("reuseOf") and not entry.get("displayOnly") for entry in manifest["entries"])
    return manifest


def expected_packed_module(name):
    """Use the packer's declared URL rules without reading or embedding its assets."""
    assert name.startswith("survivor/")
    prototype = ROOT / "prototype"
    module = (prototype / name.removeprefix("survivor/")).resolve()
    assert module.is_relative_to(prototype) and module.suffix == ".mjs"
    source = module.read_text(encoding="utf-8")
    source = SPRITE.sub(lambda match: f'globalThis.survivorAssetURL({match["quote"]}{match["path"]}{match["quote"]})', source)
    source = IMPORT.sub(lambda match: 'from "survivor/' + (module.parent / match[2]).resolve().relative_to(prototype).as_posix() + '"', source)
    assert "import.meta.url" not in source
    return source.encode("utf-8")


def verify_web(web_dir):
    """Capture checks while the complete temporary web build still exists."""
    manifest = load_manifest()
    checks = []
    for entry in manifest["entries"]:
        assert sha(web_dir / entry["path"]) == entry["sha256"]
        checks.append({"build": "web", "path": entry["path"], "sha256": entry["sha256"]})
    static_files = []
    for path in INTERFACES:
        digest = sha(ROOT / path)
        assert sha(web_dir / path) == digest
        static_files.append({"path": path, "sha256": digest})
    modules = []
    for path in MODULES:
        digest = sha(ROOT / path)
        assert sha(web_dir / path) == digest
        modules.append({"path": path, "sha256": digest})
    return {"version": 169, "passed": True, "checks": checks,
            "webRuntimeModuleChecks": modules, "webInterfaceSourceChecks": static_files,
            "manifestSha256": sha(ROOT / "data/individual-sprites-v169.json")}


def verify(build_dir, web_dir, web_evidence=None):
    """The optional receipt comes from verify_web before temporary copy cleanup.

    The normal CLI verifies the complete web tree directly. A constrained local
    runner can retain its already verified receipt, release duplicate assets,
    and then construct all six offline pages. Sources must still match exactly.
    """
    manifest = load_manifest()
    web = verify_web(web_dir) if web_evidence is None else web_evidence
    assert web["version"] == 169 and web["passed"] is True
    assert web["manifestSha256"] == sha(ROOT / "data/individual-sprites-v169.json")
    expected_checks = [{"build": "web", "path": entry["path"], "sha256": entry["sha256"]}
                       for entry in manifest["entries"]]
    assert web["checks"] == expected_checks
    assert [row["path"] for row in web["webRuntimeModuleChecks"]] == MODULES
    assert [row["path"] for row in web["webInterfaceSourceChecks"]] == INTERFACES
    for row in web["checks"] + web["webRuntimeModuleChecks"] + web["webInterfaceSourceChecks"]:
        assert sha(ROOT / row["path"]) == row["sha256"]
    checks, pages, packed_modules = list(web["checks"]), [], {}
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
            for name, encoded in imports.items():
                prefix = "data:text/javascript;base64,"
                assert encoded.startswith(prefix)
                if name not in packed_modules:
                    packed_modules[name] = expected_packed_module(name)
                assert base64.b64decode(encoded[len(prefix):], validate=True) == packed_modules[name], name + " must match the current runtime source"
            if page in RUNTIME_PAGES:
                assert REQUIRED_BUNDLED_MODULES <= imports.keys(), page + " must include the V169 runtime and its V168 factory"
            if "survivor/individual-sprite-registry-v169.mjs" in imports:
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
                      "sha256": sha(path), "entryModule": entry_name, "modules": len(imports),
                      "moduleSourceChecks": len(imports), "modulesMatchCurrentSource": True,
                      "containsV169Registry": "survivor/individual-sprite-registry-v169.mjs" in imports})
    return {"version": 169, "passed": True, "web": True, "standalonePages": len(pages),
            "assetHashChecks": len(checks), "uniqueFileAndBuildHashChecks": len(checks),
            "standaloneModuleSourceChecks": sum(page["moduleSourceChecks"] for page in pages),
            "checks": checks, "pages": pages, "webRuntimeModuleChecks": web["webRuntimeModuleChecks"],
            "webInterfaceSourceChecks": web["webInterfaceSourceChecks"],
            "webEvidence": {"verifiedBeforeTemporaryAssetCleanup": web_evidence is not None,
                            "manifestSha256": web["manifestSha256"]},
            "streamingPackaging": {"builder": "scripts/build_standalone.py",
                "builderSha256": sha(ROOT / "scripts/build_standalone.py"),
                "expeditionComplete": pages[-1],
                "historicalWriterParityEvidence": "docs/art/v163/build-validation.json",
                "historicalParityRerunInV169": False},
            "verification": {"script": "scripts/verify_art_builds_v169.py",
                "scriptSha256": sha(Path(__file__)), "boundedPayloadReads": True},
            "limitations": ["Complete standalone pages and exact embedded PNG bytes verified; no interactive browser or device playtest.",
                            "V163 already verified byte equality of the progressive writer; V169 verifies current sources, complete pages and embedded assets without repeating that old-writer experiment."]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build-dir", type=Path, required=True)
    parser.add_argument("--web-dir", type=Path, default=ROOT / "dist")
    parser.add_argument("--output", type=Path, default=ROOT / "docs/art/v169/build-validation.json")
    args = parser.parse_args()
    report = verify(args.build_dir, args.web_dir)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"passed": report["passed"], "standalonePages": report["standalonePages"],
                      "assetHashChecks": report["assetHashChecks"], "webRuntimeModules": len(report["webRuntimeModuleChecks"])}))
