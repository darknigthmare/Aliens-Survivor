"""Export the twenty original KESTREL-9 character masters; requires Python 3 and Pillow."""
from hashlib import sha256
from pathlib import Path
import json
from PIL import Image, ImageChops, ImageDraw, ImageFilter

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[1]
REGISTRY = ROOT / "data/kestrel-sprite-production-v89.json"
POSES = ("locomotion", "attack_telegraph")
HEADINGS = ("east", "north_east", "south_east")
SIZE = (384, 288)
PIVOT = (.5, .65)
FILTER = Image.Resampling.LANCZOS


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def relative(path):
    return path.relative_to(ROOT).as_posix()


def anchor(mask):
    # Weight the body's mass rather than the tail extremities. The foot plane sits slightly
    # below the torso in this overhead-oblique projection, also for the low quadrupeds.
    small = mask.resize((72, 54), Image.Resampling.BOX)
    pixels = list(small.getdata())
    total = sum(pixels)
    x = sum((i % small.width + .5) * a for i, a in enumerate(pixels)) / total
    y = sum((i // small.width + .5) * a for i, a in enumerate(pixels)) / total
    return (x * mask.width / small.width,
            min(mask.height * .87, y * mask.height / small.height + mask.height * .18))


def export_role(role, boxes):
    type_id = role["gameEntityId"]
    master = SOURCE / (type_id + ".webp")
    master_hash = digest(master)
    sheet = Image.open(master).convert("RGBA")
    parts = []
    for region in boxes:
        box = region["box"] if isinstance(region,dict) else region
        cell = sheet.crop(box)
        alpha = cell.getchannel("A")
        if isinstance(region,dict):
            # A few curled tails enter their neighbour's rectangular bounds. Isolate the
            # traced contiguous figure and leave a two-pixel allowance for antialiasing.
            silhouette = alpha.point(lambda a: 255 if a > 40 else 0)
            seed = tuple(region["seed"])
            assert silhouette.getpixel(seed) == 255, (type_id,seed)
            ImageDraw.floodfill(silhouette, seed, 128)
            keep = silhouette.point(lambda v: 255 if v==128 else 0).filter(ImageFilter.MaxFilter(5))
            alpha = ImageChops.multiply(alpha,keep)
            cell.putalpha(alpha)
        bounds = alpha.point(lambda a: 255 if a >= 35 else 0).getbbox()
        if not bounds:
            raise ValueError(f"{type_id}: empty cell {box}")
        x0,y0,x1,y1 = bounds
        crop = cell.crop((max(0,x0-2),max(0,y0-2),min(cell.width,x1+2),min(cell.height,y1+2)))
        parts.append((crop,anchor(crop.getchannel("A"))))
    # A whole sheet uses the same pixel-to-world ratio in both poses and all views.
    px,py = SIZE[0]*PIVOT[0], SIZE[1]*PIVOT[1]
    scale = min(min((px-4)/x,(SIZE[0]-px-4)/(im.width-x),(py-4)/y,
                    (SIZE[1]-py-4)/(im.height-y)) for im,(x,y) in parts)
    for idx,(crop,(x,y)) in enumerate(parts):
        pose,heading=POSES[idx//3],HEADINGS[idx%3]
        resized=crop.resize((max(1,round(crop.width*scale)),max(1,round(crop.height*scale))),FILTER)
        out=Image.new("RGBA",SIZE)
        out.alpha_composite(resized,(round(px-x*scale),round(py-y*scale)))
        path=ROOT/"assets/original/kestrel9"/type_id/heading/pose/"body_000.png"
        path.parent.mkdir(parents=True,exist_ok=True)
        out.save(path,optimize=True)
        yield {"id":f"{type_id}.{heading}.{pose}", "entity":type_id, "design":role["designRecordId"],
               "facing":heading,"pose":pose,"path":relative(path),"sizePx":list(SIZE),
               "pivotXY":list(PIVOT),"sha256":digest(path),"master":relative(master),"masterSha256":master_hash}


def main():
    crops=SOURCE/"crop-boxes.json"
    boxes=json.loads(crops.read_bytes())
    roles=json.loads(REGISTRY.read_bytes())["targetRoles"]
    assert set(boxes)=={r["gameEntityId"] for r in roles}
    sprites=[record for role in roles for record in export_role(role,boxes[role["gameEntityId"]])]
    manifest = {"batch":"kestrel-role-art", "status":"integrated_original_design",
                "referenceRegistry":relative(REGISTRY),"referenceRegistrySha256":digest(REGISTRY),
                "generator":relative(Path(__file__)),"generatorSha256":digest(Path(__file__)),
                "files":[relative(crops),"prototype/kestrel-art.mjs","docs/art/KESTREL_V118.md",
                         "docs/art/KESTREL_V118.webp"], "sprites":sprites}
    (ROOT/"data/kestrel-roles-art.v118.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")


if __name__=="__main__":
    main()
