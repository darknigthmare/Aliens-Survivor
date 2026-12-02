"""Export the two M577 cutouts from the painted master (Pillow)."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / "masters/m577_apc_layers.png"
OUTPUT = ROOT / "assets/vehicles/m577_apc/aliens_1986"


def export_part(sheet, part, box, size, canvas_size, offset):
    cutout = sheet.crop(box).resize(size, Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", canvas_size)
    canvas.alpha_composite(cutout, offset)
    folder = OUTPUT / part
    folder.mkdir(parents=True, exist_ok=True)
    canvas.save(folder / "east_000.png", optimize=True)


if __name__ == "__main__":
    with Image.open(MASTER) as sheet:
        sheet = sheet.convert("RGBA")
    if sheet.size != (1254, 1254):
        raise ValueError("Expected the original 1254 px square master")
    # Discard the generator's near-invisible background haze before resampling.
    sheet.putalpha(sheet.getchannel("A").point(lambda value: value if value >= 8 else 0))

    # Slightly narrow the plan view to fit the production drawing. The bare
    # rear mounting pin lands at (112,128) in the exported hull.
    export_part(sheet, "hull", (34, 100, 1218, 600),
                (480, 176), (512, 256), (16, 40))

    # The master shows the bottom of the mounting collar behind the turret.
    # The hull supplies its fixed socket. Leave the turret shield intact and
    # align its inferred vertical axis to (128,128) in the export.
    export_part(sheet, "roof_turret", (353, 760, 954, 1189),
                (137, 92), (256, 256), (98, 82))
