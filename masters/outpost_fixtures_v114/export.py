"""Export static props and translucent repeating floor materials for the outpost."""
from pathlib import Path

from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[1] / 'assets/environment/colony_hangar/v114'
SIZES = {'freight_stack': (512, 512), 'vent_grille': (384, 224)}


def export_fixtures():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, size in SIZES.items():
        with Image.open(HERE / f'{name}.png') as master:
            image = master.convert('RGBA')
        alpha = image.getchannel('A').point(lambda value: value if value >= 9 else 0)
        image.putalpha(alpha)
        cropped = image.crop(alpha.getbbox())
        scaled = ImageOps.contain(cropped, size, method=Image.Resampling.LANCZOS)
        canvas = Image.new('RGBA', size)
        canvas.alpha_composite(scaled, ((size[0]-scaled.width)//2, (size[1]-scaled.height)//2))
        canvas.save(OUTPUT / f'{name}.png', optimize=True)


# Material contrast is carried by both colour and alpha so the seams in the
# underlying floor plates remain visible through each environmental surface.
MATERIALS = {
    'flooded_floor': ('#134052', '#8ebcd3', 107, 188),
    'coolant_floor': ('#597779', '#cddfe1', 36, 156),
    'heat_floor': ('#653929', '#d69b53', 79, 172),
}


def match_horizontal_edges(image, band=32):
    """Feather opposing columns together over the outside eighth of the tile."""
    result = image.copy()
    width, height = image.size
    for x in range(band):
        opposite = width - 1 - x
        left = image.crop((x, 0, x+1, height))
        right = image.crop((opposite, 0, opposite+1, height))
        mix = 0.5 * (1 - x/band)**2
        result.paste(Image.blend(left, right, mix), (x, 0))
        result.paste(Image.blend(right, left, mix), (opposite, 0))
    return result


def export_materials():
    transpose = Image.Transpose.TRANSPOSE
    for name, (shadow, highlight, low_alpha, high_alpha) in MATERIALS.items():
        with Image.open(HERE / f'{name}.png') as master:
            grain = ImageOps.grayscale(master).resize((256, 256), Image.Resampling.LANCZOS)
        grain = ImageOps.autocontrast(grain, cutoff=1)
        grain = match_horizontal_edges(grain)
        grain = match_horizontal_edges(grain.transpose(transpose)).transpose(transpose)
        colored = ImageOps.colorize(grain, shadow, highlight)
        colored.putalpha(grain.point(lambda v: round(low_alpha + v*(high_alpha-low_alpha)/255)))
        colored.save(OUTPUT / f'{name}.png', optimize=True)


if __name__ == '__main__':
    export_fixtures()
    export_materials()
