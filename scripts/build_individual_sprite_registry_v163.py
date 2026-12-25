#!/usr/bin/env python3
"""Compile delivered south-facing architectural modules without changing defaults."""
import argparse
from hashlib import sha256
import json
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / 'data/individual-sprites-v163.json'
TARGET = ROOT / 'prototype/individual-sprite-registry-v163.mjs'
RECONCILIATION = ROOT / 'data/art-runtime-reconciliation.v163.json'
PREVIOUS = ROOT / 'data/art-runtime-reconciliation.v162.json'
HISTORICAL_MANIFESTS = tuple(f'data/individual-sprites-v{v}.json' for v in range(145, 163))
VIEW_FIELDS = ('subjectId', 'cameraElevation', 'cameraElevationReference', 'mirrorSafe',
               'directionCoverage', 'pose', 'dimensions', 'alphaBounds32',
               'projectionDefault', 'wallEdges', 'groundSpanUV')


def historical_entries():
    return [entry for path in HISTORICAL_MANIFESTS
            for entry in json.loads((ROOT / path).read_text())['entries']]


def compile_addendum(manifest):
    if manifest['historicalManifests'] != list(HISTORICAL_MANIFESTS):
        raise ValueError('V163 must retain historical batches V145–V162')
    old = {entry['id']: entry for entry in historical_entries()}
    for entry in manifest['entries']:
        if entry['id'] in old or entry['subjectId'] not in old:
            raise ValueError('V163 adds explicit faces to existing architectural subjects')
        if entry.get('projectionDefault') is not False:
            raise ValueError('A partial south wall face must not become a generic projection default')
    return compile_registry(manifest, VIEW_FIELDS).replace(
        'scripts/build_individual_sprite_registry.py',
        'scripts/build_individual_sprite_registry_v163.py', 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text())
    paths = {entry['path'] for entry in manifest['entries']}
    old_paths = {entry['path'] for entry in historical_entries()}
    if paths & old_paths or len(paths) != len(manifest['entries']):
        raise ValueError('V163 exports are additive PNGs without shared-file aliases')
    return {
        'version': '1.63', 'baseCommit': manifest['baseCommit'], 'scope': manifest['scope'],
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
        'authoredSouthFaceCount': len(paths),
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
    print(f"V163: {len(manifest['entries'])} explicit architectural faces; registry and inventory {'match' if args.check else 'compiled'}.")
