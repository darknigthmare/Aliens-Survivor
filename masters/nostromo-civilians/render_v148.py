"""Original civilian costume volumes for eight independent camera headings.

blender -b -P masters/nostromo-civilians/render_v148.py -- OUTPUT [--quick]
The torso and neutral gait layers share a waist pivot and a fixed world camera.
No film photograph or existing sprite is sampled by this generator.
"""
import argparse
import json
import math
import random
import sys
from pathlib import Path
import bpy
from mathutils import Vector

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('output',type=Path)
parser.add_argument('--quick',action='store_true')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
args.output.mkdir(parents=True,exist_ok=True)
HEADINGS=('east','southeast','south','southwest','west','northwest','north','northeast')
ELEVATION=math.radians(65)
SPAN=2.65
RESOLUTION=384
WAIST=.94
materials={}

def colour(value):
    return tuple((int(value[i:i+2],16)/255)**2.2 for i in (1,3,5))

def material(name,value,rough=.7,grain=0,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    nodes=m.node_tree.nodes;links=m.node_tree.links;p=nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*colour(value),1)
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if grain:
        noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=110
        noise.inputs['Detail'].default_value=2
        bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=grain
        links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
        mottling=nodes.new('ShaderNodeTexNoise');mottling.inputs['Scale'].default_value=18;mottling.inputs['Detail'].default_value=3
        ramp=nodes.new('ShaderNodeValToRGB');base=colour(value)
        ramp.color_ramp.elements[0].position=.15;ramp.color_ramp.elements[0].color=(*[x*.67 for x in base],1)
        ramp.color_ramp.elements[1].position=.85;ramp.color_ramp.elements[1].color=(*[min(1,x*1.1) for x in base],1)
        links.new(mottling.outputs['Fac'],ramp.inputs['Fac']);links.new(ramp.outputs['Color'],p.inputs['Base Color'])
    materials[name]=m;return m

def finish(o,name):
    o.data.materials.append(materials[name])
    for poly in o.data.polygons:poly.use_smooth=True
    return o

def ball(name,xyz,size,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,location=xyz)
    o=bpy.context.object;o.name=name;o.scale=size;return finish(o,mat)

def box(name,xyz,size,mat,bevel=.01):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz)
    o=bpy.context.object;o.name=name;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        m=o.modifiers.new('Soft stitched edges','BEVEL');m.width=bevel;m.segments=2
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return finish(o,mat)

def link(name,a,b,r1,r2,mat,vertices=18):
    a,b=Vector(a),Vector(b);d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=r1,radius2=r2,depth=d.length,location=(a+b)/2)
    o=bpy.context.object;o.name=name;o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return finish(o,mat)

def seam(name,points,r=.003,mat='stitch'):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=2;c.bevel_depth=r;c.bevel_resolution=2
    s=c.splines.new('POLY');s.points.add(len(points)-1)
    for p,co in zip(s.points,points):p.co=(*co,1)
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(materials[mat]);return o

def torso_shell(mat):
    # Cross sections shape the waist, chest, shoulder slope and open collar.
    rings=[(.985,.012,.16,.12),(1.08,.015,.18,.135),(1.28,.045,.225,.15),(1.43,.055,.235,.14),(1.48,.06,.18,.115)]
    verts=[];n=24
    for z,x,w,d in rings:
        verts.extend((x+d*math.cos(i*math.tau/n),w*math.sin(i*math.tau/n),z) for i in range(n))
    faces=[]
    for j in range(len(rings)-1):
        for i in range(n):faces.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    faces.extend([tuple(range(n-1,-1,-1)),tuple((len(rings)-1)*n+i for i in range(n))])
    mesh=bpy.data.meshes.new('Tailored chest');mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new('Shirt body',mesh);bpy.context.collection.objects.link(o);finish(o,mat)
    return o

def palette(costume):
    material('skin',costume['skin'],.7,.0006)
    material('cloth',costume['cloth'],.79,.0012)
    material('fold',costume['fold'],.82,.0008)
    material('stitch',costume['stitch'],.72)
    material('hair',costume['hair'],.88,.001)
    material('trousers','#999d90',.85,.0014)
    material('boots','#2b302b',.64,.0008)
    material('sole','#181f1b',.94,.0007)
    material('buckle','#8b8b73',.42,metal=.55)
    material('black','#273127',.65)
    material('under','#d5d4bd',.82,.001)
    material('band','#386677',.76,.001)
    material('patch','#b4ac85',.75,.0008)
    material('patchBlue','#4b6a73',.76)

