"""Regenerate the Seegson game PNGs and their inventory from the supplied WebP masters."""
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image, ImageOps

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[2]
DEST = ROOT / "assets/seegson/v118"
FILTER = Image.Resampling.LANCZOS
records = []


def relative(path):
    return path.relative_to(ROOT).as_posix()


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def record(name, image, source, pivot=(.5, .5), **metadata):
    path = DEST / (name + ".png")
    image.convert("RGBA").save(path, optimize=True)
    records.append({"id": name, "path": relative(path), "sizePx": list(image.size),
                    "pivotXY": list(pivot), "sha256": digest(path), "master": relative(source),
                    "masterSha256": digest(source), **metadata})


def cells(source, columns, rows):
    sheet = Image.open(source).convert("RGBA")
    x_edges = [round(i * sheet.width / columns) for i in range(columns + 1)]
    if source.stem == "crew_west":
        x_edges[3] = 1050  # leave the extended baton with its hand
    for y in range(rows):
        for x in range(columns):
            yield sheet.crop((x_edges[x], round(y * sheet.height / rows),
                              x_edges[x+1], round((y + 1) * sheet.height / rows)))


def trim(image):
    # Preserve translucent edges while discarding faint fringe pixels well outside the silhouette.
    bounds = image.getchannel("A").point(lambda a: 255 if a >= 30 else 0).getbbox()
    x0, y0, x1, y1 = bounds
    return image.crop((max(0, x0-2), max(0, y0-2), min(image.width, x1+2), min(image.height, y1+2)))


def actors(master, columns, rows, names, upright_height):
    source = SOURCE / (master + ".webp")
    for name, cell in zip(names, cells(source, columns, rows), strict=True):
        sprite = trim(cell)
        # Keep seated and lowered poses at their actual proportional height. A narrow, trimmed
        # frame still shares the same foot pivot and physical scale as the widest lunge.
        ratio = 272 / upright_height
        sprite = sprite.resize((max(1, round(sprite.width * ratio)), round(sprite.height * ratio)), FILTER)
        frame = Image.new("RGBA", (384, 320))
        frame.alpha_composite(sprite, ((frame.width-sprite.width)//2, 304-sprite.height))
        record(name, frame, source, pivot=(.5, .95))


def cutouts(master, entries):
    source = SOURCE / (master + ".webp")
    sheet = Image.open(source).convert("RGBA")
    for name, box in entries:
        sprite = trim(sheet.crop(box))
        sprite.thumbnail((384,320), FILTER)
        record(name, sprite, source, pivot=(.5, .92))


def wrap_axis(image, width=30):
    """Crossfade the two ends, leaving the middle (bolt spacing, grate pattern) undistorted."""
    width = min(width, image.width//4)
    end = image.width-width
    result = image.crop((0,0,end,image.height))
    for x in range(width):
        t=x/(width-1)
        a = image.crop((end+x,0,end+x+1,image.height))
        b = image.crop((x,0,x+1,image.height))
        result.paste(Image.blend(a,b,t*t*(3-2*t)),(x,0))
    return result


def materials():
    source = SOURCE / "surfaces.webp"
    for name, image in zip(("deck_plate","service_grate","rubber","warning"), cells(source,2,2), strict=True):
        image = image.crop((5,5,image.width-5,image.height-5))
        image = wrap_axis(image).transpose(Image.Transpose.TRANSPOSE)
        image = wrap_axis(image).transpose(Image.Transpose.TRANSPOSE).resize((256,256), FILTER)
        image.paste(image.crop((0,0,1,256)), (255,0))
        image.paste(image.crop((0,0,256,1)), (0,255))
        record(name,image,source,repeat=True)


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    materials()
    actors("crew_actions",4,2,["crew_idle","crew_walk_a","crew_walk_b","crew_windup",
            "crew_strike","crew_place","crew_hit","crew_interact"],430)
    actors("joe_actions",3,2,["joe_idle","joe_walk_a","joe_walk_b","joe_reach","joe_strike","joe_stunned"],486)
    for actor in ("crew","joe"):
        directions = ("north","northeast","south","southeast")
        actions = ("windup","strike") if actor=="crew" else ("reach","strike")
        for sheet,poses in (("travel",("walk_a","walk_b")),("contact",actions)):
            master=actor+"_"+sheet
            height=UPRIGHT[master]
            names=[f"{actor}_{pose}_{direction}" for pose in poses for direction in directions]
            actors(master,4,2,names,height)
    names=[f"crew_{pose}_{direction}" for direction in ("west","northwest","southwest")
           for pose in ("walk_a","walk_b","windup","strike")]
    actors("crew_west",4,3,names,UPRIGHT["crew_west"])
    cutouts("fixtures",[("workbench",(0,0,730,595)),("locker",(730,0,1254,595)),
                        ("console",(0,596,660,1254)),("emp",(660,596,1254,1254))])
    source=SOURCE/"wall_decor.webp"
    for name,img in zip(("wall_light","wall_vent","wall_power","freight_cases","service_cart","air_handler"),cells(source,3,2),strict=True):
        sprite=trim(img);sprite.thumbnail((320,300),FILTER)
        record(name,sprite,source,pivot=(.5,.92))
    source=SOURCE/"transit.webp"
    for name,img in zip(("transit_closed","transit_open"),cells(source,2,1),strict=True):
        sprite=trim(img);sprite.thumbnail((368,336),FILTER)
        record(name,sprite,source,pivot=(.5,.92))
    source=SOURCE/"baton.webp"
    sprite=trim(Image.open(source).convert("RGBA"));sprite.thumbnail((480,256),FILTER)
    record("baton",sprite,source)
    source=SOURCE/"fieldkit.webp"
    icons=list(cells(source,3,2))
    for name,index in (("contact_circuit",0),("relay_capacitor",3),("work_gloves",4)):
        icon=ImageOps.fit(icons[index],(200,200),method=FILTER)
        record(name,icon,source)
    manifest={"batch":"seegson-equipment","status":"integrated_reconstruction",
              "reference":"docs/art/SEEGSON_V118.md","generator":relative(Path(__file__)),
              "generatorSha256":digest(Path(__file__)),"files":["docs/art/SEEGSON_V118.md","docs/art/SEEGSON_V118.webp","prototype/seegson-art.mjs"],
              "sprites":records}
    (ROOT/"data/seegson-art.v118.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")


# Measure on the upright figure of each original sheet. A closed stance must occupy the
# same space as a moving figure even when rows have different padding.
UPRIGHT={"crew_travel":415,"joe_travel":412,"crew_contact":415,
         "joe_contact":410,"crew_west":348}

if __name__ == "__main__":
    main()
