"""Register each upper body to the shared hip pivot of the eight-frame Marine gait."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(__file__).resolve().parent
# Hand-registered pelvis and front tip in pixels of the authored image.
POSES = {"jenette_vasquez": ((418, 400), 1750), "mark_drake": ((310, 350), 1964)}
for operator, ((hip_x, hip_y), muzzle_x) in POSES.items():
    master = Image.open(SOURCE / (operator + ".webp")).convert("RGBA")
    scale = 244 / (muzzle_x - hip_x)
    size = tuple(round(n * scale) for n in master.size)
    cell = Image.new("RGBA", (512, 512))
    cell.alpha_composite(master.resize(size, Image.Resampling.LANCZOS),
                         (round(256 - scale * hip_x), round(256 - scale * hip_y)))
    cell.save(ROOT / "assets/characters/smartgun_crew" / (operator + ".png"), optimize=True)
