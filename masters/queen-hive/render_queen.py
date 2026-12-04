"""Render the chamber Queen in four poses and eight views with Blender 4.3+.

blender -b -P masters/queen-hive/render_queen.py -- /tmp/queen-render [east]
The origin of every camera projects the torso to the middle of a 512 px canvas.
"""
import math
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector

TAU = math.tau
OUTPUT = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
OUTPUT.mkdir(parents=True, exist_ok=True)
POSES = ('guard', 'step', 'coil', 'lunge')
DIRECTIONS = ('east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast')
GEOMETRY = defaultdict(lambda: ([], []))


def pipe(part, material, knots, radii, sides=10, steps=3):
    """Smooth a joint chain with Catmull–Rom interpolation and elliptical cross sections."""
    nodes = [Vector(p) for p in knots]
    widths = [Vector(r if isinstance(r, tuple) else (r, r)) for r in radii]
    def sample(items):
        result = []
        for i in range(len(items)-1):
            a, b, c, d = [items[min(len(items)-1, max(0, j))] for j in range(i-1, i+3)]
            for j in range(steps):
                t = j/steps
                result.append((2*b + (-a+c)*t + (2*a-5*b+4*c-d)*t*t + (-a+3*b-3*c+d)*t**3)*0.5)
        return result+[items[-1]]
    spine, widths = sample(nodes), sample(widths)
    verts, faces = GEOMETRY[part, material]
    start = len(verts)
    for i, (p, radius) in enumerate(zip(spine, widths)):
        tangent = (spine[min(len(spine)-1,i+1)]-spine[max(0,i-1)]).normalized()
        pole = Vector((0, 1, 0)) if abs(tangent.y)<.90 else Vector((0, 0, 1))
        left = (pole-tangent*tangent.dot(pole)).normalized()
        up = tangent.cross(left)
        for j in range(sides):
            theta = TAU*j/sides
            verts.append(tuple(p+left*(max(.001,radius.x)*math.cos(theta))+up*(max(.001,radius.y)*math.sin(theta))))
            if i:
                a=start+(i-1)*sides+j
                b=start+(i-1)*sides+(j+1)%sides
                faces.append((a,b,b+sides,a+sides))


def material(name, colour, rough, metal):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*colour,1)
    m.use_nodes = True
    nt=m.node_tree
    surface=nt.nodes.get('Principled BSDF')
    surface.inputs['Base Color'].default_value=(*colour,1)
    surface.inputs['Roughness'].default_value=rough
    surface.inputs['Metallic'].default_value=metal
    noise=nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=55
    bump=nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value=.19
    bump.inputs['Distance'].default_value=.017
    nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'],surface.inputs['Normal'])


def carapace(u, v):
    """Radial ribs open into a broad scalloped shield behind the narrow skull."""
    edge = abs(v)
    x = 1.52 - 2.66*u + .63*edge**1.6*u - (.12*math.cos(v*math.pi*5)+.12)*u**6
    y = v*(.125+.88*math.sin(math.pi*.61*u)**.91)
    y *= 1+.10*math.sin(4.5*math.pi*u)*edge**3
    z = 2.88+.38*math.sin(u*math.pi*.72)+.23*(1-edge**1.45)*math.sin(math.pi*u)
    z += (.066*math.cos(v*math.pi*5)*u**1.12-.35*edge**2)*(u+.15)
    z += .27*math.exp(-((v/.30)**2))*math.sin(u*math.pi)**.72
    z += .028*math.sin(13*u+8*edge)*math.sin(math.pi*edge)
    return Vector((x,y,z))


