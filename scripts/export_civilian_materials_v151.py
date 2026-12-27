"""Export baked Cycles skin SSS, proving unchanged alpha and lossless pixels.

python3 scripts/export_civilian_materials_v151.py MASTERS WITNESS
The historical PNG/WebP assets and generators are read only.
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('masters', type=Path)
parser.add_argument('witness', type=Path)
args = parser.parse_args()
render = json.loads((args.masters / 'render.json').read_text())
witness = json.loads((args.witness / 'render.json').read_text())
assert len(render['timings']) == 704 and all('seconds' in row for row in render['timings']), (
    'A complete measured batch is required. --resume recovers authoring images only; '
    'its unmeasured reused frames cannot be published as production timing evidence.')
old_torsos = json.loads((ROOT / 'data/civilian-views.v148.json').read_text())
old_gestures = json.loads((ROOT / 'data/civilian-interactions.v150.json').read_text())
assert len(render['records']) == 32 and len(render['interactionRecords']) == 672
assert render['poseProofs'] == old_gestures['proofs'], 'Pose, contact or prop drift'
assert render['camera'] == old_gestures['camera'] == old_torsos['camera']
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
pixels = lambda im: hashlib.sha256(im.tobytes()).hexdigest()


def historical_alpha(after, before):
    # Adaptive sampling can change an edge's coverage by a few camera samples.
    # Reuse the historical coverage mask; never alter opaque interior pixels.
    raw = after.getchannel('A')
    fixed = before.getchannel('A')
    assert raw.getbbox() == fixed.getbbox(), 'Rendered silhouette bounds changed'
    delta = ImageChops.difference(raw, fixed)
    histogram = delta.histogram()
    fallback = ImageChops.multiply(raw.point(lambda value: 255 if value == 0 else 0),
                                 fixed.point(lambda value: 255 if value else 0))
    fallback_count = fallback.histogram()[255]
    proof = {'rawRgbaSha256': pixels(after), 'rawAlphaSha256': pixels(raw),
             'historicalAlphaSha256': pixels(fixed), 'changedCoveragePixels': sum(histogram[1:]),
             'maximumCoverageDelta': max(i for i, count in enumerate(histogram) if count),
             'changedCoverageBounds': list(delta.getbbox()) if delta.getbbox() else None,
             'historicalRgbFallbackPixels': fallback_count,
             'historicalRgbFallbackBounds': list(fallback.getbbox()) if fallback.getbbox() else None,
             'renderedRgbPreservedExceptZeroCoverageFallback': True, 'boundsIdentical': True}
    if fallback_count:
        after.paste(before, (0, 0), fallback)
    after.putalpha(fixed)
    return proof


def compare(after, before):
    assert after.size == before.size == (384, 384)
    alpha = after.getchannel('A')
    assert alpha.tobytes() == before.getchannel('A').tobytes(), 'Silhouette/alpha changed'
    difference = ImageChops.difference(after, before)
    visible = alpha.point(lambda value: 255 if value else 0)
    maximum = ImageChops.lighter(ImageChops.lighter(difference.getchannel('R'), difference.getchannel('G')), difference.getchannel('B'))
    changed = ImageChops.multiply(maximum.point(lambda value: 255 if value else 0), visible)
    changed_count = changed.histogram()[255]
    visible_count = visible.histogram()[255]
    total = sum(value * count for channel in 'RGB' for value, count in enumerate(ImageChops.multiply(difference.getchannel(channel), visible).histogram()))
    return {'alphaIdentical': True, 'alphaSha256': pixels(alpha), 'changedVisibleRgbPixels': changed_count,
            'visiblePixels': visible_count, 'meanAbsoluteRgbDelta': round(total / max(1, visible_count * 3), 6),
            'changedBounds': list(changed.getbbox()) if changed.getbbox() else None}


def save_atlas(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format='WEBP', lossless=True, exact=True, method=6)
    with Image.open(path) as decoded:
        assert decoded.convert('RGBA').tobytes() == image.tobytes()
    return {'path': path.relative_to(ROOT).as_posix(), 'sha256': sha(path), 'bytes': path.stat().st_size,
            'dimensions': list(image.size), 'decodedRgbaSha256': pixels(image), 'pixelIdentical': True}


torso_lookup = {(s['costume'], s['direction']): s for s in old_torsos['sprites'] if s['part'] == 'torso'}
torsos = []
for record in render['records']:
    png = Path(record['path'])
    before_record = torso_lookup[record['costume'], record['direction']]
    with Image.open(png) as raw, Image.open(ROOT / before_record['path']) as old:
        rgba = raw.convert('RGBA')
        before = old.convert('RGBA')
        alpha_proof = historical_alpha(rgba, before)
        proof = compare(rgba, before)
        assert proof['changedVisibleRgbPixels'] > 0
        target = ROOT / 'assets/characters/nostromo_civilians/v151/torsos' / record['costume'] / (record['direction'] + '.webp')
        info = save_atlas(rgba, target)
        info.update({'costume': record['costume'], 'direction': record['direction'], 'pngSha256': sha(png),
                     'beforePath': before_record['path'], 'beforeSha256': before_record['sha256'],
                     'beforeDecodedRgbaSha256': before_record['decodedRgbaSha256'], 'comparison': proof,
                     'coverageMask': alpha_proof,
                     'alphaBounds': list(rgba.getchannel('A').getbbox())})
        torsos.append(info)

groups = {}
for record in render['interactionRecords']:
    groups.setdefault((record['costume'], record['action'], record['direction']), []).append(record)
old_lookup = {s['path']: s for s in old_gestures['sprites']}
atlases = {}
gestures = []
for (costume, action, direction), records in groups.items():
    old_path = f'assets/characters/nostromo_civilians/v150/{costume}/{action}/{direction}.webp'
    old_record = old_lookup[old_path]
    old_image = Image.open(ROOT / old_path).convert('RGBA')
    frames = []
    tiles = []
    unique = {}
    height, width = 2, 0
    for record in sorted(records, key=lambda row: row['frame']):
        png = Path(record['path'])
        rgba = Image.open(png).convert('RGBA')
        previous = next(f for f in old_record['frames'] if f['frame'] == record['frame'])
        before = Image.new('RGBA', (384, 384))
        before.paste(old_image.crop((previous['sx'], previous['sy'], previous['sx'] + previous['sw'], previous['sy'] + previous['sh'])), (previous['dx'], previous['dy']))
        alpha_proof = historical_alpha(rgba, before)
        proof = compare(rgba, before)
        bounds = rgba.getchannel('A').getbbox()
        crop = rgba.crop(bounds)
        reconstructed = Image.new('RGBA', (384, 384))
        reconstructed.paste(crop, bounds[:2])
        assert reconstructed.getchannel('A').tobytes() == rgba.getchannel('A').tobytes()
        visible = rgba.getchannel('A').point(lambda value: 255 if value else 0)
        assert all(ImageChops.multiply(ImageChops.difference(reconstructed, rgba).getchannel(c), visible).getbbox() is None for c in 'RGB')
        key = (crop.size, pixels(crop))
        if key not in unique:
            unique[key] = (2, height)
            tiles.append((crop.copy(), 2, height))
            height += crop.height + 4
            width = max(width, crop.width + 4)
        sx, sy = unique[key]
        frames.append({'frame': record['frame'], 'sx': sx, 'sy': sy, 'sw': crop.width, 'sh': crop.height,
                       'dx': bounds[0], 'dy': bounds[1], 'pngSha256': sha(png), 'pngRgbaSha256': pixels(rgba),
                       'cropRgbaSha256': pixels(crop), 'alphaSha256': pixels(rgba.getchannel('A')),
                       'visiblePixelsIdentical': True, 'comparison': proof, 'coverageMask': alpha_proof,
                       'beforePngSha256': previous['pngSha256']})
    atlas = Image.new('RGBA', (width, height))
    for crop, x, y in tiles:
        atlas.paste(crop, (x, y))
    target = ROOT / 'assets/characters/nostromo_civilians/v151/interactions' / costume / action / (direction + '.webp')
    info = save_atlas(atlas, target)
    info.update({'costume': costume, 'action': action, 'direction': direction, 'beforePath': old_path,
                 'beforeSha256': old_record['sha256'], 'frames': frames})
    gestures.append(info)
    atlases.setdefault(costume, {}).setdefault(action, {})[direction] = {
        'width': width, 'height': height,
        'frames': [{k: f[k] for k in ('frame', 'sx', 'sy', 'sw', 'sh', 'dx', 'dy')} for f in frames]}

(ROOT / 'prototype/civilian-interaction-atlas-v151.mjs').write_text(
    '// Cycles skin SSS only; original poses and 384px waist plane preserved.\nexport const CIVILIAN_INTERACTION_ATLAS=' + json.dumps(atlases, separators=(',', ':')) + ';\n')
witness_proofs = []
for direction in ['east', 'north']:
    off_path = args.witness / 'off/nostromo_dallas' / (direction + '.png')
    on_path = args.witness / 'on/nostromo_dallas' / (direction + '.png')
    off = Image.open(off_path).convert('RGBA')
    on = Image.open(on_path).convert('RGBA')
    original = Image.open(ROOT / torso_lookup['nostromo_dallas', direction]['path']).convert('RGBA')
    assert off.tobytes() == original.tobytes(), 'SSS-off must reproduce the historical export'
    proof = compare(on, off)
    assert proof['changedVisibleRgbPixels'] > 0
    witness_proofs.append({'direction': direction, 'offPngSha256': sha(off_path), 'onPngSha256': sha(on_path),
                           'offHistoricalRgbaIdentical': True, 'comparison': proof})

sources = ['masters/nostromo-civilians/render_v151.py', 'scripts/export_civilian_materials_v151.py',
           'masters/nostromo-civilians/render_v148.py', 'masters/nostromo-civilians/render_v149.py',
           'masters/nostromo-civilians/render_v150.py', 'data/civilian-views.v148.json',
           'data/civilian-locomotion.v149.json', 'data/civilian-interactions.v150.json']
registry = {'version': 'v1.51', 'classification': 'cycles_skin_subsurface_scattering_baked_into_2d_sprites',
            'productionReady': False, 'artisticApproval': False, 'balanceChanged': False, 'saveFormatChanged': False,
            'historicalSourcesAndAssetsChanged': False, 'runtimePbr': False,
            'sources': [{'path': p, 'sha256': sha(ROOT / p)} for p in sources],
            'authoringManifests': {'productionSha256': sha(args.masters / 'render.json'),
                                   'witnessSha256': sha(args.witness / 'render.json'),
                                   'pngStorage': 'Reproducible intermediate authoring PNGs outside the game package; per-frame file/RGBA hashes recorded.'},
            'commands': {'witness': 'blender -b -t 2 -P masters/nostromo-civilians/render_v151.py -- WITNESS --witness',
                         'render': 'blender -b -t 2 -P masters/nostromo-civilians/render_v151.py -- MASTERS',
                         'export': 'python3 scripts/export_civilian_materials_v151.py MASTERS WITNESS',
                         'validate': 'python3 scripts/validate_civilian_materials_v151.py',
                         'runtimeQa': 'node scripts/test_civilian_materials_v151.cjs /workspace/scratch/civilian-materials151 ef8a237'},
            'profile': render['profile'], 'render': {k: render[k] for k in ('blender', 'samples', 'seed', 'threads', 'viewTransform', 'look', 'exposure', 'wallSeconds')},
            'timings': render['timings'], 'camera': render['camera'],
            'costumes': old_gestures['costumes'], 'headings': old_gestures['headings'], 'actions': old_gestures['actions'],
            'geometryAndMaterialChecks': render['geometryAndMaterialChecks'], 'poseProofs': render['poseProofs'],
            'witness': {'renders': 4, 'wallSeconds': witness['wallSeconds'], 'timings': witness['timings'], 'proofs': witness_proofs,
                        'review': 'Two headings inspected before the batch: slight warm skin diffusion at ears/face/hands; no global milky veil. Native effect remains restrained; generic anatomy and grain remain.'},
            'runtime': {'torsoSource': 'prototype/civilian-views.mjs', 'interactionSource': 'prototype/civilian-interactions.mjs',
                        'atlasSource': 'prototype/civilian-interaction-atlas-v151.mjs', 'imageLimit': 24, 'interactionImageLimit': 12,
                        'interactionByteLimit': 16 * 1024 * 1024, 'legs': 'unchanged_v148_walk_and_v149_lateral_backward'},
            'torsos': torsos, 'interactions': gestures, 'renders': 704, 'runtimeImages': 128,
            'bytes': sum(s['bytes'] for s in torsos + gestures),
            'pixelProof': 'WebP decoded pixels equal the exported RGBA after historical alpha coverage preservation. Crops preserve these corrected visible pixels. Raw Cycles RGBA and coverage deltas are hashed separately; they are not claimed identical to runtime pixels.',
            'limits': ['SSS is baked under the existing fixed Cycles lights and AgX; runtime Canvas2D does not recompute skin scattering.',
                       'Only skin Principled sockets change. The historical rig, 84 pose/contact proofs, props, opaque fabric/metal materials and camera are preserved.',
                       'Exports reuse the exact historical alpha coverage mask. Adaptive sampling can slightly change raw Cycles edge coverage; per-frame coverage deltas/hashes/bounds are recorded. New rendered RGB is retained, except historical RGB at any formerly covered pixel with zero new coverage, counted separately.',
                       'RGB differences can include indirect skin bounce on nearby surfaces. Non-skin material graphs are unchanged; their final pixels need not be identical.',
                       'Original generic anatomy and adapted costume materials; no actor likeness or artistic 1:1 approval.',
                       '20-sample historical Cycles grain remains visible when enlarged. No claim of production-ready skin or dynamic physical lighting.']}
coverage = [s['coverageMask'] for s in torsos]
coverage += [f['coverageMask'] for s in gestures for f in s['frames']]
registry['coverageSummary'] = {
    'frames': len(coverage), 'framesWithRawCoverageDrift': sum(p['changedCoveragePixels'] > 0 for p in coverage),
    'changedRawCoveragePixels': sum(p['changedCoveragePixels'] for p in coverage),
    'maximumChangedPixelsPerFrame': max(p['changedCoveragePixels'] for p in coverage),
    'maximumCoverageDelta': max(p['maximumCoverageDelta'] for p in coverage),
    'historicalRgbFallbackPixels': sum(p['historicalRgbFallbackPixels'] for p in coverage),
    'runtimeAlphaIdenticalToHistorical': True}
(ROOT / 'data/civilian-materials.v151.json').write_text(json.dumps(registry, indent=2) + '\n')
print(f'Exported 32 torsos + 96 atlases / 704 frames; alpha identical to historical images; exact lossless RGBA; {registry["bytes"]:,} bytes.')
