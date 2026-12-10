"""Validate the authored prototype remains without claiming film fidelity."""
from pathlib import Path
from hashlib import sha256
from struct import unpack
import json
ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'data/warrior-death-art.v127.json').read_text())
assert d['imageCount']==3 and d['authoredDirections']==['east']
assert d['fidelityReview']=='pending_art_approval'
assert sha256((ROOT/d['referenceRegistry']).read_bytes()).hexdigest()==d['referenceRegistrySha256']
assert {s['pose'] for s in d['sprites']}=={'fall','collapse','grounded'}
hashes=set()
for sprite in d['sprites']:
    png=(ROOT/sprite['path']).read_bytes()
    assert png[:8]==b'\x89PNG\r\n\x1a\n' and unpack('>IIBB',png[16:26])==(640,512,8,6)
    assert sha256(png).hexdigest()==sprite['sha256']
    assert sha256((ROOT/sprite['master']).read_bytes()).hexdigest()==sprite['masterSha256']
    assert sprite['pivotXY']==[.5,.85] and not sprite['artisticallyApproved']
    hashes.add(sprite['sha256'])
assert len(hashes)==3
print('PASS: 3 distinct Warrior remains RGBA exports, masters and reference provenance; artistic review pending')