def queen(pose):
    # The same rigid crest and facial assembly tilt about the cervical joint in each pose.
    tilt, reach, pulse = {'guard':(0,0,0), 'step':(.045,.14,-.10),
        'coil':(-.24,-.17,.09), 'lunge':(.24,.40,-.43)}[pose]
    def head(p):
        x,y,z=p
        if z<2.85 and x>.65:
            x+=.20*(x-.65); z-=.20*(x-.65)
        x=.57+(x-.57)*.80; y*=.76; z=2.58+(z-2.58)*.87
        x-=.38; z-=2.54
        return Vector((.57+x*math.cos(tilt)+z*math.sin(tilt)+reach,
                       y,2.72-x*math.sin(tilt)+z*math.cos(tilt)+pulse))
    for side in (1,-1):
        verts, faces=GEOMETRY['Royal crest','shell']
        start=len(verts); n=40; m=36
        for i in range(n+1):
            for j in range(m+1):
                u,v=i/n,j/m*side
                verts.append(tuple(head(carapace(u,v))))
                if i and j:
                    k=start+i*(m+1)+j
                    face=(k-m-2,k-m-1,k,k-1)
                    faces.append(face if side>0 else face[::-1])
        for vf in (.17,.36,.54,.72,.88,.99):
            pts=[head(carapace(u,vf*side*(.50+.5*u))) for u in (.03,.13,.29,.48,.67,.85,1)]
            pipe('Fan veins','ridge',pts,[.003,.022,.042,.045,.030,.022,.006],10)
        # Indented organic flutes and branching cross-struts below the thicker leading plates.
        for i in range(6):
            u=.13+i*.122
            for j in range(3):
                v=.30+j*.22
                pts=[head(carapace(u+.12*f,(v+.17*f)*side)) for f in (0,.21,.47,.69,1)]
                pipe('Crest struts','cord',pts,[.003,.015,.020,.016,.004],8)
        for i in range(4):
            u=.24+.17*i
            a=head(carapace(u,.89*side));b=head(carapace(u+.08,.99*side))
            c=b+Vector((-.24-.12*i,side*(.036+.015*i),.061+.014*i))
            pipe('Hooked rim spurs','shell',[a,b,c],[(.055,.054),(.064,.054),(.002,.002)],11)
        edge=[head(carapace(1,j/22*side)) for j in range(23)]
        pipe('Scalloped rim','ridge',edge,[.038]*23,9)
        cheek=[(1.40,.13*side,2.78),(1.21,.25*side,2.76),(.99,.30*side,2.75),(.78,.22*side,2.81)]
        pipe('Raised cheek flanges','shell',[head(p) for p in cheek],[.05,.12,.10,.06])
        for i in range(8):
            x=1.08+i*.073
            a=head((x,.195*side,2.66-(i/8)*.025))
            b=head((x+.021,.195*side,2.55-(i%3)*.027))
            pipe('Upper teeth','enamel',[a,b],[.031,.002],7)
            a=head((x+.026,.184*side,2.47)); b=head((x+.039,.181*side,2.55))
            pipe('Lower teeth','enamel',[a,b],[.024,.002],7)
        for i in range(5):
            x=.83+i*.053
            pipe('Jaw ligaments','cord',[head((x,.22*side,2.78)),head((x+.065,.27*side,2.64)),head((x+.13,.18*side,2.48))],[.021,.016,.018],8)
    pipe('Anterior skull','shell',[head(p) for p in ((.49,0,2.73),(.92,0,2.84),(1.30,0,2.80),(1.63,0,2.68),(1.69,0,2.63))],[(.26,.16),(.34,.22),(.29,.19),(.19,.12),(.04,.05)],20)
    pipe('Mandible','ridge',[head(p) for p in ((.80,0,2.71),(.97,0,2.48),(1.25,0,2.42),(1.59,0,2.46),(1.67,0,2.49))],[(.16,.13),(.18,.09),(.19,.07),(.14,.06),(.04,.03)],16)
    pipe('Neck','recess',[(.18,0,2.19),(.34,0,2.42),head((.62,0,2.70)),head((.94,0,2.77))],[.24,.23,.21,.21],18)
    pipe('Thorax','recess',[(-.46,0,1.01),(-.49,0,1.21),(-.31,0,1.51),(-.13,0,1.83),(.12,0,2.13),(.23,0,2.31)],[(.24,.28),(.31,.24),(.23,.19),(.40,.30),(.48,.33),(.29,.20)],22)
    for side in (-1,1):
        for i in range(10):
            u=i/9; x=-.39+.54*u; z=1.53+.71*u; w=.24+.19*math.sin(u*1.9)
            pipe('Thoracic ribs','ridge',[(x-.21,side*w*.38,z+.015),(x-.15,side*w*.91,z+.08),(x+.02,side*(w+.035),z+.045),(x+.19,side*w*.75,z-.063),(x+.21,side*.04,z-.05)],[.019,.048,.061,.044,.018])
        for i in range(4):
            x=-.12-i*.12; y=side*(.21+i*.06); z=2.10-i*.105
            pipe('Dorsal spires','shell',[(x,y*.70,z-.30),(x-.13,y*.98,z),(x-.27,y*1.32,z+.28),(x-.45,y*1.45,z+.46-i*.035)],[.109,.092,.059,.005],12)
        # Two major arms and two smaller arms insert separately on the chest.
        for small in (False,True):
            s=side
            if small:
                sh=Vector((.21,.26*s,1.95)); el=Vector((.49,.40*s,1.58))
                wr=Vector((.84+reach,.31*s,1.65+pulse/3)); factor=.53
            else:
                swing=(.24*s if pose=='step' else 0)
                sh=Vector((.02,.44*s,2.15))
                el=Vector((-.14+reach*.88+swing,(.82+(.20 if pose=='coil' else 0))*s,1.48+(.42 if pose=='coil' else 0)))
                wr=Vector((.78+reach*1.77+swing,(.94+(.25 if pose=='lunge' else 0))*s,.76+(.65 if pose=='coil' else 0)))
                factor=1.14
            palm=wr+Vector((.19*factor,.03*s*factor,-.035*factor))
            for a,b,r in [(sh,el,.153),(el,wr,.121),(wr,palm,.098)]:
                r*=factor*1.12
                pipe('Limb shells','shell',[a,a.lerp(b,.26),a.lerp(b,.7),b],[r*.8,r,r*.67,r*.51],13)
                for k in range(3):
                    offset=Vector(((k-1)*r*.36,s*r*.71,r*.13))
                    pipe('Limb tendons','ridge',[a+offset*.65,a.lerp(b,.32)+offset*1.15,b+offset*.53],[r*.14,r*.21,r*.09],8)
            pipe('Knuckles','shell',[wr,palm,palm+Vector((.10*factor,0,-.01))],
                 [(.061*factor,.042*factor),(.108*factor,.064*factor),(.071*factor,.035*factor)],14)
            for k in range(4):
                d=(k-1.5)
                a=palm+Vector((.07*factor,d*.048*s*factor,0))
                b=a+Vector(((.22-.02*abs(d))*factor,d*.040*s*factor,-.035*factor))
                c=b+Vector((.13*factor,d*.019*s*factor,-.11*factor))
                pipe('Claws','ridge',[a,b,c,c+Vector((-.012,0,-.089))*factor],[.043*factor,.033*factor,.019*factor,.002],9)
        stride=(.39*side if pose=='step' else -.12*side)+(.18 if pose=='lunge' else 0)
        hip=Vector((-.44,side*.24,1.22))
        knee=Vector((.05+stride,side*.52,.82))
        heel=Vector((-.65+stride,side*.61,.39))
        toes=Vector((-.30+stride,side*.70,.12))
        for a,b,r in [(hip,knee,.234),(knee,heel,.134),(heel,toes,.087)]:
            pipe('Hind limb','shell',[a,a.lerp(b,.29),a.lerp(b,.72),b],[r*.89,r,r*.62,r*.46],14)
            for k in range(4):
                offset=Vector(((k-1)*r*.32,r*side*.70,r*.27))
                pipe('Leg cables','cord',[a+offset*.62,a.lerp(b,.33)+offset,b+offset*.48],[r*.12,r*.18,r*.08],7)
        pipe('Patella plate','ridge',[knee+Vector((-.04,side*.022,.10)),knee+Vector((.035,side*.06,-.01)),knee+Vector((-.06,side*.036,-.08))],[.073,.116,.050],12)
        for k in range(3):
            d=k-1; toe=toes+Vector((.29-abs(d)*.04,d*side*.16,-.055))
            pipe('Foot claws','ridge',[toes,toes.lerp(toe,.57)+Vector((0,0,.014)),toe,toe+Vector((.07,0,-.015))],[.059,.046,.024,.001],9)
    curve={'guard':(.68,.68), 'step':(.83,.38), 'coil':(1.26,1.18), 'lunge':(-.65,.37)}[pose]
    tail=[Vector(q) for q in ((-.45,0,1.18),(-.78,.04,1.06),(-1.20,curve[0]*.24,.84),(-1.65,curve[0]*.55,.57),(-2.10,curve[0],.55),(-2.49,curve[0]*1.08,.71+curve[1]*.55),(-2.71,curve[0]*.75,.81+curve[1]),(-2.68,curve[0]*.38,.84+curve[1]*1.09))]
    radius=[.18,.164,.142,.127,.105,.083,.065,.035]
    pipe('Tail','recess',tail,radius,14,5)
    for j in range(38):
        t=(j+.4)/38*(len(tail)-1); i=int(t); f=t-i; p=tail[i].lerp(tail[i+1],f)
        d=(tail[i+1]-tail[i]).normalized(); r=radius[i]*(1-f)+radius[i+1]*f
        pipe('Tail armour','ridge',[p-d*r*.22,p,p+d*r*.20],[r*.88,r*1.13,r*.87],11,2)
        pipe('Tail spines','shell',[p+Vector((0,0,r*.65)),p+Vector((-.038,0,r*1.21)),p+Vector((-.09,0,r*1.70))],[r*.56,r*.36,.001],7)
    p=tail[-1]; d=(tail[-1]-tail[-2]).normalized()
    pipe('Tail spear','ridge',[tail[-2],p,p+d*.17,p+d*.53+Vector((.09,0,.07))],[(.035,.057),(.083,.145),(.043,.12),(.002,.002)],14)


