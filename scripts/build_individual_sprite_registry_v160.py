#!/usr/bin/env python3
"""Compile V160 views without replacing history or activating inspection-only art."""
import argparse
from hashlib import sha256
import json
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST=ROOT/'data/individual-sprites-v160.json'
TARGET=ROOT/'prototype/individual-sprite-registry-v160.mjs'
RECONCILIATION=ROOT/'data/art-runtime-reconciliation.v160.json'
PREVIOUS=ROOT/'data/art-runtime-reconciliation.v159.json'
HISTORICAL_MANIFESTS=tuple(f'data/individual-sprites-v{v}.json' for v in range(145,160))
VIEW_FIELDS=('subjectId','cameraElevation','cameraElevationReference','mirrorSafe','directionCoverage','pose','dimensions','projectionDefault','supersedesView')

def historical_entries():
    return [e for p in HISTORICAL_MANIFESTS for e in json.loads((ROOT/p).read_text())['entries']]

def compile_addendum(manifest):
    if manifest['historicalManifests']!=list(HISTORICAL_MANIFESTS):
        raise ValueError('V160 must retain every historical batch V145–V159')
    collisions={e['id'] for e in historical_entries()}&{e['id'] for e in manifest['entries']}
    if collisions:raise ValueError(f'V160 would replace existing IDs: {sorted(collisions)}')
    return compile_registry(manifest,VIEW_FIELDS).replace('scripts/build_individual_sprite_registry.py','scripts/build_individual_sprite_registry_v160.py',1)

def reconciliation(manifest):
    previous=json.loads(PREVIOUS.read_text());entries=manifest['entries']
    old_paths={e['path'] for e in historical_entries()};paths={e['path'] for e in entries};new_paths=paths-old_paths
    runtime_paths={e['path'] for e in entries if not e.get('displayOnly')}
    return {
      'version':'1.60','baseCommit':manifest['baseCommit'],'scope':manifest['scope'],
      'previousReconciliation':{'path':PREVIOUS.relative_to(ROOT).as_posix(),'sha256':sha256(PREVIOUS.read_bytes()).hexdigest(),'totalPngCount':previous['totalPngCount']},
      'individualManifest':{'path':MANIFEST.relative_to(ROOT).as_posix(),'sha256':sha256(MANIFEST.read_bytes()).hexdigest(),'entryCount':len(entries),'uniquePathCount':len(paths)},
      'newPngCount':len(new_paths),'newRuntimePngCount':len(new_paths&runtime_paths),'newInspectionPngCount':len(new_paths-runtime_paths),
      'totalPngCount':previous['totalPngCount']+len(new_paths),
      'topdownExportCount':len({e['path'] for e in entries if e['projection']=='topdown'}),
      'threeQuarterExportCount':len({e['path'] for e in entries if e['projection']=='three-quarter'}),
      'aliasReuseCount':sum(bool(e.get('reuseOf')) for e in entries),'subjectsInBatch':sorted({e['subjectId'] for e in entries}),
      'supersededDefaultViews':manifest['supersededDefaultViews'],
      'remainingPlannedExportIds':sorted({e['id'] for e in manifest['plannedExports']}-{e['id'] for e in entries}),
      'completeAnimationCyclesAdded':0,'certified1to1Assets':0,
    }

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');args=parser.parse_args()
    manifest=json.loads(MANIFEST.read_text())
    outputs={TARGET:compile_addendum(manifest),RECONCILIATION:json.dumps(reconciliation(manifest),ensure_ascii=False,indent=2)+'\n'}
    for path,content in outputs.items():
        if args.check:
            if not path.is_file() or path.read_text()!=content:raise SystemExit(f'Stale {path.relative_to(ROOT)}; run this script without --check.')
        else:path.write_text(content)
    print(f"V160: {len(manifest['entries'])} catalogue entries; registry and inventory {'match' if args.check else 'compiled'}.")
