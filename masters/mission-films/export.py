"""Encode the four original mission illustrations for the game and offline edition."""
from pathlib import Path
from PIL import Image

SOURCE = Path(__file__).resolve().parent
TARGET = SOURCE.parents[1] / "assets" / "briefing"
for source in sorted(SOURCE.glob("*.webp")):
    with Image.open(source) as frame:
        frame.save(TARGET / source.name, quality=84, method=6)
