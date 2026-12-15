#!/usr/bin/env python3
"""Verify V168 raw exports, reference continuity, loadout gates and old assets."""
from collections import Counter
from hashlib import sha256
import json
import math
from PIL import Image
from build_individual_sprite_registry_v168 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, HISTORICAL_MANIFESTS,
    ORIGINAL_CHARACTERS, EXISTING_CREATURE_FLANKS, historical_entries,
    validate_identity, compile_addendum, reconciliation)

BASE = '54d2b6fbed0decd1283f8351cc45505bf17fffab'
TREE = '194af3b7d099538b20f6505e5cd4c289f3528b04'
SUBJECTS = set(ORIGINAL_CHARACTERS) | EXISTING_CREATURE_FLANKS
CAMERAS = {'assets/characters/individual_v162/pnj_technicien_poste__three_quarter_east.png'}
ORIGINAL_SOURCES = {f'assets/characters/individual_v145/{subject}.png' for subject in ORIGINAL_CHARACTERS}


def load(path):
    return json.loads((ROOT / path).read_text())


def digest(path):
    return sha256((ROOT / path).read_bytes()).hexdigest()


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def validate():
    manifest = json.loads(MANIFEST.read_text())
    journal = load(manifest['generationJournal'])
    assert manifest['version'] == journal['version'] == 168
    assert manifest['batchState'] == journal['batchState'] == 'complete'
    assert manifest['baseCommit'] == journal['baseCommit'] == BASE
    assert manifest['baseTree'] == journal['baseTree'] == TREE
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    history = historical_entries()
    old = {entry['id']: entry for entry in history}
    assert len(history) == 251 and len({entry['path'] for entry in history}) == 238
    pins = manifest['historicalSha256']
    required = (set(HISTORICAL_MANIFESTS) | ORIGINAL_SOURCES | CAMERAS |
                {'data/art-runtime-reconciliation.v167.json', 'docs/art/v167/runtime-audit-current.json'} |
                {f'prototype/individual-sprite-registry-v{v}.mjs' for v in range(145, 168)})
    assert required <= pins.keys(), required - pins.keys()
    assert load('data/individual-sprites-v167.json')['historicalSha256'].items() <= pins.items()
    for path, expected in pins.items():
        if path.startswith('prototype/'):
            assert path in {f'prototype/individual-sprite-registry-v{v}.mjs' for v in range(145, 168)}, 'Mutable renderers are not frozen art'
        assert digest(path) == expected, path
    planned = {row['id']: row for row in manifest['plannedExports']}
    expected_ids = {f'{subject}__three_quarter_{side}' for subject in ORIGINAL_CHARACTERS for side in ('east', 'west')}
    expected_ids |= {f'{subject}__three_quarter_west' for subject in EXISTING_CREATURE_FLANKS}
    assert len(planned) == len(manifest['plannedExports']) == 8 and planned.keys() == expected_ids
    entries = manifest['entries']
    assert 0 < len(entries) <= len(expected_ids)
    assert len({entry['id'] for entry in entries}) == len({entry['sha256'] for entry in entries}) == len(entries)
    assert manifest['aliasReuses'] == manifest['supersededDefaultViews'] == []

    provenance = load(journal['references'])
    assert provenance['protectedReferenceImagesPublished'] is False
    assert ORIGINAL_SOURCES | CAMERAS <= {ref.get('path') for ref in provenance['references']}
    caste = load('docs/art/v168/caste-reference-review.json')
    caste_by_id = {row['subjectId']: row for row in caste['subjects']}
    assert caste_by_id.keys() == EXISTING_CREATURE_FLANKS
    weapon = load('docs/art/v168/m41a-reference-review.json')
    photos = {row['url']: dict(row, subjectId=subject['subjectId'])
              for subject in caste['subjects'] for row in subject['primaryPhotos']}
    photos.update({row['url']: dict(row, subjectId='arch_ship_armorer') for row in weapon['photographs']})
    assert len(photos) == 12
    attempts = {attempt['attemptId']: attempt for attempt in journal['attempts']}
    assert len(attempts) == len(journal['attempts']) == journal['summary']['toolCalls']
    order = {attempt_id: index for index, attempt_id in enumerate(attempts)}
    outcomes = Counter(attempt['outcome'] for attempt in attempts.values())
    dispositions = Counter(attempt.get('output', {}).get('disposition') for attempt in attempts.values())
    summary = journal['summary']
    assert set(outcomes) <= {'generated', 'blocked', 'technical_failure'}
    assert summary['generatedOutputs'] == outcomes['generated']
    assert summary['blockedOutputs'] == outcomes['blocked']
    assert summary['technicalFailures'] == outcomes['technical_failure']
    assert summary['newSelectedPngs'] == summary['newRuntimePngs'] == len(entries)
    assert summary['notSelectedAfterQa'] == dispositions['not_selected_after_qa']
    assert summary['pendingReviewOutputs'] == dispositions['pending_review'] == 0
    blocked = set()
    for attempt in attempts.values():
        subject = attempt['subjectId']
        assert subject in SUBJECTS and subject not in blocked
        assert attempt['targetId'] in planned and planned[attempt['targetId']]['subjectId'] == subject
        assert attempt['tool'] == 'image_gen.imagegen' and attempt['transparentBackground'] is True
        assert attempt['prompt'].strip() and sha256(attempt['prompt'].encode()).hexdigest() == attempt['promptSha256']
        refs = attempt['referencedImages']
        assert refs and all(ref['inspectedBeforeGeneration'] for ref in refs)
        continuity = False
        for ref in refs:
            if ref.get('sourceAttemptId'):
                previous = attempts[ref['sourceAttemptId']]
                assert previous['subjectId'] == subject and previous['outcome'] == 'generated'
                assert order[previous['attemptId']] < order[attempt['attemptId']]
                assert ref['sha256'] == previous['output']['sha256']
                assert ref['sourceOutputFile'] == previous['output']['originalFile']
                continuity = True
            elif ref.get('sourceUrl'):
                photo = photos[ref['sourceUrl']]
                assert photo['subjectId'] == subject and photo['sha256'] == ref['sha256']
                assert ref['isPhotographicReference'] is True and ref['cameraOnly'] is False
                assert (ROOT / ref['sourceReview']).is_file()
                # The exact manufacturer sculpt can establish an existing collector
                # identity without repeating a generated interpretation as input.
                continuity |= subject in EXISTING_CREATURE_FLANKS
            else:
                path = ref['path']
                source = next(row for row in history if row['path'] == path)
                assert ref['sourceCommit'] == BASE and digest(path) == ref['sha256'] == pins[path]
                assert ref['isPhotographicReference'] is False
                if path in CAMERAS:
                    assert ref['cameraOnly'] is True
                else:
                    assert source.get('subjectId', source['id']) in {subject, 'weapon_m41a'}
                    continuity |= source.get('subjectId', source['id']) == subject
        assert continuity, 'A call must retain this identity or its recorded earlier output'
        if attempt['outcome'] == 'generated':
            assert attempt['output']['bytes'] > 0 and attempt['output']['sha256']
            assert attempt['qa']['sourcePngBytesPreserved'] is True
            assert attempt['qa']['imageBytesEditedAfterToolReturn'] is False
        else:
            assert not attempt.get('output')
            if attempt['outcome'] == 'blocked':
                blocked.add(subject)
    receipt_check = load('docs/art/v168/source-output-verification.json')
    assert receipt_check['passed'] is True and len(receipt_check['receipts']) == len(attempts)
    for receipt in receipt_check['receipts']:
        attempt = attempts[receipt['attemptId']]
        assert receipt['requestSha256'] == attempt['requestReceiptSha256']
        assert receipt['resultSha256'] == attempt['resultReceiptSha256']
        assert receipt['orderedReferenceSha256'] == [ref['sha256'] for ref in attempt['referencedImages']]
        assert receipt['sourceOutputSha256'] == attempt.get('output', {}).get('sha256')

    screening = load('docs/art/v168/source-screening.json')
    previous_screening = load('docs/art/v167/source-screening.json')
    assert screening['sourceFiles'] == previous_screening['sourceFiles'] + [{
        'path': 'data/generation-individual-sprites-v167.json', 'sha256': digest('data/generation-individual-sprites-v167.json')}]
    assert screening['sourceFileCount'] == len(screening['sourceFiles']) == 29
    assert screening['localBlockedSubjects'] == previous_screening['localBlockedSubjects']
    assert screening['localBlockedCount'] == len(screening['localBlockedSubjects']) == 60
    assert set(screening['subjects']) == SUBJECTS and not SUBJECTS.intersection(screening['localBlockedSubjects'])
    assert all(not screening['matches'][subject] and not screening['aliasReview'][subject]['sameAsRefusedSubject'] for subject in SUBJECTS)
    for subject in SUBJECTS:
        assert not set(screening['aliasReview'][subject]['selectedEquipment']).intersection(screening['localBlockedSubjects'])
    for row in screening['sourceFiles']:
        assert digest(row['path']) == row['sha256']
    refresh = load(screening['centralRefresh'])
    prior = load(refresh['priorReceipt'])
    assert refresh['liveRefreshPerformed'] is True and refresh['readOnly'] is True and refresh['headMatchesV167'] is True
    assert refresh['commit'] == prior['commit'] and refresh['tree'] == prior['tree']
    assert prior['subjectCount'] == 15 and prior['subjectsEqualPinnedSnapshot'] is True
    assert prior['remoteContentSha256'] == prior['localSnapshotSha256'] == digest(prior['localSnapshot'])
    assert screening['newRefusalsFromScreening'] == 0

    for entry in entries:
        validate_identity(entry, old)
        subject, side = entry['subjectId'], entry['facing']
        folder = 'enemies' if entry['category'] == 'enemy' else 'characters'
        assert entry['path'] == f"assets/{folder}/individual_v168/{entry['id']}.png"
        assert entry['visualStatus'] == 'GENERATED_REVIEW_PENDING'
        assert entry['artisticallyApproved'] is False and entry['completeAnimationCycle'] is False
        assert entry['cameraElevation'] == 35 and entry['cameraElevationReference'] and entry['pose']
        assert entry['generationMethod'] == 'image_gen' and entry['limitations'] and entry['sourceUrls']
        assert len(entry['anchor']) == 2 and all(finite(value) and 0 <= value <= 1 for value in entry['anchor'])
        raw = (ROOT / entry['path']).read_bytes()
        assert sha256(raw).hexdigest() == entry['sha256'] and len(raw) == entry['bytes']
        with Image.open(ROOT / entry['path']) as image:
            assert image.mode == 'RGBA' and list(image.size) == entry['dimensions']
            alpha = image.getchannel('A')
            assert list(alpha.getextrema()) == entry['alphaExtrema'] and entry['alphaExtrema'][0] == 0 and entry['alphaExtrema'][1] >= 128
            for threshold in (32, 128):
                assert list(alpha.point(lambda value: 255 if value >= threshold else 0).getbbox()) == entry[f'alphaBounds{threshold}']
            histogram = alpha.histogram()
            assert entry['alphaCounts'] == {'zero': histogram[0], 'low1to31': sum(histogram[1:32]), 'atLeast32': sum(histogram[32:])}
            contacts = entry['groundContactPoints'] if entry['category'] == 'enemy' else entry['footContactPoints']
            assert contacts and all(len(point) == 2 and all(isinstance(value, int) for value in point) for point in contacts)
            for point in contacts:
                assert alpha.getpixel(tuple(point)) >= 32, 'Ground-contact landmark must lie on useful alpha'
            for axis, dimension in enumerate(entry['dimensions']):
                assert math.isclose(entry['anchor'][axis], sum(point[axis] for point in contacts) / len(contacts) / dimension, rel_tol=1e-12)
        width, height = entry['dimensions']
        left, top, right, bottom = entry['alphaBounds32']
        assert 0 < left < right < width and 0 < top < bottom < height
        scale = entry['displayScaleEvidence']
        reference = old[scale['referenceId']]
        if entry['category'] == 'enemy':
            assert scale['referenceId'] == subject + '__three_quarter_east'
            assert finite(entry['widthFactor']) and entry['widthFactor'] > 0
            assert math.isclose(entry['widthFactor'] * (bottom-top) / width,
                                reference['widthFactor'] * (reference['alphaBounds32'][3]-reference['alphaBounds32'][1]) / reference['dimensions'][0], rel_tol=1e-12)
            assert entry['sourceWork'] == caste_by_id[subject]['sourceWork']
            assert caste_by_id[subject]['primaryPage']['url'] in entry['sourceUrls']
        else:
            assert scale['referenceId'] == 'fr_colonial_agent__three_quarter_east'
            expected_height = reference['widthFactor'] * 10 * (reference['alphaBounds32'][3]-reference['alphaBounds32'][1]) / reference['dimensions'][0]
            assert math.isclose(scale['referenceUsefulHeightPx'], expected_height, rel_tol=1e-12)
            assert math.isclose(entry['drawWidth'] * (bottom-top) / width, expected_height, rel_tol=1e-12)
        assert scale['notCanonicalMetres'] is True and entry['anchorEvidence']
        selected = attempts[entry['selectedAttemptId']]
        assert selected['outcome'] == 'generated' and selected['targetId'] == entry['id']
        assert selected['output']['selectedPath'] == entry['path']
        assert selected['output']['disposition'] == 'selected_review_pending'
        for key in ('sha256', 'bytes', 'dimensions', 'alphaExtrema', 'alphaBounds32', 'alphaBounds128', 'alphaCounts'):
            assert selected['output'][key] == entry[key]
    for missing in expected_ids - {entry['id'] for entry in entries}:
        assert any(row['targetId'] == missing and row['outcome'] != 'generated' for row in attempts.values()), missing + ' has no terminal recorded outcome'
    assert TARGET.read_text() == compile_addendum(manifest)
    assert json.loads(RECONCILIATION.read_text()) == reconciliation(manifest)
    assert reconciliation(manifest)['totalPngCount'] == 816 + len(entries)
    exports = {path.relative_to(ROOT).as_posix() for folder in ('characters', 'enemies')
               for path in (ROOT / f'assets/{folder}/individual_v168').glob('*.png')}
    assert exports == {entry['path'] for entry in entries}
    print(f'V168: {len(entries)} unchanged PNGs; {len(attempts)} recorded calls; {len(pins)} historical files unchanged; source continuity, actual equipment and measured flank geometry verified.')


if __name__ == '__main__':
    validate()
