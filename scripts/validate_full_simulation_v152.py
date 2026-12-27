"""Validate archived, real v1.52 gameplay replays without rerunning their timing."""
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
raw = (ROOT / 'data/full-simulation-profile.v152.json').read_bytes()
assert sha256(raw).hexdigest() == '5db41a2f179abecdd1af75b35dfd031cd69c00db608e6180e4ba0ee1b4fca26f'
record = json.loads(raw)
assert record['version'] == 'v1.52'
assert record['baseline'] == '9bcba397415d75e2ccde1c323c6afd2af1393356'
before, after = record['before'], record['after']
assert before['baseline'] == record['baseline'] and after['baseline'] is None
assert before['definition'] == after['definition']
assert before['browser'] == after['browser']
for key in ('scriptSha256', 'inputTraceSha256'):
    assert before[key] == after[key] and re.fullmatch('[a-f0-9]{64}', after[key])
assert before['sourceSha256']['scripts/world_replay_model_v152.mjs'] == after['sourceSha256']['scripts/world_replay_model_v152.mjs']
for path, digest in after['sourceSha256'].items():
    if path.startswith('prototype/'):
        assert record['productionFreezeModuleSha256'][path] == digest
trace = ROOT / record['inputTrace']['path']
assert sha256(trace.read_bytes()).hexdigest() == after['inputTraceSha256'] == record['inputTrace']['sha256']
inputs = json.loads(trace.read_text())
assert inputs['hz'] == 60 and inputs['durationSeconds'] == 600 and len(inputs['frames']) == 36000


def budget(caches):
    for kind, cache in caches.items():
        if cache is None:
            continue
        if kind == 'transport':
            assert cache['apc'] <= cache['limitPerKind'] and cache['dropship'] <= cache['limitPerKind']
        elif kind in ('wheels', 'team'):
            assert cache['entries'] <= cache['limit']
        elif kind == 'civilian':
            assert cache['retainedImages'] <= cache['imageLimit'] and cache['tintSurfaces'] <= cache['tintLimit']
        elif kind == 'ramp':
            assert cache['meshCount'] <= cache['meshLimit'] and cache['additionalImages'] == 0
        else:
            assert cache['images'] <= cache['imageLimit'] and cache['estimatedPixelBytes'] <= cache['byteLimit']


for report in (before, after):
    assert report['completeTenMinuteRun'] and report['definition']['seconds'] == 600
    assert report['physicalDevices'] == 0 and report['gpuMemory'] is None and report['temperature'] is None
    assert not report['errors'] and not report['httpErrors']
    row = report['row']
    assert row['elapsedWallSeconds'] >= 600 and row['inputSeconds'] == 600
    assert row['appliedFrames'] == row['advancedFrames'] == 36000
    assert abs(row['activeSeconds'] - 600) < 1e-6 and row['terminalFrame'] is None
    assert row['result'] == 'playing' and row['choicePauseFrames'] == row['terminalInputSeconds'] == 0
    assert row['frames'] > 100 and row['imageDraws'] > 1000 and row['changedPixelHashes'] > 2
    assert row['distanceTravelled'] > 6000 and row['movingFrames'] > 1000 and row['firedFrames'] > 1000
    assert row['maximumContacts'] == 110 and row['state']['hp'] == 100
    assert re.fullmatch('[a-f0-9]{64}', row['stateSha256'])
    for scope in ('intervals', 'simulationPerRenderFrame', 'renderWork'):
        stats = row[scope]
        assert 0 <= stats['p50Ms'] <= stats['p95Ms'] <= stats['p99Ms'] <= stats['maximumMs']
    for name, digest in report['sourceSha256'].items():
        assert re.fullmatch(r'(prototype|scripts)/[a-z0-9_.-]+\.mjs', name)
        assert re.fullmatch('[a-f0-9]{64}', digest)
    budget(row['caches'])
    assert len(row['buckets']) >= 60
    for bucket in row['buckets']:
        budget(bucket['caches'])

comparison = record['comparison']
assert comparison['kind'] == 'complete_ten_minute_pair' and comparison['sameFinalSimulationState']
assert before['row']['stateSha256'] == after['row']['stateSha256']
assert comparison['inputTraceSha256'] == after['inputTraceSha256'] and len(comparison['timings']) == 12
for side, report in (('before', before), ('after', after)):
    for key, value in comparison[side].items():
        assert value == report['row'][key]
assert set(record['functionalReplays']) == {'horde', 'convoy', 'extraction'}
for scenario, pair in record['functionalReplays'].items():
    old, new = pair['before'], pair['after']
    assert old['scenario'] == new['scenario'] == scenario
    assert old['inputTraceSha256'] == new['inputTraceSha256']
    assert old['stateSha256'] == new['stateSha256'] and old['saveRoundTripValid'] and new['saveRoundTripValid']
    assert old['frames'] == new['frames'] == 36000
assert record['functionalReplays']['convoy']['after']['final']['convoy']['mode'] == 'arrived'
loss = record['functionalReplays']['extraction']['after']
assert loss['warmupFrames'] == 54000 and loss['final']['result'] == 'lost' and loss['final']['hp'] == 0
assert loss['activeSeconds'] < 12 and loss['terminalInputSeconds'] > 588
print('PASS archived v1.52 real 600+600 wall seconds, identical frozen inputs and full saves, active simulation, bounded caches, convoy arrival and preserved extraction loss. Software Canvas; no physical-phone/GPU/thermal certification.')
