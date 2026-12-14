#!/usr/bin/env python3
"""Compile selected V167 views of existing neutral original NPCs."""
import argparse
from hashlib import sha256
import json
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / 'data/individual-sprites-v167.json'
TARGET = ROOT / 'prototype/individual-sprite-registry-v167.mjs'
RECONCILIATION = ROOT / 'data/art-runtime-reconciliation.v167.json'
PREVIOUS = ROOT / 'data/art-runtime-reconciliation.v166.json'
HISTORICAL_MANIFESTS = tuple(f'data/individual-sprites-v{v}.json' for v in range(145, 167))
SUBJECTS = {
    'pnj_personnel_compagnie': 'data/content-lot3.v142.json',
    'pnj_armurier_comptoir': 'data/content-lot4.v143.json',
}
VIEW_FIELDS = ('subjectId', 'cameraElevation', 'cameraElevationReference', 'mirrorSafe',
               'directionCoverage', 'pose', 'dimensions', 'alphaBounds32', 'projectionDefault')


def historical_entries():
    return [entry for path in HISTORICAL_MANIFESTS
            for entry in json.loads((ROOT / path).read_text())['entries']]


def planned_ids():
    return {f'{subject}__three_quarter_{side}'
            for subject in SUBJECTS for side in ('east', 'west')}


def validate_identity(entry, old):
    subject, side = entry['subjectId'], entry['facing']
    assert subject in SUBJECTS and side in ('east', 'west')
    assert subject in old and old[subject]['category'] == 'npc'
    assert old[subject]['sourceWork'] == entry['sourceWork'] == 'ORI'
    assert entry['id'] == f'{subject}__three_quarter_{side}' and entry['id'] not in old
    assert entry['category'] == 'npc' and entry['projection'] == 'three-quarter'
    assert not entry.get('reuseOf') and not entry.get('displayOnly')
    assert not entry.get('supersedesView') and not entry.get('widthFactor')
    assert entry['mirrorSafe'] is False
    assert entry['directionCoverage'] == [side + '_authored']
    if side == 'west':
        assert entry['projectionDefault'] is False
        assert entry['runtimeUse'] == 'authored_character_direction'
    else:
        assert entry.get('projectionDefault') is not False
        assert entry['runtimeUse'] == 'original_character_view'


def compile_addendum(manifest):
    assert manifest['version'] == 167
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    assert manifest['entries'], 'No registry is compiled before real selected PNGs exist'
    old = {entry['id']: entry for entry in historical_entries()}
    for entry in manifest['entries']:
        validate_identity(entry, old)
    assert manifest['aliasReuses'] == manifest['supersededDefaultViews'] == []
    return compile_registry(manifest, VIEW_FIELDS).replace(
        'scripts/build_individual_sprite_registry.py',
        'scripts/build_individual_sprite_registry_v167.py', 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text())
    history = historical_entries()
    paths = {entry['path'] for entry in manifest['entries']}
    assert len(paths) == len(manifest['entries'])
    assert not paths.intersection(entry['path'] for entry in history)
    subjects = {entry['subjectId'] for entry in manifest['entries']}
    assert subjects <= {entry.get('subjectId', entry['id']) for entry in history}
    return {
        'version': '1.67', 'baseCommit': manifest['baseCommit'], 'scope': manifest['scope'],
        'previousReconciliation': {
            'path': PREVIOUS.relative_to(ROOT).as_posix(),
            'sha256': sha256(PREVIOUS.read_bytes()).hexdigest(),
            'totalPngCount': previous['totalPngCount']},
        'individualManifest': {
            'path': MANIFEST.relative_to(ROOT).as_posix(),
            'sha256': sha256(MANIFEST.read_bytes()).hexdigest(),
            'entryCount': len(manifest['entries']), 'uniquePathCount': len(paths)},
        'newPngCount': len(paths), 'newRuntimePngCount': len(paths), 'newInspectionPngCount': 0,
        'totalPngCount': previous['totalPngCount'] + len(paths),
        'topdownExportCount': 0, 'threeQuarterExportCount': len(paths), 'aliasReuseCount': 0,
        'authoredEastExportCount': sum(entry['facing'] == 'east' for entry in manifest['entries']),
        'authoredWestExportCount': sum(entry['facing'] == 'west' for entry in manifest['entries']),
        'newCatalogueSubjects': [], 'newGameplayIdentities': 0,
        'subjectsInBatch': sorted(subjects), 'supersededDefaultViews': [],
        'completeAnimationCyclesAdded': 0, 'certified1to1Assets': 0,
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    manifest = json.loads(MANIFEST.read_text())
    outputs = {TARGET: compile_addendum(manifest),
               RECONCILIATION: json.dumps(reconciliation(manifest), ensure_ascii=False, indent=2) + '\n'}
    for path, content in outputs.items():
        if args.check:
            if not path.is_file() or path.read_text() != content:
                raise SystemExit(f'Stale {path.relative_to(ROOT)}; regenerate this addendum.')
        else:
            path.write_text(content)
    print(f"V167: {len(manifest['entries'])} retained NPC views; registry and inventory {'match' if args.check else 'compiled'}.")
