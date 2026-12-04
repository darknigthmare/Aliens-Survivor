"""Export original Hadley's Hope masters. Requires Python 3 and Pillow."""
from pathlib import Path

from PIL import Image, ImageOps

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[1]
ART = ROOT / "assets" / "environment" / "hadley_operations"
BRIEFING = ROOT / "assets" / "briefing"
LANCZOS = Image.Resampling.LANCZOS


def quadrants(sheet, split_x=None):
    w, h = sheet.size
    middle = split_x or w // 2
    for top, bottom in [(0, h // 2), (h // 2, h)]:
        for left, right in [(0, middle), (middle, w)]:
            yield sheet.crop((left, top, right, bottom))


def wrap_axis(tile, overlap):
    """Crossfade adjoining ends and retain their central detail."""
    w, h = tile.size
    output = tile.crop((0, 0, w - overlap, h))
    for x in range(overlap):
        weight = x / (overlap - 1)
        weight = weight * weight * (3 - 2 * weight)
        left = tile.crop((x, 0, x + 1, h))
        right = tile.crop((w - overlap + x, 0, w - overlap + x + 1, h))
        output.paste(Image.blend(right, left, weight), (x, 0))
    return output


def repeat_texture(cell, name):
    # Generated contact sheets sometimes have a one-pixel line at the boundary.
    tile = cell.crop((3, 3, cell.width - 3, cell.height - 3))
    if name == "serviceGrating":
        # Keep straight seams and slats sharp across the tile edges.
        quarter = tile.resize((128, 128), LANCZOS)
        half = Image.new("RGB", (256, 128))
        half.paste(quarter)
        half.paste(ImageOps.mirror(quarter), (128, 0))
        repeat = Image.new("RGB", (256, 256))
        repeat.paste(half)
        repeat.paste(ImageOps.flip(half), (0, 128))
        return repeat
    turn = Image.Transpose.TRANSPOSE
    overlap = 12 if name == "colonyDeck" else 70
    tile = wrap_axis(tile, overlap).transpose(turn)
    return wrap_axis(tile, overlap).transpose(turn).resize((256, 256), LANCZOS)


def crop_prop(cell, crop_box, name, canvas=None):
    sprite = cell.crop(crop_box)
    # Clean residual transparent matte below visible alpha; keep antialiasing.
    alpha = sprite.getchannel("A").point(lambda a: 0 if a < 18 else min(255, round((a - 17) * 255 / 236)))
    sprite.putalpha(alpha)
    if canvas:
        base = Image.new("RGBA", canvas)
        base.alpha_composite(sprite, ((base.width - sprite.width) // 2, base.height - sprite.height - 4))
        sprite = base
    sprite.thumbnail((320, 320), LANCZOS)
    sprite.save(ART / (name + ".png"), optimize=True)


def export():
    ART.mkdir(parents=True, exist_ok=True)
    BRIEFING.mkdir(parents=True, exist_ok=True)
    materials = Image.open(SOURCE / "colony-surfaces.png").convert("RGB")
    for cell, name in zip(quadrants(materials), ["serviceGrating", "colonyDeck", "wetScree", "wetConcrete"]):
        repeat_texture(cell, name).convert("RGBA").save(ART / (name + ".png"), optimize=True)

    sheets = [
        ("colony-props", ["freightCase", "operationsCRT", "workLight", "cableReel"]),
        ("medlab", ["surgicalTable", "surgicalMultilight", "bishopConduit", "portableTerminal"]),
    ]
    for source, names in sheets:
        props = Image.open(SOURCE / (source + ".png")).convert("RGBA")
        for cell, name in zip(quadrants(props, 675 if source == "medlab" else None), names):
            solid = cell.getchannel("A").point(lambda a: 255 if a >= 90 else 0)
            x0, y0, x1, y1 = solid.getbbox()
            crop_prop(cell, (x0 - 3, y0 - 3, x1 + 3, y1 + 3), name)

    # Identical canvases and bottom pivots keep the housings still when toggled.
    states = Image.open(SOURCE / "operations-states.png").convert("RGBA")
    for name, box in [
        ("breakerOff", (116, 7, 532, 620)), ("breakerOn", (769, 7, 1185, 620)),
        ("ventClosed", (0, 793, 602, 1223)), ("ventOpen", (651, 671, 1253, 1223)),
    ]:
        crop_prop(states, box, name, (422, 620) if name.startswith("breaker") else (610, 562))

    for source, filename, quality in [
        ("hadleys-hope-exterior", "hadleys-hope-exterior", 92),
        ("hadleys-hope-operations", "hadleys-hope-operations", 92),
        ("approach", "cheyenne-approach", 83),
    ]:
        Image.open(SOURCE / (source + ".png")).save(BRIEFING / (filename + ".webp"), quality=quality, method=6)


if __name__ == "__main__":
    export()
