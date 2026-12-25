#!/usr/bin/env python3
"""Validate V166 source lineage, real tool outcomes, floor/obstacle identity and PNGs."""
from collections import Counter
from hashlib import sha256
import json
import math
from PIL import Image
from build_individual_sprite_registry_v166 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, HISTORICAL_MANIFESTS, PROP_SOURCES,
    historical_entries, historical_prop_source, planned_ids, validate_identity,
    compile_addendum, reconciliation,
)

BASE = '4a279841348671de91d5dac0db514aa0b61aa743'
TREE = 'd0cd480612714376b49e0db3ae459afc6ad09104'
MEASURES = ('sha256', 'bytes', 'dimensions', 'alphaExtrema', 'alphaBounds32', 'alphaCounts')


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def read(path):
    return json.loads((ROOT / path).read_text())


def digest(path):
    return sha256((ROOT / path).read_bytes()).hexdigest()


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
    screening = read('docs/art/v166/source-screening.json')
    pinned = read('docs/art/v166/historical-pins.json')
    provenance = read('docs/art/v166/reference-provenance.json')
    guides = {row['referenceId']: row for row in provenance['references'] if row.get('kind') == 'constructed_projection_guide'}
    refresh = read('docs/art/v166/central-refresh-check.json')
    assert manifest['version'] == journal['version'] == screening['version'] == 166
    assert manifest['batchState'] == journal['batchState'] == 'complete'
    assert manifest['baseCommit'] == journal['baseCommit'] == screening['baseCommit'] == pinned['baseCommit'] == BASE
    assert manifest['baseTree'] == pinned['baseTree'] == TREE
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    history = historical_entries()
    old = {entry['id']: entry for entry in history}
    assert len(history) == len(old) == 244
    assert len({entry['path'] for entry in history}) == 231
    assert len({entry.get('subjectId', entry['id']) for entry in history}) == 174
    pins = manifest['historicalSha256']
    assert pinned['historicalSha256'].items() <= pins.items()
    assert read('data/individual-sprites-v165.json')['historicalSha256'].items() <= pins.items()
    frozen_registers = {f'prototype/individual-sprite-registry-v{v}.mjs' for v in range(145, 166)}
    for path, expected in pins.items():
        if path.startswith('prototype/'):
            assert path in frozen_registers, 'Historical pins must not freeze mutable renderers'
        assert digest(path) == expected, path

    previous_screening = read('docs/art/v165/source-screening.json')
    assert screening['localBlockedSubjects'] == previous_screening['localBlockedSubjects']
    assert screening['localBlockedCount'] == len(screening['localBlockedSubjects']) == 60
    expected_sources = previous_screening['sourceFiles'] + [{
        'path': 'data/generation-individual-sprites-v165.json',
        'sha256': digest('data/generation-individual-sprites-v165.json')}]
    assert screening['sourceFiles'] == expected_sources
    assert screening['sourceFileCount'] == len(screening['sourceFiles']) == 27
    assert len({row['path'] for row in screening['sourceFiles']}) == 27
    for row in screening['sourceFiles']:
        assert digest(row['path']) == row['sha256'], row['path']
    assert screening['centralPinned'] == previous_screening['centralPinned']
    assert refresh['readOnly'] is True and refresh['liveRefreshPerformed'] is True
    assert refresh['localSnapshotModified'] is False
    assert refresh['remoteContentSha256'] == refresh['localSnapshotSha256'] == digest(refresh['localSnapshot'])
    assert refresh['subjectCount'] == 15 and refresh['subjectsEqualPinnedSnapshot'] is True
    assert screening['centralRefresh'] == 'docs/art/v166/central-refresh-check.json'
    subjects = set(screening['subjects'])
    assert subjects == set(PROP_SOURCES)
    assert not subjects.intersection(screening['localBlockedSubjects'])
    assert all(not screening['matches'][subject] for subject in subjects)
    assert screening['newCharacterGenerationCalls'] == 0
    assert {row['subjectId'] for row in screening['deferredCandidates']} == {
        'fr_wy_heavy_pmc', 'fr_seegson_security', 'fr_sevastopol_survivor'}
    assert all(row['toolCalls'] == row['newRefusals'] == 0 for row in screening['deferredCandidates'])
    assert provenance['protectedReferenceImagesPublished'] is False
    assert all(row['sourceWork'] == 'ORI' and row['inspectedBeforeGeneration'] is True
               for row in provenance['references'])

    historical_props = {row['subjectId']: row for row in manifest['historicalSubjectSources']}
    assert set(historical_props) == subjects
    identity_paths = {}
    for subject, spec in PROP_SOURCES.items():
        source = historical_props[subject]
        assert source['manifest'] == spec['manifest'] and source['entity'] == spec['entity']
        assert source['sourceWork'] == 'ORI' and source['newGameplayIdentity'] is False
        identity_paths[subject] = set()
        for state in spec['states']:
            original = historical_prop_source(subject, state)
            for path_key, hash_key in [('path', 'sha256'), ('master', 'masterSha256')]:
                assert pins[original[path_key]] == original[hash_key]
                identity_paths[subject].add(original[path_key])

    planned = {row['id']: row for row in manifest['plannedExports']}
    assert len(planned) == len(manifest['plannedExports']) and set(planned) == planned_ids()
    assert {row['subjectId'] for row in planned.values()} == subjects
    entries = manifest['entries']
    assert 0 < len(entries) <= len(planned)
    assert len({row['id'] for row in entries}) == len({row['path'] for row in entries}) == len({row['sha256'] for row in entries}) == len(entries)
    assert manifest['aliasReuses'] == manifest['supersededDefaultViews'] == []
    assert (ROOT / manifest['artReview']).is_file()
    placements = read('docs/art/v166/prop-placements.json')
    assert placements['approvedByRoot'] is True
    measured = {row['id']: row for row in placements['entries']}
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
    assert summary['pendingReviewOutputs'] == 0
    blocked = set()
    for attempt in attempts.values():
        subject = attempt['subjectId']
        assert subject in subjects and subject not in blocked
        assert attempt['targetId'] in planned and planned[attempt['targetId']]['subjectId'] == subject
        assert attempt['tool'] == 'image_gen.imagegen' and attempt['transparentBackground'] is True
        assert attempt['prompt'].strip() and attempt['referencedImages']
        assert sha256(attempt['prompt'].encode()).hexdigest() == attempt['promptSha256']
        identity_ref = False
        for ref in attempt['referencedImages']:
            assert ref['inspectedBeforeGeneration'] is True and ref['sha256'] and ref['role']
            assert ref['sourceWork'] == 'ORI'
            if ref.get('sourceAttemptId'):
                previous = attempts[ref['sourceAttemptId']]
                assert previous['outcome'] == 'generated' and previous['subjectId'] == subject
                assert order[ref['sourceAttemptId']] < order[attempt['attemptId']]
                assert ref['sha256'] == previous['output']['sha256']
                assert ref['sourceOutputFile'] == previous['output']['originalFile']
                identity_ref = True
            elif ref.get('kind') == 'constructed_projection_guide':
                guide = guides[ref['referenceId']]
                assert ref['path'] == guide['path'] and ref['sha256'] == guide['sha256'] == digest(ref['path'])
                assert ref['cameraOnly'] is True and guide['sourceImagesEdited'] is False
                assert guide['finishedSprite'] is False and guide['isPhotographicReference'] is False
                assert digest(guide['generator']['path']) == guide['generator']['sha256']
                assert digest(guide['metadata']['path']) == guide['metadata']['sha256']
            else:
                assert ref['path'] in pins and ref['sha256'] == pins[ref['path']]
                assert ref['sourceCommit'] == BASE
                identity_ref |= ref['path'] in identity_paths[subject]
        assert identity_ref, 'Every attempt must trace its V109/V114 identity or an earlier same-subject output'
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
        assert entry['path'] == planned[entry['id']]['path'] == f'assets/props/individual_v166/{entry["id"]}.png'
        assert entry['mirrorSafe'] is False and entry['directionCoverage'] == ['south_authored']
        assert entry['visualStatus'] == 'GENERATED_REVIEW_PENDING'
        assert entry['artisticallyApproved'] is False and entry['completeAnimationCycle'] is False
        assert entry['generationMethod'] == 'image_gen' and entry['pose'] and entry['limitations']
        assert not entry.get('displayOnly') and not entry.get('widthFactor')
        assert entry['cameraElevationReference'] == 'degrees_above_ground_requested' and entry['cameraElevation'] == 35
        assert finite(entry['drawWidth']) and entry['drawWidth'] > 0
        assert len(entry['anchor']) == 2 and all(finite(value) and 0 <= value <= 1 for value in entry['anchor'])
        assert 'wallEdges' not in entry and 'groundSpanUV' not in entry
        independent = measured[entry['id']]
        for field in ('sha256', 'dimensions', 'alphaBounds32', 'anchor', 'drawWidth'):
            assert entry[field] == independent[field], (entry['id'], 'reviewed measurement', field)
        source = historical_prop_source(subject, entry['propState'])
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
    for identity in set(planned) - {entry['id'] for entry in entries}:
        assert any(row['targetId'] == identity for row in attempts.values()) or (
            planned[identity].get('notAttemptedReason') and planned[identity]['subjectId'] in blocked), identity
    assert TARGET.read_text() == compile_addendum(manifest)
    assert json.loads(RECONCILIATION.read_text()) == reconciliation(manifest)
    assert reconciliation(manifest)['totalPngCount'] == 809 + len(entries)
    actual_paths = {path.relative_to(ROOT).as_posix() for folder in ('props', 'enemies', 'characters')
                    for path in (ROOT / f'assets/{folder}/individual_v166').glob('*.png')}
    assert actual_paths == {entry['path'] for entry in entries}
    print(f'V166: {len(entries)} preserved PNGs, {len(attempts)} real calls, explicit floor/obstacle render uses; {len(pins)} historical files unchanged.')


if __name__ == '__main__':
    validate()
