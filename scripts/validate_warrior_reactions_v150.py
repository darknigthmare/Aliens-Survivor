"""Validate original reaction atlases and fixed authored foot coordinates."""
from hashlib import sha256
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/"data/warrior-reactions-art.v150.json").read_text())
assert d["version"]=="v1.50" and not d["productionReady"] and not d["artisticallyApproved"]
assert d["classification"]=="original_3d_nonfatal_recoil" and not d["sourceImagesChanged"]
assert d["renders"]==1152 and d["reactionRenders"]==1080 and d["neutralRenders"]==72 and d["atlases"]==368 and d["resolution"]==[256,256] and d["pivotXY"]==[.5,430/512]
assert d["footVertexError"]==0 and len(d["parts"])==5 and len(d["poses"])==9 and len(d["directions"])==8
for s in d["sources"]:assert sha256((ROOT/s["path"]).read_bytes()).hexdigest()==s["sha256"]
keys=set()
for s in d["sprites"]:
    b=(ROOT/s["path"]).read_bytes();assert b[:4]==b"RIFF" and b[8:16]==b"WEBPVP8L"
    bits=int.from_bytes(b[21:25],"little");w=(bits&0x3fff)+1;h=((bits>>14)&0x3fff)+1
    assert [w,h]==s["dimensions"] and len(b)==s["bytes"] and sha256(b).hexdigest()==s["sha256"]
    assert s["artisticallyApproved"]is False and len(s["frames"])==(9 if s["part"]=="neutral"else 3)
    for i,f in enumerate(s["frames"]):
        assert (s["part"]=="neutral" or f["reaction"]==i) and f["footVertexError"]==0 and len(f["pngSha256"])==64
        assert 0<=f["sx"] and 0<=f["sy"] and f["sx"]+f["sw"]<=w and f["sy"]+f["sh"]<=h
        assert 1<=f["dx"] and 1<=f["dy"] and f["dx"]+f["sw"]<=255 and f["dy"]+f["sh"]<=255
    if s["part"]!="neutral":keys.add((s["part"],s["pose"],s["direction"]))
assert keys=={(p,a,direction)for p in d["parts"]for a in d["poses"]for direction in d["directions"]}
assert sum(s["bytes"]for s in d["sprites"])==d["bytes"]
print("PASS 1080 original reactions and 72 neutral views, 368 lossless atlases, frozen sources and unchanged authored lower-limb vertices. Artistic review open.")
