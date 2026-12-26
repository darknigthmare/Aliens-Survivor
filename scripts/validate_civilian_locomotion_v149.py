"""Validate original civilian footwork, frozen sources and lossless exports (stdlib)."""
import hashlib
import json
import math
import struct
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
data=json.loads((ROOT/'data/civilian-locomotion.v149.json').read_text())


def size(raw):
    assert raw[:4]==b'RIFF' and raw[8:12]==b'WEBP'
    assert struct.unpack_from('<I',raw,4)[0]+8==len(raw)
    pos=12
    while pos+8<=len(raw):
        length=struct.unpack_from('<I',raw,pos+4)[0]
        assert pos+8+length<=len(raw)
        if raw[pos:pos+4]==b'VP8L':
            assert length>=5 and raw[pos+8]==47
            bits=struct.unpack_from('<I',raw,pos+9)[0];assert bits>>29==0
            return [(bits&16383)+1,((bits>>14)&16383)+1]
        pos+=8+length+(length&1)
    raise AssertionError('Expected lossless VP8L')


assert data['version']=='v1.49' and data['classification']=='original_3d_lateral_and_backward_footwork'
assert not data['productionReady'] and not data['artisticApproval']
assert not data['balanceChanged'] and not data['saveFormatChanged'] and not data['sourceImageFilesChanged']
for source in data['sources']:
    assert hashlib.sha256((ROOT/source['path']).read_bytes()).hexdigest()==source['sha256'],source['path']
assert data['camera']['resolution']==[384,384] and data['camera']['pivotXY']==[.5,.5]
assert data['motions']==['strafe_left','strafe_right','backward'] and data['frames']==8
assert len(data['costumes'])==4 and len(data['headings'])==8
assert data['runtime']['imageLimit']==24 and data['runtime']['tintSurfaceLimit']==16
assert data['runtime']['retainedDecodedBytesLimitEstimate']==24*384*384*4+16*256*256*4
expected={(motion+'_'+str(frame),heading) for motion in data['motions'] for frame in range(8) for heading in data['headings']}
seen=set()
for sprite in data['sprites']:
    key=(sprite['pose'],sprite['direction']);assert key in expected and key not in seen;seen.add(key)
    path=ROOT/sprite['path'];assert path.is_relative_to(ROOT/'assets/characters/nostromo_civilians/v149')
    raw=path.read_bytes();assert len(raw)==sprite['bytes']
    assert hashlib.sha256(raw).hexdigest()==sprite['sha256']
    assert size(raw)==sprite['dimensions']==[384,384]
    assert sprite['decodedPixelsIdentical'] is True
    for field in ['decodedRgbaSha256','pngMasterSha256']:
        assert len(sprite[field])==64 and all(c in '0123456789abcdef' for c in sprite[field])
    x0,y0,x1,y1=sprite['alphaBounds'];assert 0<x0<x1<384 and 0<y0<y1<384
assert seen==expected and len(data['sprites'])==192
assert len({s['decodedRgbaSha256'] for s in data['sprites']})==192
contacts=data['rig']['contacts'];assert set(contacts)=={p for p,_ in expected}
for pose,feet in contacts.items():
    assert len(feet)==2 and {f['side'] for f in feet}=={-1,1}
    assert any(f['stance'] for f in feet),pose
    for foot in feet:
        assert 0<=foot['lift']<=.095001
        if foot['stance']:assert foot['lift']==0 and foot['bootPitch']==0 and foot['ankle'][2]==.17
        for joint,length in [('hip',.47),('ankle',.43)]:
            distance=math.dist(foot['knee'],foot[joint]);assert abs(distance-length)<3e-6,(pose,foot['side'],joint,distance)
    if not pose.startswith('backward'):
        assert feet[1]['ankle'][1]-feet[0]['ankle'][1]>=.179999,pose
print(f'PASS civilian locomotion: 3 cycles × 8 appuis × 8 caps; 24 articulated poses, support/limb lengths/no crossed feet; {sum(s["bytes"] for s in data["sprites"]):,} bytes; stdlib lossless/registry checks.')
