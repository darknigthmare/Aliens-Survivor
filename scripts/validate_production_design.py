import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def load(name): return json.loads((root/'data'/name).read_text())
def ids(items):
    result={x['id'] for x in items}
    assert len(result)==len(items)
    assert all(x['status']=='spec_only' for x in items)
    return result
w=load('worldgen.v1.json'); m=ids(w['modules']); ids(w['anchors'])
assert all(a['moduleId'] in m and 'geometry' in a['locked'] for a in w['anchors'])
stages={x['id'] for x in load('stages.json')['stages']+load('original-expansion.json')['stages']}
assert all(a['stageId'] in stages for a in w['anchors'])
for room in w['modules']:
    assert room['width']>0 and room['height']>0
    assert all(0<=s['x']<=room['width'] and 0<=s['y']<=room['height'] for s in room['sockets'])
p=load('presentation.v1.json')
for group in ('vfx','sfx','screens'): ids(p[group])
assert all(x['collisionIndependent'] for x in p['vfx'])
e=load('dynamic-events.v1.json')['events']; ids(e)
assert all(not x['mayBlockCriticalPath'] for x in e)
print('PASS v0.3 metadata only; no runtime generation or visual/audio validation')
