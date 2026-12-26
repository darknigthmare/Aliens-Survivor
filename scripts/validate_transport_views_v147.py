"""Verify the sixteen independent transport renders and their original sources."""
import json
from hashlib import sha256
from pathlib import Path
from struct import unpack

ROOT=Path(__file__).resolve().parents[1]
record=json.loads((ROOT/'data/transport-views.v147.json').read_text())
directions={'east','southeast','south','southwest','west','northwest','north','northeast'}
assert record['classification']=='original_transport_volume_reconstruction'
assert record['imageCount']==16 and record['fidelityReview']=='pending_art_approval'
for path_key,hash_key in [('modelAndGenerator','modelAndGeneratorSha256'),('referenceRegistry','referenceRegistrySha256')]:
    assert sha256((ROOT/record[path_key]).read_bytes()).hexdigest()==record[hash_key]
for source in record['sourcePaintings']:
    assert sha256((ROOT/source['path']).read_bytes()).hexdigest()==source['sha256']
assert {(s['kind'],s['direction']) for s in record['sprites']}=={(kind,direction) for kind in ['apc','dropship'] for direction in directions}
hashes=set()
for s in record['sprites']:
    b=(ROOT/s['path']).read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n'
    assert unpack('>IIBB',b[16:26])==(1024,1024,8,6)
    assert sha256(b).hexdigest()==s['sha256']
    assert s['pivotXY']==[.5,.5] and not s['artisticallyApproved']
    x0,y0,x1,y1=s['alphaBounds'];assert min(x0,y0,1024-x1,1024-y1)>=16
    hashes.add(s['sha256'])
assert len(hashes)==16
assert record['camera']['elevationDegrees']==55
print('PASS 16 distinct oblique transport views, ground pivots and original model/painting provenance. Artistic approval pending.')
