"""Register Rain's civilian layers and inventory prop on the game's shared origin."""
from hashlib import sha256
import json
from pathlib import Path
import sys

from PIL import Image

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[2]
sys.path.insert(0, str(ROOT / "masters"))
from colonial_marine_layer_rig import clean, leg_pose

OUTPUT = ROOT / "assets/characters/rain_carradine"
RECORD = ROOT / "data/rain-carradine.v120.json"


def registered(image, bounds, anchor, scale):
    x, y, _, _ = bounds
    patch = image.crop(bounds)
    patch = patch.resize((round(patch.width*scale), round(patch.height*scale)), Image.Resampling.LANCZOS)
    cell = Image.new("RGBA", (512, 512))
    cell.alpha_composite(patch, (round(256 - (anchor[0]-x)*scale), round(256 - (anchor[1]-y)*scale)))
    return clean(cell)


def checksum(path):
    return sha256(path.read_bytes()).hexdigest()


def produce():
    OUTPUT.mkdir(exist_ok=True, parents=True)
    poses = {}
    with Image.open(SOURCE / "upper.webp") as image:
        poses["f44aa"] = registered(image, (84,15,1195,684), (286,335), .243)
        poses["f44aa_fire"] = registered(image, (86,690,1171,1254), (291,985), .243)
    with Image.open(SOURCE / "unarmed.webp") as image:
        poses["unarmed"] = registered(image, (209,40,1222,1015), (520,522), .215)
    with Image.open(SOURCE / "reload.webp") as image:
        poses["f44aa_reload"] = registered(image, (12,34,1519,994), (275,512), .176)
    with Image.open(SOURCE / "lower.webp") as image:
        bounds = [(62,7,1476,249), (60,275,1476,498), (372,510,1135,748), (372,767,1135,1017)]
        strips = [image.crop(box).resize((512,192), Image.Resampling.LANCZOS) for box in bounds]
    for phase in [None, *range(8)]:
        legs = leg_pose(strips,0,phase)
        legs.alpha_composite(leg_pose(strips,1,phase))
        pose = "idle" if phase is None else f"walk_{phase}"
        poses[pose] = clean(legs.resize((512,512), Image.Resampling.LANCZOS))
    sprites = []
    for name, image in poses.items():
        path = OUTPUT / f"{name}.png"
        image.save(path, optimize=True)
        master = SOURCE / ({"f44aa":"upper", "f44aa_fire":"upper", "f44aa_reload":"reload",
                            "unarmed":"unarmed"}.get(name, "lower") + ".webp")
        sprites.append({"id":"rain_carradine_"+name, "pose":name, "pivotXY":[.5,.5],
                        "path":path.relative_to(ROOT).as_posix(), "sha256":checksum(path),
                        "master":master.relative_to(ROOT).as_posix(), "masterSha256":checksum(master)})
    icon = ROOT / "assets/requisitions/f44aa.png"
    with Image.open(SOURCE / "rifle.webp") as image:
        artwork = image.crop((0,192,1536,956))
        artwork.thumbnail((248,152), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA",(256,160))
        canvas.alpha_composite(artwork,((256-artwork.width)//2,(160-artwork.height)//2))
        canvas.save(icon,optimize=True)
    master = SOURCE / "rifle.webp"
    sprites.append({"id":"requisition_f44aa", "sizePx":[256,160], "pivotXY":[.5,.5],
                    "path":icon.relative_to(ROOT).as_posix(), "sha256":checksum(icon),
                    "master":master.relative_to(ROOT).as_posix(), "masterSha256":checksum(master)})
    record = json.loads(RECORD.read_text())
    cue = ROOT / "assets/audio/f44aa.wav"
    synth = SOURCE / "pulse.py"
    record["audio"] = {"path":cue.relative_to(ROOT).as_posix(), "sha256":checksum(cue),
                       "generator":synth.relative_to(ROOT).as_posix(), "generatorSha256":checksum(synth),
                       "format":"PCM S16LE mono 24000 Hz", "cues":{"f44aa":[0,6720]}}
    record.update({"sizePx":[512,512], "sprites":sprites,
                   "generator":Path(__file__).resolve().relative_to(ROOT).as_posix(),
                   "generatorSha256":checksum(Path(__file__)),
                   "files":[cue.relative_to(ROOT).as_posix(),synth.relative_to(ROOT).as_posix(),"masters/colonial_marine_layer_rig.py","docs/art/RAIN_V120.md","docs/art/RAIN_V120.webp"]})
    RECORD.write_text(json.dumps(record,ensure_ascii=False,indent=2)+"\n")


if __name__ == "__main__":
    produce()
