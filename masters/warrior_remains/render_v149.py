"""Render independent severable volumes from the existing Warrior sculpt.

blender -b -t 2 -P masters/warrior_remains/render_v149.py -- OUTPUT [--quick]
Original anatomy, five possible fatal cuts, seven existing death poses, eight
camera azimuths. No source painting or old export is modified.
"""
import argparse
import ast
import json
import math
import sys
from pathlib import Path
import bpy
from mathutils import Matrix, Vector
from bpy_extras.object_utils import world_to_camera_view

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
parser.add_argument("--quick", action="store_true")
parser.add_argument("--resume", action="store_true", help="Keep existing source renders and complete missing volume poses")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
source = ROOT / "masters/warrior_1986_model.py"
scope = {"__file__": str(source)}
exec(compile(source.read_text().split("\nnative='blend' in args\n")[0], str(source), "exec"), scope)
base = ROOT / "masters/warrior_remains/render_v146.py"
assignment = next(n for n in ast.parse(base.read_text()).body if isinstance(n, ast.Assign)
                  and any(isinstance(t, ast.Name) and t.id == "POSES" for t in n.targets))
keys = ast.literal_eval(assignment.value)
def mix(a, b, t):
    if isinstance(a, dict): return {k: mix(v, b[k], t) for k, v in a.items()}
    if isinstance(a, tuple): return tuple(mix(x, y, t) for x, y in zip(a, b))
    return a + (b-a)*t
POSES = [keys[0], ("tipping", *mix(keys[0][1:], keys[1][1:], 1/3)),
         ("buckling", *mix(keys[0][1:], keys[1][1:], 2/3)), keys[1],
         ("landing", *mix(keys[1][1:], keys[2][1:], .4)),
         ("settling", *mix(keys[1][1:], keys[2][1:], .75)), keys[2]]
