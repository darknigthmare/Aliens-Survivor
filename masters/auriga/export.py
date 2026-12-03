"""Export original Auriga sheets to tileable floors and registered transparent sprites."""
from pathlib import Path
import hashlib
import json
import numpy as np
from PIL import Image

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[1]
TARGET = ROOT / "assets/worlds/auriga"
TARGET.mkdir(parents=True, exist_ok=True)
sprites = []
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()


def save(name, im, sheet, pivot=(.5, .5)):
    target = TARGET / (name + ".png")
    im.save(target, optimize=True)
    sprites.append({"id": name, "path": target.relative_to(ROOT).as_posix(), "sizePx": list(im.size),
                    "pivotXY": list(pivot), "sha256": digest(target),
                    "master": sheet.relative_to(ROOT).as_posix(), "masterSha256": digest(sheet)})


sheet = SOURCE / "materials.webp"
tiles = Image.open(sheet)
half = tiles.width // 2
for i, name in enumerate(["auriga_bronze", "auriga_grate", "auriga_flood", "auriga_dock"]):
    x, y = (i % 2) * half, (i // 2) * half
    arr = np.array(tiles.crop((x+3,y+3,x+half-3,y+half-3)).resize((256,256),Image.Resampling.LANCZOS), dtype=float)
    # Cross-fade only the seam on the last six texels. The opposite edge is identical.
    for axis in (0, 1):
        side = np.swapaxes(arr,0,axis)
        opposite = side[0].copy()
        for j in range(6):
            alpha = (j+1)/6
            side[-6+j] = side[-6+j]*(1-alpha) + opposite*alpha
    save(name,Image.fromarray(np.rint(arr).astype("uint8")).convert("RGBA"),sheet)

# Hand-checked rectangles in the generated sheets. Body sprites share a fixed
# canvas and body size so their successive poses keep stable world scale.
groups = {
    "fixtures": [
        ("auriga_vat", (104,3,411,501)), ("auriga_gate",(519,58,1014,456)),
        ("auriga_island",(1064,13,1523,487)),("auriga_well",(26,533,494,1023)),
        ("auriga_interlock",(596,515,945,1017)),("technician_idle",(1204,521,1343,1012))],
    "crew": [("technician_step_a",(99,29,588,747)),("technician_step_b",(737,26,1230,750)),
             ("technician_swim_a",(13,832,693,1029)),("technician_swim_b",(700,835,1219,1160))],
    "swimmer": [("xeno_swim_a",(41,211,1038,580)), ("xeno_swim_b",(1079,211,2119,519))]
}
for group, entries in groups.items():
    sheet = SOURCE / (group+".webp")
    master = Image.open(sheet).convert("RGBA")
    for name, box in entries:
        crop = master.crop(box)
        if name.startswith("auriga_"):
            crop.thumbnail((360,360),Image.Resampling.LANCZOS)
            save(name,crop,sheet)
            continue
        size = 512 if group=="swimmer" else 256
        if group == "swimmer":
            scale = .47
        elif name.endswith("idle"):
            scale = .46
        else:
            scale = .32
        pose = crop.resize(tuple(round(v*scale) for v in crop.size),Image.Resampling.LANCZOS)
        frame = Image.new("RGBA",(size,size))
        frame.alpha_composite(pose, ((size-pose.width)//2,(size-pose.height)//2))
        save(name,frame,sheet)
reg={"batch":"auriga-transit","status":"integrated_reconstruction","reference":"docs/art/AURIGA_V118.md",
     "generator":"masters/auriga/export.py","generatorSha256":digest(Path(__file__)),
     "files":["docs/art/AURIGA_V118.md","docs/art/AURIGA_V118.webp","prototype/world-auriga.mjs","prototype/world-auriga.test.mjs"],
     "sprites":sprites}
reg["illustrations"]=[]
for stem in ("auriga-laboratory","auriga-galley"):
    master="masters/mission-films/"+stem+".webp"
    frame="assets/briefing/"+stem+".webp"
    reg["files"].extend([master,frame])
    with Image.open(ROOT/frame) as image:
        reg["illustrations"].append({"id":stem,"path":frame,"sizePx":list(image.size),"master":master,
                                    "sha256":digest(ROOT/frame),"masterSha256":digest(ROOT/master)})
reg["files"].extend(["masters/mission-films/export.py","masters/auriga/audio.py","assets/audio/auriga-water.wav"])
reg["audio"]={"path":"assets/audio/auriga-water.wav","sha256":digest(ROOT/"assets/audio/auriga-water.wav"),
              "generator":"masters/auriga/audio.py","generatorSha256":digest(SOURCE/"audio.py"),
              "format":"PCM mono s16le, 24000 Hz","offsetUnit":"source samples","ambience":"aurigaFlooded",
              "cues":{"aurigaDive":[0,22080],"aurigaAir":[22512,20160],"aurigaFlooded":[43104,96000]}}
(ROOT/"data/auriga-transit.v118.json").write_text(json.dumps(reg,indent=2,ensure_ascii=False)+"\n")