def build_scene():
    for (part, mat), (vertices, faces) in GEOMETRY.items():
        # Keep the four arms readable beneath the overhanging crown, and give the
        # haunches and thoracic cage enough volume in the rear and profile views.
        if part in {'Thorax','Thoracic ribs','Dorsal spires'}:
            vertices=[(x*1.23,y*1.28,1.05+(z-1.05)*1.13) for x,y,z in vertices]
        elif part in {'Limb shells','Limb tendons','Knuckles','Claws'}:
            vertices=[(x,y*1.16,z+.13) for x,y,z in vertices]
        elif part in {'Hind limb','Leg cables','Patella plate','Foot claws'}:
            vertices=[(x*1.18,y*1.16,z) for x,y,z in vertices]
        mesh=bpy.data.meshes.new(part); mesh.from_pydata(vertices,[],faces)
        mesh.materials.append(bpy.data.materials[mat])
        obj=bpy.data.objects.new(part,mesh); bpy.context.collection.objects.link(obj)
        for face in mesh.polygons: face.use_smooth=True
    scene=bpy.context.scene
    scene.render.engine='CYCLES'; scene.cycles.samples=24
    scene.cycles.use_denoising=False;scene.view_layers[0].cycles.use_denoising=False; scene.render.threads_mode='FIXED';scene.render.threads=8
    scene.render.film_transparent=True; scene.render.resolution_x=scene.render.resolution_y=512
    scene.render.resolution_percentage=100
    scene.render.image_settings.color_mode='RGBA'
    world=bpy.data.worlds.new('Fill');world.color=(.09,.11,.14);scene.world=world
    def aim(obj,point):obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
    for name,position,energy,colour,size in [
        ('Soft overhead',(-1,-4,7),300,(.69,.83,1),5),('Cold rim',(-3,4,4),900,(.26,.48,1),2),
        ('Face bounce',(5,-2,3),260,(1,.83,.59),3),('Top strip',(1,1,7),240,(.84,.91,1),2.5)]:
        lamp=bpy.data.lights.new(name,'AREA');lamp.energy=energy;lamp.color=colour;lamp.shape='DISK';lamp.size=size
        obj=bpy.data.objects.new(name,lamp);scene.collection.objects.link(obj);obj.location=position;aim(obj,(0,0,1.8))
    camera=bpy.data.cameras.new('Game view');camera.type='ORTHO';camera.ortho_scale=6.35
    obj=bpy.data.objects.new('Game view',camera);scene.collection.objects.link(obj);scene.camera=obj
    return scene,obj,aim


for pose in POSES:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    GEOMETRY.clear()
    for name,colour,rough,metal in [
        ('shell',(.010,.015,.021),.26,.50),('ridge',(.027,.035,.040),.30,.49),
        ('recess',(.008,.012,.016),.36,.30),('cord',(.030,.028,.024),.34,.38),
        ('enamel',(.62,.64,.57),.28,.32)]:
        material(name,colour,rough,metal)
    queen(pose)
    scene,camera,aim=build_scene()
    for i,direction in enumerate(DIRECTIONS):
        if 'east' in sys.argv and direction!='east': continue
        az=i*TAU/8; focus=Vector((-.09,0,1.73))
        camera.location=focus+Vector((8*math.sin(az),-8*math.cos(az),5.50))
        aim(camera,focus)
        name=pose if direction=='east' else pose+'_'+direction
        scene.render.filepath=str(OUTPUT/(name+'.png'))
        bpy.ops.render.render(write_still=True)
