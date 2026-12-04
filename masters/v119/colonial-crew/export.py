"""Export the two registered upper-body cels per operator onto the shared hip pivot."""
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[2]
DESTINATION = ROOT / "assets/characters/colonial_crew"
EXPORTS = (
    # Coordinates in the original, vertically stacked 1254 × 1254 px paintings.
    # The M41A's upper barrel in the firing pose meets the existing muzzle effect.
    ("dwayne_hicks", "m41a", 0, 300, 336, 0.25),
    ("dwayne_hicks", "m41a_fire", 1, 304, 973, 0.25),
    ("william_hudson", "tracker_read", 0, 302, 333, 0.273),
    ("william_hudson", "tracker_scan", 1, 302, 958, 0.273),
)
METADATA = {
    "version": "v1.19",
    "sourceWork": "Aliens (1986)",
    "sizePx": [512, 512],
    "authoredFacing": "east",
    "files": ["docs/art/COLONIAL_CREW_V119.webp", "docs/bible/151_EQUIPAGE_BETTY_V119.md"],
    "sources": [
        "https://harryharris.com/armour.htm",
        "https://harryharris.com/tracker.htm",
        "https://propstoreauction.com/lot-details/index/catalog/318/lot/95518",
        "https://propstoreauction.com/auctions/catalog/id/318?page=1&view=comp",
    ],
    "review": "Bustes dessinés en deux poses par opérateur, jambes animées partagées. Hicks porte le fourreau dorsal et le M41A. Hudson porte le casque, la lampe et le détecteur. Le moniteur de Hudson paraît presque axial dans cette vue et sa gestuelle est reconstituée. Marquages de cuirasse et visages occultés sous cet angle. Échelle film et teintes à vérifier.",
}


def checksum(path):
    return sha256(path.read_bytes()).hexdigest()


if __name__ == "__main__":
    DESTINATION.mkdir(parents=True, exist_ok=True)
    sprites = []
    for operator, pose, row, hip_x, hip_y, scale in EXPORTS:
        source = SOURCE / f"{operator}.webp"
        with Image.open(source) as sheet:
            height = sheet.height // 2
            upper = sheet.crop((0, row * height, sheet.width, (row + 1) * height))
        size = (round(upper.width * scale), round(upper.height * scale))
        cell = Image.new("RGBA", (512, 512))
        origin = (round(256 - hip_x * scale), round(256 - (hip_y - row * height) * scale))
        cell.alpha_composite(upper.resize(size, Image.Resampling.LANCZOS), dest=origin)
        target = DESTINATION / f"{operator}_{pose}.png"
        cell.save(target, optimize=True)
        sprites.append({
            "id": f"{operator}_{pose}", "pose": pose, "operator": operator,
            "path": target.relative_to(ROOT).as_posix(), "sha256": checksum(target),
            "master": source.relative_to(ROOT).as_posix(), "masterSha256": checksum(source),
            "pivotXY": [0.5, 0.5],
        })
    script = Path(__file__).resolve()
    manifest = {**METADATA, "generator": script.relative_to(ROOT).as_posix(),
                "generatorSha256": checksum(script), "sprites": sprites}
    (ROOT / "data/colonial-crew.v119.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
