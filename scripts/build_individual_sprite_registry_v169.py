#!/usr/bin/env python3
"""Compile the seven additive V169 views and their counted reconciliation."""
import argparse
from hashlib import sha256
import json
import math
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / 'data/individual-sprites-v169.json'
TARGET = ROOT / 'prototype/individual-sprite-registry-v169.mjs'
RECONCILIATION = ROOT / 'data/art-runtime-reconciliation.v169.json'
PREVIOUS = ROOT / 'data/art-runtime-reconciliation.v168.json'
HISTORICAL_MANIFESTS = tuple(f'data/individual-sprites-v{v}.json' for v in range(145, 169))
CHARACTERS = {
    'sergeant_apone': ('hero', 'Aliens (1986)', 'weapon_m41a', 'baked'),
    'arch_synth_2122': ('hero', 'ORI', 'weapon_cattle_prod', 'baked_melee'),
    'pnj_colon_survivant': ('npc', 'ORI', None, None),
}
CREATURE = 'fr_mantis_neca_2016'
SUBJECTS = set(CHARACTERS) | {CREATURE}
EXPECTED_IDS = {f'{subject}__three_quarter_{side}'
                for subject in CHARACTERS for side in ('east', 'west')} | {
                    f'{CREATURE}__three_quarter_west'}
VIEW_FIELDS = ('subjectId', 'cameraElevation', 'cameraElevationReference', 'mirrorSafe',
               'directionCoverage', 'pose', 'dimensions', 'alphaBounds32', 'projectionDefault',
               'heroWeaponId', 'weaponPresentation', 'muzzleUV', 'barrelAngle', 'toolTipUV')


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def historical_entries():
    return [entry for path in HISTORICAL_MANIFESTS
            for entry in json.loads((ROOT / path).read_text())['entries']]


def validate_identity(entry, old):
    subject, side = entry['subjectId'], entry['facing']
    assert subject in SUBJECTS and subject in old
    assert entry['id'] == f'{subject}__three_quarter_{side}' and entry['id'] in EXPECTED_IDS
    assert entry['id'] not in old and entry['projection'] == 'three-quarter'
    assert entry['mirrorSafe'] is False and entry['directionCoverage'] == [side + '_authored']
    assert not any(entry.get(key) for key in ('reuseOf', 'displayOnly', 'supersedesView'))
    assert entry.get('projectionDefault', True) is (side == 'east')
    if subject in CHARACTERS:
        category, work, weapon, presentation = CHARACTERS[subject]
        assert entry['category'] == old[subject]['category'] == category
        assert entry['sourceWork'] == work and entry['cameraElevation'] == 35
        assert finite(entry['drawWidth']) and entry['drawWidth'] > 0 and 'widthFactor' not in entry
        if category == 'hero':
            assert entry['runtimeUse'] == 'authored_hero_loadout'
            assert entry['heroWeaponId'] == weapon and entry['weaponPresentation'] == presentation
            if presentation == 'baked':
                assert len(entry['muzzleUV']) == 2 and all(finite(v) and 0 <= v <= 1 for v in entry['muzzleUV'])
                assert finite(entry['barrelAngle'])
            else:
                assert 'muzzleUV' not in entry and 'barrelAngle' not in entry
        else:
            assert entry['runtimeUse'] == ('original_character_view' if side == 'east' else 'authored_character_direction')
            assert not any(key in entry for key in ('heroWeaponId', 'weaponPresentation', 'muzzleUV', 'barrelAngle'))
    else:
        assert side == 'west' and entry['category'] == old[subject]['category'] == 'enemy'
        assert entry['sourceWork'] == 'NECA Kenner Tribute Series 10 (2016)'
        assert entry['cameraElevation'] is None, 'The historical oblique Mantis camera is not calibrated'
        assert entry['runtimeUse'] == 'authored_character_direction'
        assert finite(entry['widthFactor']) and entry['widthFactor'] > 0 and 'drawWidth' not in entry
        assert not any(key in entry for key in ('heroWeaponId', 'weaponPresentation', 'muzzleUV', 'barrelAngle'))


def compile_addendum(manifest):
    assert manifest['version'] == 169 and manifest['batchState'] == 'complete'
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    assert len(manifest['entries']) == len(EXPECTED_IDS)
    assert {entry['id'] for entry in manifest['entries']} == EXPECTED_IDS
    old = {entry['id']: entry for entry in historical_entries()}
    for entry in manifest['entries']:
        validate_identity(entry, old)
    assert manifest['aliasReuses'] == manifest['supersededDefaultViews'] == []
    return compile_registry(manifest, VIEW_FIELDS).replace(
        'scripts/build_individual_sprite_registry.py',
        'scripts/build_individual_sprite_registry_v169.py', 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text())
    history, entries = historical_entries(), manifest['entries']
    old_paths = {entry['path'] for entry in history}
    paths = {entry['path'] for entry in entries}
    subjects = {entry['subjectId'] for entry in entries}
    old_subjects = {entry.get('subjectId', entry['id']) for entry in history}
    assert len(paths) == len(entries) and not paths.intersection(old_paths)
    assert subjects <= old_subjects
    return {
        'version': '1.69', 'baseCommit': manifest['baseCommit'], 'scope': manifest['scope'],
        'previousReconciliation': {
            'path': PREVIOUS.relative_to(ROOT).as_posix(),
            'sha256': sha256(PREVIOUS.read_bytes()).hexdigest(),
            'totalPngCount': previous['totalPngCount']},
        'individualManifest': {
            'path': MANIFEST.relative_to(ROOT).as_posix(),
            'sha256': sha256(MANIFEST.read_bytes()).hexdigest(),
            'entryCount': len(entries), 'uniquePathCount': len(paths)},
        'newPngCount': len(paths), 'newRuntimePngCount': len(paths), 'newInspectionPngCount': 0,
        'totalPngCount': previous['totalPngCount'] + len(paths),
        'topdownExportCount': 0, 'threeQuarterExportCount': len(paths), 'aliasReuseCount': 0,
        'authoredEastExportCount': sum(entry['facing'] == 'east' for entry in entries),
        'authoredWestExportCount': sum(entry['facing'] == 'west' for entry in entries),
        'catalogueEntryCount': len(history) + len(entries),
        'catalogueUniquePathCount': len(old_paths | paths),
        'catalogueSubjectCount': len(old_subjects),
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
                raise SystemExit(f'Stale V169 generated file: {path.relative_to(ROOT)}')
        else:
            path.write_text(content)
    print('V169 registry and reconciliation ' + ('checked.' if args.check else 'written.'))
