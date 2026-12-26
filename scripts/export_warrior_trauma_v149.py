"""Pack original Blender renders into tightly cropped, lossless WebP atlases."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image, ImageChops

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("renders",type=Path)
args=parser.parse_args()
render=json.loads((args.renders/"render.json").read_text())
directions=["east","southeast","south","southwest","west","northwest","north","northeast"]
parts=["leftArm","rightArm","leftLeg","rightLeg","tail"]
poses=["fall","tipping","buckling","collapse","landing","settling","grounded"]
dest=ROOT/"assets/enemies/xeno_warrior/aliens_1986/trauma/v149"
metadata={"body":{},"pieces":{}}
records=[]
def pack(entries,path):
    originals=[Image.open(args.renders/e["path"]).convert("RGBA") for e in entries]
    bounds=[im.getchannel("A").getbbox() for im in originals]
    assert all(bounds)
    width=max(b[2]-b[0]+4 for b in bounds);height=sum(b[3]-b[1]+4 for b in bounds)
    atlas=Image.new("RGBA",(width,height));frames=[];y=0
    for entry,im,b in zip(entries,originals,bounds):
        crop=im.crop(b);w,h=crop.size;atlas.paste(crop,(2,y+2))
        frames.append({"part":entry["part"],"pose":entry["pose"],"sx":2,"sy":y+2,"sw":w,"sh":h,
                       "dx":b[0],"dy":b[1],"joint":entry["jointPx"],
                       "pngSha256":sha256((args.renders/entry["path"]).read_bytes()).hexdigest()})
        reconstructed=Image.new("RGBA",im.size);reconstructed.paste(crop,(b[0],b[1]))
        assert not ImageChops.difference(im.getchannel("A"),reconstructed.getchannel("A")).getbbox()
        assert all(a[3]==0 or a==b for a,b in zip(im.getdata(),reconstructed.getdata()))
        y+=h+4
    path.parent.mkdir(parents=True,exist_ok=True);atlas.save(path,lossless=True,exact=True,method=6)
    decoded=Image.open(path).convert("RGBA");assert decoded.tobytes()==atlas.tobytes()
    info={"width":width,"height":height,"frames":frames}
    records.append({"path":str(path.relative_to(ROOT)),"sha256":sha256(path.read_bytes()).hexdigest(),
                    "bytes":path.stat().st_size,"dimensions":[width,height],"frames":frames,"artisticallyApproved":False})
    return info
for part in parts:
    metadata["body"][part]={}
    for direction in directions:
        entries=[next(e for e in render["entries"] if e["layer"]=="body" and e["part"]==part and e["direction"]==direction and e["pose"]==pose) for pose in poses]
        metadata["body"][part][direction]=pack(entries,dest/"body"/part/(direction+".webp"))
for direction in directions:
    entries=[next(e for e in render["entries"] if e["layer"]=="piece" and e["part"]==part and e["direction"]==direction and e["pose"]==pose)
             for part in parts for pose in poses]
    metadata["pieces"][direction]=pack(entries,dest/"pieces"/(direction+".webp"))
(ROOT/"prototype/warrior-trauma-atlas.mjs").write_text("// Cropped rectangles retain the common 320x256 source plane and floor pivot.\nexport const WARRIOR_TRAUMA_ATLAS="+json.dumps(metadata,separators=(",",":"))+";\n")
def source(path):return {"path":path,"sha256":sha256((ROOT/path).read_bytes()).hexdigest()}
record={"version":"v1.49","classification":"original_separated_sculpt_volumes","productionReady":False,"artisticallyApproved":False,
        "sources":[source(p) for p in ("masters/warrior_1986_model.py","masters/warrior_remains/render_v146.py","masters/warrior_remains/render_v149.py","scripts/export_warrior_trauma_v149.py","data/warrior-transition-art.v147.json")],
        "sourceResolution":[320,256],"pivotXY":[.5,.78],"directions":directions,"parts":parts,"poses":poses,
        "renders":560,"atlases":len(records),"bytes":sum(r["bytes"] for r in records),"decodedBytesAllAtlases":sum(r["dimensions"][0]*r["dimensions"][1]*4 for r in records),
        "pixelProof":"560 alpha planes and every nontransparent source RGBA pixel reconstruct exactly; all WebP atlas RGBA planes equal packed source planes",
        "scope":"One fatal ballistic severance per F86 Warrior. Cosmetic hit sectors, original cut surfaces and jets. No anatomical hurtboxes or damage/acid-pool changes.",
        "sprites":records}
(ROOT/"data/warrior-trauma-art.v149.json").write_text(json.dumps(record,indent=2)+"\n")
print(record["atlases"],"atlases",record["bytes"],"file bytes",record["decodedBytesAllAtlases"],"estimated decoded bytes for the entire bank")
