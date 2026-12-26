"""Original lateral/backward footwork, using the frozen v148 costume materials.

blender -b -t 4 -P masters/nostromo-civilians/render_v149.py -- OUTPUT [--quick]
PNG masters are reproducible authoring outputs, not game-package resources.
"""
from pathlib import Path
import math
import json

# Reuse the unchanged volume/material/camera definitions, without running the
# v148 batch. Its full hash is recorded with this generator in the registry.
legacy = Path(__file__).with_name('render_v148.py')
source = legacy.read_text().split('\nrecords=[]\nfor costume in COSTUMES:')[0]
exec(compile(source, str(legacy), 'exec'))
MOTIONS = ('strafe_left', 'strafe_right', 'backward')
contacts = {}


def leg_mesh(name, hip, knee, ankle, side):
    centres = [hip, hip.lerp(knee,.35), hip.lerp(knee,.7), knee,
               knee.lerp(ankle,.32), knee.lerp(ankle,.68), ankle]
    radii = [(.108,.105),(.105,.103),(.094,.095),(.086,.082),(.083,.078),(.073,.07),(.063,.06)]
    vertices = []; n=24
    for centre,(width,depth) in zip(centres,radii):
        vertices.extend(tuple(centre+Vector((depth*math.cos(i*math.tau/n),width*math.sin(i*math.tau/n),0))) for i in range(n))
    faces=[]
    for j in range(len(centres)-1):
        faces.extend((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n))
    faces += [tuple(range(n-1,-1,-1)),tuple((len(centres)-1)*n+i for i in range(n))]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);finish(ob,'trousers')
    seam('Continuous lateral trouser seam',[tuple(c+Vector((0,side*w,.002))) for c,(w,_) in zip(centres,radii)],.002,'stitch')
    for i in range(4):
        centre=knee.lerp(ankle,.25+i*.16)
        seam('Bent trouser crease',[tuple(centre+Vector((.052,-.055,.009))),tuple(centre+Vector((.075,0,.022))),tuple(centre+Vector((.047,.055,-.002)))],.002,'fold')


def lower149(pose):
    motion, frame=pose.rsplit('_',1);frame=int(frame);phase=frame/8
    direction=1 if motion=='strafe_left' else -1
    feet=[]
    for side in [-1,1]:
        # A long planted interval and short returning arc always leave a boot
        # supporting the body. Travel reverses the path, not the sprite pixels.
        t=(phase+(0 if side==direction else .5))%1
        stance=t<.625
        q=t/.625 if stance else (t-.625)/.375
        smooth=q*q*(3-2*q)
        sweep=1-2*q if stance else -1+2*smooth
        lift=0 if stance else .095*math.sin(math.pi*q)
        if motion=='backward':x=-.19*sweep;y=side*.14
        else:x=side*.027+.025*math.sin(math.tau*t);y=side*.14+direction*.145*sweep
        feet.append(dict(side=side,x=x,y=y,lift=lift,stance=stance,q=q))
    # Side-step feet close together but never cross or pass through each other.
    if motion!='backward':
        left,right=feet[1],feet[0]
        if left['y']-right['y']<.18:
            mid=(left['y']+right['y'])/2;left['y']=mid+.09;right['y']=mid-.09
    result=[]
    for foot in feet:
        side=foot['side'];hip=Vector((0,side*.14,1.025))
        ankle=Vector((foot['x'],foot['y'],.17+foot['lift']))
        delta=ankle-hip;distance=delta.length;axis=delta.normalized()
        upper_length,lower_length=.47,.43
        along=(upper_length**2-lower_length**2+distance**2)/(2*distance)
        bend=math.sqrt(max(0,upper_length**2-along**2))
        pole=Vector((1,0,0));pole=(pole-axis*pole.dot(axis)).normalized()
        knee=hip+axis*along+pole*bend
        leg_mesh('Articulated '+motion+' trouser leg',hip,knee,ankle,side)
        # Flat contact in stance; raised toe and heel on the short swing arc.
        pitch=0 if foot['stance'] else -.14*math.sin(math.pi*foot['q'])
        rise=foot['lift']+.125*abs(math.sin(pitch))
        boot=box('Independent boot', (foot['x']+.06,foot['y'],.095+rise),(.24,.145,.16),'boots',.04)
        sole=box('Independent boot sole',(foot['x']+.067,foot['y'],.025+rise),(.25,.15,.035),'sole',.015)
        boot.rotation_euler[1]=pitch;sole.rotation_euler[1]=pitch
        for i in range(4):
            seam('Boot lacing',[(foot['x']+.03+i*.025,foot['y']-.039,.174+rise),(foot['x']+.04+i*.025,foot['y']+.039,.174+rise)],.002,'black')
        result.append({'side':side,'stance':foot['stance'],'lift':round(foot['lift'],6),
                       'hip':[round(v,6) for v in hip], 'knee':[round(v,6) for v in knee],
                       'ankle':[round(v,6) for v in ankle], 'bootPitch':round(pitch,6)})
    contacts[pose]=result


lower=lower149
records=[]
quick=args.quick
args.quick=False
for motion in MOTIONS:
    for frame in ([2] if quick else range(8)):
        records.extend(render_group('neutral','legs',motion+'_'+str(frame)))
(args.output/'render.json').write_text(json.dumps({
    'camera':{'elevationDegrees':65,'spanMetres':SPAN,'waistHeight':WAIST,'resolution':[RESOLUTION,RESOLUTION],'pivotXY':[.5,.5]},
    'motions':list(MOTIONS),'contacts':contacts,'records':records},indent=2)+'\n')
