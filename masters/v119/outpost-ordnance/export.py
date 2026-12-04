"""Crop each isolated prop, leave a clear gutter, then reduce for world rendering."""
from pathlib import Path
from PIL import Image

masters = Path(__file__).resolve().parent
assets = masters.parents[2] / "assets/equipment/outpost_ordnance"
assets.mkdir(parents=True, exist_ok=True)
for name in ("flare", "grenade"):
    image = Image.open(masters / f"{name}.webp").convert("RGBA")
    bounds = image.getchannel("A").point(lambda a: 255 if a > 28 else 0).getbbox()
    left, top, right, bottom = bounds
    area = image.crop((left - 12, top - 12, right + 12, bottom + 12))
    area.thumbnail((320, 192), Image.Resampling.LANCZOS)
    area.save(assets / f"{name}.png", optimize=True)
