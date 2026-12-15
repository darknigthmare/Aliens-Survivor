#!/usr/bin/env python3
"""Verify delivered character PNGs, source continuity and authored flank coverage."""
from collections import Counter
from hashlib import sha256
import json
import math
from PIL import Image
from build_individual_sprite_registry_v167 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, HISTORICAL_MANIFESTS,
    historical_entries, compile_addendum, reconciliation)

BASE = 'ba055312c23150ede1ed27e1684b66adecb3b63f'
SUBJECTS = {
    'pnj_personnel_compagnie': 'npc',
    'pnj_armurier_comptoir': 'npc',
}
SOURCE_PATHS = {f'assets/characters/individual_v145/{subject}.png' for subject in SUBJECTS}
SOURCE_REGISTRIES = {
    'pnj_personnel_compagnie': 'data/content-lot3.v142.json',
    'pnj_armurier_comptoir': 'data/content-lot4.v143.json',
}
CAMERA = 'assets/characters/individual_v162/pnj_medecin_colonie__three_quarter_east.png'
WEST_CAMERA = 'assets/characters/individual_v162/pnj_medecin_colonie__three_quarter_west.png'
PROVENANCE = {
    'data/content-lot3.v142.json',
    'data/content-lot4.v143.json', 'docs/art/V145_FACTION_NPC_PROMPTS.md',
    'data/art-runtime-reconciliation.v166.json', 'docs/art/v166/runtime-audit-current.json',
}


