"""Validate contact assets, frozen source hashes and held fingertip geometry."""
import hashlib,json,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
data=json.loads((ROOT/'data/civilian-contacts.v152.json').read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert data['version']=='v1.52' and data['newRenders']==128 and data['atlases']==64 and not data['artisticApproval']
for source in data['sources']:assert sha(ROOT/source['path'])==source['sha256'],source['path']
for subject in (ROOT/'.fidelity/subjects').glob('*/*.json'):
 for source in json.loads(subject.read_text())['sources'].values():assert sha(ROOT/source['fichier'])==source['sha256'],source['fichier']
module=(ROOT/'prototype/civilian-contact-atlas-v152.mjs').read_text();atlas=json.loads(module.split('export const CIVILIAN_CONTACT_ATLAS=')[1].split(';\n')[0]);offsets=json.loads(module.split('export const CIVILIAN_CONTACT_OFFSETS=')[1].split(';\n')[0])
def lossless_dimensions(path):
 raw=path.read_bytes();assert raw[:4]==b'RIFF' and raw[8:12]==b'WEBP'
 at=12
 while at+8<=len(raw):
  kind=raw[at:at+4];size=int.from_bytes(raw[at+4:at+8],'little');payload=raw[at+8:at+8+size]
  if kind==b'VP8L':
   assert payload[0]==0x2f;bits=int.from_bytes(payload[1:5],'little');return [(bits&0x3fff)+1,((bits>>14)&0x3fff)+1]
  at+=8+size+(size&1)
 raise AssertionError('No lossless VP8L payload: '+str(path))
for sprite in data['sprites']:
 p=ROOT/sprite['path'];assert sha(p)==sprite['sha256'];parts=p.parts;costume,action,direction=parts[-3],parts[-2],p.stem;info=atlas[costume][action][direction]
 dimensions=lossless_dimensions(p);assert dimensions==sprite['dimensions'];assert [info['width'],info['height']]==dimensions
 assert len(sprite['decodedRgbaSha256'])==64
 for frame in info['frames']:assert frame['sx']>=0 and frame['sy']>=0 and frame['sx']+frame['sw']<=dimensions[0] and frame['sy']+frame['sh']<=dimensions[1]
 for frame in [2,3,4]:assert info['frames'][frame]==dict(info['frames'][3],frame=frame)
 assert all(s['visiblePixelsIdentical'] and len(s['alphaSha256'])==64 for s in sprite['sources'])
 measured=[(info['contactPixel'][0]-192)*56/384,(info['contactPixel'][1]-192)*56/(384*math.sin(math.radians(65)))];assert all(abs(a-b)<1e-5 for a,b in zip(measured,offsets[action][direction]))
assert sum(s['bytes'] for s in data['sprites'])==data['bytes']
print('PASS64 VP8L atlas headers/hashes; held fingers in8 caps ×4 costumes; frozen sources and4 fidelity sheets intact. Exact RGBA/alpha decoding remains in the exporter; crop proofs are recorded evidence.')
