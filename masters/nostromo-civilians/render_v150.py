"""Original full-body civilian interaction volumes, 4 costumes / 8 camera views.

blender -b -t 4 -P masters/nostromo-civilians/render_v150.py -- OUTPUT [--quick]
The portable control and archive cartridge are original game props, not film props.
"""
from pathlib import Path
import math
import json

legacy=Path(__file__).with_name('render_v149.py')
exec(compile(legacy.read_text().split('\nlower=lower149')[0],str(legacy),'exec'))
ACTIONS=('door','pickup','protect')
PROGRESS=(0,.28,.7,1,.7,.28,0)
TROUSERS={'nostromo_dallas':'#7b8276','nostromo_brett':'#777d6b','nostromo_parker':'#67776c','nostromo_lambert':'#969e89'}
action='door';progress=0;frame_number=0;joints=[]


def interaction_arm(side):
    shoulder=Vector((.05,side*.215,1.405));home=Vector((.40,side*.12,1.13))
    target=Vector((.51,-.04,1.24) if side<0 else (.42,.10,1.17)) if action=='door' else Vector((.44,side*.075,1.03)) if action=='pickup' else Vector((.10,side*.09,1.82))
    hand=home.lerp(target,progress);wrist=hand-Vector((.045,0,0))
    delta=wrist-shoulder;distance=delta.length;axis=delta.normalized();upper_length=.30;lower_length=.29
    assert distance<upper_length+lower_length
    along=(upper_length**2-lower_length**2+distance**2)/(2*distance)
    pole=Vector((.2,side*.35,-.15)) if action=='protect' else Vector((.35,side*.12,-.6));pole=(pole-axis*pole.dot(axis)).normalized()
    elbow=shoulder+axis*along+pole*math.sqrt(max(0,upper_length**2-along**2))
    centres=[shoulder,shoulder.lerp(elbow,.5),elbow,elbow.lerp(wrist,.5),wrist]
    radii=[.081,.072,.062,.047,.034];vertices=[];n=24
    for i,(centre,radius) in enumerate(zip(centres,radii)):
        tangent=(centres[min(i+1,4)]-centres[max(0,i-1)]).normalized();u=tangent.cross(Vector((0,0,1))).normalized();v=tangent.cross(u).normalized()
        vertices.extend(tuple(centre+u*(radius*math.cos(j*math.tau/n))+v*(radius*math.sin(j*math.tau/n))) for j in range(n))
    faces=[]
    for i in range(4):faces.extend((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for j in range(n))
    faces.extend([tuple(range(n-1,-1,-1)),tuple(4*n+j for j in range(n))])
    mesh=bpy.data.meshes.new('Continuous interaction sleeve');mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new('Articulated interaction sleeve',mesh);bpy.context.collection.objects.link(obj);finish(obj,'cloth')
    seam('Sleeve seam',[tuple(c+Vector((0,side*r,.004))) for c,r in zip(centres,radii)],.0025,'stitch')
    for i in range(3):
        c=elbow.lerp(wrist,.2+i*.2);seam('Bent sleeve fold',[tuple(c+Vector((-.02,-.04,.024))),tuple(c+Vector((.01,0,.033))),tuple(c+Vector((.02,.04,.021)))],.002,'fold')
    link('Cuff',tuple(wrist-Vector((.015,0,0))),tuple(wrist+Vector((.025,0,0))),.038,.036,'fold')
    ball('Connected palm',hand,(.052,.034,.024),'skin')
    for finger in range(4):
        y=hand.y+(finger-1.5)*.012
        a=(hand.x+.018,y,hand.z+.008);b=(hand.x+.052,y,hand.z-.005);c=(hand.x+.050,y,hand.z-.030)
        link('Finger joint',a,b,.008,.007,'skin',12);link('Curled finger',b,c,.007,.006,'skin',12)
    link('Opposed thumb',(hand.x-.005,hand.y-side*.029,hand.z+.008),(hand.x+.030,hand.y-side*.034,hand.z+.027),.014,.011,'skin',12)
    joints.append({'side':side,'shoulder':list(shoulder),'elbow':list(elbow),'wrist':list(wrist),'hand':list(hand)})


def interaction_legs(drop):
    if action!='pickup' or progress==0:lower('walk_0');return
    for side in [-1,1]:
        hip=Vector((.03*progress,side*.14,1.025-drop));ankle=Vector((side*.014,side*(.14+.025*progress),.17))
        delta=ankle-hip;distance=delta.length;axis=delta.normalized();along=(.47**2-.43**2+distance**2)/(2*distance)
        pole=(Vector((1,0,0))-axis*axis.x).normalized();knee=hip+axis*along+pole*math.sqrt(max(0,.47**2-along**2))
        leg_mesh('Supporting interaction trousers',hip,knee,ankle,side)
        box('Planted boot',(ankle.x+.06,ankle.y,.095),(.24,.145,.16),'boots',.04)
        box('Planted boot sole',(ankle.x+.067,ankle.y,.025),(.25,.15,.035),'sole',.015)
        for i in range(4):seam('Boot laces',[(ankle.x+.03+i*.025,ankle.y-.039,.174),(ankle.x+.04+i*.025,ankle.y+.039,.174)],.002,'black')


arm=interaction_arm
records=[];pose_proofs=[];quick=args.quick
for costume_id,costume in COSTUMES.items():
    if quick and costume_id!='nostromo_dallas':continue
    for action in ACTIONS:
        for frame_number in ([3] if quick else range(7)):
            progress=PROGRESS[frame_number];joints=[]
            bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);materials.clear();palette(costume)
            material('trousers',TROUSERS[costume_id],.85,.0014)
            upper(costume)
            if action in ('door','pickup') and frame_number in (1,2,3,4,5):
                centre=(Vector(joints[0]['hand'])+Vector(joints[1]['hand']))/2+Vector((.025,0,-.013))
                box('Portable sas control ORI' if action=='door' else 'Archive cartridge ORI',centre,(.13,.10,.06),'buckle' if action=='door' else 'patchBlue',.008)
                if action=='door':
                    box('Control inset',centre+Vector((.005,0,.033)),(.086,.065,.008),'black',.004)
                    box('Control key',centre+Vector((.026,-.018,.04)),(.014,.02,.008),'band',.003)
            upper_objects=list(bpy.context.scene.objects);hinge=bpy.data.objects.new('Waist interaction hinge',None);bpy.context.collection.objects.link(hinge);hinge.location=(0,0,WAIST);bpy.context.view_layer.update()
            for obj in upper_objects:obj.parent=hinge;obj.matrix_parent_inverse=hinge.matrix_world.inverted()
            drop=.18*progress if action=='pickup' else 0
            hinge.location.z-=drop;hinge.rotation_euler[1]=(.70 if action=='pickup' else .14 if action=='protect' else .06)*progress
            interaction_legs(drop)
            models=list(bpy.context.scene.objects);root=bpy.data.objects.new('World heading',None);bpy.context.collection.objects.link(root)
            for obj in models:
                if obj.parent is None:obj.parent=root
            scene=setup()
            pose_proofs.append({'costume':costume_id,'action':action,'frame':frame_number,'progress':progress,'waistDrop':drop,'arms':joints})
            for cap,direction in enumerate(HEADINGS):
                root.rotation_euler[2]=-cap*math.tau/8
                target=args.output/costume_id/action/str(frame_number)/(direction+'.png');target.parent.mkdir(parents=True,exist_ok=True)
                scene.render.filepath=str(target);bpy.ops.render.render(write_still=True)
                records.append({'costume':costume_id,'action':action,'frame':frame_number,'direction':direction,'path':str(target)})
(args.output/'render.json').write_text(json.dumps({'camera':{'elevationDegrees':65,'spanMetres':SPAN,'waistHeight':WAIST,'resolution':[RESOLUTION,RESOLUTION],'pivotXY':[.5,.5]},'actions':list(ACTIONS),'proofs':pose_proofs,'records':records},indent=2)+'\n')
