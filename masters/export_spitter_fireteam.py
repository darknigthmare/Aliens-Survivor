"""Register the eight v1.13 Spitter masters on their world-space attachment points."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BODY = ROOT / "assets/enemies/xeno_spitter/fireteam_elite"
POSES = ("alert", "contact_a", "passing_a", "contact_b", "passing_b", "brace", "release")


def put(master, dest, size, scale, source_anchor, anchor):
    with Image.open(master) as rgba:
        resized = rgba.convert("RGBA").resize(
            (round(rgba.width * scale), round(rgba.height * scale)), Image.Resampling.LANCZOS)
    export = Image.new("RGBA", (size, size))
    export.alpha_composite(resized, (
        round(anchor[0] - source_anchor[0] * scale),
        round(anchor[1] - source_anchor[1] * scale)))
    dest.parent.mkdir(parents=True, exist_ok=True)
    export.save(dest, optimize=True)


if __name__ == "__main__":
    # The ribcage stays on the same pixel as the legs, jaw and tail change pose.
    for pose in POSES:
        put(ROOT / f"masters/spitter_fireteam_{pose}.png", BODY / pose / "west_000.png",
            512, .235, (750, 443), (256, 256))
    # Keep the centre of the leading bulb on the simulated projectile position.
    put(ROOT / "masters/spitter_fireteam_glob.png",
        ROOT / "assets/vfx/spitter_acid_glob/flight/west_000.png",
        256, .275, (836, 361), (80, 128))
