"""Export generated civilian PNG masters to lossless runtime WebP.

Run the Blender generator first, then:
  python scripts/export_civilian_views_v148.py /workspace/scratch/civilians148-master
Pillow is an authoring dependency only. CI uses the stdlib-only validator.
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("masters", type=Path)
args = parser.parse_args()
render = json.loads((args.masters / "render.json").read_text())
assert len(render["records"]) == 96, "A full 96-frame render is required"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


records = []
for source in render["records"]:
    png = Path(source["path"])
    relative = png.relative_to(args.masters).with_suffix(".webp")
    path = ROOT / "assets/characters/nostromo_civilians/v148" / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(png) as master:
        rgba = master.convert("RGBA")
        rgba.save(path, format="WEBP", lossless=True, exact=True, method=6)
        with Image.open(path) as runtime:
            decoded = runtime.convert("RGBA")
            assert decoded.size == rgba.size
            assert decoded.tobytes() == rgba.tobytes(), str(path)
        records.append({
            "costume": source["costume"], "part": source["part"],
            "pose": source["pose"], "direction": source["direction"],
            "path": path.relative_to(ROOT).as_posix(), "sha256": sha(path),
            "bytes": path.stat().st_size, "dimensions": list(rgba.size),
            "pngMaster": relative.with_suffix(".png").as_posix(),
            "pngMasterSha256": sha(png),
            "decodedRgbaSha256": hashlib.sha256(rgba.tobytes()).hexdigest(),
            "decodedPixelsIdentical": True,
            "alphaBounds": list(rgba.getchannel("A").getbbox()),
        })

generator = "masters/nostromo-civilians/render_v148.py"
reference = "data/civilian-carried-art.v147.json"
registry = {
    "version": "v1.48",
    "classification": "original_articulated_3d_costume_views",
    "productionReady": False, "artisticApproval": False,
    "sourceImageFilesChanged": False,
    "balanceChanged": False, "saveFormatChanged": False,
    "generator": {"path": generator, "sha256": sha(ROOT / generator),
                  "engine": "Blender 4.3 / Cycles CPU / 20 samples / AgX",
                  "command": "blender -b -t 4 -P masters/nostromo-civilians/render_v148.py -- OUTPUT"},
    "references": {"registry": reference, "sha256": sha(ROOT / reference),
                   "scope": "Only the two F79 costume references already inspected in v1.47; photos are not redistributed or sampled."},
    "camera": render["camera"],
    "headings": ["east", "southeast", "south", "southwest", "west", "northwest", "north", "northeast"],
    "costumes": ["nostromo_dallas", "nostromo_brett", "nostromo_parker", "nostromo_lambert"],
    "gaits": ["walk_" + str(i) for i in range(8)],
    "runtime": {"source": "prototype/civilian-views.mjs", "imageLimit": 24,
                "tintSurfaceLimit": 16, "tintDimensions": [256, 256],
                "idleGait": "walk_0", "weaponIsSeparate": True,
                "torsoAndLegsMayFaceIndependently": True},
    "masters": {"tracked": "Original volume and material generator, without sampled photographs or sprite retouching.",
                "pngExports": "Reproducible intermediate outputs kept outside the game package; per-frame source and decoded-pixel hashes recorded below.",
                "runtimeFormat": "WebP lossless / VP8L", "decodedPixelProof": "Pillow RGBA bytes compared against each PNG immediately after encoding; all identical."},
    "limits": ["Original generic anatomy; actor likeness and absolute 1:1 fidelity are not certified.",
               "Eight discrete headings, one shared eight-frame trouser rig, and a shared two-hand aiming pose.",
               "App counters bound retained Image and tint-canvas references; browser decoding and GPU memory remain browser-managed."],
    "sprites": records,
}
(ROOT / "data/civilian-views.v148.json").write_text(json.dumps(registry, indent=2) + "\n")
print(f"Exported {len(records)} lossless views, {sum(r['bytes'] for r in records):,} bytes; 96/96 PNG/WebP RGBA-identical.")
