#!/usr/bin/env python3
"""Validate V165 retained outputs, real attempts, measured states and preserved history."""
from collections import Counter
from hashlib import sha256
import json
import math
from PIL import Image
from build_individual_sprite_registry_v165 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, HISTORICAL_MANIFESTS, PROP_SOURCES,
    ENEMY_SUBJECTS, historical_entries, historical_prop_source, planned_ids,
    validate_identity, compile_addendum, reconciliation, superseded_views,
)

BASE = '607a8c64649855f79eeccdd66ef9d6f4439d8c60'
TREE = '06ddf63e4aa9d494b781b69dead4deeae670a237'
MEASURES = ('sha256', 'bytes', 'dimensions', 'alphaExtrema', 'alphaBounds32', 'alphaCounts')
RADII = {'fr_lethe_cultist': 9, 'fr_wy_pmc': 10}


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def read(path):
    return json.loads((ROOT / path).read_text())


def validate_png(entry):
    raw = (ROOT / entry['path']).read_bytes()
    assert len(raw) == entry['bytes'] and sha256(raw).hexdigest() == entry['sha256']
    with Image.open(ROOT / entry['path']) as image:
        assert image.mode == 'RGBA' and list(image.size) == entry['dimensions']
        alpha = image.getchannel('A')
        assert list(alpha.getextrema()) == entry['alphaExtrema']
        assert entry['alphaExtrema'][0] == 0 and entry['alphaExtrema'][1] >= 32
        assert list(alpha.point(lambda value: 255 if value >= 32 else 0).getbbox()) == entry['alphaBounds32']
        histogram = alpha.histogram()
        assert entry['alphaCounts'] == {'zero': histogram[0], 'low1to31': sum(histogram[1:32]), 'atLeast32': sum(histogram[32:])}
        for probe in entry.get('backgroundProbes', {}).values():
            assert list(alpha.crop(probe['box']).getextrema()) == probe['alphaExtrema']
            assert probe['alphaExtrema'][1] <= 1
    width, height = entry['dimensions']
    left, top, right, bottom = entry['alphaBounds32']
    assert 0 < left < right < width and 0 < top < bottom < height


