"""Extract horizontal recoil envelopes from the unchanged v150 sculpt; no render.

blender -b -t 2 -P masters/warrior_remains/clearance_v152.py -- OUTPUT.json
"""
import hashlib
import json
import math
import sys
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

ROOT=Path(__file__).resolve().parents[2]
output=Path(sys.argv[sys.argv.index('--')+1])
legacy=Path(__file__).with_name('render_reactions_v150.py')
namespace={'__file__':str(legacy)}
saved=sys.argv[:];sys.argv=[saved[0],'--',str(output.parent)]
exec(compile(legacy.read_text().split('\nreport=[]\n')[0],str(legacy),'exec'),namespace)
sys.argv=saved
model=namespace['scope']

def hull(points):
    points=sorted(set((round(p[0],7),round(p[1],7))for p in points))
    def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    lower=[];upper=[]
    for collection,sequence in ((lower,points),(upper,reversed(points))):
        for p in sequence:
            while len(collection)>1 and cross(collection[-2],collection[-1],p)<=0:collection.pop()
            collection.append(p)
    return lower[:-1]+upper[:-1]

entries={};max_error=0
for index,pose in enumerate(model['pose_names']):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    model['surfaces'].clear();model['materials'].clear();model['palette']();model['shape'](index)
    meshes=[(obj.name.split('.')[0],[v.co.copy()for v in obj.data.vertices])for obj in bpy.context.scene.objects if obj.type=='MESH']
    pivot=Vector((-.12,0,1.12+model['steps'][index]['bob']))
    for part in namespace['PARTS']:
        base=[]
        for name,vertices in meshes:
            if name in namespace['LOWER']or(name in namespace['TAIL']and part!='tail'):continue
            base.extend((p.x,p.y)for p in vertices)
        base_hull=hull(base);frames=[]
        for level in namespace['LEVELS']:
            side=-1 if part.startswith('left')else 1
            roll=math.radians((6 if 'Arm'in part else 3)*side*level)if part!='tail'else 0
            pitch=math.radians((-5 if 'Arm'in part else -3)*level)
            turn=Matrix.Rotation(pitch,3,'Y')@Matrix.Rotation(roll,3,'X')
            shoulder=Vector((.04,side*.24,1.76+model['steps'][index]['bob']))
            arm_turn=Matrix.Rotation(math.radians(-side*12*level),3,'Z')@Matrix.Rotation(math.radians(-8*level),3,'Y')
            moved=[]
            for name,vertices in meshes:
                if name in namespace['LOWER']:continue
                if name in namespace['TAIL']and part!='tail':continue
                for original in vertices:
                    p=original.copy()
                    if name in namespace['TAIL']:
                        weight=max(0,min(1,(-p.x-.18)/1.8))**1.6
                        p.y+=.21*level*weight;p.z+=.08*level*weight
                    else:
                        if name in namespace['ARMS']and 'Arm'in part and p.y*side>0:p=arm_turn@(p-shoulder)+shoulder
                        p=turn@(p-pivot)+pivot
                    moved.append((p.x,p.y))
            frames.append({'level':level,'hull':hull(moved)})
        entries.setdefault(part,{})[pose]={'base':base_hull,'frames':frames}
    print('V152_ENVELOPE',pose,flush=True)
sources=['masters/warrior_1986_model.py','masters/warrior_remains/render_reactions_v150.py','masters/warrior_remains/clearance_v152.py']
data={'version':'v1.52','classification':'conservative_horizontal_recoil_envelopes_from_existing_volume',
      'units':'authored_metres','footVertexDisplacement':max_error,'levels':list(namespace['LEVELS']),
      'sources':[{'path':p,'sha256':hashlib.sha256((ROOT/p).read_bytes()).hexdigest()}for p in sources],
      'entries':entries,'scope':'Convex horizontal envelopes constrain only additional visual penetration; original silhouette, feet, attack clocks and simulation collision remain unchanged.'}
output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(data,indent=2)+'\n')
print('V152_ENVELOPES_DONE',output,flush=True)
