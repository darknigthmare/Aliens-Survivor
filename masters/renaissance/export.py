"""Export the three station decks and their interactive props from the painted source sheets."""
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MASTER = Path("masters/renaissance")
TARGET = Path("assets/worlds/renaissance")


def digest(path):
    return sha256((ROOT / path).read_bytes()).hexdigest()


def export():
    (ROOT / TARGET).mkdir(parents=True, exist_ok=True)
    rooms, props = [], []
    room_master = MASTER / "rooms.webp"
    with Image.open(ROOT / room_master) as sheet:
        width, height = sheet.size
        for i, name in enumerate(("cryo", "passage", "lift")):
            box = [0, i * height // 3, width, (i + 1) * height // 3]
            room = sheet.crop(box)
            path = TARGET / (name + ".webp")
            room.save(ROOT / path, quality=92, method=6)
            rooms.append(record(name, path, room_master, box, room.size))
    prop_master = MASTER / "fixtures.webp"
    with Image.open(ROOT / prop_master) as sheet:
        for name, left, right in (("cryofuel", 0, 462), ("thermostat", 462, 1043), ("callbox", 1043, sheet.width)):
            cell = sheet.crop((left, 0, right, sheet.height))
            alpha = cell.getchannel("A")
            x0, y0, x1, y1 = alpha.point(lambda n: 255 if n > 10 else 0).getbbox()
            box = [left+x0-3, y0-3, left+x1+3, y1+3]
            sprite = sheet.crop(box)
            sprite.thumbnail((192, 192), Image.Resampling.LANCZOS)
            path = TARGET / (name + ".png")
            sprite.save(ROOT / path, optimize=True)
            props.append({**record(name, path, prop_master, box, sprite.size), "pivotXY": [0.5, 0.5]})
    manifest = {
        "batch": "renaissance-station", "catalogId": "romulus_station",
        "generator": str(MASTER / "export.py"), "generatorSha256": digest(MASTER / "export.py"),
        "reference": "docs/art/RENAISSANCE_V120.md",
        "files": ["docs/art/RENAISSANCE_V120.md", "docs/art/RENAISSANCE_V120.webp",
                  "prototype/world-renaissance.mjs", "prototype/world-renaissance.test.mjs"],
        "illustrations": rooms, "sprites": props
    }
    (ROOT / "data/renaissance.v120.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+"\n")


def record(name, path, master, box, size):
    return {"id": name, "path": str(path), "sizePx": list(size), "sha256": digest(path),
            "master": str(master), "masterSha256": digest(master), "cropPx": box}


if __name__ == "__main__":
    export()
