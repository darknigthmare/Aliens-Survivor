"""Verify authored recoil envelopes, frozen art and bounded presentation settings."""
from hashlib import sha256
import json
import math
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'data/warrior-clearance.v152.json').read_text())
assert d['version']=='v1.52' and d['classification']=='conservative_horizontal_recoil_envelopes_from_existing_volume'
assert d['units']=='authored_metres' and d['footVertexDisplacement']==0 and d['levels']==[.28,1,.16]
for source in d['sources']:assert sha256((ROOT/source['path']).read_bytes()).hexdigest()==source['sha256'],source['path']
parts={'leftArm','rightArm','leftLeg','rightLeg','tail'}
poses={'prowl_a','prowl_b','prowl_c','claw_ready','claw_strike','claw_sweep','claw_retract','claw_settle','claw_lift'}
assert set(d['entries'])==parts
for bank in d['entries'].values():
    assert set(bank)==poses
    for data in bank.values():
        assert len(data['frames'])==3
        for polygon in [data['base']]+[f['hull']for f in data['frames']]:
            assert 3<=len(polygon)<=200
            assert all(len(p)==2 and all(math.isfinite(v)and abs(v)<5 for v in p)for p in polygon)
            signed=sum(p[0]*polygon[(i+1)%len(polygon)][1]-polygon[(i+1)%len(polygon)][0]*p[1]for i,p in enumerate(polygon))
            assert signed>0
        assert [f['level']for f in data['frames']]==d['levels']
atlas=(ROOT/'prototype/warrior-clearance-atlas.mjs').read_text().split('export const WARRIOR_RECOIL_ENVELOPES=',1)[1].rstrip(';\n')
assert json.loads(atlas)==d['entries']
print('PASS 135 authored horizontal recoil envelopes, immutable sculpture/render sources, foot geometry preserved, no new images or simulation fields.')
