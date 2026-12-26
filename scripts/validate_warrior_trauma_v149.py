"""Validate separated Warrior volumes, atlas rectangles and frozen sources."""
from hashlib import sha256
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/"data/warrior-trauma-art.v149.json").read_text())
assert d["version"]=="v1.49" and d["classification"]=="original_separated_sculpt_volumes"
assert d["productionReady"] is False and d["artisticallyApproved"] is False
assert d["parts"]==["leftArm","rightArm","leftLeg","rightLeg","tail"]
assert d["sourceResolution"]==[320,256] and d["pivotXY"]==[.5,.78]
assert d["renders"]==560 and d["atlases"]==48
assert d["decodedBytesAllAtlases"]<=32*1024*1024
for s in d["sources"]:assert sha256((ROOT/s["path"]).read_bytes()).hexdigest()==s["sha256"]
seen=set();count=0
for s in d["sprites"]:
    data=(ROOT/s["path"]).read_bytes();assert data[:4]==b"RIFF" and data[8:12]==b"WEBP" and data[12:16]==b"VP8L"
    bits=int.from_bytes(data[21:25],"little");width=(bits&0x3fff)+1;height=((bits>>14)&0x3fff)+1
    assert [width,height]==s["dimensions"] and sha256(data).hexdigest()==s["sha256"]
    assert s["artisticallyApproved"] is False and s["bytes"]==len(data)
    for f in s["frames"]:
        assert 0<=f["sx"]<width and 0<=f["sy"]<height and f["sx"]+f["sw"]<=width and f["sy"]+f["sh"]<=height
        assert 0<=f["dx"] and 0<=f["dy"] and f["dx"]+f["sw"]<=320 and f["dy"]+f["sh"]<=256
        assert f["part"] in d["parts"] and f["pose"] in d["poses"] and len(f["pngSha256"])==64
        count+=1
    assert s["path"] not in seen;seen.add(s["path"])
assert count==560 and len(seen)==48
assert sum(s["bytes"] for s in d["sprites"])==d["bytes"]
assert sum(s["dimensions"][0]*s["dimensions"][1]*4 for s in d["sprites"])==d["decodedBytesAllAtlases"]
print("PASS 560 independent volume renders, 48 lossless atlases, frozen sources and bounded 32 MiB retained-pixel budget. Artistic review open.")
