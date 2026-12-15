#!/usr/bin/env python3
"""Compile selected V164 character views and existing V113 interactive prop states."""
import argparse
from hashlib import sha256
import json
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / 'data/individual-sprites-v164.json'
TARGET = ROOT / 'prototype/individual-sprite-registry-v164.mjs'
RECONCILIATION = ROOT / 'data/art-runtime-reconciliation.v164.json'
PREVIOUS = ROOT / 'data/art-runtime-reconciliation.v163.json'
HISTORICAL_MANIFESTS = tuple(f'data/individual-sprites-v{v}.json' for v in range(145, 164))
PROP_MANIFEST = 'data/hangar-props.v113.json'
PROP_SOURCES = {
    'prop_colony_relay': {'entity': 'colony_relay', 'states': {'standby': 'relay_standby', 'online': 'relay_online'}},
    'prop_archive_case': {'entity': 'archive_case', 'states': {'sealed': 'archive_sealed', 'open': 'archive_open'}},
}
VIEW_FIELDS = ('subjectId', 'cameraElevation', 'cameraElevationReference', 'mirrorSafe',
               'directionCoverage', 'pose', 'dimensions', 'alphaBounds32',
               'projectionDefault', 'propState', 'supersedesView')
ENEMY_SUBJECTS = ('fr_joe_hazard', 'fr_seegson_marshal')


def historical_entries():
    return [entry for path in HISTORICAL_MANIFESTS
            for entry in json.loads((ROOT / path).read_text())['entries']]


def historical_prop_source(subject, state):
    spec = PROP_SOURCES[subject]
    pose = spec['states'][state]
    return next(row for row in json.loads((ROOT / PROP_MANIFEST).read_text())['sprites']
                if row['entity'] == spec['entity'] and row['pose'] == pose)


def validate_identity(entry, old):
    """The two catalogue additions refer to established V113 game entities."""
    subject = entry['subjectId']
    if entry['id'] in old:
        raise ValueError('A V164 view must not replace a historical ID')
    if subject in PROP_SOURCES:
        state = entry['propState']
        historical_prop_source(subject, state)
        assert entry['id'] == subject + '__three_quarter_' + state
        assert entry['category'] == 'prop' and entry['sourceWork'] == 'ORI'
        assert entry['projectionDefault'] is False
        assert entry['runtimeUse'] == 'authored_interactive_prop_state'
    else:
        assert subject in ENEMY_SUBJECTS
        assert subject in old and old[subject]['category'] == entry['category'] == 'enemy'
        assert entry['sourceWork'] == old[subject]['sourceWork']
        if entry['projection'] == 'topdown':
            assert subject == 'fr_joe_hazard' and entry['id'] == subject + '__topdown_revised'
            assert entry['supersedesView'] == subject and entry['facing'] == 'east'
        else:
            assert entry['facing'] in ('east', 'west')
            assert entry['id'] == subject + '__three_quarter' + ('_west' if entry['facing'] == 'west' else '')


def superseded_views(manifest):
    return [{'subjectId': entry['subjectId'], 'projection': 'topdown',
             'oldId': entry['supersedesView'], 'newId': entry['id'], 'historicalPngRetained': True}
            for entry in manifest['entries'] if entry.get('supersedesView')]


def compile_addendum(manifest):
    assert manifest['version'] == 164
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    old = {entry['id']: entry for entry in historical_entries()}
    for entry in manifest['entries']:
        validate_identity(entry, old)
    assert manifest['supersededDefaultViews'] == superseded_views(manifest)
    return compile_registry(manifest, VIEW_FIELDS).replace(
        'scripts/build_individual_sprite_registry.py',
        'scripts/build_individual_sprite_registry_v164.py', 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text())
    history = historical_entries()
    old_paths = {entry['path'] for entry in history}
    paths = {entry['path'] for entry in manifest['entries']}
    assert len(paths) == len(manifest['entries']) and not paths.intersection(old_paths)
    old_subjects = {entry.get('subjectId', entry['id']) for entry in history}
    subjects = {entry['subjectId'] for entry in manifest['entries']}
    new_subjects = subjects - old_subjects
    assert new_subjects <= set(PROP_SOURCES)
    return {
        'version': '1.64', 'baseCommit': manifest['baseCommit'], 'scope': manifest['scope'],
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
        'topdownExportCount': sum(entry['projection'] == 'topdown' for entry in manifest['entries']),
        'threeQuarterExportCount': sum(entry['projection'] == 'three-quarter' for entry in manifest['entries']), 'aliasReuseCount': 0,
        'interactivePropStateCount': sum(entry['category'] == 'prop' for entry in manifest['entries']),
        'characterViewCount': sum(entry['category'] == 'enemy' for entry in manifest['entries']),
        'newCatalogueSubjects': sorted(new_subjects), 'newGameplayIdentities': 0,
        'subjectsInBatch': sorted(subjects), 'supersededDefaultViews': superseded_views(manifest),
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
    print(f"V164: {len(manifest['entries'])} delivered views; registry and inventory {'match' if args.check else 'compiled'}.")
