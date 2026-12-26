"""Render nonfatal reactions from the existing Warrior sculpt and gait/attack rig.

blender -b -t 2 -P masters/warrior_remains/render_reactions_v150.py -- OUTPUT [--quick]
Five impact regions, three recoil levels, nine existing poses, eight cameras.
Leg and foot meshes retain their exact authored coordinates. No old image is edited.
"""
import argparse
import json
import math
import sys
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

ROOT=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("output",type=Path)
parser.add_argument("--quick",action="store_true")
parser.add_argument("--neutral",action="store_true",help="Render the 72 unmodified gait/attack views for inspection and recovery")
args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
source=ROOT/"masters/warrior_1986_model.py"
scope={"__file__":str(source)}
exec(compile(source.read_text().split("\nnative='blend' in args\n")[0],str(source),"exec"),scope)
DIRECTIONS=("east","southeast","south","southwest","west","northwest","north","northeast")
PARTS=("leftArm","rightArm","leftLeg","rightLeg","tail")
LEVELS=(.28,1.,.16)
ARMS={"Upper arms","Deltoid plates","Forearms","Arm tendons","Elbow blades","Palms","Fingers","Finger claws","Opposing thumb"}
LOWER={"Hip shell","Thighs","Kneecaps","Calves","Limb fluting","Limb rail","Thigh sinews","Shin sinews","Foot","Toes"}
TAIL={"Tail sinew","Vertebral rings","Tail spinules","Tail blade"}
report=[]
for base_index,pose in enumerate(scope["pose_names"][:1] if args.quick else scope["pose_names"]):
    for part in PARTS[:1] if args.quick or args.neutral else PARTS:
        for reaction,level in enumerate((0.,) if args.neutral else LEVELS[:1] if args.quick else LEVELS):
            bpy.ops.wm.read_factory_settings(use_empty=True)
            scene=bpy.context.scene;scene.world=bpy.data.worlds.new("Warrior ambient")
            scope["surfaces"].clear();scope["materials"].clear();scope["palette"]();scope["shape"](base_index)
            pivot=Vector((-.12,0,1.12+scope["steps"][base_index]["bob"]))
            side=-1 if part.startswith("left") else 1
            roll=math.radians((6 if "Arm" in part else 3)*side*level) if part!="tail" else 0
            pitch=math.radians((-5 if "Arm" in part else -3)*level)
            turn=Matrix.Rotation(pitch,3,"Y")@Matrix.Rotation(roll,3,"X")
            shoulder=Vector((.04,side*.24,1.76+scope["steps"][base_index]["bob"]))
            arm_turn=Matrix.Rotation(math.radians(-side*12*level),3,"Z")@Matrix.Rotation(math.radians(-8*level),3,"Y")
            max_foot_error=0.
            for obj in [o for o in scene.objects if o.type=="MESH"]:
                name=obj.name.split(".")[0]
                for vertex in obj.data.vertices:
                    original=vertex.co.copy();p=original.copy()
                    if name in LOWER:
                        max_foot_error=max(max_foot_error,(p-original).length)
                    elif name in TAIL:
                        if part=="tail":
                            weight=max(0,min(1,(-p.x-.18)/1.8))**1.6
                            p.y+=.21*level*weight
                            p.z+=.08*level*weight
                    else:
                        if name in ARMS and "Arm" in part and p.y*side>0:
                            p=arm_turn@(p-shoulder)+shoulder
                        p=turn@(p-pivot)+pivot
                    vertex.co=p
                obj.data.update()
            assert max_foot_error==0
            scene,camera=scope["configure"]();scene.cycles.samples=16;scene.render.threads=2
            scene.render.resolution_x=256;scene.render.resolution_y=256
            scene.render.image_settings.file_format="PNG";scene.render.image_settings.compression=50
            elevation=math.radians(12);target=Vector((0,0,3.98*(430/512-.5)/math.cos(elevation)))
            for index,direction in enumerate(DIRECTIONS[:1] if args.quick else DIRECTIONS):
                yaw=math.radians(index*45+6)
                camera.location=target+Vector((8*math.sin(yaw),-8*math.cos(yaw),8*math.tan(elevation)))
                scope["aim"](camera,target)
                dest=args.output/"neutral"/pose/(direction+".png") if args.neutral else args.output/part/pose/(str(reaction)+"-"+direction+".png");dest.parent.mkdir(parents=True,exist_ok=True)
                scene.render.filepath=str(dest);bpy.ops.render.render(write_still=True)
                report.append({"part":part,"pose":pose,"reaction":reaction,"direction":direction,
                               "level":level,"footVertexError":max_foot_error,"path":str(dest.relative_to(args.output))})
args.output.mkdir(parents=True,exist_ok=True)
(args.output/("neutral-render.json" if args.neutral else "render.json")).write_text(json.dumps({"resolution":[256,256],"pivotXY":[.5,430/512],"entries":report},indent=2)+"\n")
