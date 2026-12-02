"""Register the two overhead M56 paintings against the existing Marine hip pivot."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets/characters/colonial_marine_original/aliens_1986/layers/torso"
# Both paintings use the same camera and canvas. Their shared waist anchor
# (215, 455) maps to the centre of the cell. Never fit each silhouette separately.
SCALED_SIZE = (284, 142)
ORIGIN = (222, 183)


def export():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for pose, source in (("m56", "ready"), ("m56_fire", "fire")):
        master = ROOT / "masters" / f"colonial_marine_m56_{source}.png"
        with Image.open(master) as art:
            if art.mode != "RGBA" or art.size != (1774, 887):
                raise ValueError(f"Unexpected art dimensions or channels: {master}")
            cell = Image.new("RGBA", (512, 512))
            cell.alpha_composite(art.resize(SCALED_SIZE, Image.Resampling.LANCZOS), ORIGIN)
            cell.save(OUTPUT / f"{pose}.png", optimize=True)


if __name__ == "__main__":
    export()
