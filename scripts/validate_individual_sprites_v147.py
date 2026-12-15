#!/usr/bin/env python3
"""Validate view-specific exports, real generator outcomes, aliases and additive inventory."""
from collections import Counter
from hashlib import sha256
import json
import math
from struct import unpack
from build_individual_sprite_registry_v147 import ROOT, MANIFEST, TARGET, RECONCILIATION, compile_addendum, reconciliation

EXPECTED = {
    'fr_deacon__three_quarter_east', 'fr_newborn__three_quarter_east',
    'fr_dd_facehugger', 'fr_dd_facehugger__three_quarter_east',
    'fr_dd_crusher', 'fr_burster', 'fr_burster__three_quarter_east',
}


def validate():
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    assert manifest['version'] == 147
    assert manifest['historicalManifests'] == ['data/individual-sprites-v145.json', 'data/individual-sprites-v146.json']
    entries = manifest['entries']
    by_id = {e['id']: e for e in entries}
    assert len(entries) == len(by_id) == 8
    assert set(by_id) == EXPECTED | {'fr_dd_charger'}
    paths = set()
    for entry in entries:
        identity, relative = entry['id'], entry['path']
        canonical = entry.get('reuseOf', identity)
        assert relative == f'assets/enemies/individual_v147/{canonical}.png', identity
        paths.add(relative)
        payload = (ROOT / relative).read_bytes()
        assert payload[:8] == b'\x89PNG\r\n\x1a\n' and payload[12:16] == b'IHDR', relative
        width, height, depth, colour = unpack('>IIBB', payload[16:26])
        assert [width, height] == entry['dimensions'] and depth == 8 and colour == 6, relative
        assert len(payload) == entry['bytes'] and sha256(payload).hexdigest() == entry['sha256'], relative
        assert entry['alphaExtrema'] == [0, 255], identity
        assert sum(entry['alphaCounts'].values()) == width * height, identity
        x0, y0, x1, y1 = entry['alphaBounds32']
        assert 0 < x0 < x1 < width and 0 < y0 < y1 < height, identity
        assert len(entry['anchor']) == 2 and all(isinstance(v, (int, float)) and math.isfinite(v) and 0 <= v <= 1 for v in entry['anchor']), identity
        assert math.isfinite(entry['widthFactor']) and 0 < entry['widthFactor'] <= 12, identity
        assert entry['category'] == 'enemy' and entry['facing'] == 'east'
        assert entry['subjectId'] == identity.split('__three_quarter_')[0]
        oblique = '__three_quarter_' in identity
        assert entry['projection'] == ('three-quarter' if oblique else 'topdown')
        assert entry['cameraElevation'] == (35 if oblique else 90)
        assert entry['cameraElevationReference'] == 'degrees_above_ground_requested'
        assert isinstance(entry['mirrorSafe'], bool)
        assert entry['directionCoverage'] == (['east_authored', 'west_mirrored'] if oblique else ['east_authored', 'planar_rotation_runtime'])
        assert entry['sourceWork'] and len(entry['sourceUrls']) >= 2 and all(u.startswith('https://') for u in entry['sourceUrls'])
        assert entry['limitations'] and entry['visualStatus'] == 'GENERATED_REVIEW_PENDING'
        assert entry['generationMethod'] == 'image_gen' and not entry['artisticallyApproved'] and not entry['completeAnimationCycle']
        assert not entry.get('displayOnly'), identity
    assert len(paths) == 7
    assert paths == {p.relative_to(ROOT).as_posix() for p in (ROOT / 'assets/enemies/individual_v147').glob('*.png')}
    alias, source = by_id['fr_dd_charger'], by_id['fr_dd_crusher']
    assert alias['reuseOf'] == source['id']
    for field in ('path', 'sha256', 'dimensions', 'anchor', 'widthFactor', 'selectedAttemptId'):
        assert alias[field] == source[field], field
    old_coverage = json.loads((ROOT / 'data/individual-sprite-coverage-v145.json').read_text(encoding='utf-8'))
    assert next(row for row in old_coverage['blockedDependencies'] if row['id'] == alias['id'])['aliasOf'] == source['id']

    journal = json.loads((ROOT / manifest['generationJournal']).read_text(encoding='utf-8'))
    attempts = journal['attempts']
    by_attempt = {a['attemptId']: a for a in attempts}
    assert len(attempts) == len(by_attempt) == 16
    assert Counter(a['outcome'] for a in attempts) == {'generated': 10, 'blocked': 6}
    for attempt in attempts:
        assert attempt['prompt'] and attempt['referencedImages'] and attempt['tool'] == 'image_gen.imagegen'
        assert attempt['transparentBackground'] is True
        if attempt['outcome'] == 'blocked':
            assert 'output' not in attempt and attempt['error'] and attempt['requestId']
        else:
            assert attempt['output']['disposition'] in ('selected_review_pending', 'superseded_not_exported')
    selected = [a for a in attempts if a.get('output', {}).get('disposition') == 'selected_review_pending']
    assert len(selected) == 7 and {a['targetId'] for a in selected} == EXPECTED
    for identity in EXPECTED:
        entry = by_id[identity]
        attempt = by_attempt[entry['selectedAttemptId']]
        assert attempt['targetId'] == identity and attempt['outcome'] == 'generated'
        assert attempt['output']['selectedPath'] == entry['path']
        assert attempt['output']['sha256'] == entry['sha256']
    planned = {r['id']: r for r in manifest['plannedExports']}
    outcomes = manifest['generationResults']
    assert len(planned) == len(outcomes) == 15 and set(planned) == {r['id'] for r in outcomes}
    assert journal['plannedOutcomes'] == outcomes
    assert Counter(r['status'] for r in outcomes) == {'generated_review_pending': 7, 'generation_blocked': 6, 'deferred_after_topdown_refusal': 2}
    for result in outcomes:
        if result['status'] != 'generated_review_pending':
            assert result['path'] is None and result['id'] not in by_id
            if result['status'] == 'deferred_after_topdown_refusal':
                assert not any(a['targetId'] == result['id'] for a in attempts)
    assert journal['summary'] == {'toolCalls': 16, 'generatedOutputs': 10, 'blockedOutputs': 6, 'selectedPngs': 7, 'supersededOutputs': 3, 'deferredViews': 2, 'aliasReuses': 1}
    assert TARGET.read_text(encoding='utf-8') == compile_addendum(manifest), 'stale V147 registry'
    assert json.loads(RECONCILIATION.read_text(encoding='utf-8')) == reconciliation(manifest), 'stale V147 inventory'
    print('V147: 7 PNGs (3 topdown + 4 three-quarter), 1 documented alias; 16 generator outcomes traced, 8 planned views still unavailable. No artistic 1:1 or animation-cycle certification.')


if __name__ == '__main__':
    validate()