def finite_positive(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value > 0


def validate():
    manifest = json.loads(MANIFEST.read_text())
    journal = json.loads((ROOT / manifest['generationJournal']).read_text())
    assert manifest['version'] == journal['version'] == 167
    assert manifest['batchState'] == journal['batchState'] == 'complete'
    assert manifest['baseCommit'] == journal['baseCommit'] == BASE
    assert manifest['baseTree'] == '9a2ab42b42b345efe224e92543df0fb66b3b6a5b'
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    old = historical_entries()
    assert len(old) == 247 and len({entry['path'] for entry in old}) == 234
    pins = manifest['historicalSha256']
    required = (set(HISTORICAL_MANIFESTS) | SOURCE_PATHS | PROVENANCE | {CAMERA, WEST_CAMERA}
                | {f'prototype/individual-sprite-registry-v{v}.mjs' for v in range(145, 167)})
    assert required.issubset(pins), sorted(required - pins.keys())
    assert json.loads((ROOT / 'data/individual-sprites-v166.json').read_text())['historicalSha256'].items() <= pins.items()
    for path, expected in pins.items():
        if path.startswith('prototype/'):
            assert path in {f'prototype/individual-sprite-registry-v{v}.mjs' for v in range(145, 167)}, 'Do not freeze mutable renderers as historical art'
        assert sha256((ROOT / path).read_bytes()).hexdigest() == expected, path
    planned = manifest['plannedExports']
    assert {row['subjectId'] for row in planned} == SUBJECTS.keys()
    planned_ids = {f'{subject}__three_quarter_{side}' for subject in SUBJECTS for side in ('east', 'west')}
    assert len(planned) == len(planned_ids) and {row['id'] for row in planned} == planned_ids
    assert all(row['id'].startswith(row['subjectId'] + '__three_quarter_')
               and row['projection'] == 'three-quarter' for row in planned)
    entries = manifest['entries']
    assert 0 < len(entries) <= len(planned_ids)
    assert len({entry['id'] for entry in entries}) == len(entries)
    assert len({entry['sha256'] for entry in entries}) == len(entries), 'Authored flanks must not silently share the same PNG'
    assert {entry['subjectId'] for entry in entries} <= SUBJECTS.keys()
    assert not {entry['id'] for entry in entries} & {entry['id'] for entry in old}
    assert manifest.get('supersededDefaultViews', []) == manifest.get('aliasReuses', []) == []
    assert (ROOT / manifest['artReview']).is_file()
    provenance = json.loads((ROOT / journal['references']).read_text())
    assert provenance['protectedReferenceImagesPublished'] is False
    assert SOURCE_PATHS | {CAMERA, WEST_CAMERA} <= {ref.get('path') for ref in provenance['references']}

    attempts = {attempt['attemptId']: attempt for attempt in journal['attempts']}
    assert len(attempts) == len(journal['attempts']) == journal['summary']['toolCalls']
    outcomes = Counter(attempt['outcome'] for attempt in attempts.values())
    assert set(outcomes) <= {'generated', 'blocked', 'technical_failure'}
    summary = journal['summary']
    assert summary['generatedOutputs'] == outcomes['generated']
    assert summary['blockedOutputs'] == outcomes['blocked']
    assert summary['technicalFailures'] == outcomes['technical_failure']
    assert summary['newSelectedPngs'] == summary['newRuntimePngs'] == len(entries)
    assert summary['notSelectedAfterQa'] == outcomes['generated'] - len(entries)
    blocked_subjects = set()
    attempt_order = {key: position for position, key in enumerate(attempts)}
    new_paths = {entry['path']: entry for entry in entries}
    for attempt in attempts.values():
        subject = attempt['subjectId']
        assert subject in SUBJECTS and subject not in blocked_subjects
        assert attempt['targetId'] in planned_ids and attempt['targetId'].startswith(subject + '__three_quarter_')
        assert attempt['tool'] == 'image_gen.imagegen' and attempt['transparentBackground'] is True
        assert attempt['prompt'].strip()
        assert sha256(attempt['prompt'].encode()).hexdigest() == attempt['promptSha256']
        assert attempt['referencedImages'] and all(ref['inspectedBeforeGeneration'] for ref in attempt['referencedImages'])
        subject_sources = {f'assets/characters/individual_v145/{subject}.png',
                           f'assets/characters/individual_v167/{subject}__three_quarter_east.png'}
        continues_subject = False
        for ref in attempt['referencedImages']:
            if ref.get('sourceAttemptId'):
                previous_attempt = attempts[ref['sourceAttemptId']]
                assert previous_attempt['outcome'] == 'generated' and previous_attempt['subjectId'] == subject
                assert attempt_order[ref['sourceAttemptId']] < attempt_order[attempt['attemptId']]
                assert ref['sha256'] == previous_attempt['output']['sha256']
                if ref.get('sourceOutputFile'):
                    assert ref['sourceOutputFile'] == previous_attempt['output']['originalFile']
                continues_subject = True
            else:
                assert ref['path'] in subject_sources | {CAMERA, WEST_CAMERA}
                assert ref['sha256'] == sha256((ROOT / ref['path']).read_bytes()).hexdigest()
                if ref['path'] in pins:
                    assert ref['sha256'] == pins[ref['path']] and ref['sourceCommit'] == BASE
                else:
                    referenced_entry = new_paths[ref['path']]
                    assert attempt_order[referenced_entry['selectedAttemptId']] < attempt_order[attempt['attemptId']]
                continues_subject |= ref['path'] in subject_sources
            assert ref['sourceWork'] == 'ORI'
            if ref.get('path') in {CAMERA, WEST_CAMERA}:
                assert ref['cameraOnly'] is True and ref['role']
            assert ref['isPhotographicReference'] is False
        assert continues_subject, 'Each call must retain this original subject or its recorded earlier output'
        if attempt['outcome'] == 'generated':
            assert attempt['output']['sha256'] and attempt['output']['bytes'] > 0
        elif attempt['outcome'] == 'blocked':
            assert not attempt.get('output')
            blocked_subjects.add(subject)
    screening = json.loads((ROOT / 'docs/art/v167/source-screening.json').read_text())
    previous_screening = json.loads((ROOT / 'docs/art/v166/source-screening.json').read_text())
    expected_sources = previous_screening['sourceFiles'] + [{
        'path': 'data/generation-individual-sprites-v166.json',
        'sha256': sha256((ROOT / 'data/generation-individual-sprites-v166.json').read_bytes()).hexdigest()}]
    assert screening['sourceFiles'] == expected_sources
    assert screening['sourceFileCount'] == len(expected_sources) == 28
    assert screening['localBlockedSubjects'] == previous_screening['localBlockedSubjects']
    assert screening['localBlockedCount'] == len(screening['localBlockedSubjects']) == 60
    assert set(screening['subjects']) == set(SUBJECTS)
    assert not set(SUBJECTS).intersection(screening['localBlockedSubjects'])
    assert all(not screening['matches'][subject] for subject in SUBJECTS)
    for row in screening['sourceFiles']:
        assert sha256((ROOT / row['path']).read_bytes()).hexdigest() == row['sha256']
    refresh = json.loads((ROOT / screening['centralRefresh']).read_text())
    assert refresh['liveRefreshPerformed'] is True and refresh['readOnly'] is True
    assert refresh['localSnapshotModified'] is False and refresh['bytesEqualPinnedSnapshot'] is True
    assert refresh['subjectCount'] == 15 and refresh['subjectsEqualPinnedSnapshot'] is True
    assert refresh['remoteContentSha256'] == refresh['localSnapshotSha256'] == sha256((ROOT / refresh['localSnapshot']).read_bytes()).hexdigest()
    assert screening['newRefusalsFromScreening'] == 0

    for entry in entries:
        subject = entry['subjectId']
        assert subject in SUBJECTS and entry['category'] == SUBJECTS[subject]
        side = entry['facing']
        assert side in ('east', 'west') and entry['id'] == subject + '__three_quarter_' + side
        assert entry['path'] == f"assets/characters/individual_v167/{entry['id']}.png"
        assert not entry.get('reuseOf') and not entry.get('displayOnly')
        assert entry['sourceWork'] == 'ORI' and entry['sourceUrls']
        source_url = f'https://github.com/darknigthmare/Aliens-Survivor/blob/{BASE}/'
        assert set(entry['sourceUrls']) == {source_url + f'assets/characters/individual_v145/{subject}.png', source_url + SOURCE_REGISTRIES[subject]}
        assert entry['projection'] == 'three-quarter'
        assert entry['mirrorSafe'] is False and entry['directionCoverage'] == [side + '_authored']
        assert entry['visualStatus'] == 'GENERATED_REVIEW_PENDING'
        assert entry['artisticallyApproved'] is False and entry['completeAnimationCycle'] is False
        assert entry['cameraElevation'] == 35 and entry['cameraElevationReference'] and entry['pose']
        assert entry['limitations'] and entry['generationMethod'] == 'image_gen'
        if side == 'west':
            assert entry['projectionDefault'] is False and entry['runtimeUse'] == 'authored_character_direction'
        else:
            assert entry.get('projectionDefault') is not False and entry['runtimeUse'] == 'original_character_view'
        assert len(entry['anchor']) == 2 and all(isinstance(x, (int, float)) and math.isfinite(x) and 0 <= x <= 1 for x in entry['anchor'])
        assert finite_positive(entry['drawWidth'])
        assert 'widthFactor' not in entry
        raw = (ROOT / entry['path']).read_bytes()
        assert sha256(raw).hexdigest() == entry['sha256'] and len(raw) == entry['bytes']
        with Image.open(ROOT / entry['path']) as image:
            assert image.mode == 'RGBA' and list(image.size) == entry['dimensions']
            alpha = image.getchannel('A')
            assert list(alpha.getextrema()) == entry['alphaExtrema'] == [0, 255]
            assert list(alpha.point(lambda value: 255 if value >= 32 else 0).getbbox()) == entry['alphaBounds32']
            histogram = alpha.histogram()
            assert entry['alphaCounts'] == {'zero': histogram[0], 'low1to31': sum(histogram[1:32]), 'atLeast32': sum(histogram[32:])}
            feet = entry['footContactPoints']
            assert len(feet) == 2 and all(len(point) == 2 for point in feet)
            for point in feet:
                assert all(isinstance(value, int) for value in point)
                assert alpha.getpixel(tuple(point)) >= 32, 'A declared sole contact must lie on useful alpha'
            for axis, dimension in enumerate(entry['dimensions']):
                midpoint = sum(point[axis] for point in feet) / 2 / dimension
                assert math.isclose(entry['anchor'][axis], midpoint, rel_tol=1e-12)
        width, height = entry['dimensions']
        left, top, right, bottom = entry['alphaBounds32']
        assert 0 < left < right < width and 0 < top < bottom < height
        scale = entry['displayScaleEvidence']
        assert scale['referenceId'] == 'fr_colonial_agent__three_quarter_east'
        reference = next(row for row in json.loads((ROOT / 'data/individual-sprites-v160.json').read_text())['entries'] if row['id'] == scale['referenceId'])
        expected_height = reference['widthFactor'] * 10 * (reference['alphaBounds32'][3] - reference['alphaBounds32'][1]) / reference['dimensions'][0]
        assert math.isclose(scale['referenceUsefulHeightPx'], expected_height, rel_tol=1e-12)
        assert scale['notCanonicalMetres'] is True and entry['anchorEvidence']
        assert math.isclose(entry['drawWidth'] * (bottom - top) / width,
                            scale['referenceUsefulHeightPx'], rel_tol=1e-12)
        selected = attempts[entry['selectedAttemptId']]
        assert selected['outcome'] == 'generated' and selected['subjectId'] == subject
        assert selected['targetId'] == entry['id']
        assert selected['output']['selectedPath'] == entry['path']
        for key in ('sha256', 'bytes', 'dimensions', 'alphaExtrema', 'alphaBounds32', 'alphaCounts'):
            assert selected['output'][key] == entry[key]
        assert selected['output']['disposition'] == 'selected_review_pending'
        assert selected['qa']['sourcePngBytesPreserved'] is True

    delivered = {entry['id'] for entry in entries}
    for missing in planned_ids - delivered:
        assert any(row['targetId'] == missing and (row['outcome'] != 'generated'
                   or row['output']['disposition'] != 'selected_review_pending') for row in attempts.values()), missing + ' missing without a recorded outcome'
    assert TARGET.read_text() == compile_addendum(manifest)
    assert json.loads(RECONCILIATION.read_text()) == reconciliation(manifest)
    assert reconciliation(manifest)['totalPngCount'] == 812 + len(entries)
    assert {path.relative_to(ROOT).as_posix() for path in (ROOT / 'assets/characters/individual_v167').glob('*.png')} == {entry['path'] for entry in entries}
    print(f'V167: {len(entries)} unchanged generated PNGs, {len(attempts)} recorded calls, original-source continuity and authored flank geometry verified; {len(pins)} historical files unchanged.')


if __name__ == '__main__':
    validate()
