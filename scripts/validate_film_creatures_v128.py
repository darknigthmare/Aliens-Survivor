"""Validate historical v1.28 drafts and the separate v1.45 additions, not 1:1 art."""
from pathlib import Path
from hashlib import sha256
from struct import unpack
import json
ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'data/film-creature-integration.v128.json').read_text())
assert d['newRuntimePngCount']==9 and d['certified1to1Assets']==0
expected={'runner':{'alert','stalk_a'},'big_chap':set(),'protomorph':{'alert','stalk_a','passing','stalk_b'},'stompy':{'alert','stalk_a','stalk_b'}}
assert {s['id'] for s in d['species']}==set(expected)
for species in d['species']:
    assert set(species['poses'])==expected[species['id']]
    assert species['spriteCount']==len(species['poses']) and not species['artisticallyApproved']
    assert (ROOT/species['manifest']).is_file()
paths=set()
for sprite in d['sprites']:
    assert sprite['path'] not in paths
    paths.add(sprite['path'])
    png=(ROOT/sprite['path']).read_bytes()
    assert png[:8]==b'\x89PNG\r\n\x1a\n' and unpack('>IIBB',png[16:26])==(768,768,8,6)
    assert sha256(png).hexdigest()==sprite['sha256']
    assert sha256((ROOT/sprite['master']).read_bytes()).hexdigest()==sprite['masterSha256']
    assert len(sprite['pivotXY'])==2 and all(0<=v<=1 for v in sprite['pivotXY'])
    assert not sprite['artisticallyApproved'] and sprite['runtimeStatus']=='integrated_v128'
assert len(paths)==9
additions=json.loads((ROOT/'data/film-creature-additions.v145.json').read_text())
assert additions['historicalManifest']=='data/film-creature-integration.v128.json'
assert additions['historicalStatusPreserved'] and additions['newRuntimePngCount']==3
assert additions['certified1to1Assets']==0 and additions['completeWalkCycles']==0
assert not additions['artisticallyApproved']
expected_additions={('runner','passing'),('runner','stalk_b'),('stompy','passing')}
assert {(s['species'],s['pose']) for s in additions['sprites']}==expected_additions
for sprite in additions['sprites']:
    assert sprite['path'] not in paths
    paths.add(sprite['path'])
    png=(ROOT/sprite['path']).read_bytes()
    assert png[:8]==b'\x89PNG\r\n\x1a\n' and unpack('>IIBB',png[16:26])==(*sprite['sizePx'],8,6)
    assert sha256(png).hexdigest()==sprite['sha256']
    assert sprite['alphaExtrema']==[0,255] and sprite['mode']=='RGBA'
    assert len(sprite['pivotXY'])==2 and all(0<=v<=1 for v in sprite['pivotXY'])
    assert sprite['visualStatus']=='GENERATED_REVIEW_PENDING' and not sprite['artisticallyApproved']
    assert sprite['runtimeStatus']=='integrated_v145_draft'
assert len(paths)==12
assert len(additions['remainingHistoricalPaths'])==4
assert all(not (ROOT/path).exists() for path in additions['remainingHistoricalPaths'])
print('PASS: 9 unchanged v128 PNGs plus 3 v145 draft additions; 4 Big Chap poses missing; 1:1 and animation approval pending')
