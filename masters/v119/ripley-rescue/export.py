"""Register the rescue outfit to its hip. Reuse the game's alternating gait with civilian cloth and shoes."""
from hashlib import sha256
import json
from pathlib import Path
import sys

from PIL import Image

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[2]
sys.path.insert(0, str(ROOT / "masters"))
from colonial_marine_layer_rig import leg_pose, clean

DESTINATION = ROOT / "assets/characters/ripley_hive_rescue"
GAIT = ROOT / "masters/colonial_marine_layer_rig.py"
METADATA = {
    "version": "v1.19", "operator": "ellen_ripley", "equipment": "weapon_m240",
    "sourceWork": "Aliens (1986), descente de Ripley vers le nid",
    "sizePx": [512, 512], "authoredFacing": "east",
    "sources": [
        "https://www.christies.com/en/lot/lot-4518590",
        "https://profilesinhistory.com/flipbooks/96Hollywood/files/basic-html/page446.html",
        "https://propstoreauction.com/lot-details/index/catalog/456/lot/171823",
    ],
    "review": "Boucles brunes, débardeur, sangle diagonale, combinaison à la taille et chaussures à brides représentés. Le M41A et le M240 ligaturés ont deux embouchures distinctes. Le joueur utilise la fonction M240. La coupe du vêtement, les teintes sous lumière neutre, les échelles du montage et la cadence de marche sont des reconstitutions. Le blouson brun de la première visite à Hadley n'appartient pas à cette tenue.",
}
# Left and right trouser legs and shoes, in that order, from the painted texture atlas.
STRIP_BOUNDS = [(3, 12, 913, 334), (5, 352, 915, 677),
                (5, 690, 913, 1019), (5, 1036, 915, 1375)]


def checksum(path):
    return sha256(path.read_bytes()).hexdigest()


def save(pose, layer, image, master):
    target = DESTINATION / (pose + ".png")
    image.save(target, optimize=True)
    return {"id": "ellen_ripley_" + pose, "pose": pose, "layer": layer,
            "path": target.relative_to(ROOT).as_posix(), "sha256": checksum(target),
            "master": master.relative_to(ROOT).as_posix(), "masterSha256": checksum(master),
            "pivotXY": [0.5, 0.5]}


if __name__ == "__main__":
    DESTINATION.mkdir(exist_ok=True, parents=True)
    sprites = []
    upper_source = SOURCE / "upper.webp"
    with Image.open(upper_source) as sheet:
        for pose, row, hip_y in [("m240", 0, 290), ("m240_brace", 1, 930)]:
            h = sheet.height // 2
            upper = sheet.crop((0, row * h, sheet.width, (row + 1) * h))
            scale = .22
            region = upper.resize((round(upper.width * scale), round(h * scale)), Image.Resampling.LANCZOS)
            cell = Image.new("RGBA", (512, 512))
            cell.alpha_composite(region, (round(256 - 143 * scale), round(256 - (hip_y - row*h) * scale)))
            sprites.append(save(pose, "torso", cell, upper_source))
    lower_source = SOURCE / "lower.webp"
    with Image.open(lower_source) as parts:
        strips = [parts.crop(box).convert("RGBA").resize((512, 192), Image.Resampling.LANCZOS)
                  for box in STRIP_BOUNDS]
        knot = parts.crop((4, 1377, 314, 1706)).resize((100, 102), Image.Resampling.LANCZOS)
    for phase in [None, *range(8)]:
        limbs = leg_pose(strips, 0, phase)
        limbs.alpha_composite(leg_pose(strips, 1, phase))
        limbs.alpha_composite(knot, (2*246-50, 2*256-51))
        pose = "idle" if phase is None else f"walk_{phase}"
        sprites.append(save(pose, "legs", clean(limbs.resize((512, 512), Image.Resampling.LANCZOS)), lower_source))
    script = Path(__file__).resolve()
    manifest = {**METADATA, "files": [GAIT.relative_to(ROOT).as_posix()], "gaitSha256": checksum(GAIT),
                "generator": script.relative_to(ROOT).as_posix(), "generatorSha256": checksum(script), "sprites": sprites}
    (ROOT / "data/ripley-rescue.v119.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
