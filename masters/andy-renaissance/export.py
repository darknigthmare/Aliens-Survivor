"""Register the overhead Andy frames to the same crown anchor, plus his console portrait."""
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MASTER = Path("masters/andy-renaissance")
TARGET = Path("assets/characters/andy_renaissance")


def digest(path):
    return sha256((ROOT / path).read_bytes()).hexdigest()


def record(name, target, master, image):
    return {"id": name, "path": str(target), "sizePx": list(image.size), "sha256": digest(target),
            "master": str(master), "masterSha256": digest(master)}


def export():
    (ROOT / TARGET).mkdir(parents=True, exist_ok=True)
    sprites = []
    master = MASTER / "gestures.webp"
    with Image.open(ROOT / master) as sheet:
        for name, left, right, anchor_x in (("waiting", 0, 575, 263),
                                            ("reach", 575, 1295, 941),
                                            ("press", 1295, sheet.width, 1619)):
            # The source artist repeats the crown at a fixed pitch and world height.
            # Preserve the right hand's additional reach instead of scaling each bounding box.
            cell = Image.new("RGBA", (1280,1280))
            region = sheet.crop((left, 0, right, sheet.height))
            cell.alpha_composite(region, (640+left-anchor_x, 640-355))
            image = cell.resize((512,512),Image.Resampling.LANCZOS)
            path = TARGET / (name+".png")
            image.save(ROOT / path, optimize=True)
            sprites.append({**record(name,path,master,image), "pose": name, "facing": "east",
                            "pivotXY": [0.5,0.5], "anchorSourcePx": [anchor_x,355]})

    portrait_master = MASTER / "portrait.webp"
    portrait_path = TARGET / "portrait.webp"
    with Image.open(ROOT / portrait_master) as portrait:
        portrait.thumbnail((160,190),Image.Resampling.LANCZOS)
        portrait.save(ROOT / portrait_path, quality=94, method=6)
        illustration = record("andy_portrait",portrait_path,portrait_master,portrait)
    gen = MASTER / "export.py"
    manifest = {
        "batch": "andy_station_renaissance", "entity": "andy", "continuity": "F24",
        "generator": str(gen), "generatorSha256": digest(gen),
        "sources": ["https://nofilmschool.com/carlos-rosario-alien-romulus",
                    "https://www.caftcad.com/alien-romulus"],
        "files": ["docs/art/ANDY_RENAISSANCE_V120.md","docs/art/ANDY_RENAISSANCE_V120.webp",
                  "prototype/world-renaissance.mjs","prototype/world-renaissance.test.mjs"],
        "sprites": sprites, "illustrations": [illustration],
    }
    (ROOT / "data/andy-renaissance.v120.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")


if __name__ == "__main__":
    export()
