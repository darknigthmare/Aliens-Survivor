"""Build two anchored game sprites from the original transparent prop sheet."""
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[3]
source = Path("masters/v120/field-case/states.webp")
generator = Path(__file__).resolve().relative_to(root)
sheet = Image.open(root / source).convert("RGBA")
def digest(path):
    return sha256((root / path).read_bytes()).hexdigest()

sprites = []
for i, pose in enumerate(("closed", "open")):
    half = sheet.width // 2
    crop = sheet.crop((i * half, 0, (i + 1) * half, sheet.height))
    crop = crop.crop(crop.getchannel("A").getbbox())
    crop = crop.resize((250, round(250 * crop.height / crop.width)), Image.Resampling.LANCZOS)
    frame = Image.new("RGBA", (256, 204))
    frame.alpha_composite(crop, ((256 - crop.width) // 2, 200 - crop.height))
    out = Path(f"assets/equipment/field_case/{pose}.png")
    frame.save(root / out, optimize=True)
    sprites.append(dict(id="field_case_" + pose, pose=pose, path=str(out), sizePx=[256,204],
                        pivotXY=[0.5, 0.82], sha256=digest(out), master=str(source), masterSha256=digest(source)))

shots = []
for shot in ("approach","docking","vault"):
    path = Path(f"assets/briefing/renaissance-{shot}.webp")
    shots.append(dict(id="renaissance_" + shot, path=str(path), master=str(path),
                      sha256=digest(path), masterSha256=digest(path), sizePx=list(Image.open(root / path).size)))
manifest = dict(batch="field-case-and-approach", status="original_game_art",
                generator=str(generator), generatorSha256=digest(generator), sprites=sprites,
                illustrations=shots,
                files=["docs/bible/152_RENAISSANCE_V120.md","prototype/field-case.mjs","prototype/field-case.test.mjs"])
(root / "data/field-case.v120.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
