"""Stdlib-only checks for cropped original civilian interaction atlases."""
import hashlib
import json
import math
import struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'data/civilian-interactions.v150.json').read_text())
assert d['version']=='v1.50' and d['classification']=='original_full_body_interaction_volumes'
assert not d['productionReady'] and not d['artisticApproval'] and not d['balanceChanged'] and not d['saveFormatChanged']
assert d['renders']==672 and d['frames']==7 and d['atlases']==96 and len(d['sprites'])==96
for source in d['sources']:assert hashlib.sha256((ROOT/source['path']).read_bytes()).hexdigest()==source['sha256'],source['path']
assert len(d['costumes'])==4 and len(d['actions'])==3 and len(d['headings'])==8
assert d['camera']['resolution']==[384,384] and d['camera']['pivotXY']==[.5,.5]
assert d['runtime']['imageLimit']==12 and d['runtime']['byteLimit']==16*1024*1024
expected={f'assets/characters/nostromo_civilians/v150/{c}/{a}/{h}.webp' for c in d['costumes'] for a in d['actions'] for h in d['headings']}
assert {s['path'] for s in d['sprites']}==expected
for s in d['sprites']:
    raw=(ROOT/s['path']).read_bytes();assert len(raw)==s['bytes'] and hashlib.sha256(raw).hexdigest()==s['sha256']
    assert raw[:4]==b'RIFF' and raw[8:12]==b'WEBP' and struct.unpack_from('<I',raw,4)[0]+8==len(raw)
    pos=12;dimensions=None
    while pos+8<=len(raw):
        length=struct.unpack_from('<I',raw,pos+4)[0];assert pos+8+length<=len(raw)
        if raw[pos:pos+4]==b'VP8L':
            assert length>=5 and raw[pos+8]==47;bits=struct.unpack_from('<I',raw,pos+9)[0];assert bits>>29==0
            dimensions=[(bits&16383)+1,((bits>>14)&16383)+1];break
        pos+=8+length+(length&1)
    assert dimensions==s['dimensions'] and dimensions[0]*dimensions[1]*4<d['runtime']['byteLimit']
    assert len(s['decodedRgbaSha256'])==64 and all(c in '0123456789abcdef' for c in s['decodedRgbaSha256'])
    assert s['pixelIdentical'] is True and {f['frame'] for f in s['frames']}==set(range(7))
    for f in s['frames']:
        assert 0<=f['sx'] and f['sx']+f['sw']<=dimensions[0] and 0<=f['sy'] and f['sy']+f['sh']<=dimensions[1]
        assert 0<f['dx'] and f['dx']+f['sw']<384 and 0<f['dy'] and f['dy']+f['sh']<384
        assert f['visiblePixelsIdentical'] is True
        for field in ['pngSha256','pngRgbaSha256','cropRgbaSha256','alphaSha256']:assert len(f[field])==64 and all(c in '0123456789abcdef' for c in f[field])
assert len(d['proofs'])==4*3*7
assert {(p['costume'],p['action'],p['frame']) for p in d['proofs']}=={(c,a,f) for c in d['costumes'] for a in d['actions'] for f in range(7)}
for p in d['proofs']:
    assert 0<=p['waistDrop']<=.18
    for arm in p['arms']:
        assert abs(math.dist(arm['shoulder'],arm['elbow'])-.30)<1e-6
        assert abs(math.dist(arm['elbow'],arm['wrist'])-.29)<1e-6
        assert abs(math.dist(arm['wrist'],arm['hand'])-.045)<1e-6
assert d['bytes']==sum(s['bytes'] for s in d['sprites'])
assert d['decodedBytesAllAtlases']==sum(s['dimensions'][0]*s['dimensions'][1]*4 for s in d['sprites'])
print(f'PASS civilian interactions:672 frames,96 cropped lossless atlases, connected arm/palm lengths, frozen sources, {d["bytes"]:,} bytes.')
