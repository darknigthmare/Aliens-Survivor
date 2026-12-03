"""Index four industrial anchors and register four gait images around the chest."""
from pathlib import Path
from hashlib import sha256
import json
from PIL import Image

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[1]
rows = []
relative = lambda path: path.relative_to(ROOT).as_posix()
digest = lambda path: sha256(path.read_bytes()).hexdigest()

def export(master, name, box, folder, pivot):
    with Image.open(master) as im:
        cell = im.convert("RGBA").crop(box)
    alpha = cell.getchannel("A")
    # Negligible alpha outside the painted silhouette must not displace registration.
    bounds = alpha.point(lambda v: 255 if v > 12 else 0).getbbox()
    cell = cell.crop(bounds)
    cell.thumbnail((416,416), Image.Resampling.LANCZOS)
    target = ROOT / "assets" / folder / (name+".png")
    cell.save(target, optimize=True)
    rows.append(dict(id=name, path=relative(target), master=relative(master), sizePx=list(cell.size),
                     pivotXY=pivot, sha256=digest(target), masterSha256=digest(master)))

for i,name in enumerate(("tunnel","scaffold","rail","hatch")):
    x=i%2*768; y=i//2*512
    export(SOURCE/"structures.webp",name,(x,y,x+768,y+512),"environment/outpost_structure",[.5,.5])
for i,name in enumerate(("side_a","side_b","back_a","back_b")):
    left=i%2*660
    top,bottom=(0,419) if i<2 else (419,1191)
    box=(left,top,660 if i%2==0 else 1321,bottom)
    export(SOURCE/"elite.webp",name,box,"enemies/outpost_elite",[.64,.43] if i<2 else [.50,.22])
manifest=dict(version="v1.18", source="Avant-poste et élite de test originaux de Survivor",
              generator=relative(Path(__file__)), generatorSha256=digest(Path(__file__)), sprites=rows)
(ROOT/"data/outpost-structure-elite.v118.json").write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n")
