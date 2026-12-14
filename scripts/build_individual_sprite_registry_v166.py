#!/usr/bin/env python3
"""Compile retained V166 floor-shutter states and the existing freight obstacle."""
import argparse
from hashlib import sha256
import json
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / 'data/individual-sprites-v166.json'
TARGET = ROOT / 'prototype/individual-sprite-registry-v166.mjs'
RECONCILIATION = ROOT / 'data/art-runtime-reconciliation.v166.json'
PREVIOUS = ROOT / 'data/art-runtime-reconciliation.v165.json'
HISTORICAL_MANIFESTS = tuple(f'data/individual-sprites-v{v}.json' for v in range(145, 166))
PROP_SOURCES = {
    'prop_containment_vent': {
        'manifest': 'data/containment-vent-art.v109.json', 'entity': 'outpost_containment_vent',
        'states': {'closed': 'closed', 'open': 'open'},
        'runtimeUse': 'authored_floor_prop_state',
    },
    'prop_freight_stack': {
        'manifest': 'data/outpost-fixtures-art.v114.json', 'entity': 'freight_stack',
        'states': {'fixed': 'fixed'}, 'runtimeUse': 'authored_static_obstacle',
    },
}
VIEW_FIELDS = ('subjectId', 'cameraElevation', 'cameraElevationReference', 'mirrorSafe',
               'directionCoverage', 'pose', 'dimensions', 'alphaBounds32',
               'projectionDefault', 'propState')


def historical_entries():
    return [entry for path in HISTORICAL_MANIFESTS
            for entry in json.loads((ROOT / path).read_text())['entries']]


def historical_prop_source(subject, state):
    """V109 stores the entity on its manifest; V114 stores it on each sprite."""
    spec = PROP_SOURCES[subject]
    data = json.loads((ROOT / spec['manifest']).read_text())
    return next(row for row in data['sprites']
                if row['pose'] == spec['states'][state]
                and row.get('entity', data.get('entity')) == spec['entity'])


def view_id(subject, state):
    return subject + '__three_quarter_' + ('south' if subject == 'prop_freight_stack' else state)


def planned_ids():
    return {view_id(subject, state) for subject, spec in PROP_SOURCES.items()
            for state in spec['states']}


def validate_identity(entry, old):
    subject = entry['subjectId']
    assert subject in PROP_SOURCES, 'V166 contains only the two approved ORI props'
    assert entry['id'] not in old, 'Never replace a historical catalogue ID'
    assert subject not in old, 'The old runtime prop is not a fabricated old catalogue entry'
    state = entry['propState']
    historical_prop_source(subject, state)
    assert entry['id'] == view_id(subject, state)
    assert entry['category'] == 'prop' and entry['sourceWork'] == 'ORI'
    assert entry['projection'] == 'three-quarter' and entry['facing'] == 'south'
    assert entry['projectionDefault'] is False
    assert entry['runtimeUse'] == PROP_SOURCES[subject]['runtimeUse']
    assert not entry.get('reuseOf') and not entry.get('supersedesView')


def compile_addendum(manifest):
    assert manifest['version'] == 166
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    old = {entry['id']: entry for entry in historical_entries()}
    for entry in manifest['entries']:
        validate_identity(entry, old)
    assert manifest['supersededDefaultViews'] == []
    assert manifest['aliasReuses'] == []
    return compile_registry(manifest, VIEW_FIELDS).replace(
        'scripts/build_individual_sprite_registry.py',
        'scripts/build_individual_sprite_registry_v166.py', 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text())
    history = historical_entries()
    paths = {entry['path'] for entry in manifest['entries']}
    assert len(paths) == len(manifest['entries'])
    assert not paths.intersection(entry['path'] for entry in history)
    old_subjects = {entry.get('subjectId', entry['id']) for entry in history}
    subjects = {entry['subjectId'] for entry in manifest['entries']}
    new_subjects = subjects - old_subjects
    assert new_subjects <= set(PROP_SOURCES)
    return {
        'version': '1.66', 'baseCommit': manifest['baseCommit'], 'scope': manifest['scope'],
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
        'floorPropStateCount': sum(entry['runtimeUse'] == 'authored_floor_prop_state'
                                   for entry in manifest['entries']),
        'staticObstacleViewCount': sum(entry['runtimeUse'] == 'authored_static_obstacle'
                                      for entry in manifest['entries']),
        'characterViewCount': 0,
        'newCatalogueSubjects': sorted(new_subjects), 'newGameplayIdentities': 0,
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
    print(f"V166: {len(manifest['entries'])} retained views; registry and inventory {'match' if args.check else 'compiled'}.")
