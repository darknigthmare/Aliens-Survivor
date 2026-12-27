"""Validate the ground-handling contract and frozen paintings, not artistic approval."""
import json
from hashlib import sha256
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / 'data/stretcher-handling.v152.json').read_text())
assert data['version'] == 'v1.52'
assert data['classification'] == 'original_projected_stretcher_handling'
assert not any(data[key] for key in ('productionReady', 'artisticallyApproved', 'sourceImagesChanged',
                                   'newExternalAssetsEmbedded', 'weaponStatsChanged', 'ammunitionRulesChanged', 'newPersistentFields'))
assert data['existingSaveClocksPreserved'] is True
for source in data['sources'] + data['frozenPaintedSources']:
    assert sha256((ROOT / source['path']).read_bytes()).hexdigest() == source['sha256'], source['path']
old = json.loads((ROOT / 'data/team-transitions-art.v150.json').read_text())
assert data['frozenPaintedSources'] == old['originalPaintedSources']
assert data['geometry']['handleEndMetres'] == 1.13
assert data['geometry']['handleHalfWidthMetres'] == .34
assert data['geometry']['carrierCenterMetres'] == 1.47
assert data['geometry']['armSegmentPixels'] == [72, 72]
assert set(data['handling']['newLogicalPhases']) == {'lower-manual', 'lower-crew', 'lower-cancel'}
assert data['handling']['loweringSeconds'] == .8
assert not data['persistence']['newFields'] and not data['persistence']['cosmeticBlendClockSerialized']
assert data['budgets'] == {'additionalImageSurfaces': 0, 'historyPosesPerMember': 1, 'newImageAssets': 0}
assert data['validation']['newNodeTests'] == 7 and data['validation']['integrationNodeTests'] == 62
assert data['validation']['artStatesPerVersion'] == 248
for script in data['validation']['scripts']:
    assert (ROOT / script).is_file(), script
if '--evidence' in sys.argv:
    reports = [json.loads(Path(p).read_text()) for p in data['validation']['artReports']]
    assert reports[0]['base'] == data['baselineCommit'] and reports[1]['base'] is None
    for report in reports:
        assert report['errors'] == []
        assert sum(len(board['records']) for board in report['reports']) == 248
        assert all(record['unchanged'] for board in report['reports'] for record in board['records'])
    for before, after in zip(reports[0]['reports'], reports[1]['reports']):
        assert (before['name'], before['width'], before['height']) == (after['name'], after['width'], after['height'])
    ui = json.loads(Path(data['validation']['uiReport']).read_text())
    assert ui['errors'] == [] and len(ui['reports']) == data['validation']['uiContexts'] == 4
    assert {(r['width'], r['reduced']) for r in ui['reports']} == {(1440, False), (1440, True), (390, False), (390, True)}
    assert all(r['singlePatient'] and r['manualRelay'] and r['loweringSaveRestore'] and r['returnResumesRealTimer'] for r in ui['reports'])
print('PASS frozen paintings, projected handling contacts and resumable lowering contract. Artistic approval remains open.')