DIRECTIONS = ("east", "southeast", "south", "southwest", "west", "northwest", "north", "northeast")
PARTS = ("leftArm", "rightArm", "leftLeg", "rightLeg", "tail")
ARMS = {"Upper arms", "Deltoid plates", "Forearms", "Arm tendons", "Elbow blades", "Palms", "Fingers", "Finger claws", "Opposing thumb"}
LEGS = {"Thighs", "Kneecaps", "Calves", "Limb fluting", "Limb rail", "Thigh sinews", "Shin sinews", "Foot", "Toes"}
TAIL = {"Tail sinew", "Vertebral rings", "Tail spinules", "Tail blade"}
report = []
for pose, roll, pitch, stance in POSES[:1] if args.quick else POSES:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("Warrior ambient")
    scope["surfaces"].clear(); scope["materials"].clear(); scope["palette"]()
    scope["steps"][0].clear(); scope["steps"][0].update(stance); scope["shape"](0)
    groups = {p: [] for p in PARTS}
    for obj in list(scene.objects):
        name = obj.name.split(".")[0]
        if name in TAIL:
            groups["tail"].append(obj)
        elif name in ARMS or name in LEGS:
            kind = "Arm" if name in ARMS else "Leg"
            for sign, side in ((-1, "left"), (1, "right")):
                faces = [list(f.vertices) for f in obj.data.polygons
                         if sum(obj.data.vertices[i].co.y for i in f.vertices)*sign > 0]
                used = sorted({i for face in faces for i in face}); remap = {v: i for i, v in enumerate(used)}
                mesh = bpy.data.meshes.new(side+name)
                mesh.from_pydata([obj.data.vertices[i].co[:] for i in used], [],
                                 [[remap[i] for i in face] for face in faces]); mesh.update()
                for mat in obj.data.materials: mesh.materials.append(mat)
                part = bpy.data.objects.new(side+name, mesh); scene.collection.objects.link(part)
                for f in mesh.polygons: f.use_smooth = True
                groups[side+kind].append(part)
            bpy.data.objects.remove(obj, do_unlink=True)
    # Closed, ribbed organic cross-sections use the existing dark shell and
    # an original yellow-green interior. No human injury imagery is used.
    scope["material"]("AcidInterior", (.30, .36, .055), .12, .48)
    joints = {"leftArm": Vector((.04, -.24, 1.76+stance["bob"])),
              "rightArm": Vector((.04, .24, 1.76+stance["bob"])),
              "leftLeg": Vector((-.12, -.115, 1.12+stance["bob"])),
              "rightLeg": Vector((-.12, .115, 1.12+stance["bob"])),
              "tail": Vector((-.18, 0, 1.17+stance["bob"]))}
    caps = {}
    for part in PARTS:
        point = joints[part]; axis = Vector((0, -1 if part.startswith("left") else 1, -.4))
        if part == "tail": axis = Vector((-1, 0, -.2))
        axis.normalize(); u = axis.cross(Vector((0, 0, 1))).normalized(); v = axis.cross(u)
        radius = .079 if "Arm" in part else .10
        verts = [point[:]]+[tuple(point+radius*(u*math.cos(i*math.tau/24)+v*math.sin(i*math.tau/24))) for i in range(24)]
        mesh = bpy.data.meshes.new(part+" wound"); mesh.from_pydata(verts, [], [(0, i+1, (i+1)%24+1) for i in range(24)]); mesh.update()
        mesh.materials.append(scope["materials"]["AcidInterior"])
        obj = bpy.data.objects.new(part+" wound", mesh); scene.collection.objects.link(obj); caps[part] = obj
    meshes = [o for o in scene.objects if o.type == "MESH"]
    pivot = Vector((-.12, 0, 1.12))
    turn = Matrix.Rotation(math.radians(pitch), 3, "Y") @ Matrix.Rotation(math.radians(roll), 3, "X")
    for obj in meshes:
        for vertex in obj.data.vertices: vertex.co = turn @ (vertex.co-pivot)+pivot
    low = min(v.co.z for obj in meshes if obj not in caps.values() for v in obj.data.vertices)
    for obj in meshes:
        for vertex in obj.data.vertices: vertex.co.z += .035-low
        obj.data.update()
    joints = {p: turn @ (point-pivot)+pivot+Vector((0, 0, .035-low)) for p, point in joints.items()}
    scene, camera = scope["configure"]()
    scene.cycles.samples = 24; scene.render.threads = 2
    scene.render.resolution_x = 320; scene.render.resolution_y = 256
    scene.render.image_settings.file_format = "PNG"; scene.render.image_settings.compression = 50
    camera.data.ortho_scale = 4.8; elevation = math.radians(20)
    target = Vector((0, 0, 3.84*(.78-.5)/math.cos(elevation)))
    for index, direction in enumerate(DIRECTIONS[:1] if args.quick else DIRECTIONS):
        yaw = math.radians(index*45+6)
        camera.location = target+Vector((8*math.sin(yaw), -8*math.cos(yaw), 8*math.tan(elevation)))
        scope["aim"](camera, target); bpy.context.view_layer.update()
        for part in PARTS[:1] if args.quick else PARTS:
            joint = world_to_camera_view(scene, camera, joints[part])
            for layer in ("body", "piece"):
                selected = set(groups[part])
                for obj in meshes:
                    obj.hide_render = (obj in selected) if layer == "body" else (obj not in selected)
                    if obj in caps.values(): obj.hide_render = obj != caps[part]
                dest = args.output/layer/pose/direction/(part+".png"); dest.parent.mkdir(parents=True, exist_ok=True)
                if not (args.resume and dest.exists()):
                    scene.render.filepath = str(dest); bpy.ops.render.render(write_still=True)
                report.append({"layer": layer, "pose": pose, "direction": direction, "part": part,
                               "jointPx": [joint.x*320, (1-joint.y)*256], "path": str(dest.relative_to(args.output))})
    for obj in meshes: obj.hide_render = False
args.output.mkdir(parents=True, exist_ok=True)
(args.output/"render.json").write_text(json.dumps({"resolution": [320, 256], "pivotXY": [.5, .78], "parts": PARTS, "entries": report}, indent=2)+"\n")
