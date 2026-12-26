"""Render 32 articulated death transition views from the existing Warrior sculpt, with no image retouching.

blender -b -P masters/warrior_remains/render_v147.py -- assets/enemies/xeno_warrior/aliens_1986/remains/v147
Append --quick to render only the first pose and direction for inspection.
The legacy v1.27 images remain untouched. This is an original articulated reconstruction, preserving the existing key poses.
"""
import argparse
import ast
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
parser.add_argument("--quick", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
args.output.mkdir(parents=True, exist_ok=True)
source = ROOT / "masters/warrior_1986_model.py"
# Reuse the authored mesh and materials, without running its gait export loop.
scope = {"__file__": str(source)}
exec(compile(source.read_text().split("\nnative='blend' in args\n")[0], str(source), "exec"), scope)

DIRECTIONS = ("east", "southeast", "south", "southwest", "west", "northwest", "north", "northeast")
# Read the existing authored key poses without running their export loop.
base_generator = ROOT / "masters/warrior_remains/render_v146.py"
assignment = next(n for n in ast.parse(base_generator.read_text()).body
                  if isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "POSES" for t in n.targets))
keys = ast.literal_eval(assignment.value)

def interpolate(a, b, t):
    if isinstance(a, dict):
        return {key: interpolate(value, b[key], t) for key, value in a.items()}
    if isinstance(a, tuple):
        return tuple(interpolate(x, y, t) for x, y in zip(a, b))
    return a + (b - a) * t

POSES = tuple((name, *interpolate(keys[first][1:], keys[first+1][1:], fraction))
              for name, first, fraction in (("tipping", 0, 1/3), ("buckling", 0, 2/3),
                                             ("landing", 1, .4), ("settling", 1, .75)))

report = []
for pose, roll, pitch, stance in POSES[:1] if args.quick else POSES:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Warrior death " + pose
    scene.world = bpy.data.worlds.new("Existing Warrior ambient")
    scope["surfaces"].clear()
    scope["materials"].clear()
    scope["palette"]()
    scope["steps"][0].clear()
    scope["steps"][0].update(stance)
    scope["shape"](0)
    scene, camera = scope["configure"]()
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.view_layers[0].cycles.use_denoising = False
    scene.render.threads = 4
    scene.render.resolution_x = 640
    scene.render.resolution_y = 512
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.compression = 85
    meshes = [obj for obj in scene.objects if obj.type == "MESH"]
    pivot = Vector((-.12, 0, 1.12))
    turn = Matrix.Rotation(math.radians(pitch), 3, "Y") @ Matrix.Rotation(math.radians(roll), 3, "X")
    for obj in meshes:
        for vertex in obj.data.vertices:
            vertex.co = turn @ (vertex.co - pivot) + pivot
    # Rest on the lowest toe, elbow or flank. Never flatten the authored volume.
    low = min(vertex.co.z for obj in meshes for vertex in obj.data.vertices)
    for obj in meshes:
        for vertex in obj.data.vertices:
            vertex.co.z += .035 - low
        obj.data.update()
    camera.data.ortho_scale = 4.8
    elevation = math.radians(20)
    target = Vector((0, 0, 3.84 * (.78 - .5) / math.cos(elevation)))
    bounds = [[min(getattr(v.co, axis) for obj in meshes for v in obj.data.vertices), max(getattr(v.co, axis) for obj in meshes for v in obj.data.vertices)] for axis in ("x", "y", "z")]
    for index, direction in enumerate(DIRECTIONS[:1] if args.quick else DIRECTIONS):
        yaw = math.radians(index * 45 + 6)
        camera.location = target + Vector((8 * math.sin(yaw), -8 * math.cos(yaw), 8 * math.tan(elevation)))
        scope["aim"](camera, target)
        destination = args.output / pose / (direction + ".png")
        destination.parent.mkdir(parents=True, exist_ok=True)
        scene.render.filepath = str(destination)
        bpy.ops.render.render(write_still=True)
        report.append({"pose": pose, "direction": direction, "sizePx": [640, 512], "pivot": [.5, .78], "bounds": bounds})
(args.output / "render.json").write_text(json.dumps({"method": "existing_sculpt_3d_pose_and_camera", "model": str(source.relative_to(ROOT)), "cameraElevationDegrees": 20, "entries": report}, indent=2) + "\n")
