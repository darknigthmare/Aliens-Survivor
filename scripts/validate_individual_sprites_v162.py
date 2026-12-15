#!/usr/bin/env python3
"""Verify delivered character PNGs, source continuity and authored flank coverage."""
from collections import Counter
from hashlib import sha256
import json
import math
from PIL import Image
from build_individual_sprite_registry_v162 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, HISTORICAL_MANIFESTS,
    historical_entries, compile_addendum, reconciliation)

BASE = '737d9081276a389dc6bc49d575c38b01e3e4c529'
SUBJECTS = {
    'fr_wy_combat_synth': 'enemy',
    'pnj_technicien_poste': 'npc',
    'pnj_medecin_colonie': 'npc',
}
SOURCE_PATHS = {f'assets/characters/individual_v145/{subject}.png' for subject in SUBJECTS}
SOURCE_REGISTRIES = {
    'fr_wy_combat_synth': 'data/franchise-roster.v125.json',
    'pnj_technicien_poste': 'data/content-lot4.v143.json',
    'pnj_medecin_colonie': 'data/content-lot3.v142.json',
}
CAMERA = 'assets/enemies/individual_v160/fr_colonial_agent__three_quarter_east.png'
WEST_CAMERA = 'assets/enemies/individual_v159/fr_f97_auriga_soldier__three_quarter_west.png'
PROVENANCE = {
    'data/franchise-roster.v125.json', 'data/content-lot3.v142.json',
    'data/content-lot4.v143.json', 'docs/art/V145_FACTION_NPC_PROMPTS.md',
    'data/art-runtime-reconciliation.v161.json', 'docs/art/v161/runtime-audit-current.json',
}


def finite_positive(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value > 0


def validate():
    manifest = json.loads(MANIFEST.read_text())
    journal = json.loads((ROOT / manifest['generationJournal']).read_text())
    assert manifest['version'] == journal['version'] == 162
    assert manifest['baseCommit'] == journal['baseCommit'] == BASE
    assert manifest['baseTree'] == '886cff3bba0c7688b2ab575f081119478bde231f'
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    old = historical_entries()
    assert len(old) == 217 and len({entry['path'] for entry in old}) == 204
    pins = manifest['historicalSha256']
    required = (set(HISTORICAL_MANIFESTS) | SOURCE_PATHS | PROVENANCE | {CAMERA, WEST_CAMERA}
                | {f'prototype/individual-sprite-registry-v{v}.mjs' for v in range(145, 162)})
    assert required.issubset(pins), sorted(required - pins.keys())
    for path, expected in pins.items():
        assert sha256((ROOT / path).read_bytes()).hexdigest() == expected, path
    planned = manifest['plannedExports']
    assert {row['subjectId'] for row in planned} == SUBJECTS.keys()
    planned_ids = {f'{subject}__three_quarter_{side}' for subject in SUBJECTS for side in ('east', 'west')}
    assert len(planned) == len(planned_ids) and {row['id'] for row in planned} == planned_ids
    assert all(row['id'].startswith(row['subjectId'] + '__three_quarter_')
               and row['projection'] == 'three-quarter' for row in planned)
    entries = manifest['entries']
    assert len(SUBJECTS) <= len(entries) <= len(planned_ids)
    assert len({entry['id'] for entry in entries}) == len(entries)
    assert len({entry['sha256'] for entry in entries}) == len(entries), 'Authored flanks must not silently share the same PNG'
    assert {entry['subjectId'] for entry in entries if entry['facing'] == 'east'} == SUBJECTS.keys()
    assert not {entry['id'] for entry in entries} & {entry['id'] for entry in old}
    assert manifest.get('supersededDefaultViews', []) == manifest.get('aliasReuses', []) == []
    assert (ROOT / manifest['artReview']).is_file()
    assert SOURCE_PATHS | {CAMERA, WEST_CAMERA} <= {ref.get('path') for ref in journal['referenceCatalog']}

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
        assert attempt['referencedImages'] and all(ref['inspectedBeforeGeneration'] for ref in attempt['referencedImages'])
        subject_sources = {f'assets/characters/individual_v145/{subject}.png',
                           f'assets/characters/individual_v162/{subject}__three_quarter_east.png'}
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
            if ref.get('path') == WEST_CAMERA:
                assert ref['sourceWork'] == 'F97' and ref['cameraOnly'] is True
                assert ref['role'], 'The historical F97 image supplies a camera template, not this subject identity'
            else:
                assert ref['sourceWork'] == 'ORI'
            assert ref['isPhotographicReference'] is False
        assert continues_subject, 'Each call must retain this original subject or its recorded earlier output'
        if attempt['outcome'] == 'generated':
            assert attempt['output']['sha256'] and attempt['output']['bytes'] > 0
        elif attempt['outcome'] == 'blocked':
            assert not attempt.get('output')
            blocked_subjects.add(subject)
    if journal.get('refusalScreening'):
        assert (ROOT / journal['refusalScreening']).is_file()

    for entry in entries:
        subject = entry['subjectId']
        assert subject in SUBJECTS and entry['category'] == SUBJECTS[subject]
        side = entry['facing']
        assert side in ('east', 'west') and entry['id'] == subject + '__three_quarter_' + side
        assert entry['path'] == f"assets/characters/individual_v162/{entry['id']}.png"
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
        if entry['category'] == 'enemy':
            assert finite_positive(entry['widthFactor'])
            assert math.isclose(entry['drawWidth'], 11 * entry['widthFactor'], rel_tol=1e-12)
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
        assert scale['notCanonicalMetres'] is True and entry['anchorEvidence']
        assert math.isclose(entry['drawWidth'] * (bottom - top) / width,
                            scale['referenceUsefulHeightPx'], rel_tol=1e-12)
        if entry['category'] == 'enemy':
            assert scale['simulationRadius'] == 11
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
    assert reconciliation(manifest)['totalPngCount'] == 782 + len(entries)
    assert {path.relative_to(ROOT).as_posix() for path in (ROOT / 'assets/characters/individual_v162').glob('*.png')} == {entry['path'] for entry in entries}
    print(f'V162: {len(entries)} unchanged generated PNGs, {len(attempts)} recorded calls, original-source continuity and authored flank geometry verified; {len(pins)} historical files unchanged.')


if __name__ == '__main__':
    validate()
