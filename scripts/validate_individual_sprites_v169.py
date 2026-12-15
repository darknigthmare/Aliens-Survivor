#!/usr/bin/env python3
"""Validate V169 source hashes, authored loadouts, placement and additive history.

The default mode verifies repository bytes and the recorded source comparison.
--local-sources also reopens the original tool outputs and reference files from
this session; those temporary or copyrighted inputs are not bundled for CI.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
import math
from pathlib import Path
from PIL import Image
from build_individual_sprite_registry_v169 import (
    ROOT, MANIFEST, TARGET, RECONCILIATION, PREVIOUS, HISTORICAL_MANIFESTS,
    CHARACTERS, CREATURE, SUBJECTS, EXPECTED_IDS, finite, historical_entries,
    validate_identity, compile_addendum, reconciliation)

BASE = '1e7af1d78674fe41b3b3af18d73e1fb4721b2d95'
TREE = 'd8d287b19663dd13b0319fe533c6695169d6c52b'
METRICS = ('sha256', 'bytes', 'dimensions', 'alphaExtrema', 'alphaBounds32',
           'alphaBounds128', 'alphaCounts')


def load(path):
    return json.loads((ROOT / path).read_text())


def digest(path):
    return sha256(Path(path).read_bytes()).hexdigest()


def validate(local_sources=False):
    manifest = json.loads(MANIFEST.read_text())
    journal = load(manifest['generationJournal'])
    assert manifest['version'] == journal['version'] == 169
    assert manifest['batchState'] == journal['batchState'] == 'complete'
    assert manifest['baseCommit'] == journal['baseCommit'] == BASE
    assert manifest['baseTree'] == journal['baseTree'] == TREE
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    history = historical_entries()
    old = {entry['id']: entry for entry in history}
    assert len(history) == len(old) == 259
    assert len({entry['path'] for entry in history}) == 246
    pins = manifest['historicalSha256']
    required = (set(HISTORICAL_MANIFESTS) | {entry['path'] for entry in history} |
                {f'prototype/individual-sprite-registry-v{v}.mjs' for v in range(145, 169)} |
                {PREVIOUS.relative_to(ROOT).as_posix()})
    assert required <= pins.keys(), required - pins.keys()
    assert load('data/individual-sprites-v168.json')['historicalSha256'].items() <= pins.items()
    for path, expected in pins.items():
        assert not Path(path).is_absolute() and '..' not in Path(path).parts
        assert path != 'prototype/individual-sprite-registry-current.mjs'
        assert digest(ROOT / path) == expected, 'Changed historical file: ' + path

    entries = manifest['entries']
    assert len(entries) == len({entry['id'] for entry in entries}) == len(EXPECTED_IDS) == 7
    assert {entry['id'] for entry in entries} == EXPECTED_IDS
    assert len({entry['path'] for entry in entries}) == len({entry['sha256'] for entry in entries}) == 7
    planned = {row['id']: row for row in manifest['plannedExports']}
    assert len(planned) == len(manifest['plannedExports']) == 7 and planned.keys() == EXPECTED_IDS
    assert manifest['aliasReuses'] == manifest['supersededDefaultViews'] == []

    provenance = load(journal['references'])
    assert provenance['protectedReferenceImagesPublished'] is False
    photos = {ref['sourceUrl']: ref for ref in provenance['imageReferences'] if ref['kind'] == 'external'}
    attempts = {attempt['attemptId']: attempt for attempt in journal['attempts']}
    assert len(attempts) == len(journal['attempts'])
    order = {identity: i for i, identity in enumerate(attempts)}
    outcomes = Counter(attempt['outcome'] for attempt in attempts.values())
    dispositions = Counter(attempt.get('output', {}).get('disposition') for attempt in attempts.values())
    assert set(outcomes) <= {'generated', 'blocked', 'technical_failure'}
    expected_summary = {
        'toolCalls': len(attempts), 'generatedOutputs': outcomes['generated'],
        'blockedOutputs': outcomes['blocked'], 'technicalFailures': outcomes['technical_failure'],
        'newSelectedPngs': len(entries), 'newRuntimePngs': len(entries),
        'notSelectedAfterQa': dispositions['not_selected_after_qa'],
        'pendingReviewOutputs': dispositions['pending_review'],
    }
    assert journal['summary'] == expected_summary and expected_summary['pendingReviewOutputs'] == 0
    assert dispositions['selected_review_pending'] == len(entries)
    verification = load(journal['sourceOutputVerification'])
    assert verification['passed'] is True
    checks = {row['attemptId']: row for row in verification['attempts']}
    assert checks.keys() == attempts.keys()
    blocked = set()
    for attempt in attempts.values():
        identity, subject = attempt['attemptId'], attempt['subjectId']
        assert subject in SUBJECTS and subject not in blocked
        assert attempt['targetId'] in planned and planned[attempt['targetId']]['subjectId'] == subject
        assert attempt['tool'] == 'image_gen.imagegen' and attempt['mode'] == 'built_in'
        assert attempt['transparentBackground'] is True
        prompt = attempt['prompt']
        assert prompt.strip() and sha256(prompt.encode()).hexdigest() == attempt['promptSha256']
        refs = attempt['referencedImages']
        assert refs and [ref['index'] for ref in refs] == list(range(1, len(refs) + 1))
        request = attempt['requestArguments']
        assert request['prompt'] == prompt and request['transparent_background'] is True
        assert request['referenced_image_paths'] == [ref['originalPath'] for ref in refs]
        if local_sources:
            for kind in ('request', 'result'):
                receipt = attempt.get(kind + 'Receipt')
                if receipt:
                    assert digest(receipt['originalLocalPath']) == receipt['sha256']
                    contents = json.loads(Path(receipt['originalLocalPath']).read_text())
                    assert contents == (request if kind == 'request' else attempt['resultMetadata'])
        assert checks[identity]['orderedReferenceSha256'] == [ref['sha256'] for ref in refs]
        continuity = False
        for ref in refs:
            assert ref['inspectedBeforeGeneration'] is True and ref['role'].strip()
            assert len(ref['sha256']) == 64
            if ref['kind'] == 'repository':
                assert digest(ROOT / ref['path']) == ref['sha256'] == pins[ref['path']]
                continuity |= any(row['path'] == ref['path'] and row.get('subjectId', row['id']) == subject
                                  for row in history)
            elif ref['kind'] == 'generated':
                previous = attempts[ref['sourceAttemptId']]
                assert previous['subjectId'] == subject and previous['outcome'] == 'generated'
                assert order[previous['attemptId']] < order[identity]
                assert previous['output']['sha256'] == ref['sha256']
                assert previous['output']['originalFile'] == Path(ref['originalPath']).name
                continuity = True
            else:
                assert ref['kind'] == 'external' and ref['isPhotographicReference'] is True
                assert photos[ref['sourceUrl']]['sha256'] == ref['sha256']
                assert ref['subjectId'] == subject
                continuity = True
            if local_sources:
                assert digest(ref['originalPath']) == ref['sha256'], ref['originalPath']
        assert continuity, 'A call must retain this identity or its identified source/model'
        if attempt['outcome'] != 'generated':
            assert not attempt.get('output')
            if attempt['outcome'] == 'blocked':
                blocked.add(subject)
            continue
        output = attempt['output']
        assert output['bytes'] > 0 and checks[identity]['sourceOutputSha256'] == output['sha256']
        assert checks[identity]['sourceOutputBytes'] == output['bytes']
        assert attempt['qa']['imageBytesEditedAfterToolReturn'] is False
        if local_sources:
            assert digest(output['originalLocalPath']) == output['sha256']
            assert Path(output['originalLocalPath']).stat().st_size == output['bytes']
        if output['disposition'] == 'selected_review_pending':
            assert checks[identity]['selectedPath'] == output['selectedPath']
            assert checks[identity]['selectedSha256'] == output['sha256']
            assert checks[identity]['bytesEqual'] is True and attempt['qa']['sourcePngBytesPreserved'] is True
        else:
            assert output['disposition'] == 'not_selected_after_qa' and attempt['qa']['review'].strip()
            assert not output.get('selectedPath') and checks[identity]['selectedPath'] is None

    reviews = load(manifest['artReview'])
    assert {row['id'] for row in reviews['entries']} == EXPECTED_IDS
    for entry in entries:
        validate_identity(entry, old)
        subject, side = entry['subjectId'], entry['facing']
        folder = 'enemies' if entry['category'] == 'enemy' else 'characters'
        assert entry['path'] == f"assets/{folder}/individual_v169/{entry['id']}.png"
        assert entry['path'] == planned[entry['id']]['path']
        assert entry['visualStatus'] == 'GENERATED_REVIEW_PENDING'
        assert entry['artisticallyApproved'] is False and entry['completeAnimationCycle'] is False
        assert entry['generationMethod'] == 'image_gen' and entry['sourceUrls'] and entry['limitations']
        assert entry['cameraElevationReference'] and entry['pose'] and entry['anchorEvidence']
        assert len(entry['anchor']) == 2 and all(finite(v) and 0 <= v <= 1 for v in entry['anchor'])
        raw = (ROOT / entry['path']).read_bytes()
        assert sha256(raw).hexdigest() == entry['sha256'] and len(raw) == entry['bytes']
        with Image.open(ROOT / entry['path']) as image:
            assert image.mode == 'RGBA' and list(image.size) == entry['dimensions']
            alpha = image.getchannel('A')
            assert list(alpha.getextrema()) == entry['alphaExtrema']
            assert entry['alphaExtrema'][0] == 0 and entry['alphaExtrema'][1] >= 128
            for threshold in (32, 128):
                assert list(alpha.point(lambda v: 255 if v >= threshold else 0).getbbox()) == entry[f'alphaBounds{threshold}']
            h = alpha.histogram()
            assert entry['alphaCounts'] == {'zero': h[0], 'low1to31': sum(h[1:32]), 'atLeast32': sum(h[32:])}
            contacts = entry['groundContactPoints'] if entry['category'] == 'enemy' else entry['footContactPoints']
            assert len(contacts) >= 2
            for point in contacts:
                assert len(point) == 2 and all(isinstance(v, int) for v in point)
                assert 0 <= point[0] < image.width and 0 <= point[1] < image.height
                assert alpha.getpixel(tuple(point)) >= 32, 'An appui must touch useful alpha: ' + entry['id']
            for axis, dimension in enumerate(entry['dimensions']):
                assert math.isclose(entry['anchor'][axis], sum(p[axis] for p in contacts) / len(contacts) / dimension, rel_tol=1e-12)
            for uv_key, evidence_key in (('muzzleUV', 'muzzleEvidence'), ('toolTipUV', 'toolTipEvidence')):
                if uv_key in entry:
                    point = entry[evidence_key]['sourcePixel']
                    assert len(point) == 2 and all(isinstance(v, int) for v in point)
                    assert 0 <= point[0] < image.width and 0 <= point[1] < image.height
                    assert alpha.getpixel(tuple(point)) >= 32, 'An equipment landmark must touch useful alpha: ' + entry['id']
                    assert len(entry[uv_key]) == 2
                    for axis, dimension in enumerate(entry['dimensions']):
                        assert finite(entry[uv_key][axis]) and math.isclose(entry[uv_key][axis], point[axis] / dimension, rel_tol=1e-12)
            if entry.get('weaponPresentation') == 'baked':
                assert entry['muzzleEvidence']['notGrenadeLauncher'] is True
                assert math.isclose(entry['barrelAngle'], 0 if side == 'east' else math.pi, abs_tol=1e-12)
        width, height = entry['dimensions']
        left, top, right, bottom = entry['alphaBounds32']
        assert 0 < left < right < width and 0 < top < bottom < height
        scale = entry['displayScaleEvidence']
        reference = old[scale['referenceId']]
        assert scale['notCanonicalMetres'] is True
        if subject == CREATURE:
            assert scale['referenceId'] == CREATURE + '__three_quarter_east'
            expected = reference['widthFactor'] * (reference['alphaBounds32'][3] - reference['alphaBounds32'][1]) / reference['dimensions'][0]
            actual = entry['widthFactor'] * (bottom - top) / width
        else:
            assert scale['referenceId'] == 'fr_colonial_agent__three_quarter_east'
            expected = reference['widthFactor'] * 10 * (reference['alphaBounds32'][3] - reference['alphaBounds32'][1]) / reference['dimensions'][0]
            assert math.isclose(scale['referenceUsefulHeightPx'], expected, rel_tol=1e-12)
            actual = entry['drawWidth'] * (bottom - top) / width
        assert math.isclose(actual, expected, rel_tol=1e-12), 'Inconsistent useful height: ' + entry['id']
        selected = attempts[entry['selectedAttemptId']]
        assert selected['outcome'] == 'generated' and selected['targetId'] == entry['id']
        assert selected['output']['selectedPath'] == entry['path']
        assert selected['output']['disposition'] == 'selected_review_pending'
        for key in METRICS:
            assert selected['output'][key] == entry[key], (entry['id'], key)

    assert TARGET.read_text() == compile_addendum(manifest)
    assert json.loads(RECONCILIATION.read_text()) == reconciliation(manifest)
    assert reconciliation(manifest)['totalPngCount'] == 824 + len(entries)
    exports = {path.relative_to(ROOT).as_posix() for folder in ('characters', 'enemies')
               for path in (ROOT / f'assets/{folder}/individual_v169').glob('*.png')}
    assert exports == {entry['path'] for entry in entries}
    current = (ROOT / 'prototype/individual-sprite-registry-current.mjs').read_text()
    assert 'from "./individual-sprite-registry-v169.mjs"' in current and '169: V169' in current
    suffix = '; original tool files and ordered references re-read' if local_sources else '; repository bytes and recorded source comparison verified'
    print(f'V169: {len(entries)} unchanged PNGs; {len(attempts)} recorded calls; {len(pins)} historical files unchanged' + suffix + '.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--local-sources', action='store_true', help='Also reopen this session\'s original tool outputs and reference inputs')
    validate(parser.parse_args().local_sources)
