"""Rebuild the two east-facing sidearm layers from their RGBA painting."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets/characters/colonial_marine_original/aliens_1986/layers/torso"


def export():
    source = Image.open(Path(__file__).with_name("colonial_marine_service_pistol_east.png")).convert("RGBA")
    alpha = np.asarray(source.getchannel("A"))
    components, _ = ndimage.label(alpha >= 8)
    areas = np.bincount(components.ravel())
    areas[0] = 0
    source.putalpha(Image.fromarray(np.where(components == np.argmax(areas), alpha, 0).astype("uint8")))
    ready = Image.new("RGBA", (512, 512))
    ready.alpha_composite(source.resize((320, 320), Image.Resampling.LANCZOS), (163, 87))
    OUTPUT.mkdir(parents=True, exist_ok=True)
    ready.save(OUTPUT / "service_pistol.png", optimize=True)

    # Keep the helmet and belt planted. Compress the arms and lift the muzzle from the shoulder.
    fixed = 331
    recoil = [( (0,0,fixed,512), (0,0,0,512,fixed,512,fixed,0) )]
    for x in range(fixed, 512, 6):
        right = min(x + 6, 512)
        u, v = x-fixed, right-fixed
        recoil.append(((x,0,right,512), (x+u*.058,u*.042,x+u*.058,512+u*.042,
                                          right+v*.058,512+v*.042,right+v*.058,v*.042)))
    firing = ready.transform(ready.size, Image.Transform.MESH, recoil, Image.Resampling.BICUBIC)
    firing.save(OUTPUT / "service_pistol_fire.png", optimize=True)


if __name__ == "__main__":
    export()
