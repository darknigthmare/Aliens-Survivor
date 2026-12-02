"""Export the LV-223 material tiles, isolated fixtures and registered surveyor poses (Pillow)."""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "assets/worlds/lv223"
RESAMPLE = Image.Resampling.LANCZOS


def join_edges(tile):
    """Blend the outer six pixels so the two sides share the same edge colour."""
    result = tile.copy()
    for i in range(6):
        left = tile.crop((i, 0, i + 1, tile.height))
        right = tile.crop((tile.width - i - 1, 0, tile.width - i, tile.height))
        weight = (1 - i / 6) ** 2 / 2
        result.paste(Image.blend(left, right, weight), (i, 0))
        result.paste(Image.blend(right, left, weight), (tile.width - i - 1, 0))
    return result


def cut_props():
    sheet = Image.open(HERE / "engineer-fixtures.png").convert("RGBA")
    # The jambs of the doorway extend across the midpoint of the contact sheet.
    boxes = {
        "lv223_head": (51, 0, 626, 620),
        "lv223_urn": (730, 27, 1135, 604),
        "lv223_door": (4, 644, 680, 1240),
        "lv223_tripod": (747, 645, 1157, 1246),
    }
    for name, box in boxes.items():
        out = sheet.crop(box)
        out.thumbnail((384, 384), RESAMPLE)
        out.save(OUT / (name + ".png"), optimize=True)
    mound = Image.open(HERE / "pyramid.png").convert("RGBA").crop((9, 96, 1242, 1188))
    mound.thumbnail((640, 640), RESAMPLE)
    mound.save(OUT / "lv223_pyramid.png", optimize=True)
    for direction, source in [("", "crew"), ("north_", "north"), ("south_", "south")]:
        crew = Image.open(HERE / f"survey-{source}.png").convert("RGBA")
        cell = crew.width // 3
        for i, pose in enumerate(("idle", "step_a", "step_b")):
            # Fixed frame around the boots; normalize height across directional sheets.
            region = (i * cell, 0, (i + 1) * cell, crew.height)
            frame = crew.crop(region)
            frame = frame.resize((256, 256), RESAMPLE)
            if direction:
                frame.thumbnail((246, 246), RESAMPLE)
                aligned = Image.new("RGBA", (256, 256))
                aligned.alpha_composite(frame, (5, 3))
                frame = aligned
            frame.save(OUT / f"lv223_suit_{direction}{pose}.png", optimize=True)


def export():
    OUT.mkdir(parents=True, exist_ok=True)
    materials = Image.open(HERE / "engineer-surfaces.png").convert("RGB")
    w, h = materials.size
    for i, kind in enumerate(("scree", "stone", "chamber", "deck")):
        x = (i % 2) * (w // 2)
        y = (i // 2) * (h // 2)
        # Discard the narrow dividing strip between materials.
        cell = materials.crop((x + 3, y + 3, x + w // 2 - 3, y + h // 2 - 3))
        tile = join_edges(cell.resize((256, 256), RESAMPLE)).transpose(Image.Transpose.TRANSPOSE)
        tile = join_edges(tile).transpose(Image.Transpose.TRANSPOSE)
        tile.convert("RGBA").save(OUT / f"lv223_{kind}.png", optimize=True)
    cut_props()


if __name__ == "__main__":
    export()
