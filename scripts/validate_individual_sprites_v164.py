#!/usr/bin/env python3
"""Validate actual V164 outputs, state lineage, direction coverage and immutable history."""
from collections import Counter
from hashlib import sha256
import json
import math
from PIL import Image
from build_individual_sprite_registry_v164 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, HISTORICAL_MANIFESTS, PROP_MANIFEST,
    PROP_SOURCES, historical_entries, historical_prop_source, validate_identity,
    compile_addendum, reconciliation, superseded_views, ENEMY_SUBJECTS,
)

BASE = 'eb86d7f5a494b55cf3ef288bfe9c80b32eb58b48'
TREE = '4ad45ef4a12fb915bc5a6003b8bce7bbd447924f'
MEASURES = ('sha256', 'bytes', 'dimensions', 'alphaExtrema', 'alphaBounds32', 'alphaCounts')


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def validate():
    manifest = json.loads(MANIFEST.read_text())
    journal = json.loads((ROOT / manifest['generationJournal']).read_text())
    screening = json.loads((ROOT / 'docs/art/v164/source-screening.json').read_text())
    pinned = json.loads((ROOT / 'docs/art/v164/historical-pins.json').read_text())
    provenance = json.loads((ROOT / 'docs/art/v164/reference-provenance.json').read_text())
    external = {row['referenceId']: row for row in provenance['references'] if row.get('url')}
    assert manifest['version'] == journal['version'] == screening['version'] == 164
    assert manifest['batchState'] == 'complete'
    assert manifest['baseCommit'] == journal['baseCommit'] == screening['baseCommit'] == pinned['baseCommit'] == BASE
    assert manifest['baseTree'] == pinned['baseTree'] == TREE
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    history = historical_entries()
    old = {entry['id']: entry for entry in history}
    assert len(history) == len(old) == 225
    assert len({entry['path'] for entry in history}) == 212
    pins = manifest['historicalSha256']
    assert pinned['historicalSha256'].items() <= pins.items()
    for path, digest in pins.items():
        assert sha256((ROOT / path).read_bytes()).hexdigest() == digest, path
    for row in screening['sourceFiles']:
        assert sha256((ROOT / row['path']).read_bytes()).hexdigest() == row['sha256'], row['path']
    subjects = set(screening['subjects'])
    assert not subjects.intersection(screening['localBlockedSubjects'])
    assert all(not screening['matches'][subject] for subject in subjects)

    historical_props = {row['subjectId']: row for row in manifest['historicalSubjectSources']}
    assert set(historical_props) == set(PROP_SOURCES)
    for subject, spec in PROP_SOURCES.items():
        source = historical_props[subject]
        assert source['manifest'] == PROP_MANIFEST and source['entity'] == spec['entity']
        assert source['sourceWork'] == 'ORI' and source['newGameplayIdentity'] is False
        for state in spec['states']:
            original = historical_prop_source(subject, state)
            assert original['path'] in pins and pins[original['path']] == original['sha256']

    planned = {row['id']: row for row in manifest['plannedExports']}
    assert len(planned) == len(manifest['plannedExports'])
    assert {row['subjectId'] for row in planned.values()} <= subjects
    expected_ids = {subject + '__three_quarter_' + state for subject, spec in PROP_SOURCES.items() for state in spec['states']}
    expected_ids.update(subject + '__three_quarter' + suffix for subject in ENEMY_SUBJECTS for suffix in ('', '_west'))
    expected_ids.add('fr_joe_hazard__topdown_revised')
    assert set(planned) == expected_ids
    for subject, spec in PROP_SOURCES.items():
        for state in spec['states']:
            assert subject + '__three_quarter_' + state in planned
    entries = manifest['entries']
    assert 0 < len(entries) <= len(planned)
    assert len({row['id'] for row in entries}) == len({row['path'] for row in entries}) == len({row['sha256'] for row in entries}) == len(entries)
    assert manifest.get('aliasReuses', []) == []
    assert manifest['supersededDefaultViews'] == superseded_views(manifest)
    assert (ROOT / manifest['artReview']).is_file()
    prop_review = json.loads((ROOT / 'docs/art/v164/independent-prop-art-review.json').read_text())
    placements = json.loads((ROOT / 'docs/art/v164/enemy-placements.json').read_text())
    assert prop_review['pngBytesModified'] is False and prop_review['nativeProofPending'] is False
    assert placements['approvedByRoot'] is True
    measured = {row['id']: row for row in prop_review['entries'] + placements['entries']}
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
            assert prop_identity, 'Every prop output must trace the existing V113 design or its recorded earlier output'
        if attempt['outcome'] == 'generated':
            assert attempt['output']['bytes'] > 0 and attempt['output']['sha256']
        elif attempt['outcome'] == 'blocked':
            assert not attempt.get('output')
            blocked.add(subject)

    for entry in entries:
        validate_identity(entry, old)
        subject = entry['subjectId']
        assert entry['id'] in planned and subject in subjects
        assert planned[entry['id']]['subjectId'] == subject
        assert entry['path'] == planned[entry['id']]['path']
        assert entry['path'].endswith('/' + entry['id'] + '.png')
        allowed_roots = ['assets/props/individual_v164/'] if entry['category'] == 'prop' else ['assets/enemies/individual_v164/', 'assets/characters/individual_v164/']
        assert any(entry['path'].startswith(prefix) for prefix in allowed_roots)
        assert entry['projection'] in ('topdown', 'three-quarter') and entry['mirrorSafe'] is False
        assert entry['directionCoverage'] == [entry['facing'] + '_authored']
        assert entry['visualStatus'] == 'GENERATED_REVIEW_PENDING'
        assert entry['artisticallyApproved'] is False and entry['completeAnimationCycle'] is False
        assert entry['generationMethod'] == 'image_gen' and entry['pose'] and entry['limitations']
        assert not entry.get('reuseOf') and not entry.get('displayOnly')
        assert finite(entry['cameraElevation']) and entry['cameraElevationReference']
        assert finite(entry['drawWidth']) and entry['drawWidth'] > 0
        assert len(entry['anchor']) == 2 and all(finite(value) and 0 <= value <= 1 for value in entry['anchor'])
        independent = measured[entry['id']]
        for field in ('sha256', 'dimensions', 'alphaBounds32', 'anchor', 'drawWidth'):
            assert entry[field] == independent[field], (entry['id'], 'independent measurement', field)
        if entry['category'] == 'prop':
            assert entry['facing'] == 'south' and entry['projection'] == 'three-quarter'
            assert 'wallEdges' not in entry and 'groundSpanUV' not in entry
            source = historical_prop_source(subject, entry['propState'])
        else:
            source = old[subject]
            assert finite(entry['widthFactor']) and entry['widthFactor'] > 0
            radius = 11 if subject == 'fr_joe_hazard' else 10
            assert math.isclose(entry['drawWidth'], radius * entry['widthFactor'], abs_tol=1e-10)
            assert entry['widthFactor'] == independent['widthFactor']
            if entry['projection'] == 'topdown':
                assert entry['cameraElevation'] == 90 and entry.get('projectionDefault', True) is True
                assert entry['supersedesView'] == subject and entry['facing'] == 'east'
                assert entry['anchor'] == [.5, .5]
                assert math.isclose(entry['drawWidth'] * (entry['alphaBounds32'][2] - entry['alphaBounds32'][0]) / entry['dimensions'][0], 36, abs_tol=1e-9)
            elif entry['facing'] == 'west':
                assert entry['projectionDefault'] is False and entry['runtimeUse'] == 'authored_character_direction'
            else:
                assert entry.get('projectionDefault', True) is True and entry['runtimeUse'] == 'original_character_view'
            if entry['projection'] == 'three-quarter':
                useful_height = entry['drawWidth'] * (entry['alphaBounds32'][3] - entry['alphaBounds32'][1]) / entry['dimensions'][0]
                assert math.isclose(useful_height, 62.92822966507178, abs_tol=1e-9)
        assert f'https://github.com/darknigthmare/Aliens-Survivor/blob/{BASE}/{source["path"]}' in entry['sourceUrls']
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
        selected = attempts[entry['selectedAttemptId']]
        assert selected['outcome'] == 'generated' and selected['targetId'] == entry['id']
        assert selected['output']['selectedPath'] == entry['path']
        assert selected['output']['disposition'] == 'selected_review_pending'
        assert all(selected['output'][field] == entry[field] for field in MEASURES)
        assert selected['qa']['sourcePngBytesPreserved'] is True
    by_id = {entry['id']: entry for entry in entries}
    for subject, spec in PROP_SOURCES.items():
        pair = [by_id[subject + '__three_quarter_' + state] for state in spec['states']]
        assert pair[0]['drawWidth'] == pair[1]['drawWidth']
        if subject == 'prop_colony_relay':
            assert pair[0]['anchor'] == pair[1]['anchor']
        else:
            assert pair[0]['anchor'][0] == pair[1]['anchor'][0]
            assert math.isclose((pair[1]['anchor'][1] - pair[0]['anchor'][1]) * 1254, -15.5, abs_tol=1e-10)
    delivered = {entry['id'] for entry in entries}
    for identity in set(planned) - delivered:
        assert any(row['targetId'] == identity for row in attempts.values()) or (
            planned[identity].get('notAttemptedReason') and planned[identity]['subjectId'] in blocked), identity
    assert TARGET.read_text() == compile_addendum(manifest)
    assert json.loads(RECONCILIATION.read_text()) == reconciliation(manifest)
    assert reconciliation(manifest)['totalPngCount'] == 790 + len(entries)
    actual_paths = {path.relative_to(ROOT).as_posix() for folder in ('props', 'enemies', 'characters')
                    for path in (ROOT / f'assets/{folder}/individual_v164').glob('*.png')}
    assert actual_paths == {entry['path'] for entry in entries}
    print(f'V164: {len(entries)} preserved PNG exports, {len(attempts)} real calls, explicit prop states/character flanks; {len(pins)} historical files unchanged.')


if __name__ == '__main__':
    validate()
