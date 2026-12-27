"""Bake Cycles skin subsurface scattering into the unchanged Nostromo rigs.

blender -b -t 2 -P masters/nostromo-civilians/render_v151.py -- OUTPUT --witness
blender -b -t 2 -P masters/nostromo-civilians/render_v151.py -- OUTPUT
Historical generators and exports stay frozen. Only the skin BSDF changes.
"""
import argparse
import hashlib
import json
import math
import sys
import time
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('output', type=Path)
parser.add_argument('--witness', action='store_true')
parser.add_argument('--resume', action='store_true')
options = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
options.output.mkdir(parents=True, exist_ok=True)
PROFILE = {'method': 'RANDOM_WALK_SKIN', 'weight': .25, 'scaleMetres': .003,
           'radius': [1., .45, .25], 'ior': 1.4, 'anisotropy': 0.}
legacy = Path(__file__).with_name('render_v150.py')
scope = {'__file__': str(legacy)}
original_argv = sys.argv[:]
sys.argv = [sys.argv[0], '--', str(options.output)]
exec(compile(legacy.read_text().split('\narm=interaction_arm\n')[0], str(legacy), 'exec'), scope)
sys.argv = original_argv
base_setup = scope['setup']
weight = PROFILE['weight']
checks = []
timings = []


def digest(value):
    return hashlib.sha256(json.dumps(value, separators=(',', ':'), sort_keys=True).encode()).hexdigest()


def geometry():
    """Names, topology, coordinates, transforms and authored curve cross sections."""
    objects = []
    for obj in bpy.context.scene.objects:
        if obj.type not in ('MESH', 'CURVE', 'EMPTY'):
            continue
        item = {'name': obj.name, 'type': obj.type, 'parent': obj.parent.name if obj.parent else None,
                'matrix': [list(row) for row in obj.matrix_local]}
        if obj.type == 'MESH':
            item['vertices'] = [list(v.co) for v in obj.data.vertices]
            item['faces'] = [list(p.vertices) for p in obj.data.polygons]
        elif obj.type == 'CURVE':
            item['bevel'] = [obj.data.bevel_depth, obj.data.bevel_resolution]
            item['splines'] = [[list(p.co) for p in s.points] for s in obj.data.splines]
        objects.append(item)
    return digest(sorted(objects, key=lambda x: x['name']))


def material_signature(material):
    nodes = material.node_tree.nodes
    result = []
    for node in nodes:
        inputs = []
        for socket in node.inputs:
            if not hasattr(socket, 'default_value'):
                continue
            value = socket.default_value
            if not isinstance(value, (str, bool, int, float)):
                try:
                    value = list(value)
                except TypeError:
                    value = str(value)
            inputs.append([socket.name, value])
        item = {'name': node.name, 'type': node.bl_idname, 'inputs': inputs}
        if hasattr(node, 'color_ramp'):
            item['ramp'] = [[e.position, list(e.color)] for e in node.color_ramp.elements]
        result.append(item)
    return digest({'nodes': result, 'links': [[l.from_node.name, l.from_socket.name, l.to_node.name, l.to_socket.name]
                                            for l in material.node_tree.links]})


def setup():
    scene = base_setup()
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 2
    scene.cycles.seed = 0
    before_geometry = geometry()
    before_materials = {name: material_signature(m) for name, m in scope['materials'].items()}
    skin = scope['materials']['skin'].node_tree.nodes['Principled BSDF']
    skin.subsurface_method = PROFILE['method']
    skin.inputs['Subsurface Weight'].default_value = weight
    skin.inputs['Subsurface Scale'].default_value = PROFILE['scaleMetres']
    skin.inputs['Subsurface Radius'].default_value = PROFILE['radius']
    skin.inputs['Subsurface IOR'].default_value = PROFILE['ior']
    skin.inputs['Subsurface Anisotropy'].default_value = PROFILE['anisotropy']
    after_geometry = geometry()
    after_materials = {name: material_signature(m) for name, m in scope['materials'].items()}
    assert before_geometry == after_geometry
    assert all(before_materials[name] == after_materials[name] for name in before_materials if name != 'skin')
    checks.append({'geometryBefore': before_geometry, 'geometryAfter': after_geometry,
                   'nonSkinMaterials': {name: value for name, value in before_materials.items() if name != 'skin'},
                   'skinBefore': before_materials['skin'], 'skinAfter': after_materials['skin'], 'weight': weight})
    return scene