COSTUMES={
 'nostromo_dallas':dict(cloth='#b7baa4',fold='#8f9985',stitch='#cdd0bb',skin='#c29b79',hair='#493c2c',beard=True,patch=True),
 'nostromo_brett':dict(cloth='#67715b',fold='#4b5748',stitch='#99a184',skin='#b48b69',hair='#635138',cap=True,floral=True),
 'nostromo_parker':dict(cloth='#acb4a1',fold='#7d8f81',stitch='#c5cebb',skin='#795238',hair='#302a23',band=True),
 'nostromo_lambert':dict(cloth='#56665e',fold='#3e4e46',stitch='#869a88',skin='#c5a187',hair='#665240',jacket=True,longHair=True)
}

def face(costume):
    # Cranial, jaw, nose and ears are separate volumes, without actor likeness.
    link('Neck',(.065,0,1.44),(.105,0,1.58),.054,.052,'skin')
    ball('Cranium',(.10,0,1.655),(.112,.103,.139),'skin')
    ball('Jaw',(.137,0,1.59),(.085,.083,.073),'skin')
    ball('Nose',(.213,0,1.639),(.034,.024,.027),'skin')
    for s in [-1,1]:
        ball('Ear',(.106,s*.102,1.637),(.026,.015,.037),'skin')
        seam('Eye brow',[(.195,s*.028,1.674),(.196,s*.063,1.672)],.005,'hair')
        ball('Eye recess',(.199,s*.042,1.659),(.004,.014,.006),'black')
    hair=ball('Hair crown',(.079,0,1.706),(.112,.106,.091),'hair')
    if costume.get('longHair'):
        for s in [-1,1]:
            ball('Side hair',(.052,s*.089,1.634),(.074,.042,.112),'hair')
            ball('Hair nape',(-.015,s*.04,1.593),(.065,.064,.08),'hair')
    random.seed(1979)
    for i in range(22):
        a=i*2.399963;r=.012+.067*math.sqrt(i/22)
        x=.07+r*math.cos(a);y=r*math.sin(a)
        z=1.727+.053*math.sqrt(max(0,1-(r/.11)**2))
        seam('Hair lock',[(x,y,z),(x+.012,y+.004,z-.003)],.0015,'fold')
    if costume.get('beard'):
        ball('Beard jaw',(.169,0,1.573),(.068,.081,.043),'hair')
        for s in [-1,1]:ball('Beard cheek',(.164,s*.066,1.605),(.041,.024,.056),'hair')
    if costume.get('cap'):
        ball('Cloth cap',(.076,0,1.733),(.128,.118,.074),'fold')
        brim=ball('Cap visor',(.199,0,1.716),(.103,.133,.012),'cloth')
        seam('Cap seam',[(-.008,0,1.781),(.07,0,1.808),(.15,0,1.775)],.0024,'stitch')
    if costume.get('band'):
        for s in [-1,1]:
            seam('Blue band',[(.198,s*.03,1.704),(.13,s*.105,1.707),(.015,s*.092,1.698)],.017,'band')
        seam('Band knot',[(-.02,.08,1.70),(-.088,.12,1.673),(-.13,.09,1.66)],.011,'band')

def arm(side):
    shoulder=(.05,side*.215,1.405)
    elbow=(.27 if side<0 else .33,side*.18,1.19)
    hand=(.45 if side<0 else .62,-.038,1.10)
    wrist=Vector(hand)+Vector((-.075,side*.018,-.015))
    points=[Vector(shoulder),Vector(shoulder).lerp(Vector(elbow),.5),Vector(elbow),Vector(elbow).lerp(wrist,.5),wrist]
    radii=[.081,.072,.062,.047,.034];vs=[];n=20
    for j,(centre,r) in enumerate(zip(points,radii)):
        tangent=points[min(j+1,len(points)-1)]-points[max(0,j-1)]
        tangent.normalize();u=tangent.cross(Vector((0,0,1)));u.normalize();v=tangent.cross(u);v.normalize()
        vs.extend(tuple(centre+u*(r*math.cos(i*math.tau/n))+v*(r*math.sin(i*math.tau/n))) for i in range(n))
    faces=[]
    for j in range(len(points)-1):
        for i in range(n):faces.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    faces.extend([tuple(range(n-1,-1,-1)),tuple((len(points)-1)*n+i for i in range(n))])
    mesh=bpy.data.meshes.new('Continuous bent sleeve');mesh.from_pydata(vs,[],faces);mesh.update()
    o=bpy.data.objects.new('Tailored sleeve',mesh);bpy.context.collection.objects.link(o);finish(o,'cloth')
    seam('Sleeve top seam',[(.10,side*.25,1.45),(.24,side*.31,1.227),tuple(wrist+Vector((0,side*.027,.02)))],.0023,'stitch')
    link('Cuff',tuple(wrist-Vector((.025,0,0))),tuple(wrist+Vector((.022,0,0))),.037,.036,'fold')
    palm=ball('Hand',hand,(.061,.034,.024),'skin')
    for j in range(4):
        y=hand[1]+(j-1.5)*.012
        a=(hand[0]+.025,y,hand[2]+.008);b=(hand[0]+.065,y,hand[2]-.009);c=(hand[0]+.059,y,hand[2]-.035)
        link('Finger first joint',a,b,.008,.007,'skin',10);link('Curled finger',b,c,.007,.006,'skin',10)
    link('Thumb grip',(hand[0]-.007,hand[1]+side*.033,hand[2]+.008),(hand[0]+.037,hand[1]+side*.035,hand[2]+.029),.014,.011,'skin',12)
    # Creases follow the bent sleeve, away from the silhouette.
    for j in range(4):
        t=.24+j*.16;a=Vector(elbow).lerp(wrist,t)
        seam('Sleeve crease',[tuple(a+Vector((-.025,-.04,.024))),tuple(a+Vector((.013,0,.033))),tuple(a+Vector((.018,.04,.021)))],.002,'fold')