def validate():
    manifest = json.loads(MANIFEST.read_text())
    journal = read(manifest['generationJournal'])
    screening = read('docs/art/v165/source-screening.json')
    pinned = read('docs/art/v165/historical-pins.json')
    provenance = read('docs/art/v165/reference-provenance.json')
    external = {row['referenceId']: row for row in provenance['references'] if row.get('url')}
    assert manifest['version'] == journal['version'] == screening['version'] == 165
    assert manifest['batchState'] == 'complete', 'Final validation requires completed selection and review'
    assert manifest['baseCommit'] == journal['baseCommit'] == screening['baseCommit'] == pinned['baseCommit'] == BASE
    assert manifest['baseTree'] == pinned['baseTree'] == TREE
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    history = historical_entries()
    old = {entry['id']: entry for entry in history}
    assert len(history) == len(old) == 234
    assert len({entry['path'] for entry in history}) == 221
    assert len({entry.get('subjectId', entry['id']) for entry in history}) == 172
    pins = manifest['historicalSha256']
    assert pinned['historicalSha256'].items() <= pins.items()
    assert read('data/individual-sprites-v164.json')['historicalSha256'].items() <= pins.items()
    frozen_registers = {f'prototype/individual-sprite-registry-v{v}.mjs' for v in range(145, 165)}
    for path, digest in pins.items():
        if path.startswith('prototype/'):
            assert path in frozen_registers, 'Do not pin mutable runtime code as historical art'
        assert sha256((ROOT / path).read_bytes()).hexdigest() == digest, path
    assert len(screening['sourceFiles']) == 26
    assert len({row['path'] for row in screening['sourceFiles']}) == 26
    previous_screening = read('docs/art/v164/source-screening.json')
    assert screening['localBlockedSubjects'] == previous_screening['localBlockedSubjects']
    assert screening['localBlockedCount'] == len(screening['localBlockedSubjects']) == 60
    assert screening['centralPinned'] == previous_screening['centralPinned']
    expected_sources = previous_screening['sourceFiles'] + [{
        'path': 'data/generation-individual-sprites-v164.json',
        'sha256': sha256((ROOT / 'data/generation-individual-sprites-v164.json').read_bytes()).hexdigest()}]
    assert screening['sourceFiles'] == expected_sources
    for row in screening['sourceFiles']:
        assert sha256((ROOT / row['path']).read_bytes()).hexdigest() == row['sha256'], row['path']
    subjects = set(screening['subjects'])
    assert subjects == set(PROP_SOURCES) | set(ENEMY_SUBJECTS)
    assert not subjects.intersection(screening['localBlockedSubjects'])
    assert all(not screening['matches'][subject] for subject in subjects)

    historical_props = {row['subjectId']: row for row in manifest['historicalSubjectSources']}
    assert set(historical_props) == set(PROP_SOURCES)
    for subject, spec in PROP_SOURCES.items():
        source = historical_props[subject]
        assert source['manifest'] == spec['manifest'] and source['entity'] == spec['entity']
        assert source['sourceWork'] == 'ORI' and source['newGameplayIdentity'] is False
        for state in spec['states']:
            original = historical_prop_source(subject, state)
            assert pins[original['path']] == original['sha256']
            assert pins[original['master']] == original['masterSha256']

    planned = {row['id']: row for row in manifest['plannedExports']}
    assert len(planned) == len(manifest['plannedExports']) and set(planned) == planned_ids()
    assert {row['subjectId'] for row in planned.values()} == subjects
    entries = manifest['entries']
    assert 0 < len(entries) <= len(planned)
    assert len({row['id'] for row in entries}) == len({row['path'] for row in entries}) == len({row['sha256'] for row in entries}) == len(entries)
    assert manifest.get('aliasReuses', []) == []
    assert manifest['supersededDefaultViews'] == superseded_views(manifest)
    assert (ROOT / manifest['artReview']).is_file()
    prop_placements = read('docs/art/v165/prop-placements.json')
    enemy_placements = read('docs/art/v165/enemy-placements.json')
    assert prop_placements['approvedByRoot'] is True and enemy_placements['approvedByRoot'] is True
    measured = {row['id']: row for row in prop_placements['entries'] + enemy_placements['entries']}
    assert {row['id'] for row in entries} == set(measured)

    attempts = {row['attemptId']: row for row in journal['attempts']}
    order = {identity: index for index, identity in enumerate(attempts)}
    summary = journal['summary']
    assert len(attempts) == len(journal['attempts']) == summary['toolCalls']
    outcomes = Counter(row['outcome'] for row in attempts.values())
    assert set(outcomes) <= {'generated', 'blocked', 'technical_failure'}
    assert summary['generatedOutputs'] == outcomes['generated']
    assert summary['blockedOutputs'] == outcomes['blocked']
    assert summary['technicalFailures'] == outcomes['technical_failure']
    assert summary['newSelectedPngs'] == summary['newRuntimePngs'] == len(entries)
    assert summary['notSelectedAfterQa'] == outcomes['generated'] - len(entries)
    blocked = set()
    for attempt in attempts.values():
        subject = attempt['subjectId']
        assert subject in subjects and subject not in blocked
        assert attempt['targetId'] in planned and planned[attempt['targetId']]['subjectId'] == subject
        assert attempt['tool'] == 'image_gen.imagegen' and attempt['transparentBackground'] is True
        assert attempt['prompt'].strip() and attempt['referencedImages']
        prop_identity = False
        for ref in attempt['referencedImages']:
            assert ref['inspectedBeforeGeneration'] is True and ref['sha256'] and ref['role']
            if ref.get('sourceAttemptId'):
                previous = attempts[ref['sourceAttemptId']]
                assert previous['outcome'] == 'generated' and previous['subjectId'] == subject
                assert order[ref['sourceAttemptId']] < order[attempt['attemptId']]
                assert ref['sha256'] == previous['output']['sha256']
                assert ref['sourceOutputFile'] == previous['output']['originalFile']
                prop_identity = True
            elif ref.get('path'):
                assert ref['path'] in pins and ref['sha256'] == pins[ref['path']]
                assert ref['sourceCommit'] == BASE
                if subject in PROP_SOURCES:
                    prop_identity |= ref['path'] in {
                        historical_prop_source(subject, state)['path'] for state in PROP_SOURCES[subject]['states']}
            else:
                source = external[ref['referenceId']]
                assert ref['url'].startswith('https://') and ref['sourcePage'].startswith('https://')
                assert ref['imagePublishedInRepository'] is False
                for field in ('url', 'sourcePage', 'sha256', 'bytes', 'sourceWork'):
                    assert ref[field] == source[field], (attempt['attemptId'], field)
        if subject in PROP_SOURCES:
            assert prop_identity, 'Every prop must trace its V113/V120 identity or an earlier same-subject output'
        if attempt['outcome'] == 'generated':
            assert attempt['output']['bytes'] > 0 and attempt['output']['sha256']
            assert attempt['output']['disposition'] in ('selected_review_pending', 'not_selected_after_qa', 'qa_rejected')
        elif attempt['outcome'] == 'blocked':
            assert not attempt.get('output')
            blocked.add(subject)

    selected_attempts = set()
    for entry in entries:
        validate_identity(entry, old)
        subject = entry['subjectId']
        assert entry['id'] in planned and planned[entry['id']]['subjectId'] == subject
        assert entry['path'] == planned[entry['id']]['path']
        folder = 'props' if entry['category'] == 'prop' else 'characters'
        assert entry['path'] == f'assets/{folder}/individual_v165/' + entry['id'] + '.png'
        assert entry['mirrorSafe'] is False and entry['directionCoverage'] == [entry['facing'] + '_authored']
        assert entry['visualStatus'] == 'GENERATED_REVIEW_PENDING'
        assert entry['artisticallyApproved'] is False and entry['completeAnimationCycle'] is False
        assert entry['generationMethod'] == 'image_gen' and entry['pose'] and entry['limitations']
        assert not entry.get('reuseOf') and not entry.get('displayOnly')
        assert entry['cameraElevationReference'] == 'degrees_above_ground_requested'
        assert entry['cameraElevation'] == (90 if entry['projection'] == 'topdown' else 35)
        assert finite(entry['drawWidth']) and entry['drawWidth'] > 0
        assert len(entry['anchor']) == 2 and all(finite(value) and 0 <= value <= 1 for value in entry['anchor'])
        independent = measured[entry['id']]
        for field in ('sha256', 'dimensions', 'alphaBounds32', 'anchor', 'drawWidth'):
            assert entry[field] == independent[field], (entry['id'], 'independent measurement', field)
        if entry['category'] == 'prop':
            assert 'wallEdges' not in entry and 'groundSpanUV' not in entry
            source = historical_prop_source(subject, entry['propState'])
        else:
            source = old[subject]
            assert finite(entry['widthFactor']) and entry['widthFactor'] > 0
            assert math.isclose(entry['drawWidth'], RADII[subject] * entry['widthFactor'], abs_tol=1e-10)
            assert entry['widthFactor'] == independent['widthFactor']
            if entry['projection'] == 'topdown':
                assert entry.get('projectionDefault', True) is True and entry['anchor'] == [.5, .5]
            elif entry['facing'] == 'west':
                assert entry['projectionDefault'] is False and entry['runtimeUse'] == 'authored_character_direction'
            else:
                assert entry.get('projectionDefault', True) is True and entry['runtimeUse'] == 'original_character_view'
        assert f'https://github.com/darknigthmare/Aliens-Survivor/blob/{BASE}/{source["path"]}' in entry['sourceUrls']
        validate_png(entry)
        selected = attempts[entry['selectedAttemptId']]
        selected_attempts.add(entry['selectedAttemptId'])
        assert selected['outcome'] == 'generated' and selected['targetId'] == entry['id']
        assert selected['output']['selectedPath'] == entry['path']
        assert selected['output']['disposition'] == 'selected_review_pending'
        assert all(selected['output'][field] == entry[field] for field in MEASURES)
        assert selected['qa']['sourcePngBytesPreserved'] is True
    assert selected_attempts == {identity for identity, row in attempts.items()
                                 if row.get('output', {}).get('disposition') == 'selected_review_pending'}
    delivered = {entry['id'] for entry in entries}
    for identity in set(planned) - delivered:
        assert any(row['targetId'] == identity for row in attempts.values()) or (
            planned[identity].get('notAttemptedReason') and planned[identity]['subjectId'] in blocked), identity
    assert TARGET.read_text() == compile_addendum(manifest)
    assert json.loads(RECONCILIATION.read_text()) == reconciliation(manifest)
    assert reconciliation(manifest)['totalPngCount'] == 799 + len(entries)
    actual_paths = {path.relative_to(ROOT).as_posix() for folder in ('props', 'enemies', 'characters')
                    for path in (ROOT / f'assets/{folder}/individual_v165').glob('*.png')}
    assert actual_paths == {entry['path'] for entry in entries}
    print(f'V165: {len(entries)} preserved PNG exports, {len(attempts)} real calls, explicit prop states and distinct actor roles; {len(pins)} historical files unchanged.')


if __name__ == '__main__':
    validate()
