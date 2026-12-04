"""Export the two playable Betty interiors and their mission briefing plate."""
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SCENES = {
    "cargo": "assets/worlds/betty/cargo.webp",
    "cockpit": "assets/worlds/betty/cockpit.webp",
    "betty-flight-deck": "assets/briefing/betty-flight-deck.webp",
}

def digest(path):
    return sha256((ROOT / path).read_bytes()).hexdigest()

def export():
    frames = []
    for name, target in SCENES.items():
        master = f"masters/betty/{name}.webp"
        with Image.open(ROOT / master) as image:
            (ROOT / target).parent.mkdir(parents=True, exist_ok=True)
            image.save(ROOT / target, format="WEBP", quality=89, method=6)
            frames.append({
                "id": name, "path": target, "sizePx": list(image.size),
                "sha256": digest(target), "master": master, "masterSha256": digest(master)
            })
    batch = {
        "batch": "betty-interiors", "reference": "docs/art/BETTY_V119.md",
        "generator": "masters/betty/export.py", "generatorSha256": digest("masters/betty/export.py"),
        "files": ["docs/art/BETTY_V119.md", "docs/art/BETTY_V119.webp",
                  "prototype/world-auriga.mjs", "prototype/world-auriga.test.mjs"],
        "sprites": [], "illustrations": frames,
    }
    (ROOT / "data/betty-interior.v119.json").write_text(
        json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    export()
