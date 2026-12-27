"""Check the eight requested techniques without confusing baked, 2D and GPU work."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
record = json.loads((ROOT / 'data/render-techniques.v151.json').read_text())
assert record['version'] == 'v1.51'
assert record['classification'] == 'conditional_graphics_pipeline_audit_and_targeted_integration'
assert record['runtimeBackendAtRelease'] == 'Canvas2D'
assert record['productionReady'] is False and record['artistic1to1'] == 'not_assessed'
expected = {
    'albedo': 'existing_prerender',
    'gpu_instancing': 'not_applicable_current_backend',
    'shadow_mapping': 'not_applicable_current_backend',
    'atmospheric_scattering': 'existing_2d_approximation',
    'subsurface_scattering': 'integrated_prerender',
    'particle_spray': 'existing_enhanced',
    'god_rays': 'existing_2d_approximation',
    'filmic_tone_mapping': 'existing_prerender',
}
techniques = record['techniques']
assert len(techniques) == len(expected)
assert {entry['id']: entry['status'] for entry in techniques} == expected
by_id = {entry['id']: entry for entry in techniques}
for entry in techniques:
    assert entry['evidence'] and entry['scope']
    for source in entry['evidence']:
        path = ROOT / source
        assert path.is_relative_to(ROOT) and path.is_file(), source
assert not by_id['albedo']['separateCalibratedAlbedoMaps']
assert not by_id['gpu_instancing']['implemented']
assert not by_id['shadow_mapping']['implemented']
assert not by_id['atmospheric_scattering']['physicalVolume3D']
assert not by_id['god_rays']['physicalVolume3D']
sss = by_id['subsurface_scattering']
assert sss['runtimeLightingDependent'] is False
assert sss['costumes'] == 4 and sss['volumeRenders'] == 704 and sss['newWebp'] == 128
assert sss['registry'] == 'data/civilian-materials.v151.json'
assert (ROOT / sss['registry']).is_file()
spray = by_id['particle_spray']
assert spray['cueLimit'] == 48 and spray['eventLimit'] == 64
assert spray['standardSpecks'] == [9, 15] and spray['lightOrdinarySpecks'] == 3
assert spray['alertPriorityPreserved'] and not spray['saveFormatChanged'] and not spray['gameplayChanged']
assert by_id['filmic_tone_mapping']['transform'] == 'AgX'
assert not by_id['filmic_tone_mapping']['secondRuntimePass']
assert record['physicalDevices'] == 0 and record['gpuMemory'] is None and record['temperature'] is None
assert record['historicalBenchmark']['version'] == 'v1.50'
assert record['historicalBenchmark']['measuresThisRelease'] is False
print('PASS eight techniques: existing base color/AgX/2D atmosphere/beams, 704 baked skin-SSS renders, bounded directional spray; no false GPU/shadow-map/physical-volume claim.')
