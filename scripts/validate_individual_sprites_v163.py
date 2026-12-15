#!/usr/bin/env python3
"""Validate delivered south wall faces, their source lineage and ground geometry."""
from collections import Counter
from hashlib import sha256
import json
import math
from PIL import Image, ImageDraw
from build_individual_sprite_registry_v163 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, HISTORICAL_MANIFESTS,
    historical_entries, compile_addendum, reconciliation)

BASE = '87998f5f96b0b1ed9849f9bbd7855f77a2f130ed'
TREE = '4946bc7fa96f5da313e86eeb5118765be2fc2b73'
SUBJECTS = {'prop_engineer_pillar', 'prop_engineer_niche', 'prop_derelict_wall'}
SCREENING = 'docs/art/v163/source-screening.json'
PINS = 'docs/art/v163/historical-pins.json'


def finite_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def validate_recess(entry, alpha):
    """The inspected clear recess is artwork only; collision remains a full wall."""
    probe = entry['recessAlphaProbePx']
    assert len(probe) == 4 and all(isinstance(value, int) for value in probe)
    left, top, right, bottom = probe
    bounds = entry['alphaBounds32']
    assert bounds[0] < left < right < bounds[2] and bounds[1] < top < bottom < bounds[3]
    assert right - left >= 4 and bottom - top >= 4
    assert alpha.crop(probe).getextrema()[1] < 32, 'An opaque black fill is not a transparent niche recess'
    clear = alpha.point(lambda value: 255 if value < 32 else 0)
    ImageDraw.floodfill(clear, ((left + right) // 2, (top + bottom) // 2), 128)
    assert clear.crop((0, clear.height - 1, clear.width, clear.height)).histogram()[128] > 0, 'The inspected recess must remain connected to outside transparency'


def validate():
    manifest = json.loads(MANIFEST.read_text())
    journal = json.loads((ROOT / manifest['generationJournal']).read_text())
    screening = json.loads((ROOT / SCREENING).read_text())
    pinned = json.loads((ROOT / PINS).read_text())
    references = json.loads((ROOT / 'docs/art/v163/reference-provenance.json').read_text())
    photographs = {row['referenceId']: row for row in references['primaryPhotoReferences']}
    independent = json.loads((ROOT / 'docs/art/v163/independent-art-review.json').read_text())
    reviewed = {row['id']: row for row in independent['entries']}
    assert manifest['version'] == journal['version'] == 163
    assert manifest['baseCommit'] == journal['baseCommit'] == screening['baseCommit'] == pinned['baseCommit'] == BASE
    assert manifest['baseTree'] == pinned['baseTree'] == TREE
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    history = historical_entries()
    old = {entry['id']: entry for entry in history}
    assert len(old) == 222 and len({entry['path'] for entry in history}) == 209
    pins = manifest['historicalSha256']
    assert pinned['historicalSha256'].items() <= pins.items()
    for path, digest in pins.items():
        assert sha256((ROOT / path).read_bytes()).hexdigest() == digest, path
    assert not SUBJECTS.intersection(screening['localBlockedSubjects'])
    for source in screening['sourceFiles']:
        assert sha256((ROOT / source['path']).read_bytes()).hexdigest() == source['sha256']
    expected_ids = {subject + '__three_quarter_south' for subject in SUBJECTS}
    planned = manifest['plannedExports']
    assert len(planned) == len(expected_ids) and {row['id'] for row in planned} == expected_ids
    assert all(row['id'] == row['subjectId'] + '__three_quarter_south' and row['projection'] == 'three-quarter' for row in planned)
    entries = manifest['entries']
    assert 0 < len(entries) <= len(expected_ids)
    assert len({entry['id'] for entry in entries}) == len({entry['path'] for entry in entries}) == len({entry['sha256'] for entry in entries}) == len(entries)
    assert manifest.get('supersededDefaultViews', []) == manifest.get('aliasReuses', []) == []
    assert (ROOT / manifest['artReview']).is_file()

    attempts = {attempt['attemptId']: attempt for attempt in journal['attempts']}
    order = {identity: index for index, identity in enumerate(attempts)}
    summary = journal['summary']
    assert len(attempts) == len(journal['attempts']) == summary['toolCalls']
    outcomes = Counter(attempt['outcome'] for attempt in attempts.values())
    assert set(outcomes) <= {'generated', 'blocked', 'technical_failure'}
    assert summary['generatedOutputs'] == outcomes['generated']
    assert summary['blockedOutputs'] == outcomes['blocked']
    assert summary['technicalFailures'] == outcomes['technical_failure']
    assert summary['newSelectedPngs'] == summary['newRuntimePngs'] == len(entries)
    assert summary['notSelectedAfterQa'] == outcomes['generated'] - len(entries)
    blocked = set()
    for attempt in attempts.values():
        subject = attempt['subjectId']
        assert subject in SUBJECTS and subject not in blocked
        assert attempt['targetId'] == subject + '__three_quarter_south'
        assert attempt['tool'] == 'image_gen.imagegen' and attempt['transparentBackground'] is True
        assert attempt['prompt'].strip() and attempt['referencedImages']
        original_referenced = False
        for ref in attempt['referencedImages']:
            assert ref['inspectedBeforeGeneration'] is True and ref['sha256']
            if ref.get('sourceAttemptId'):
                previous = attempts[ref['sourceAttemptId']]
                assert previous['outcome'] == 'generated' and previous['subjectId'] == subject
                assert order[ref['sourceAttemptId']] < order[attempt['attemptId']]
                assert ref['sha256'] == previous['output']['sha256']
                if ref.get('sourceOutputFile'):
                    assert ref['sourceOutputFile'] == previous['output']['originalFile']
                original_referenced = True
            elif ref.get('path'):
                assert ref['path'] in pins and ref['sha256'] == pins[ref['path']]
                assert ref['sourceCommit'] == BASE
                original_referenced |= ref['path'] == old[subject]['path']
            else:
                assert ref['url'].startswith('https://') and ref['sourcePage'].startswith('https://')
                assert ref['isPhotographicReference'] is True and ref['imagePublishedInRepository'] is False
                source = photographs[ref['referenceId']]
                for field in ('url', 'sourcePage', 'sha256', 'bytes', 'sourceWork'):
                    assert ref[field] == source[field], (attempt['attemptId'], field)
        assert original_referenced, 'Preserve the existing module, not only a photographic vocabulary reference'
        if attempt['outcome'] == 'generated':
            assert attempt['output']['bytes'] > 0 and attempt['output']['sha256']
        elif attempt['outcome'] == 'blocked':
            assert not attempt.get('output')
            blocked.add(subject)

    for entry in entries:
        subject = entry['subjectId']
        assert subject in SUBJECTS and entry['id'] == subject + '__three_quarter_south'
        assert entry['path'] == f"assets/props/individual_v163/{entry['id']}.png"
        assert entry['category'] == old[subject]['category'] == 'prop'
        assert entry['sourceWork'] == old[subject]['sourceWork'] and entry['sourceUrls']
        assert f'https://github.com/darknigthmare/Aliens-Survivor/blob/{BASE}/{old[subject]["path"]}' in entry['sourceUrls']
        assert entry['projection'] == 'three-quarter' and entry['facing'] == 'south'
        assert entry['projectionDefault'] is False and entry['runtimeUse'] == 'authored_architecture_face'
        assert entry['mirrorSafe'] is False and entry['directionCoverage'] == ['south_authored'] and entry['wallEdges'] == [4]
        assert not entry.get('reuseOf') and not entry.get('displayOnly')
        assert entry['visualStatus'] == 'GENERATED_REVIEW_PENDING'
        assert entry['artisticallyApproved'] is False and entry['completeAnimationCycle'] is False
        assert entry['generationMethod'] == 'image_gen' and entry['pose'] and entry['limitations']
        assert finite_number(entry['cameraElevation']) and entry['cameraElevationReference']
        span = entry['groundSpanUV']
        assert len(span) == 2 and all(len(point) == 2 and all(finite_number(value) and 0 <= value <= 1 for value in point) for point in span)
        assert span[0][0] < span[1][0] and abs(span[0][1] - span[1][1]) <= .01
        assert len(entry['anchor']) == 2
        for axis in (0, 1):
            assert finite_number(entry['anchor'][axis]) and math.isclose(entry['anchor'][axis], (span[0][axis] + span[1][axis]) / 2, abs_tol=1e-10)
        assert finite_number(entry['drawWidth']) and math.isclose(entry['drawWidth'] * (span[1][0] - span[0][0]), 32, abs_tol=1e-8)
        raw = (ROOT / entry['path']).read_bytes()
        assert len(raw) == entry['bytes'] and sha256(raw).hexdigest() == entry['sha256']
        review = reviewed[entry['id']]
        assert review['decision'] == 'accepted_as_documented_adaptation'
        for field in ('sha256', 'bytes', 'dimensions', 'alphaExtrema', 'alphaBounds32',
                      'alphaCounts', 'anchor', 'groundSpanUV', 'drawWidth'):
            assert review[field] == entry[field], (entry['id'], field)
        with Image.open(ROOT / entry['path']) as image:
            assert image.mode == 'RGBA' and list(image.size) == entry['dimensions']
            alpha = image.getchannel('A')
            assert list(alpha.getextrema()) == entry['alphaExtrema']
            assert entry['alphaExtrema'][0] == 0 and entry['alphaExtrema'][1] >= 254
            assert list(alpha.point(lambda value: 255 if value >= 32 else 0).getbbox()) == entry['alphaBounds32']
            histogram = alpha.histogram()
            assert entry['alphaCounts'] == {'zero': histogram[0], 'low1to31': sum(histogram[1:32]), 'atLeast32': sum(histogram[32:])}
            if subject == 'prop_engineer_niche':
                validate_recess(entry, alpha)
        width, height = entry['dimensions']
        left, top, right, bottom = entry['alphaBounds32']
        assert 0 < left < right < width and 0 < top < bottom < height
        selected = attempts[entry['selectedAttemptId']]
        assert selected['outcome'] == 'generated' and selected['targetId'] == entry['id']
        assert selected['output']['selectedPath'] == entry['path'] and selected['output']['disposition'] == 'selected_review_pending'
        for key in ('sha256', 'bytes', 'dimensions', 'alphaExtrema', 'alphaBounds32', 'alphaCounts'):
            assert selected['output'][key] == entry[key]
        assert selected['qa']['sourcePngBytesPreserved'] is True
    delivered = {entry['id'] for entry in entries}
    for missing in expected_ids - delivered:
        assert any(row['targetId'] == missing and (row['outcome'] != 'generated' or row['output']['disposition'] != 'selected_review_pending') for row in attempts.values()), missing
    assert TARGET.read_text() == compile_addendum(manifest)
    assert json.loads(RECONCILIATION.read_text()) == reconciliation(manifest)
    assert reconciliation(manifest)['totalPngCount'] == 787 + len(entries)
    assert {path.relative_to(ROOT).as_posix() for path in (ROOT / 'assets/props/individual_v163').glob('*.png')} == {entry['path'] for entry in entries}
    print(f'V163: {len(entries)} preserved PNG exports, {len(attempts)} recorded calls, south-face geometry and niche alpha verified; {len(pins)} historical files unchanged.')


if __name__ == '__main__':
    validate()
