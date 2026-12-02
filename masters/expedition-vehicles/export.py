"""Rebuild the expedition vehicles from their east-facing transparent paintings."""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "assets/vehicles/expedition"


def export():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, width, height in (("m577", 768, 305), ("ud4l", 1024, 423)):
        image = Image.open(HERE / (name + ".png")).convert("RGBA")
        alpha = image.getchannel("A").point(lambda a: a if a >= 18 else 0)
        image.putalpha(alpha)
        image = image.crop(alpha.getbbox()).resize((width, height), Image.Resampling.LANCZOS)
        image.save(OUT / (name + ".png"), optimize=True)


if __name__ == "__main__":
    export()
