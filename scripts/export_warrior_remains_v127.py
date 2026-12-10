"""Package the three generated Warrior masters. No painting or alpha retouching."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
for pose in ('fall', 'collapse', 'grounded'):
    source = ROOT / f'masters/warrior_remains/v127/{pose}.png'
    target = ROOT / f'assets/enemies/xeno_warrior/aliens_1986/remains/{pose}.png'
    target.parent.mkdir(parents=True, exist_ok=True)
    Image.open(source).resize((640, 512), Image.Resampling.LANCZOS).save(target, compress_level=9)
    print(target.relative_to(ROOT))
