"""Validate the frozen skin-SSS production evidence without Blender or Pillow."""
import hashlib
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / 'data/civilian-materials.v151.json').read_text())
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def lossless_size(raw):
    assert raw[:4] == b'RIFF' and raw[8:12] == b'WEBP'
    assert struct.unpack_from('<I', raw, 4)[0] + 8 == len(raw)
    offset = 12
    while offset + 8 <= len(raw):
        length = struct.unpack_from('<I', raw, offset + 4)[0]
        assert offset + 8 + length <= len(raw)
        if raw[offset:offset + 4] == b'VP8L':
            assert length >= 5 and raw[offset + 8] == 47
            bits = struct.unpack_from('<I', raw, offset + 9)[0]
            assert bits >> 29 == 0
            return [(bits & 16383) + 1, ((bits >> 14) & 16383) + 1]
        offset += 8 + length + (length & 1)
    raise AssertionError('Expected lossless VP8L')


def hash_format(value):
    assert isinstance(value, str) and len(value) == 64 and set(value) <= set('0123456789abcdef')


def comparison(proof):
    assert proof['alphaIdentical'] is True
    hash_format(proof['alphaSha256'])
    assert 0 < proof['visiblePixels'] < 384 * 384
    assert 0 <= proof['changedVisibleRgbPixels'] <= proof['visiblePixels']
    assert 0 <= proof['meanAbsoluteRgbDelta'] < 8, 'Unexpected global material wash'


def coverage(proof, alpha):
    hash_format(proof['rawRgbaSha256'])
    hash_format(proof['rawAlphaSha256'])
    assert proof['historicalAlphaSha256'] == alpha
    assert proof['renderedRgbPreservedExceptZeroCoverageFallback'] is True and proof['boundsIdentical'] is True
    assert 0 <= proof['changedCoveragePixels'] < 384 * 384
    assert 0 <= proof['maximumCoverageDelta'] <= 255
    assert 0 <= proof['historicalRgbFallbackPixels'] <= proof['changedCoveragePixels']


assert data['version'] == 'v1.51'
assert data['classification'] == 'cycles_skin_subsurface_scattering_baked_into_2d_sprites'
assert not any(data[k] for k in ('productionReady', 'artisticApproval', 'balanceChanged', 'saveFormatChanged', 'historicalSourcesAndAssetsChanged', 'runtimePbr'))
for source in data['sources']:
    assert sha(ROOT / source['path']) == source['sha256'], source['path']
assert data['profile'] == {'method': 'RANDOM_WALK_SKIN', 'weight': .25, 'scaleMetres': .003,
                            'radius': [1., .45, .25], 'ior': 1.4, 'anisotropy': 0.}
assert data['render']['viewTransform'] == 'AgX' and data['render']['look'] == 'AgX - Medium High Contrast'
assert data['render']['samples'] == 20 and data['render']['seed'] == 0
assert data['camera']['resolution'] == [384, 384] and data['camera']['pivotXY'] == [.5, .5]
assert data['camera']['elevationDegrees'] == 65 and data['camera']['spanMetres'] == 2.65
assert len(data['costumes']) == 4 and len(data['headings']) == 8 and len(data['actions']) == 3
assert data['renders'] == 704 and data['runtimeImages'] == 128
assert len(data['torsos']) == 32 and len(data['interactions']) == 96
expected = {f'assets/characters/nostromo_civilians/v151/torsos/{c}/{h}.webp' for c in data['costumes'] for h in data['headings']}
expected |= {f'assets/characters/nostromo_civilians/v151/interactions/{c}/{a}/{h}.webp' for c in data['costumes'] for a in data['actions'] for h in data['headings']}
assert {s['path'] for s in data['torsos'] + data['interactions']} == expected
old = json.loads((ROOT / 'data/civilian-interactions.v150.json').read_text())
old_atlases = {s['path']: s for s in old['sprites']}
assert data['poseProofs'] == old['proofs'] and len(data['poseProofs']) == 84
assert len(data['geometryAndMaterialChecks']) == 88
for check in data['geometryAndMaterialChecks']:
    assert check['geometryBefore'] == check['geometryAfter']
    hash_format(check['geometryBefore'])
    assert check['skinBefore'] != check['skinAfter'] and check['weight'] == .25
    assert len(check['nonSkinMaterials']) == 13 and 'skin' not in check['nonSkinMaterials']
    for value in check['nonSkinMaterials'].values():
        hash_format(value)
