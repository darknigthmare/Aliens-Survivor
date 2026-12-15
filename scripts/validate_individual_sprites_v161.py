#!/usr/bin/env python3
"""Verify source pixels, recorded attempts and generator attachment geometry."""
from hashlib import sha256
import json
import math
from PIL import Image
from build_individual_sprite_registry_v161 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, HISTORICAL_MANIFESTS,
    historical_entries, compile_addendum, reconciliation)

BASE = '2161bcb61d6d17383de5e30ccb95bd47f513083f'
SUBJECTS = {'prop_base_generator', 'prop_base_generator_destroyed'}


def validate():
    manifest = json.loads(MANIFEST.read_text())
    journal = json.loads((ROOT / manifest['generationJournal']).read_text())
    assert manifest['version'] == journal['version'] == 161
    assert manifest['baseCommit'] == journal['baseCommit'] == BASE
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    old = historical_entries()
    assert len(old) == 215
    pins = manifest['historicalSha256']
    assert set(HISTORICAL_MANIFESTS).issubset(pins)
    for path, expected in pins.items():
        assert sha256((ROOT / path).read_bytes()).hexdigest() == expected, path
    entries = manifest['entries']
    assert len(entries) == 2 and {entry['subjectId'] for entry in entries} == SUBJECTS
    assert {entry['id'] for entry in entries} == {subject + '__three_quarter' for subject in SUBJECTS}
    assert not {entry['id'] for entry in entries} & {entry['id'] for entry in old}
    attempts = {attempt['attemptId']: attempt for attempt in journal['attempts']}
    assert len(attempts) == len(journal['attempts']) == journal['summary']['toolCalls']
    for attempt in attempts.values():
        assert attempt['tool'] == 'image_gen.imagegen' and attempt['transparentBackground'] is True
        assert attempt['subjectId'] in SUBJECTS and attempt['prompt'].strip()
        assert attempt['outcome'] == 'generated'
        assert attempt['output']['sha256'] and attempt['output']['bytes'] > 0
        assert attempt['referencedImages'] and all(ref['inspectedBeforeGeneration'] for ref in attempt['referencedImages'])
    assert journal['summary']['newSelectedPngs'] == 2
    assert journal['summary']['generatedOutputs'] == len(attempts)
    assert journal['summary']['blockedOutputs'] == journal['summary']['technicalFailures'] == 0
    assert journal['summary']['notSelectedAfterQa'] == len(attempts) - 2
    for entry in entries:
        path = ROOT / entry['path']
        raw = path.read_bytes()
        assert entry['path'].startswith('assets/props/individual_v161/')
        assert sha256(raw).hexdigest() == entry['sha256'] and len(raw) == entry['bytes']
        with Image.open(path) as image:
            assert image.mode == 'RGBA' and list(image.size) == entry['dimensions']
            alpha = image.getchannel('A')
            assert list(alpha.getextrema()) == entry['alphaExtrema'] == [0, 255]
            assert list(alpha.point(lambda value: 255 if value >= 32 else 0).getbbox()) == entry['alphaBounds32']
        width, height = entry['dimensions']
        left, top, right, bottom = entry['alphaBounds32']
        assert 0 < left < right < width and 0 < top < bottom < height
        assert entry['category'] == 'prop' and entry['sourceWork'] == 'ORI'
        assert entry['projection'] == 'three-quarter' and entry['mirrorSafe'] is False
        assert entry['runtimeUse'] == 'original_generator_prop'
        assert entry['visualStatus'] == 'GENERATED_REVIEW_PENDING'
        assert entry['artisticallyApproved'] is False and entry['completeAnimationCycle'] is False
        assert entry['directionCoverage'] == ['fixed_scene_prop']
        assert len(entry['anchor']) == 2 and all(math.isfinite(x) and 0 <= x <= 1 for x in entry['anchor'])
        assert 0.5 <= entry.get('runtimeWidthScale', 1) <= 1.5
        if entry['subjectId'] == 'prop_base_generator':
            u, v = entry['statusLightUV']
            ru, rv = entry['statusLightRadiiUV']
            assert left < u * width < right and top < v * height < bottom
            assert 0 < ru < 0.12 and 0 < rv < 0.12
        else:
            assert 'statusLightUV' not in entry and 'statusLightRadiiUV' not in entry
        selected = attempts[entry['selectedAttemptId']]
        assert selected['output']['selectedPath'] == entry['path']
        for key in ('sha256', 'bytes', 'dimensions', 'alphaExtrema', 'alphaBounds32'):
            assert selected['output'][key] == entry[key]
        assert selected['output']['disposition'] == 'selected_review_pending'
    assert TARGET.read_text() == compile_addendum(manifest)
    assert json.loads(RECONCILIATION.read_text()) == reconciliation(manifest)
    assert reconciliation(manifest)['totalPngCount'] == 782
    assert {path.relative_to(ROOT).as_posix() for path in (ROOT / 'assets/props/individual_v161').glob('*.png')} == {entry['path'] for entry in entries}
    print(f'V161: 2 unchanged generated PNGs, {len(attempts)} recorded calls, original-source continuity and attachment geometry verified; {len(pins)} historical files unchanged.')


if __name__ == '__main__':
    validate()