scope['setup'] = setup


def render():
    path = Path(bpy.context.scene.render.filepath)
    if options.resume and path.is_file():
        timings.append({'path': str(path.relative_to(options.output)), 'resumed': True})
        return
    start = time.monotonic()
    bpy.ops.render.render(write_still=True)
    timings.append({'path': str(path.relative_to(options.output)), 'seconds': round(time.monotonic() - start, 4)})
    print('V151_FRAME', json.dumps(timings[-1]), flush=True)


def torsos(folder, headings):
    scope['args'].output = folder
    records = []
    for costume_id, costume in scope['COSTUMES'].items():
        if options.witness and costume_id != 'nostromo_dallas':
            continue
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.object.delete(use_global=False)
        scope['materials'].clear()
        scope['palette'](costume)
        scope['upper'](costume)
        models = list(bpy.context.scene.objects)
        root = bpy.data.objects.new('Articulated costume origin', None)
        bpy.context.collection.objects.link(root)
        for obj in models:
            obj.parent = root
        scene = setup()
        for direction in headings:
            cap = scope['HEADINGS'].index(direction)
            root.rotation_euler[2] = -cap * math.tau / 8
            target = folder / costume_id / (direction + '.png')
            target.parent.mkdir(parents=True, exist_ok=True)
            scene.render.filepath = str(target)
            render()
            records.append({'costume': costume_id, 'part': 'torso', 'pose': 'idle',
                            'direction': direction, 'path': str(target)})
    return records


start = time.monotonic()
if options.witness:
    records = []
    for label, amount in [('off', 0.), ('on', PROFILE['weight'])]:
        weight = amount
        records.extend(torsos(options.output / label, ('east', 'north')))
    manifest = {'mode': 'two_headings_skin_sss_off_on', 'records': records}
else:
    records = torsos(options.output / 'torsos', scope['HEADINGS'])
    scope['args'].output = options.output / 'interactions'
    scope['args'].output.mkdir(parents=True, exist_ok=True)
    scope['_render_v151'] = render
    # Execute the frozen original pose loop; replace only its render call to time/resume it.
    tail = legacy.read_text().split('\narm=interaction_arm\n', 1)[1]
    tail = 'arm=interaction_arm\n' + tail.replace('bpy.ops.render.render(write_still=True)', '_render_v151()')
    exec(compile(tail, str(legacy), 'exec'), scope)
    interaction = json.loads((options.output / 'interactions/render.json').read_text())
    manifest = {'mode': 'skin_sss_baked_sprites', 'records': records,
                'interactionRecords': interaction['records'], 'poseProofs': interaction['proofs'],
                'camera': interaction['camera']}
manifest.update({'version': 'v1.51', 'blender': bpy.app.version_string, 'profile': PROFILE,
                 'samples': 20, 'seed': 0, 'threads': 2, 'viewTransform': 'AgX',
                 'look': 'AgX - Medium High Contrast', 'exposure': .1,
                 'geometryAndMaterialChecks': checks, 'timings': timings,
                 'wallSeconds': round(time.monotonic() - start, 4),
                 'historicalSources': [{'path': str(p.relative_to(ROOT)), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()}
                                       for p in [legacy, legacy.with_name('render_v149.py'), legacy.with_name('render_v148.py')]]})
(options.output / 'render.json').write_text(json.dumps(manifest, indent=2) + '\n')
print('V151_DONE', manifest['wallSeconds'], 'seconds', len(timings), 'frames', flush=True)