def upper(costume):
    torso_shell('cloth')
    box('Waist belt',(.016,0,1.005),(.26,.347,.042),'fold',.014)
    box('Belt buckle',(.153,0,1.009),(.017,.07,.037),'buckle',.004)
    # The chest seam and breast pockets follow the front surface.
    seam('Shirt opening',[(.147,0,1.045),(.191,0,1.29),(.178,0,1.427)],.003,'fold')
    for z in [1.08,1.17,1.26,1.35]:ball('Shirt button',(.187 if z>1.2 else .163,0,z),(.004,.005,.005),'buckle')
    for s in [-1,1]:
        pocket=box('Breast pocket',(.196,s*.112,1.302),(.012,.115,.118),'fold',.009)
        box('Pocket flap',(.207,s*.112,1.351),(.014,.117,.032),'cloth',.006)
        seam('Pocket stitching',[(.211,s*.112-.044,1.26),(.211,s*.112+.044,1.26)],.0016,'stitch')
        collar=box('Folded collar',(.13,s*.085,1.473),(.17,.089,.024),'stitch',.008);collar.rotation_euler[1]=-.2;collar.rotation_euler[2]=s*.28
        seam('Shoulder yoke',[(-.01,s*.085,1.465),(-.035,s*.15,1.449),(.025,s*.215,1.432)],.004,'fold')
        seam('Yoke raised stitch',[(-.012,s*.085,1.47),(-.033,s*.15,1.455),(.025,s*.213,1.438)],.0018,'stitch')
        arm(s)
    # Back pleats and a gathered waist remain visible in the overhead view.
    for y in [-.13,-.055,.055,.13]:
        seam('Back shirt pleat',[(-.063,y,1.44),(-.096,y*.98,1.33),(-.105,y*.91,1.2),(-.092,y*.88,1.08)],.003,'fold')
        seam('Pleat highlight',[(-.064,y+.007,1.43),(-.094,y+.007,1.33),(-.102,y*.91+.007,1.2)],.0014,'stitch')
    if costume.get('patch'):
        box('Ship patch',(.21,-.117,1.315),(.018,.075,.078),'patch',.009)
        box('Patch inset',(.221,-.117,1.315),(.009,.051,.05),'patchBlue',.004)
    if costume.get('floral'):
        # A small deterministic fabric print, original shapes rather than a sampled photograph.
        for s in [-1,1]:
            for j in range(6):
                z=1.10+j*.047;y=s*(.05+(j%3)*.035);x=.19 if z>1.2 else .16
                for k in range(5):
                    a=k*math.tau/5;ball('Printed petal',(x+.008,y+.015*math.cos(a),z+.015*math.sin(a)),(.003,.011,.007),'stitch')
                ball('Print centre',(x+.011,y,z),(.003,.005,.005),'patch')
    if costume.get('jacket'):
        box('Open jacket underlayer',(.184,0,1.278),(.016,.095,.32),'under',.007)
        for s in [-1,1]:
            lapel=box('Jacket lapel',(.197,s*.062,1.34),(.022,.038,.27),'fold',.008);lapel.rotation_euler[0]=s*.15
            seam('Jacket edge',[(.213,s*.09,1.46),(.218,s*.055,1.32),(.192,s*.077,1.11)],.003,'stitch')
    face(costume)

