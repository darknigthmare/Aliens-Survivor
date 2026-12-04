"""Export registered poses from the original transparent concept sheets."""
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path("masters/outpost-contacts")
sha = lambda path: sha256((ROOT / path).read_bytes()).hexdigest()

# Uniform scale per character. The pivot is the ground between its feet.
# Each crop uses the same perspective and keeps the projecting tail and claw.
DRONES = (
    ("stalk_a", (0, 48, 625, 574), (310, 477)),
    ("stalk_b", (625, 48, 1254, 574), (942, 488)),
    ("claw_ready", (0, 681, 625, 1225), (302, 1125)),
    ("claw_strike", (625, 681, 1254, 1225), (918, 1123)),
)

GUARDS = (
    ("security_stride", (60, 0, 590, 602), (302, 559)),
    ("security_pass", (690, 0, 1220, 602), (924, 559)),
    ("security_aim", (60, 603, 590, 1247), (291, 1196)),
    ("security_fire", (690, 603, 1220, 1247), (924, 1196)),
)
MINES = (
    ("arming", (128, 15, 956, 721), (542, 369)),
    ("armed", (1214, 15, 2042, 721), (1628, 369)),
)

def draw_passing_leg(cell, foot_centre):
    # Preserve the hips and torso while bringing the planted heel and trailing toe
    # nearer together. This turns the second generated walking image into a passing step.
    result = Image.new("RGBA", cell.size)
    for y in range(cell.height):
        weight = max(0, min(1, (y-340)/205))
        scale = 1-0.55*weight
        width = round(cell.width*scale)
        line = cell.crop((0,y,cell.width,y+1)).resize((width,1),Image.Resampling.LANCZOS)
        result.paste(line, (round(foot_centre*(1-scale)),y))
    return result

def export():
    rows = []
    for kind, folder, entity, frames, size, pivot, scale in [
        ("drone", "assets/enemies/xeno_drone_generic/archives", "xeno_drone_generic", DRONES, 512, (254,398), .70),
        ("mine", "assets/equipment/outpost_mine", "weapon_mines", MINES, 256, (128,128), .30),
        ("security", "assets/enemies/security_synth/outpost", "security_synth", GUARDS, 512, (256,450), .70),
    ]:
        master = SOURCE / (kind + ".webp")
        sheet = Image.open(ROOT / master).convert("RGBA")
        for pose, box, anchor in frames:
            cell = sheet.crop(box)
            # The art includes a low-opacity studio halo. Remove it while preserving the contour.
            if kind == "drone":
                cell.putalpha(cell.getchannel("A").point(lambda a: min(255, max(0, (a-128)*5))))
            else:
                cell.putalpha(cell.getchannel("A").point(lambda a: a if a>16 else 0))
            if pose=="security_pass":
                cell=draw_passing_leg(cell,anchor[0]-box[0])
            cell = cell.resize((round(cell.width * scale), round(cell.height * scale)), Image.Resampling.LANCZOS)
            frame = Image.new("RGBA", (size, size))
            xy = [round(pivot[i] - (anchor[i] - box[i]) * scale) for i in range(2)]
            frame.alpha_composite(cell, xy)
            path = Path(folder) / (pose + ".png")
            (ROOT / path.parent).mkdir(exist_ok=True, parents=True)
            frame.save(ROOT / path, optimize=True)
            rows.append({"entity":entity,"pose":pose,"path":path.as_posix(),"sizePx":[size,size],
                         "pivotXY":[coord / size for coord in pivot],"sha256":sha(path),
                         "master":master.as_posix(),"masterSha256":sha(master)})
    generator = SOURCE / "export.py"
    manifest = {
        "version":"v118","generator":generator.as_posix(),"generatorSha256":sha(generator),
        "sources":["data/enemies.json#xeno_drone_generic","data/weapons.json#weapon_mines"],
        "status":"original_game_art_unverified",
        "scope":"Generic archive Drone, original smooth-domed reconstruction in side projection. "
                "Footfalls, claw timing and mirrored/tilted headings are gameplay adaptations. "
                "Separate authored front/back views and production identity remain unverified. "
                "The outpost mine is an original gameplay prop distinct from the Seegson EMP. The ordinary outpost security synthetic is an original "
                "prototype unit, distinct from the Working Joe and the planned refinery boss. Its walking pass is retimed artwork.",
        "sprites":rows,
    }
    (ROOT / "data/outpost-contacts.v118.json").write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n")

if __name__=="__main__":
    export()
