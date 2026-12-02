"""Export the stationary colony props and walking surfaces from their painted masters."""
from pathlib import Path

from PIL import Image, ImageChops, ImageOps, ImageStat

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUTPUT = ROOT / "assets/environment/colony_hangar/v113"
RESAMPLE = Image.Resampling.LANCZOS


def master(name):
    image = Image.open(HERE / (name + ".png")).convert("RGBA")
    alpha = image.getchannel("A").point(lambda value: 0 if value < 10 else value)
    image.putalpha(alpha)
    return image


def save(pose, image):
    image.save(OUTPUT / (pose + ".png"), optimize=True)


def tint_responsive_surface(image, mask, colors):
    """Colour only the responsive paint/phosphor, preserving grain and local shading."""
    gray = ImageOps.grayscale(image)
    tinted = ImageOps.colorize(gray, black=colors[0], white=colors[2],
                               mid=colors[1], midpoint=90).convert("RGBA")
    tinted.putalpha(image.getchannel("A"))
    return Image.composite(tinted, image, mask)


def place(image, target, bottom):
    canvas = Image.new("RGBA", (512, 512))
    scaled = image.resize(target, RESAMPLE)
    canvas.alpha_composite(scaled, ((512 - target[0]) // 2, bottom - target[1]))
    return canvas


def export_bulkhead():
    # Jambs were painted between x=54..300 and x=1875..2118.
    canvas = Image.new("RGBA", (512, 128))
    painted = master("bulkhead").crop((54, 229, 2119, 550))
    canvas.alpha_composite(painted.resize((512, 80), RESAMPLE), (0, 24))
    save("bulkhead_closed", canvas)
    # The sliding leaves vanish into the two fixed jambs.
    canvas.paste((0, 0, 0, 0), (61, 0, 451, 128))
    save("bulkhead_open", canvas)


def export_relay():
    image = master("relay")
    # Restrict the colour transform to the amber CRT glass and status lamp.
    # The shell, bolts and keys stay registered between states.
    red, green, blue, _ = image.split()
    amber = ImageChops.subtract(red, blue).point(lambda v: min(255, max(0, (v-14)*9)))
    region = Image.new("L", image.size)
    region.paste(255, (185, 542, 721, 980))
    region.paste(255, (943, 501, 1088, 648))
    online = tint_responsive_surface(image, ImageChops.multiply(amber, region),
                                    ("#061b18", "#46b189", "#eaffcf"))
    bbox = (36, 41, 1270, 1158)
    for pose, output in [("relay_standby", image), ("relay_online", online)]:
        save(pose, place(output.crop(bbox), (480, 435), 474))


def export_cases():
    sheet = master("archive_case")
    closed = sheet.crop((99, 293, 790, 836))
    opened = sheet.crop((973, 53, 1673, 834))
    # Width and bottom latches share an anchor, including when the lid is raised.
    save("archive_sealed", place(closed, (416, 327), 497))
    save("archive_open", place(opened, (422, 470), 497))
    red, _, blue, _ = closed.split()
    stripes = ImageChops.subtract(blue, red).point(lambda v: min(255, max(0, (v-9)*11)))
    gold = tint_responsive_surface(closed, stripes, ("#67461c","#e9b54e","#fff1a5"))
    save("evolution_chest", place(gold, (416, 327), 497))


def export_deck():
    for name in ["deck_plate", "deck_grate"]:
        source = Image.open(HERE / (name + ".png")).convert("RGB").resize((256, 256), RESAMPLE)
        # Both sheets share the value range of the existing playable floor so
        # that enemies and translucent coolant/heat areas read over either.
        neutral = ImageOps.grayscale(source)
        average = ImageStat.Stat(neutral).mean[0]
        values = neutral.point(lambda v: min(255, max(0, round(v - average + 65))))
        channels = [values.point(lambda v, factor=f: round(v*factor))
                    for f in (0.79, 0.98, 1.05)]
        save(name, Image.merge("RGB", channels).convert("RGBA"))


if __name__ == "__main__":
    OUTPUT.mkdir(parents=True, exist_ok=True)
    export_bulkhead()
    export_relay()
    export_cases()
    export_deck()
