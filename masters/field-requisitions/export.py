"""Crop illustrated requisition cards from the two equipment plates and the station field kit."""
from pathlib import Path
from PIL import Image, ImageOps

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[1]
TARGET = ROOT / "assets/requisitions"
SHEETS = [
    (SOURCE / "armory.webp", 2, 3, ["m41a","m56","m240","pistol","grenades","flare"]),
    (SOURCE / "support.webp", 3, 2, ["sentry","motion_tracker","mines","apc_support","em_pulse","acid_neutralizer"]),
    (ROOT / "masters/seegson-equipment/art/fieldkit.webp", 3, 2,
     ["circuit",None,"supply","cell","protection","medicine"]),
]
for master, cols, rows, ids in SHEETS:
    sheet = Image.open(master).convert("RGB")
    for i, name in enumerate(ids):
        if not name:
            continue
        x, y = i % cols, i // cols
        crop = sheet.crop(tuple(round(n) for n in (
            sheet.width*x/cols+2, sheet.height*y/rows+2,
            sheet.width*(x+1)/cols-2, sheet.height*(y+1)/rows-2)))
        card = ImageOps.pad(crop, (256, 160), Image.Resampling.LANCZOS, color=(30,32,33))
        card.convert("RGBA").save(TARGET / (name + ".png"), optimize=True)
