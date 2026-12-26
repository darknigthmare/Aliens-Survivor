"""Pack original nonfatal reaction renders into cropped lossless pose atlases."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image,ImageChops
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("renders",type=Path);args=parser.parse_args()
render=json.loads((args.renders/"render.json").read_text())
neutral_render=json.loads((args.renders/"neutral-render.json").read_text())
directions=["east","southeast","south","southwest","west","northwest","north","northeast"]
parts=["leftArm","rightArm","leftLeg","rightLeg","tail"]
poses=["prowl_a","prowl_b","prowl_c","claw_ready","claw_strike","claw_sweep","claw_retract","claw_settle","claw_lift"]
dest=ROOT/"assets/enemies/xeno_warrior/aliens_1986/reactions/v150"
metadata={};neutral={};records=[]
for part in parts:
    metadata[part]={}
    for pose in poses:
        metadata[part][pose]={}
        for direction in directions:
            entries=[next(e for e in render["entries"] if e["part"]==part and e["pose"]==pose and e["direction"]==direction and e["reaction"]==i)for i in range(3)]
            images=[Image.open(args.renders/e["path"]).convert("RGBA")for e in entries]
            bounds=[im.getchannel("A").getbbox()for im in images];assert all(bounds)
            width=max(b[2]-b[0]+4 for b in bounds);height=sum(b[3]-b[1]+4 for b in bounds)
            atlas=Image.new("RGBA",(width,height));frames=[];y=0
            for entry,im,b in zip(entries,images,bounds):
                assert min(b[0],b[1],256-b[2],256-b[3])>=1,(part,pose,direction,b)
                crop=im.crop(b);w,h=crop.size;atlas.paste(crop,(2,y+2));reconstructed=Image.new("RGBA",im.size);reconstructed.paste(crop,(b[0],b[1]))
                assert not ImageChops.difference(im.getchannel("A"),reconstructed.getchannel("A")).getbbox()
                assert all(a[3]==0 or a==b for a,b in zip(im.getdata(),reconstructed.getdata()))
                frames.append({"sx":2,"sy":y+2,"sw":w,"sh":h,"dx":b[0],"dy":b[1],"reaction":entry["reaction"],"level":entry["level"],"footVertexError":entry["footVertexError"],"pngSha256":sha256((args.renders/entry["path"]).read_bytes()).hexdigest()});y+=h+4
            path=dest/part/pose/(direction+".webp");path.parent.mkdir(parents=True,exist_ok=True)
            if not path.exists() or Image.open(path).convert("RGBA").tobytes()!=atlas.tobytes():atlas.save(path,lossless=True,exact=True,method=6)
            assert Image.open(path).convert("RGBA").tobytes()==atlas.tobytes()
            metadata[part][pose][direction]={"width":width,"height":height,"frames":frames}
            records.append({"path":str(path.relative_to(ROOT)),"part":part,"pose":pose,"direction":direction,"dimensions":[width,height],"bytes":path.stat().st_size,"sha256":sha256(path.read_bytes()).hexdigest(),"frames":frames,"artisticallyApproved":False})
for direction in directions:
    entries=[next(e for e in neutral_render["entries"]if e["pose"]==pose and e["direction"]==direction)for pose in poses]
    images=[Image.open(args.renders/e["path"]).convert("RGBA")for e in entries];bounds=[im.getchannel("A").getbbox()for im in images];assert all(bounds)
    width=max(b[2]-b[0]+4 for b in bounds);height=sum(b[3]-b[1]+4 for b in bounds);atlas=Image.new("RGBA",(width,height));frames=[];y=0
    for entry,im,b in zip(entries,images,bounds):
        crop=im.crop(b);w,h=crop.size;atlas.paste(crop,(2,y+2));frames.append({"pose":entry["pose"],"sx":2,"sy":y+2,"sw":w,"sh":h,"dx":b[0],"dy":b[1],"footVertexError":0,"pngSha256":sha256((args.renders/entry["path"]).read_bytes()).hexdigest()});y+=h+4
    path=dest/"neutral"/(direction+".webp");path.parent.mkdir(parents=True,exist_ok=True);atlas.save(path,lossless=True,exact=True,method=6);assert Image.open(path).convert("RGBA").tobytes()==atlas.tobytes()
    neutral[direction]={"width":width,"height":height,"frames":frames}
    records.append({"path":str(path.relative_to(ROOT)),"part":"neutral","pose":"all","direction":direction,"dimensions":[width,height],"bytes":path.stat().st_size,"sha256":sha256(path.read_bytes()).hexdigest(),"frames":frames,"artisticallyApproved":False})
(ROOT/"prototype/warrior-reaction-atlas.mjs").write_text("// Cropped, independently posed volumes on the existing 256px live-sprite plane.\nexport const WARRIOR_REACTION_ATLAS="+json.dumps(metadata,separators=(",",":"))+";\nexport const WARRIOR_NEUTRAL_ATLAS="+json.dumps(neutral,separators=(",",":"))+";\n")
def source(p):return {"path":p,"sha256":sha256((ROOT/p).read_bytes()).hexdigest()}
d={"version":"v1.50","classification":"original_3d_nonfatal_recoil","productionReady":False,"artisticallyApproved":False,"sourceImagesChanged":False,"sources":[source(p)for p in ("masters/warrior_1986_model.py","masters/warrior_remains/render_reactions_v150.py","scripts/export_warrior_reactions_v150.py")],"resolution":[256,256],"pivotXY":[.5,430/512],"parts":parts,"poses":poses,"directions":directions,"reactionRenders":1080,"neutralRenders":72,"renders":1152,"atlases":len(records),"bytes":sum(s["bytes"]for s in records),"decodedBytesAllAtlases":sum(s["dimensions"][0]*s["dimensions"][1]*4 for s in records),"footVertexError":0,"pixelProof":"1080 reaction alpha planes and every nontransparent source RGBA pixel reconstruct exactly; neutral poses are cropped losslessly; all atlas WebP RGBA equals packed source RGBA","scope":"Cosmetic transient response only. Existing gait/attack phase, telegraphs, damage, movement and hitboxes remain authoritative. No nonfatal injury is saved.","sprites":records}
(ROOT/"data/warrior-reactions-art.v150.json").write_text(json.dumps(d,indent=2)+"\n")
print(d["renders"],"renders",d["atlases"],"atlases",d["bytes"],"file bytes",d["decodedBytesAllAtlases"],"whole-bank pixel byte estimate")