for pose in data['poseProofs']:
    for arm in pose['arms']:
        assert abs(math.dist(arm['shoulder'], arm['elbow']) - .30) < 1e-6
        assert abs(math.dist(arm['elbow'], arm['wrist']) - .29) < 1e-6
for sprite in data['torsos'] + data['interactions']:
    path = ROOT / sprite['path']
    raw = path.read_bytes()
    assert sha(path) == sprite['sha256'] and len(raw) == sprite['bytes']
    assert lossless_size(raw) == sprite['dimensions']
    assert sprite['pixelIdentical'] is True
    hash_format(sprite['decodedRgbaSha256'])
    assert sha(ROOT / sprite['beforePath']) == sprite['beforeSha256']
    if 'frames' in sprite:
        assert {f['frame'] for f in sprite['frames']} == set(range(7))
        assert sprite['dimensions'][0] * sprite['dimensions'][1] * 4 < data['runtime']['interactionByteLimit']
        for frame in sprite['frames']:
            previous = next(f for f in old_atlases[sprite['beforePath']]['frames'] if f['frame'] == frame['frame'])
            assert frame['alphaSha256'] == previous['alphaSha256'] and frame['beforePngSha256'] == previous['pngSha256']
            comparison(frame['comparison'])
            coverage(frame['coverageMask'], frame['alphaSha256'])
            assert frame['alphaSha256'] == frame['comparison']['alphaSha256']
            assert frame['visiblePixelsIdentical'] is True
            assert 0 < frame['dx'] < frame['dx'] + frame['sw'] < 384
            assert 0 < frame['dy'] < frame['dy'] + frame['sh'] < 384
            assert 0 <= frame['sx'] < frame['sx'] + frame['sw'] <= sprite['dimensions'][0]
            assert 0 <= frame['sy'] < frame['sy'] + frame['sh'] <= sprite['dimensions'][1]
    else:
        assert sprite['dimensions'] == [384, 384]
        comparison(sprite['comparison'])
        coverage(sprite['coverageMask'], sprite['comparison']['alphaSha256'])
        assert sprite['comparison']['changedVisibleRgbPixels'] > 0
assert sum(s['bytes'] for s in data['torsos'] + data['interactions']) == data['bytes']
coverages = [s['coverageMask'] for s in data['torsos']]
coverages += [f['coverageMask'] for s in data['interactions'] for f in s['frames']]
assert data['coverageSummary'] == {
    'frames': 704, 'framesWithRawCoverageDrift': sum(p['changedCoveragePixels'] > 0 for p in coverages),
    'changedRawCoveragePixels': sum(p['changedCoveragePixels'] for p in coverages),
    'maximumChangedPixelsPerFrame': max(p['changedCoveragePixels'] for p in coverages),
    'maximumCoverageDelta': max(p['maximumCoverageDelta'] for p in coverages),
    'historicalRgbFallbackPixels': sum(p['historicalRgbFallbackPixels'] for p in coverages),
    'runtimeAlphaIdenticalToHistorical': True}
assert len(data['timings']) == 704 and all(t['seconds'] > 0 for t in data['timings'])
assert data['render']['wallSeconds'] >= sum(t['seconds'] for t in data['timings'])
assert data['witness']['renders'] == 4 and len(data['witness']['proofs']) == 2
for proof in data['witness']['proofs']:
    assert proof['offHistoricalRgbaIdentical'] is True
    comparison(proof['comparison'])
    assert proof['comparison']['changedVisibleRgbPixels'] > 0
runtime = (ROOT / 'prototype/civilian-views.mjs').read_text()
assert '/v151/torsos/${costume}/${direction}.webp' in runtime
assert '/v148/legs/${pose}/${direction}.webp' in runtime and '/v149/legs/${motion}_${frame}/${direction}.webp' in runtime
runtime = (ROOT / 'prototype/civilian-interactions.mjs').read_text()
assert 'civilian-interaction-atlas-v151.mjs' in runtime and '/v151/interactions/${costume}/${action}/${direction}.webp' in runtime
print(f'PASS skin SSS: 704 Cycles renders, 128 lossless images, identical alpha/contact/geometry, frozen sources, {data["bytes"]:,} bytes.')