def lower(pose):
    frame=0 if pose=='idle' else int(pose.split('_')[-1])
    phase=frame*math.tau/8;shift=.19*math.sin(phase)+.014*math.cos(phase)
    for s in [-1,1]:
        stride=shift*s
        # A continuous trouser leg avoids ball-like joints under the cloth.
        lift=.065*math.sin(phase)**2*max(0,math.cos(phase)*s)
        rings=[(1.025,0,.108,.101),(.90,stride*.10,.102,.103),(.72,stride*.28,.095,.098),
               (.56,stride*.52,.085,.085),(.49,stride*.61,.088,.082),(.34,stride*.78,.077,.074),(.17+lift,stride,.063,.062)]
        vs=[];n=20
        for z,x,w,d in rings:vs.extend((x+d*math.cos(i*math.tau/n),s*.13+w*math.sin(i*math.tau/n),z) for i in range(n))
        faces=[]
        for j in range(len(rings)-1):
            for i in range(n):faces.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
        faces.extend([tuple(range(n-1,-1,-1)),tuple((len(rings)-1)*n+i for i in range(n))])
        mesh=bpy.data.meshes.new('Continuous trouser cloth');mesh.from_pydata(vs,[],faces);mesh.update()
        o=bpy.data.objects.new('Trouser leg',mesh);bpy.context.collection.objects.link(o);finish(o,'trousers')
        seam('Outside leg seam',[(x,s*.13+s*w,z) for z,x,w,d in rings],.002,'stitch')
        for j in range(4):
            z=.23+j*.06;x=stride*(1-(z-.16)/.39)
            seam('Trouser folds',[(x-.035,s*.14-.066,z),(x+.012,s*.14,z+.012),(x+.022,s*.14+.066,z-.003)],.002,'fold')
        boot=box('Boot',(stride+.06,s*.14,.095+lift),(.24,.145,.16),'boots',.04)
        box('Boot sole',(stride+.067,s*.14,.025+lift),(.25,.15,.035),'sole',.015)
        for j in range(4):seam('Boot laces',[(stride+.03+j*.025,s*.14-.039,.174+lift),(stride+.04+j*.025,s*.14+.039,.174+lift)],.002,'black')

def setup():
    scene=bpy.context.scene
    scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False;scene.render.threads=4
    scene.render.resolution_x=RESOLUTION;scene.render.resolution_y=RESOLUTION;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
    scene.world.color=(.12,.12,.12)
    scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.1
    for name,location,energy,size in [('Large softbox',(-3,-4,7),350,5),('Cool fill',(4,1,5),180,4),('Rim',(-2,4,5),240,3)]:
        data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size
        o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);o.location=location;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Fixed world camera');data.type='ORTHO';data.ortho_scale=SPAN
    cam=bpy.data.objects.new('Fixed world camera',data);bpy.context.collection.objects.link(cam)
    focus=Vector((0,0,WAIST));cam.location=focus+Vector((0,-8*math.cos(ELEVATION),8*math.sin(ELEVATION)))
    cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler();scene.camera=cam
    return scene

def render_group(costume_id,part,pose='idle'):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);materials.clear()
    costume=COSTUMES.get(costume_id,COSTUMES['nostromo_dallas']);palette(costume)
    if part=='torso':upper(costume)
    else:lower(pose)
    models=list(bpy.context.scene.objects)
    root=bpy.data.objects.new('Articulated costume origin',None);bpy.context.collection.objects.link(root)
    for o in models:o.parent=root
    scene=setup();records=[]
    for i,direction in enumerate(HEADINGS):
        if args.quick and i:break
        angle=i*math.tau/8
        root.rotation_euler[2]=-angle
        target=args.output/(costume_id if part=='torso' else 'legs')/(direction+'.png' if part=='torso' else pose+'/'+direction+'.png')
        target.parent.mkdir(parents=True,exist_ok=True);scene.render.filepath=str(target);bpy.ops.render.render(write_still=True)
        records.append({'costume':costume_id if part=='torso' else None,'part':part,'pose':pose,'direction':direction,'path':str(target)})
    return records

records=[]
for costume in COSTUMES:
    if args.quick and costume!='nostromo_dallas':break
    records.extend(render_group(costume,'torso'))
for pose in tuple('walk_'+str(i) for i in range(8)):
    if args.quick and pose!='walk_0':break
    records.extend(render_group('neutral','legs',pose))
(args.output/'render.json').write_text(json.dumps({'camera':{'elevationDegrees':65,'spanMetres':SPAN,'waistHeight':WAIST,'resolution':[RESOLUTION,RESOLUTION],'pivotXY':[.5,.5]},'records':records},indent=2)+'\n')
