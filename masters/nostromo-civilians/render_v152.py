"""Contact poses from frozen v150 volumes and v151 Cycles skin SSS.

Only portable props are omitted. New reach/hold timing uses the same authored
arm and waist rig; historical generators and exports are never overwritten.
blender -b -t 2 -P masters/nostromo-civilians/render_v152.py -- OUTPUT
"""
import argparse
import hashlib
import json
import math
import sys
import time
from pathlib import Path
import bpy
from bpy_extras.object_utils import world_to_camera_view

ROOT=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('output',type=Path)
options=parser.parse_args(sys.argv[sys.argv.index('--')+1:]);options.output.mkdir(parents=True,exist_ok=True)
legacy=Path(__file__).with_name('render_v150.py');scope={'__file__':str(legacy)}
original_argv=sys.argv[:];sys.argv=[sys.argv[0],'--',str(options.output)]
exec(compile(legacy.read_text().split('\narm=interaction_arm\n')[0],str(legacy),'exec'),scope)
sys.argv=original_argv
base_setup=scope['setup'];records=[];proofs=[];start=time.monotonic()

def setup():
    scene=base_setup();scene.render.threads_mode='FIXED';scene.render.threads=2;scene.cycles.seed=0
    skin=scope['materials']['skin'].node_tree.nodes['Principled BSDF'];skin.subsurface_method='RANDOM_WALK_SKIN'
    for key,value in [('Subsurface Weight',.25),('Subsurface Scale',.003),('Subsurface Radius',[1.,.45,.25]),('Subsurface IOR',1.4),('Subsurface Anisotropy',0.)]:skin.inputs[key].default_value=value
    return scene

scope['arm']=scope['interaction_arm']
for costume_id,costume in scope['COSTUMES'].items():
    for action in ('door','pickup'):
        for frame,progress in [(1,.7),(3,1.)]:
            scope.update({'action':action,'progress':progress,'joints':[]})
            bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);scope['materials'].clear();scope['palette'](costume)
            scope['material']('trousers',scope['TROUSERS'][costume_id],.85,.0014);scope['upper'](costume)
            upper_objects=list(bpy.context.scene.objects);hinge=bpy.data.objects.new('Waist interaction hinge',None);bpy.context.collection.objects.link(hinge);hinge.location=(0,0,scope['WAIST']);bpy.context.view_layer.update()
            for obj in upper_objects:obj.parent=hinge;obj.matrix_parent_inverse=hinge.matrix_world.inverted()
            drop=.18*progress if action=='pickup' else 0;hinge.location.z-=drop;hinge.rotation_euler[1]=(.70 if action=='pickup' else .06)*progress
            scope['interaction_legs'](drop)
            models=list(bpy.context.scene.objects);root=bpy.data.objects.new('World heading',None);bpy.context.collection.objects.link(root)
            for obj in models:
                if obj.parent is None:obj.parent=root
            scene=setup();contact=scope['Vector'](scope['joints'][0]['hand'])+scope['Vector']((.05,0,-.015))
            for cap,direction in enumerate(scope['HEADINGS']):
                root.rotation_euler[2]=-cap*math.tau/8;bpy.context.view_layer.update()
                world=hinge.matrix_world @ (contact-scope['Vector']((0,0,scope['WAIST'])))
                projected=world_to_camera_view(scene,scene.camera,world);pixel=[projected.x*384,(1-projected.y)*384]
                target=options.output/costume_id/action/str(frame)/(direction+'.png');target.parent.mkdir(parents=True,exist_ok=True);scene.render.filepath=str(target)
                before=time.monotonic();bpy.ops.render.render(write_still=True)
                record={'costume':costume_id,'action':action,'frame':frame,'direction':direction,'path':str(target),'contactPixel':pixel,'seconds':round(time.monotonic()-before,4)};records.append(record)
                print('V152_FRAME',json.dumps(record),flush=True)
            proofs.append({'costume':costume_id,'action':action,'frame':frame,'progress':progress,'waistDrop':drop,'arms':scope['joints'],'portableProps':False})
manifest={'version':'v1.52','camera':{'elevationDegrees':65,'spanMetres':2.65,'waistHeight':scope['WAIST'],'resolution':[384,384],'pivotXY':[.5,.5]},'records':records,'proofs':proofs,'skinSSS':{'method':'RANDOM_WALK_SKIN','weight':.25,'scaleMetres':.003,'radius':[1.,.45,.25],'ior':1.4,'anisotropy':0.},'samples':20,'seed':0,'threads':2,'viewTransform':'AgX','look':'AgX - Medium High Contrast','exposure':.1,'wallSeconds':round(time.monotonic()-start,4),'historicalSources':[{'path':str(p.relative_to(ROOT)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in [legacy,legacy.with_name('render_v149.py'),legacy.with_name('render_v148.py'),legacy.with_name('render_v151.py')]]}
(options.output/'render.json').write_text(json.dumps(manifest,indent=2)+'\n');print('V152_DONE',manifest['wallSeconds'],len(records),flush=True)
