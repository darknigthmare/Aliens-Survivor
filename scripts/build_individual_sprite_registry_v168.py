#!/usr/bin/env python3
"""Compile selected V168 character loadouts and complementary creature views."""
import argparse
from hashlib import sha256
import json
import math
from build_individual_sprite_registry import ROOT, compile_registry

MANIFEST = ROOT / 'data/individual-sprites-v168.json'
TARGET = ROOT / 'prototype/individual-sprite-registry-v168.mjs'
RECONCILIATION = ROOT / 'data/art-runtime-reconciliation.v168.json'
PREVIOUS = ROOT / 'data/art-runtime-reconciliation.v167.json'
HISTORICAL_MANIFESTS = tuple(f'data/individual-sprites-v{v}.json' for v in range(145, 168))
ORIGINAL_CHARACTERS = {
    'class_tech': ('hero', 'weapon_mines', 'deployed'),
    'arch_ship_armorer': ('hero', 'weapon_m41a', 'baked'),
    'pnj_synthetique_service': ('npc', None, None),
}
EXISTING_CREATURE_FLANKS = frozenset({
    'fr_snake_neca_2019', 'fr_rhino_neca_2020',
})
VIEW_FIELDS = ('subjectId', 'cameraElevation', 'cameraElevationReference', 'mirrorSafe',
               'directionCoverage', 'pose', 'dimensions', 'alphaBounds32', 'projectionDefault',
               'heroWeaponId', 'weaponPresentation', 'muzzleUV', 'barrelAngle')


def historical_entries():
    return [entry for path in HISTORICAL_MANIFESTS
            for entry in json.loads((ROOT / path).read_text())['entries']]


def validate_identity(entry, old):
    subject, side = entry['subjectId'], entry['facing']
    assert subject in ORIGINAL_CHARACTERS or subject in EXISTING_CREATURE_FLANKS
    assert subject in old and side in ('east', 'west')
    assert entry['id'] == f'{subject}__three_quarter_{side}' and entry['id'] not in old
    assert entry['projection'] == 'three-quarter' and entry['mirrorSafe'] is False
    assert not entry.get('reuseOf') and not entry.get('displayOnly') and not entry.get('supersedesView')
    assert entry['directionCoverage'] == [side + '_authored']
    if side == 'west':
        assert entry['projectionDefault'] is False
    else:
        assert entry.get('projectionDefault') is not False
    if subject in ORIGINAL_CHARACTERS:
        category, weapon, presentation = ORIGINAL_CHARACTERS[subject]
        assert entry['category'] == old[subject]['category'] == category
        assert entry['sourceWork'] == 'ORI'
        assert 'widthFactor' not in entry and entry['drawWidth'] > 0
        if category == 'hero':
            assert entry['runtimeUse'] == 'authored_hero_loadout'
            assert entry['heroWeaponId'] == weapon and entry['weaponPresentation'] == presentation
            if presentation == 'baked':
                assert len(entry['muzzleUV']) == 2
                assert all(isinstance(v, (int, float)) and math.isfinite(v) and 0 <= v <= 1
                           for v in entry['muzzleUV'])
                assert isinstance(entry['barrelAngle'], (int, float)) and math.isfinite(entry['barrelAngle'])
            else:
                assert 'muzzleUV' not in entry and 'barrelAngle' not in entry
        else:
            assert entry['runtimeUse'] == ('authored_character_direction' if side == 'west' else 'original_character_view')
            assert not any(key in entry for key in ('heroWeaponId', 'weaponPresentation', 'muzzleUV', 'barrelAngle'))
    else:
        assert side == 'west' and entry['category'] == old[subject]['category'] == 'enemy'
        assert entry['runtimeUse'] == 'authored_character_direction'
        assert entry['widthFactor'] > 0 and 'drawWidth' not in entry
        assert not any(key in entry for key in ('heroWeaponId', 'weaponPresentation', 'muzzleUV', 'barrelAngle'))


def compile_addendum(manifest):
    assert manifest['version'] == 168
    assert manifest['historicalManifests'] == list(HISTORICAL_MANIFESTS)
    assert manifest['entries'], 'No registry is compiled before selected real PNGs exist'
    old = {entry['id']: entry for entry in historical_entries()}
    for entry in manifest['entries']:
        validate_identity(entry, old)
    assert manifest['aliasReuses'] == manifest['supersededDefaultViews'] == []
    return compile_registry(manifest, VIEW_FIELDS).replace(
        'scripts/build_individual_sprite_registry.py',
        'scripts/build_individual_sprite_registry_v168.py', 1)


def reconciliation(manifest):
    previous = json.loads(PREVIOUS.read_text())
    history = historical_entries()
    paths = {entry['path'] for entry in manifest['entries']}
    assert len(paths) == len(manifest['entries'])
    assert not paths.intersection(entry['path'] for entry in history)
    subjects = {entry['subjectId'] for entry in manifest['entries']}
    assert subjects <= {entry.get('subjectId', entry['id']) for entry in history}
    return {
        'version': '1.68', 'baseCommit': manifest['baseCommit'], 'scope': manifest['scope'],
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
                raise SystemExit(f'Stale V168 generated file: {path.relative_to(ROOT)}')
        else:
            path.write_text(content)
    print('V168 registry and reconciliation ' + ('checked.' if args.check else 'written.'))
