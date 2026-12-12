"""Validate evidence integrity and scope, not artistic approval or target-device speed."""
from pathlib import Path
from hashlib import sha256
import json

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return json.loads((ROOT / 'data' / name).read_text())


motion = read('film-creature-motion.v129.json')
assert motion['newImageCount'] == motion['editedImageCount'] == motion['generationAttempts'] == 0
assert motion['certified1to1Assets'] == motion['simulationFieldsAdded'] == 0
for key in ('module', 'loader'):
    assert sha256((ROOT / motion['sourceFiles'][key]).read_bytes()).hexdigest() == motion['sourceFiles'][key + 'Sha256']
for reference in motion['references']:
    assert sha256((ROOT / reference['path']).read_bytes()).hexdigest() == reference['sha256']
for species in ('protomorph', 'stompy'):
    assert 'stalk_b' in motion['profiles'][species]['excluded']
    assert 'stalk_b' not in motion['profiles'][species]['cycle']
assert motion['profiles']['big_chap']['status'] == 'missing'

comparison = read('render-comparison.v129.json')
assert comparison['rounds'] == 2 and len(comparison['rows']) == 20
combinations = set()
for row in comparison['rows']:
    combinations.add((row['variant'], row['requested'], row['movement'], row['repeat']))
    assert row['tickEnd'] > row['tickStart'] and row['steps'] > 0
    assert row['frameCount'] > 0 and row['fps'] > 0 and not row['errors']
    if row['terrain']:
        assert 0 < row['terrain']['bytes'] <= 3_000_000 * 4
assert len(combinations) == 20
for variant in ('before', 'after'):
    for repeat in (1, 2):
        assert (variant, 500, 'alternating diagonal inputs', repeat) in combinations
        for count in (100, 260, 500, 1500):
            assert (variant, count, 'stationary', repeat) in combinations
assert read('density-franchise-render.v128.json')['v129ScopeCorrection']
assert read('density-live.v129.json')['liveAndPause'] == 'PASS'
gallery = read('creature-gallery.v129.json')
assert gallery['failedImageRevisit'] == 'PASS'
assert len(gallery['results']) == 3 and all(not row['errors'] for row in gallery['results'])
culling = read('render-culling-qa.v129.json')
assert not culling['errors']
for phase in ('beforeTextureLoad', 'afterTextureLoad'):
    assert culling[phase]['changedChannels'] == 0 and culling[phase]['culled'] > 0
pixels = read('terrain-pixel-qa.v129.json')
rows = [sample for row in pixels['rows'] for format in ('desktop', 'mobile') for sample in row[format]]
assert len(rows) == 110 and all(row['maxChannel'] <= 9 and row['rmse'] <= .194 for row in rows)
print('PASS: unchanged art provenance; 20 active A/B samples; gallery, culling and bounded terrain evidence; no artistic or target-device certification')
