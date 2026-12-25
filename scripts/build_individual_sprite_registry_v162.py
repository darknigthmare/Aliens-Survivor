#!/usr/bin/env python3
"""Compile delivered authored flanks for three original active characters."""
import argparse
from hashlib import sha256
import json
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / 'data/individual-sprites-v162.json'
TARGET = ROOT / 'prototype/individual-sprite-registry-v162.mjs'
RECONCILIATION = ROOT / 'data/art-runtime-reconciliation.v162.json'
PREVIOUS = ROOT / 'data/art-runtime-reconciliation.v161.json'
HISTORICAL_MANIFESTS = tuple(f'data/individual-sprites-v{v}.json' for v in range(145, 162))
VIEW_FIELDS = ('subjectId', 'cameraElevation', 'cameraElevationReference', 'mirrorSafe',
               'directionCoverage', 'pose', 'dimensions', 'alphaBounds32', 'projectionDefault')


def historical_entries():
    return [entry for path in HISTORICAL_MANIFESTS
            for entry in json.loads((ROOT / path).read_text())['entries']]


def compile_addendum(manifest):
    if manifest['historicalManifests'] != list(HISTORICAL_MANIFESTS):
        raise ValueError('V162 must retain historical batches V145–V161')
    old_ids = {entry['id'] for entry in historical_entries()}
    if old_ids.intersection(entry['id'] for entry in manifest['entries']):
        raise ValueError('A complementary view must not replace a historical ID')
    return compile_registry(manifest, VIEW_FIELDS).replace(
        'scripts/build_individual_sprite_registry.py',
        'scripts/build_individual_sprite_registry_v162.py', 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text())
    paths = {entry['path'] for entry in manifest['entries']}
    old_paths = {entry['path'] for entry in historical_entries()}
    if paths & old_paths:
        raise ValueError('V162 adds original PNG exports; historical pixels stay intact')
    if len(paths) != len(manifest['entries']):
        raise ValueError('V162 does not declare shared-file aliases')
    return {
        'version': '1.62', 'baseCommit': manifest['baseCommit'], 'scope': manifest['scope'],
        'previousReconciliation': {
            'path': PREVIOUS.relative_to(ROOT).as_posix(),
            'sha256': sha256(PREVIOUS.read_bytes()).hexdigest(),
            'totalPngCount': previous['totalPngCount']},
        'individualManifest': {
            'path': MANIFEST.relative_to(ROOT).as_posix(),
            'sha256': sha256(MANIFEST.read_bytes()).hexdigest(),
            'entryCount': len(manifest['entries']), 'uniquePathCount': len(paths)},
        'newPngCount': len(paths), 'newRuntimePngCount': len(paths),
        'newInspectionPngCount': 0, 'totalPngCount': previous['totalPngCount'] + len(paths),
        'topdownExportCount': 0, 'threeQuarterExportCount': len(paths), 'aliasReuseCount': 0,
        'authoredEastExportCount': sum(entry['facing'] == 'east' for entry in manifest['entries']),
        'authoredWestExportCount': sum(entry['facing'] == 'west' for entry in manifest['entries']),
        'subjectsInBatch': sorted({entry['subjectId'] for entry in manifest['entries']}),
        'supersededDefaultViews': [], 'completeAnimationCyclesAdded': 0,
        'certified1to1Assets': 0}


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
    print(f"V162: {len(manifest['entries'])} original character views; registry and inventory {'match' if args.check else 'compiled'}.")
